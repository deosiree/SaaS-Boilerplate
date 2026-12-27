import type { AsyncSink } from '@logtape/logtape';
import { AsyncLocalStorage } from 'node:async_hooks';
import { configure, fromAsyncSink, getConsoleSink, getJsonLinesFormatter, getLogger, withContext } from '@logtape/logtape';
import { Env } from './Env';

/** 统一结构化日志上下文（强制约定租户与操作人标识字段） */
export type LogContext = {
  org_id?: string;
  user_id?: string;
  [key: string]: unknown;
};

/** Better Stack 异步日志上报 Sink（仅在配置了 Token 与 Host 时启用） */
const betterStackSink: AsyncSink = async (record) => {
  await fetch(`https://${Env.NEXT_PUBLIC_BETTER_STACK_INGESTING_HOST}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${Env.NEXT_PUBLIC_BETTER_STACK_SOURCE_TOKEN}`,
    },
    body: JSON.stringify(record),
  });
};

const canForwardToBetterStack = Boolean(Env.NEXT_PUBLIC_BETTER_STACK_SOURCE_TOKEN) && Boolean(Env.NEXT_PUBLIC_BETTER_STACK_INGESTING_HOST);

const logContextStorage = new AsyncLocalStorage<Record<string, unknown>>();

await configure({
  reset: true,
  contextLocalStorage: logContextStorage,
  sinks: {
    console: getConsoleSink({ formatter: getJsonLinesFormatter() }),
    betterStack: fromAsyncSink(betterStackSink),
  },
  loggers: [
    { category: ['logtape', 'meta'], sinks: ['console'], lowestLevel: 'warning' },
    {
      category: ['app'],
      sinks: canForwardToBetterStack ? ['console', 'betterStack'] : ['console'],
      lowestLevel: Env.NEXT_PUBLIC_LOGGING_LEVEL,
    },
  ],
});

/** 应用默认结构化日志实例（若处于 withLogContext 作用域内，会自动附带 org_id 与 user_id） */
export const logger = getLogger(['app']);

/**
 * 在异步执行链路中注入日志上下文（如 org_id、user_id），作用域内所有 logger 调用自动携带这些字段。
 */
export function withLogContext<T>(context: LogContext, callback: () => T): T {
  return withContext(context, callback);
}
