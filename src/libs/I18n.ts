import { hasLocale } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';
import { routing } from './I18nRouting';

// 本项目默认通过 next-intl 管理多语言，并支持与 Crowdin 同步翻译文件。
// 若未接入 Crowdin，直接维护 src/locales/*.json 即可。

/**
 * next-intl 请求级多语言加载配置。
 * 根据路由参数 `[locale]` 解析当前语言，若不在支持列表中则回退到默认语言。
 */
export default getRequestConfig(async ({ requestLocale }) => {
  // 通常对应 App Router 的 `[locale]` 动态路由段
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;

  return {
    locale,
    messages: (await import(`../locales/${locale}.json`)).default,
  };
});
