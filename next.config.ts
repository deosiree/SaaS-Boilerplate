import type { NextConfig } from 'next';
import withBundleAnalyzer from '@next/bundle-analyzer';
import { withSentryConfig } from '@sentry/nextjs';
import createNextIntlPlugin from 'next-intl/plugin';
import './src/libs/Env';

// Next.js 基础配置
const baseConfig: NextConfig = {
  devIndicators: {
    position: 'bottom-right',
  },
  poweredByHeader: false,
  reactStrictMode: true,
  reactCompiler: process.env.NODE_ENV === 'production', // 仅在生产构建启用 React Compiler，保持开发态编译速度
  logging: {
    browserToTerminal: process.env.BROWSER_TO_TERMINAL_DISABLED !== 'true',
  },
  outputFileTracingIncludes: {
    '/': ['./migrations/**/*'],
  },
};

// 挂载 next-intl 多语言插件
let configWithPlugins = createNextIntlPlugin('./src/libs/I18n.ts')(baseConfig);

// 按需启用打包体积分析（ANALYZE=true）
if (process.env.ANALYZE === 'true') {
  configWithPlugins = withBundleAnalyzer()(configWithPlugins);
}

// 按需启用 Sentry 错误监控与 Source Map 上传
if (!process.env.NEXT_PUBLIC_SENTRY_DISABLED) {
  configWithPlugins = withSentryConfig(configWithPlugins, {
    // Sentry 组织与项目标识（通过环境变量注入）
    org: process.env.SENTRY_ORGANIZATION,
    project: process.env.SENTRY_PROJECT,

    // 仅在 CI 环境打印 Source Map 上传日志
    silent: !process.env.CI,

    // 上传更完整的客户端 Source Map 以还原可读堆栈（会略微增加构建耗时）
    widenClientFileUpload: true,

    // 通过 Next.js 内部转发代理上报浏览器异常，避免被广告拦截器屏蔽（注意不要被中间件拦截）
    tunnelRoute: '/monitoring',

    webpack: {
      reactComponentAnnotation: {
        enabled: true,
      },

      // Tree-shaking 移除 Sentry 调试日志以减小产物体积
      treeshake: {
        removeDebugLogging: true,
      },
    },

    // 关闭 Sentry CLI 遥测上报
    telemetry: false,
  });
}

const nextConfig = configWithPlugins;
export default nextConfig;
