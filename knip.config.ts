import type { KnipConfig } from 'knip';

const config: KnipConfig = {
  // 排除检查的基础设施与按框架约定自动加载的文件
  ignore: [
    'checkly.config.ts',
    'src/components/ui/*',
    'src/libs/DB.ts',
    'src/libs/I18n.ts',
    'src/libs/Logger.ts',
    'src/types/Auth.ts',
    'src/utils/DBConnection.ts',
  ],
  // 忽略检查的依赖（传递依赖、插件内置依赖或按脚本约定的工具）
  ignoreDependencies: [
    '@clerk/shared',
    '@logtape/logtape',
    '@swc/helpers', // 避免 CI 中 npm ci 与 lockfile 同步报错
    'conventional-changelog-conventionalcommits',
    'lefthook',
  ],
  // 指定 Playwright 测试文件后缀
  playwright: {
    entry: ['tests/**/*.@(integ|e2e).ts'],
  },
  // 忽略的二进制/脚本参数名
  ignoreBinaries: [
    'production', // dotenv-cli 参数误报
  ],
  compilers: {
    css: (text: string) => [...text.matchAll(/(?<=@)import[^;]+/g)].join('\n'),
  },
  // 兼容本地 pnpm 与 CI npm ci 下不同版本 knip 的提示差异
  treatConfigHintsAsErrors: false,
};

export default config;
