import { NextResponse } from 'next/server';
import { Env } from '@/libs/Env';
import { logger } from '@/libs/Logger';
import { reportObservabilityError, runWithAuthObservability } from '@/libs/observability';

/**
 * 仅限开发环境使用的后端可观测性测试接口：
 * 1. 验证 LogTape 结构化日志自动携带 org_id 与 user_id；
 * 2. 验证服务端异常准确上报至 Sentry / Spotlight。
 */
export async function POST() {
  if (Env.NODE_ENV !== 'development') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  return runWithAuthObservability(async () => {
    logger.info('Observability dev test: 后端结构化日志上下文验证');

    try {
      throw new Error('Observability Dev Test: 模拟后端接口异常（Sentry Server）');
    } catch (error) {
      const eventId = reportObservabilityError(error, {
        endpoint: '/api/observability/test-error',
      });

      return NextResponse.json(
        {
          ok: false,
          message: error instanceof Error ? error.message : 'Test error triggered',
          eventId,
        },
        { status: 500 },
      );
    }
  });
}
