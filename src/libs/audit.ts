import type { AuditActorType, AuditLogDiff } from '@/models/Schema';
import { auth } from '@clerk/nextjs/server';
import * as Sentry from '@sentry/nextjs';
import { and, count, desc, eq, gte, ilike, lte } from 'drizzle-orm';
import { db } from '@/libs/DB';
import { logger } from '@/libs/Logger';
import { auditLogsSchema } from '@/models/Schema';

const SENSITIVE_KEY_PATTERN = /password|secret|token|api[-_]?key|authorization|cookie|credential/i;
const MAX_SANITIZE_DEPTH = 8;
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 50;

/** 写入审计日志的入参（orgId 与 actorId 强制从服务端 Clerk auth() 读取，禁止前端传入） */
export type RecordAuditLogInput = {
  actorType?: AuditActorType;
  action: string;
  targetType: string;
  targetId: string;
  diff?: AuditLogDiff | null;
  /** 为 true 时落库异常会直接向上抛出，默认 false 仅记日志并上报 Sentry */
  strict?: boolean;
};

/** 查询当前组织审计日志的筛选与分页参数 */
export type ListOrgAuditLogsParams = {
  action?: string;
  actorType?: AuditActorType;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
};

/** 单条审计日志展示结构 */
export type AuditLogRecord = typeof auditLogsSchema.$inferSelect;

/** 递归脱敏对象中的敏感字段（如 password、token、secret、apiKey 等） */
function sanitizeValue(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined || typeof value !== 'object') {
    return value;
  }

  if (depth >= MAX_SANITIZE_DEPTH) {
    return '[MAX_DEPTH]';
  }

  if (Array.isArray(value)) {
    return value.map(item => sanitizeValue(item, depth + 1));
  }

  const sanitized: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    sanitized[key] = SENSITIVE_KEY_PATTERN.test(key)
      ? '[REDACTED]'
      : sanitizeValue(val, depth + 1);
  }

  return sanitized;
}

/** 对 diff 快照中的 before / after 做统一脱敏处理 */
function sanitizeAuditDiff(diff?: AuditLogDiff | null): AuditLogDiff | null {
  if (!diff) {
    return null;
  }

  return {
    ...(diff.before !== undefined ? { before: sanitizeValue(diff.before) as Record<string, unknown> } : {}),
    ...(diff.after !== undefined ? { after: sanitizeValue(diff.after) as Record<string, unknown> } : {}),
  };
}

/** 转义 SQL LIKE 通配符，防止筛选关键词中的 % 或 _ 产生非预期模糊匹配 */
function escapeLikePattern(input: string): string {
  return input.replace(/[%_\\]/g, '\\$&');
}

/** 解析日期筛选字符串（YYYY-MM-DD）为起止边界时间 */
function parseDateBoundary(value: string | undefined, endOfDay: boolean): Date | undefined {
  if (!value) {
    return undefined;
  }

  const parsed = new Date(endOfDay ? `${value}T23:59:59.999Z` : `${value}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

/**
 * 记录一条多租户审计日志。
 * 强制直接从 Clerk 服务端 `auth()` 读取 `userId` 和 `orgId`，绝不信任前端传入的租户或用户标识。
 */
export async function recordAuditLog(input: RecordAuditLogInput): Promise<AuditLogRecord | null> {
  const { userId, orgId } = await auth();

  if (!userId || !orgId) {
    throw new Error('记录审计日志失败：缺少已认证的用户或当前组织上下文');
  }

  const actorType = input.actorType ?? 'user';
  const sanitizedDiff = sanitizeAuditDiff(input.diff);

  try {
    const [inserted] = await db
      .insert(auditLogsSchema)
      .values({
        orgId,
        actorId: userId,
        actorType,
        action: input.action,
        targetType: input.targetType,
        targetId: input.targetId,
        diff: sanitizedDiff,
      })
      .returning();

    logger.info('Audit log recorded: {action} on {targetType}/{targetId}', {
      org_id: orgId,
      user_id: userId,
      actor_type: actorType,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
    });

    return inserted ?? null;
  } catch (error) {
    logger.error('Failed to record audit log: {error}', {
      org_id: orgId,
      user_id: userId,
      action: input.action,
      error: error instanceof Error ? error.message : String(error),
    });
    Sentry.captureException(error);

    if (input.strict) {
      throw error;
    }

    return null;
  }
}

/**
 * 查询当前登录用户所属组织的只读审计日志列表（强制按 Clerk `orgId` 隔离）。
 */
export async function listOrgAuditLogs(params: ListOrgAuditLogsParams = {}) {
  const { userId, orgId } = await auth();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, params.pageSize ?? DEFAULT_PAGE_SIZE));

  if (!userId || !orgId) {
    return {
      items: [] as AuditLogRecord[],
      total: 0,
      page,
      pageSize,
      totalPages: 1,
    };
  }

  const conditions = [eq(auditLogsSchema.orgId, orgId)];
  const trimmedAction = params.action?.trim();

  if (trimmedAction) {
    conditions.push(ilike(auditLogsSchema.action, `%${escapeLikePattern(trimmedAction)}%`));
  }

  if (params.actorType) {
    conditions.push(eq(auditLogsSchema.actorType, params.actorType));
  }

  const fromDate = parseDateBoundary(params.from, false);
  if (fromDate) {
    conditions.push(gte(auditLogsSchema.createdAt, fromDate));
  }

  const toDate = parseDateBoundary(params.to, true);
  if (toDate) {
    conditions.push(lte(auditLogsSchema.createdAt, toDate));
  }

  const whereClause = and(...conditions);

  const [totalResult, items] = await Promise.all([
    db
      .select({ value: count() })
      .from(auditLogsSchema)
      .where(whereClause),
    db
      .select()
      .from(auditLogsSchema)
      .where(whereClause)
      .orderBy(desc(auditLogsSchema.createdAt), desc(auditLogsSchema.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
  ]);

  const total = totalResult[0]?.value ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return {
    items,
    total,
    page,
    pageSize,
    totalPages,
  };
}
