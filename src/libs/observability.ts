import { auth } from '@clerk/nextjs/server';
import * as Sentry from '@sentry/nextjs';
import { logger, withLogContext } from '@/libs/Logger';

/** 解析当前请求的 Clerk 身份上下文（无请求上下文时安全回退为 anonymous / none） */
async function resolveAuthContext(): Promise<{ orgId: string; userId: string }> {
  try {
    const { userId, orgId } = await auth();
    return {
      orgId: orgId ?? 'none',
      userId: userId ?? 'anonymous',
    };
  } catch {
    return {
      orgId: 'none',
      userId: 'anonymous',
    };
  }
}

/**
 * 为服务端业务逻辑（Route Handler / Server Action / Service）统一注入可观测性上下文：
 * 1. 向 LogTape AsyncLocalStorage 注入 `org_id` 和 `user_id`，使作用域内每条日志自动携带租户标识；
 * 2. 同步设置 Sentry `user` 与 `org_id` Tag，打通日志与异常面板的租户定位闭环。
 */
export async function runWithAuthObservability<T>(
  callback: () => Promise<T>,
): Promise<T> {
  const { orgId, userId } = await resolveAuthContext();

  Sentry.setUser(userId !== 'anonymous' ? { id: userId } : null);
  Sentry.setTag('org_id', orgId);

  return withLogContext({ org_id: orgId, user_id: userId }, callback);
}

/**
 * 统一后端异常记录与 Sentry 上报入口。
 * 建议在捕获关键业务异常时调用，同时输出带上下文的结构化日志并回传 Sentry Event ID。
 */
export function reportObservabilityError(
  error: unknown,
  extra?: Record<string, unknown>,
): string {
  const message = error instanceof Error ? error.message : String(error);
  logger.error('Captured application error: {error}', {
    error: message,
    ...extra,
  });

  return Sentry.captureException(error, extra ? { extra } : undefined);
}
