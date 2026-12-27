import type { ClassValue } from 'clsx';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Env } from '@/libs/Env';
import { routing } from '@/libs/I18nRouting';

/** 合并 Tailwind CSS 类名并自动处理冲突 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * 解析应用的公开基础 URL。
 * @returns 已配置的公开站点 URL，未配置时回退到本地开发地址。
 */
export const getBaseUrl = () => {
  if (Env.NEXT_PUBLIC_APP_URL) {
    return Env.NEXT_PUBLIC_APP_URL;
  }

  return 'http://localhost:3000';
};

/**
 * 根据当前语言构造带前缀的本地化路径（默认语言不加前缀）。
 * @param url 以斜杠开头的应用相对路径。
 * @param locale 当前语言标识。
 * @returns 本地化后的路径；当 locale 为默认语言时原样返回。
 */
export const getI18nPath = (url: string, locale: string) => {
  if (locale === routing.defaultLocale) {
    return url;
  }

  return `/${locale}${url}`;
};
