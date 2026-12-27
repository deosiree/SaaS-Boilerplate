'use server';

import { revalidatePath } from 'next/cache';
import { recordAuditLog } from '@/libs/audit';
import { Env } from '@/libs/Env';

/**
 * 仅限开发环境使用的测试写入 Action，便于开箱验证审计日志落库与脱敏展示。
 */
export async function createSampleAuditLogAction() {
  if (Env.NODE_ENV !== 'development') {
    throw new Error('仅限开发环境调用示例审计日志写入');
  }

  await recordAuditLog({
    actorType: 'user',
    action: 'settings.updated',
    targetType: 'organization_settings',
    targetId: `sample_${Date.now()}`,
    diff: {
      before: {
        plan: 'free',
        webhookSecret: 'whsec_old_123456',
      },
      after: {
        plan: 'pro',
        webhookSecret: 'whsec_new_987654',
      },
    },
  });

  revalidatePath('/[locale]/dashboard/audit-logs', 'page');
}
