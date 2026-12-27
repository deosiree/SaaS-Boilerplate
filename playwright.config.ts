import type { ChromaticConfig } from '@chromatic-com/playwright';
import { defineConfig, devices } from '@playwright/test';

// 默认使用 3008 端口跑 E2E 测试，避免与本地 `npm run dev` 默认的 3000 端口冲突
const PORT = process.env.PORT ?? '3008';

// 拼接 Playwright 测试服务访问地址
const baseURL = `http://localhost:${PORT}`;

/**
 * Playwright 端到端测试配置：https://playwright.dev/docs/test-configuration
 */
export default defineConfig<ChromaticConfig>({
  testDir: './tests',
  // 匹配 *.integ.* 或 *.e2e.* 测试文件
  testMatch: '*.@(integ|e2e).?(c|m)[jt]s?(x)',
  // 单个用例超时时间（本地配合 PGlite 建库略慢，设为 30 秒）
  timeout: 30 * 1000,
  // CI 环境下禁止遗留 test.only
  forbidOnly: !!process.env.CI,
  // 测试报告格式
  reporter: process.env.CI ? 'github' : 'list',

  expect: {
    // 异步断言默认超时 15 秒
    timeout: 15 * 1000,
  },

  // 测试前自动拉起本地数据库与 Next.js 服务
  webServer: {
    command: process.env.CI
      ? 'pglite-server -m 100 --run="node ./node_modules/dotenv-cli/cli.js -c -- run-s db:migrate start"'
      : 'pglite-server -m 100 --run="node ./node_modules/dotenv-cli/cli.js -c -- run-s db:migrate dev:next"',
    url: baseURL,
    timeout: 60 * 1000,
    reuseExistingServer: !process.env.CI,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 2 * 1000 },
    env: {
      BROWSER_TO_TERMINAL_DISABLED: 'true',
      NEXT_PUBLIC_SENTRY_DISABLED: 'true',
      NEXT_PUBLIC_APP_URL: baseURL,
      PORT,
    },
  },

  use: {
    // 设置基础 URL 以支持相对路径跳转
    baseURL,

    // 失败重试时收集 Trace
    trace: process.env.CI ? 'on' : 'retain-on-failure',

    // CI 失败重试时录制视频
    video: process.env.CI ? 'retain-on-failure' : undefined,

    // 使用 Chromatic 时关闭自动截图
    disableAutoSnapshot: true,
  },

  projects: [
    // setup / teardown 用于全量 E2E 前后的账号与多租户测试环境准备和清理
    { name: 'setup', testMatch: /.*\.setup\.ts/, teardown: 'teardown' },
    { name: 'teardown', testMatch: /.*\.teardown\.ts/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup'],
    },
    ...(process.env.CI
      ? [
          {
            name: 'firefox',
            use: { ...devices['Desktop Firefox'] },
            dependencies: ['setup'],
          },
        ]
      : []),
  ],
});
