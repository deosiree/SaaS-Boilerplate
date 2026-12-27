import { index, jsonb, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

// 本文件使用 Drizzle ORM（PostgreSQL 方言）定义数据库表结构。
//
// 修改数据库结构的标准流程：
// 1. 在本文件中新增或修改表定义；
// 2. 执行 `npm run db:generate`（或 `pnpm run db:generate`）生成迁移 SQL；
// 3. 开发模式下 `npm run dev` 会自动启动 PGlite 并执行迁移，也可手动执行 `npm run db:migrate`。

/** 审计操作主体类型：用户 / AI 助手 / 系统任务 */
export type AuditActorType = 'user' | 'ai' | 'system';

/** 审计变更前后数据快照 */
export type AuditLogDiff = {
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
};

/** 示例 Todo 表（可按实际业务替换或移除） */
export const todoSchema = pgTable('todo', {
  id: serial('id').primaryKey(),
  ownerId: text('owner_id').notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  updatedAt: timestamp('updated_at', { mode: 'date' })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
  createdAt: timestamp('created_at', { mode: 'date' }).defaultNow().notNull(),
});

/**
 * 多租户后端审计日志表。
 * 所有业务写操作及敏感操作均按 org_id 隔离留痕。
 */
export const auditLogsSchema = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  orgId: text('org_id').notNull(),
  actorId: text('actor_id').notNull(),
  actorType: text('actor_type').$type<AuditActorType>().notNull().default('user'),
  action: text('action').notNull(),
  targetType: text('target_type').notNull(),
  targetId: text('target_id').notNull(),
  diff: jsonb('diff').$type<AuditLogDiff | null>(),
  createdAt: timestamp('created_at', { mode: 'date' }).defaultNow().notNull(),
}, table => [
  index('audit_logs_org_created_idx').on(table.orgId, table.createdAt),
  index('audit_logs_org_action_idx').on(table.orgId, table.action),
]);
