'use client';

import { useAuth } from '@clerk/nextjs';
import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';

/**
 * 将当前登录用户与活跃组织 ID 同步到浏览器端 Sentry 上下文，
 * 确保前端异常同样携带准确的 user_id 与 org_id。
 */
export const SentryUserSync = () => {
  const { userId, orgId } = useAuth();

  useEffect(() => {
    Sentry.setUser(userId ? { id: userId } : null);
    Sentry.setTag('org_id', orgId ?? 'none');
  }, [userId, orgId]);

  return null;
};
