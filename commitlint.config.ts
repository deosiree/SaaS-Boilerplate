import type { UserConfig } from '@commitlint/types';

const CHINESE_CHAR_REGEX = /[\u4E00-\u9FA5]/;

const Configuration: UserConfig = {
  extends: ['@commitlint/config-conventional'],
  // 忽略自动依赖升级等机器人提交
  ignores: [message => message.startsWith('chore: bump') || message.startsWith('Updating')],
  plugins: [
    {
      rules: {
        'subject-must-contain-chinese': ({ subject }) => {
          if (!subject) {
            return [false, '提交信息必须包含描述内容（subject），例如：feat(audit): 新增审计日志模块'];
          }

          return [
            CHINESE_CHAR_REGEX.test(subject),
            '提交信息的描述部分（subject）必须包含中文字符，例如：feat: 新增功能说明',
          ];
        },
      },
    },
  ],
  rules: {
    'header-max-length': [2, 'always', 100],
    'subject-case': [0],
    'subject-must-contain-chinese': [2, 'always'],
  },
};

export default Configuration;
