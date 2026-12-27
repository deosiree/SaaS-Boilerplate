// 浏览器端 Sentry 初始化配置，页面在客户端加载时生效。
// 参考文档：https://docs.sentry.io/platforms/javascript/guides/nextjs/
import * as Sentry from '@sentry/nextjs';

if (!process.env.NEXT_PUBLIC_SENTRY_DISABLED) {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

    // 集成会话回放、控制台日志采集、性能追踪与开发态 Spotlight
    integrations: [
      Sentry.replayIntegration({
        maskAllText: false,
        maskAllInputs: false,
        blockAllMedia: false,
      }),
      Sentry.consoleLoggingIntegration(),
      Sentry.browserTracingIntegration(),

      ...(process.env.NODE_ENV === 'development'
        ? [Sentry.spotlightBrowserIntegration()]
        : []),
    ],

    // 附带用户基础身份上下文
    sendDefaultPii: true,

    // 性能追踪采样率（生产环境可按需下调）
    tracesSampleRate: 1,

    // 普通会话回放采样率（默认 10%）
    replaysSessionSampleRate: 0.1,

    // 发生报错时的会话回放采样率（100% 保留现场）
    replaysOnErrorSampleRate: 1.0,

    // 启用浏览器日志上报
    enableLogs: true,

    // 调试 Sentry 接入时可临时开启
    debug: false,
  });
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
