import type { LocalizationResource } from '@clerk/shared/types';
import type { LocalePrefixMode } from 'next-intl/routing';
import type { AppLocale } from '@/types/I18n';
import { enUS, frFR, zhCN } from '@clerk/localizations';

/** next-intl 路由的多语言前缀策略（默认语言不带前缀） */
const localePrefix: LocalePrefixMode = 'as-needed';
const locales = [
  {
    id: 'zh',
    name: '简体中文',
  },
  {
    id: 'en',
    name: 'English',
  },
  {
    id: 'fr',
    name: 'Français',
  },
] satisfies AppLocale[];

// FIXME: 请根据你的实际产品修改以下基础配置
/** 应用全局集中配置 */
export const AppConfig = {
  name: 'SaaS Template',
  i18n: {
    locales,
    defaultLocale: 'zh',
    localePrefix,
  },
  email: {
    support: 'contact@nextjs-boilerplate.com',
  },
} as const;

/** 各语言对应的 Clerk 本地化资源映射 */
const supportedLocales: Record<string, LocalizationResource> = {
  zh: zhCN,
  en: enUS,
  fr: frFR,
};

/** Clerk 多语言配置（默认简体中文） */
export const ClerkLocalizations = {
  defaultLocale: zhCN,
  supportedLocales,
};

export const AllLocales = AppConfig.i18n.locales.map(locale => locale.id);
