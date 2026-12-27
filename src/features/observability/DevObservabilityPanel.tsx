'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';

/**
 * 仅限开发环境展示的可观测性调试面板。
 * 提供一键触发前端渲染报错与后端接口报错，用于闭环验证 Sentry 与 LogTape 上下文上报。
 */
export const DevObservabilityPanel = () => {
  const t = useTranslations('Observability');
  const [shouldCrash, setShouldCrash] = useState(false);
  const [serverStatus, setServerStatus] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  if (shouldCrash) {
    throw new Error('Observability Dev Test: 模拟前端渲染白屏异常（Sentry Client）');
  }

  const triggerServerError = async () => {
    setIsSending(true);
    setServerStatus(null);

    try {
      const res = await fetch('/api/observability/test-error', {
        method: 'POST',
      });
      const data = (await res.json()) as { eventId?: string; message?: string };
      setServerStatus(
        t('server_error_triggered', {
          status: res.status,
          eventId: data.eventId || 'spotlight-only',
        }),
      );
    } catch (error) {
      setServerStatus(error instanceof Error ? error.message : String(error));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="
      mt-8 rounded-lg border border-dashed border-border bg-card p-4
    "
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold">{t('dev_panel_title')}</div>
          <div className="text-xs text-muted-foreground">{t('dev_panel_description')}</div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => setShouldCrash(true)}
          >
            {t('trigger_client_error')}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isSending}
            onClick={triggerServerError}
          >
            {isSending ? t('triggering') : t('trigger_server_error')}
          </Button>
        </div>
      </div>

      {serverStatus && (
        <div className="
          mt-3 rounded-md bg-muted px-3 py-2 font-mono text-xs
          text-muted-foreground
        "
        >
          {serverStatus}
        </div>
      )}
    </div>
  );
};
