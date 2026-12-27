import type { Metadata } from 'next';
import type { AuditActorType } from '@/models/Schema';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { TitleBar } from '@/features/dashboard/TitleBar';
import { listOrgAuditLogs } from '@/libs/audit';
import { Env } from '@/libs/Env';
import { Link } from '@/libs/I18nNavigation';
import { createSampleAuditLogAction } from './actions';

type AuditLogsPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const VALID_ACTOR_TYPES = new Set<AuditActorType>(['user', 'ai', 'system']);

function getSingleParam(value: string | string[] | undefined): string | undefined {
  if (typeof value === 'string') {
    return value;
  }

  return Array.isArray(value) ? value[0] : undefined;
}

function getActorBadgeVariant(actorType: AuditActorType) {
  switch (actorType) {
    case 'ai': {
      return 'default' as const;
    }
    case 'system': {
      return 'secondary' as const;
    }
    case 'user': {
      return 'outline' as const;
    }
  }
}

function buildPageHref(params: {
  action?: string;
  actorType?: string;
  from?: string;
  to?: string;
  page: number;
}): string {
  const search = new URLSearchParams();

  if (params.action) {
    search.set('action', params.action);
  }
  if (params.actorType) {
    search.set('actorType', params.actorType);
  }
  if (params.from) {
    search.set('from', params.from);
  }
  if (params.to) {
    search.set('to', params.to);
  }
  if (params.page > 1) {
    search.set('page', String(params.page));
  }

  const query = search.toString();
  return query ? `/dashboard/audit-logs?${query}` : '/dashboard/audit-logs';
}

/** 生成审计日志页元数据 */
export async function generateMetadata(props: AuditLogsPageProps): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({
    locale,
    namespace: 'AuditLogsPage',
  });

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

/**
 * 组织级只读审计日志列表页。
 * 同组织成员均可只读查看，数据严格按服务端 Clerk orgId 隔离。
 */
export default async function AuditLogsPage(props: AuditLogsPageProps) {
  const [{ locale }, resolvedSearchParams] = await Promise.all([
    props.params,
    props.searchParams,
  ]);

  setRequestLocale(locale);

  const t = await getTranslations({
    locale,
    namespace: 'AuditLogsPage',
  });

  const actorLabelMap: Record<AuditActorType, string> = {
    user: t('actor_user'),
    ai: t('actor_ai'),
    system: t('actor_system'),
  };

  const rawAction = getSingleParam(resolvedSearchParams.action)?.trim() ?? '';
  const rawActorType = getSingleParam(resolvedSearchParams.actorType);
  const rawFrom = getSingleParam(resolvedSearchParams.from) ?? '';
  const rawTo = getSingleParam(resolvedSearchParams.to) ?? '';
  const rawPage = Number.parseInt(getSingleParam(resolvedSearchParams.page) ?? '1', 10);

  const actorType = rawActorType && VALID_ACTOR_TYPES.has(rawActorType as AuditActorType)
    ? (rawActorType as AuditActorType)
    : undefined;
  const currentPage = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const result = await listOrgAuditLogs({
    action: rawAction || undefined,
    actorType,
    from: rawFrom || undefined,
    to: rawTo || undefined,
    page: currentPage,
    pageSize: 20,
  });

  const isDev = Env.NODE_ENV === 'development';

  return (
    <>
      <TitleBar
        title={t('title_bar')}
        description={t('title_bar_description')}
      />

      {isDev && (
        <div className="
          mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg
          border border-border bg-card p-4
        "
        >
          <div className="text-sm text-muted-foreground">
            {t('dev_banner_hint')}
          </div>
          <form action={createSampleAuditLogAction}>
            <Button type="submit" variant="secondary" size="sm">
              {t('dev_create_sample')}
            </Button>
          </form>
        </div>
      )}

      <form
        method="GET"
        className="
          mb-6 grid grid-cols-1 gap-3 rounded-lg border border-border bg-card
          p-4
          md:grid-cols-5
        "
      >
        <div className="flex flex-col gap-1">
          <label
            htmlFor="audit-action"
            className="text-xs font-medium text-muted-foreground"
          >
            {t('filter_action')}
          </label>
          <input
            id="audit-action"
            name="action"
            type="text"
            defaultValue={rawAction}
            placeholder={t('filter_action_placeholder')}
            className="
              h-9 rounded-md border border-input bg-background px-3 text-sm
            "
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="audit-actor-type"
            className="text-xs font-medium text-muted-foreground"
          >
            {t('filter_actor_type')}
          </label>
          <select
            id="audit-actor-type"
            name="actorType"
            defaultValue={actorType ?? ''}
            className="
              h-9 rounded-md border border-input bg-background px-3 text-sm
            "
          >
            <option value="">{t('actor_all')}</option>
            <option value="user">{t('actor_user')}</option>
            <option value="ai">{t('actor_ai')}</option>
            <option value="system">{t('actor_system')}</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="audit-from"
            className="text-xs font-medium text-muted-foreground"
          >
            {t('filter_from')}
          </label>
          <input
            id="audit-from"
            name="from"
            type="date"
            defaultValue={rawFrom}
            className="
              h-9 rounded-md border border-input bg-background px-3 text-sm
            "
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="audit-to"
            className="text-xs font-medium text-muted-foreground"
          >
            {t('filter_to')}
          </label>
          <input
            id="audit-to"
            name="to"
            type="date"
            defaultValue={rawTo}
            className="
              h-9 rounded-md border border-input bg-background px-3 text-sm
            "
          />
        </div>

        <div className="flex items-end gap-2">
          <Button type="submit" size="sm">
            {t('filter_submit')}
          </Button>
          <Link
            href="/dashboard/audit-logs"
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            {t('filter_reset')}
          </Link>
        </div>
      </form>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        {result.items.length === 0
          ? (
              <div className="p-10 text-center text-sm text-muted-foreground">
                {t('empty_state')}
              </div>
            )
          : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="
                    border-b border-border bg-muted/50 text-xs
                    text-muted-foreground uppercase
                  "
                  >
                    <tr>
                      <th className="px-4 py-3 font-medium">{t('col_time')}</th>
                      <th className="px-4 py-3 font-medium">{t('col_actor')}</th>
                      <th className="px-4 py-3 font-medium">{t('col_action')}</th>
                      <th className="px-4 py-3 font-medium">{t('col_target')}</th>
                      <th className="px-4 py-3 font-medium">{t('col_diff')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {result.items.map(item => (
                      <tr
                        key={item.id}
                        className="
                          align-top
                          hover:bg-muted/30
                        "
                      >
                        <td className="
                          px-4 py-3 whitespace-nowrap text-muted-foreground
                        "
                        >
                          {item.createdAt.toISOString().replace('T', ' ').slice(0, 19)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-col gap-1">
                            <Badge variant={getActorBadgeVariant(item.actorType)}>
                              {actorLabelMap[item.actorType]}
                            </Badge>
                            <span className="
                              font-mono text-xs text-muted-foreground
                            "
                            >
                              {item.actorId}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs font-medium">
                          {item.action}
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-xs font-medium">{item.targetType}</div>
                          <div className="
                            font-mono text-xs text-muted-foreground
                          "
                          >
                            {item.targetId}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {item.diff
                            ? (
                                <details className="max-w-md">
                                  <summary className="
                                    cursor-pointer text-xs text-primary
                                    hover:underline
                                  "
                                  >
                                    {t('view_diff')}
                                  </summary>
                                  <pre className="
                                    mt-2 max-h-48 overflow-auto rounded-md
                                    bg-muted p-2 font-mono text-xs
                                  "
                                  >
                                    {JSON.stringify(item.diff, null, 2)}
                                  </pre>
                                </details>
                              )
                            : (
                                <span className="text-xs text-muted-foreground">
                                  {t('no_diff')}
                                </span>
                              )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
      </div>

      <div className="
        mt-4 flex items-center justify-between text-sm text-muted-foreground
      "
      >
        <div>
          {t('pagination_summary', { total: result.total, page: result.page, totalPages: result.totalPages })}
        </div>
        <div className="flex items-center gap-2">
          {result.page > 1 && (
            <Link
              href={buildPageHref({
                action: rawAction || undefined,
                actorType,
                from: rawFrom || undefined,
                to: rawTo || undefined,
                page: result.page - 1,
              })}
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              {t('prev_page')}
            </Link>
          )}
          {result.page < result.totalPages && (
            <Link
              href={buildPageHref({
                action: rawAction || undefined,
                actorType,
                from: rawFrom || undefined,
                to: rawTo || undefined,
                page: result.page + 1,
              })}
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              {t('next_page')}
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
