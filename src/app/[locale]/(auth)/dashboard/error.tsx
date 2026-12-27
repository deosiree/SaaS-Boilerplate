'use client';

import * as Sentry from '@sentry/nextjs';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';

/**
 * 控制台路由组错误边界：自动将客户端/渲染异常上报 Sentry，并提供局部恢复入口。
 */
export default function DashboardError(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('DashboardError');

  useEffect(() => {
    Sentry.captureException(props.error);
  }, [props.error]);

  return (
    <div className="rounded-lg border border-border bg-card p-8 text-center">
      <h2 className="text-lg font-semibold">{t('title')}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{t('description')}</p>
      <div className="mt-4">
        <Button type="button" size="sm" onClick={props.reset}>
          {t('retry')}
        </Button>
      </div>
    </div>
  );
}
