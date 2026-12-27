import { defineConfig } from 'checkly';
import { EmailAlertChannel, Frequency } from 'checkly/constructs';

// 默认告警通知开关：失败、恢复、性能降级均发送通知
const sendDefaults = {
  sendFailure: true,
  sendRecovery: true,
  sendDegraded: true,
};

// 邮件告警渠道配置
const emailChannel = new EmailAlertChannel('email-channel-1', {
  address: process.env.CHECKLY_EMAIL_ADDRESS ?? '',
  ...sendDefaults,
});

/** Checkly 线上拨测与合成监控配置 */
export const config = defineConfig({
  projectName: process.env.CHECKLY_PROJECT_NAME ?? '',
  logicalId: process.env.CHECKLY_LOGICAL_ID ?? '',
  repoUrl: 'https://github.com/ixartz/Next-js-Boilerplate',
  checks: {
    locations: ['us-east-1', 'eu-central-1'],
    tags: ['website'],
    runtimeId: '2024.02',
    browserChecks: {
      frequency: Frequency.EVERY_24H,
      testMatch: '**/tests/e2e/**/*.check.e2e.ts',
      alertChannels: [emailChannel],
    },
    playwrightConfig: {
      use: {
        baseURL: process.env.ENVIRONMENT_URL ?? process.env.NEXT_PUBLIC_APP_URL,
        extraHTTPHeaders: {
          'x-vercel-protection-bypass': process.env.VERCEL_BYPASS_TOKEN,
        },
      },
    },
  },
  cli: {
    runLocation: 'us-east-1',
    reporters: ['list'],
  },
});

export default config;
