import * as Sentry from '@sentry/nextjs';

/** 服务端与 Edge 运行时共用的 Sentry 初始化配置 */
const sentryOptions: Sentry.NodeOptions | Sentry.EdgeOptions = {
  // Sentry DSN（不配置时在开发态仅走 Spotlight 本地调试面板）
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // 开发环境自动启用 Spotlight 本地实时错误查看
  spotlight: process.env.NODE_ENV === 'development',

  integrations: [
    Sentry.consoleLoggingIntegration(),
  ],

  // 附带请求头与用户 IP 等上下文信息
  sendDefaultPii: true,

  // 性能追踪采样率（生产环境可根据流量下调或改用 tracesSampler）
  tracesSampleRate: 1,

  // 启用 Sentry Logs 上报
  enableLogs: true,

  // 调试 Sentry 接入问题时可临时改为 true
  debug: false,
};

/** Next.js Instrumentation 启动钩子：按运行时环境初始化 Sentry */
export function register() {
  if (!process.env.NEXT_PUBLIC_SENTRY_DISABLED) {
    if (process.env.NEXT_RUNTIME === 'nodejs') {
      // Node.js 运行时初始化
      Sentry.init(sentryOptions);
    }

    if (process.env.NEXT_RUNTIME === 'edge') {
      // Edge 运行时初始化
      Sentry.init(sentryOptions);
    }
  }
}

export const onRequestError = Sentry.captureRequestError;
