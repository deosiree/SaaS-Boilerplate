import antfu from '@antfu/eslint-config';
import eslintPluginBetterTailwindcss from 'eslint-plugin-better-tailwindcss';
import playwright from 'eslint-plugin-playwright';
import storybook from 'eslint-plugin-storybook';

export default antfu(
  {
    react: true,
    nextjs: true,
    typescript: true,

    // 基础配置偏好
    lessOpinionated: true,
    isInEditor: false,

    // 代码风格（强制分号）
    stylistic: {
      semi: true,
    },

    // 样式文件格式化（CSS / LESS / SCSS 默认使用 Prettier）
    formatters: {
      css: true,
    },

    // 忽略检查的路径
    ignores: [
      '.alchemy/**/*',
      'migrations/**/*',
      'pnpm-workspace.yaml',

      // 显式允许检查 .claude 目录
      '!.claude/',
    ],
  },
  // --- Tailwind CSS 规范校验 ---
  eslintPluginBetterTailwindcss.configs.recommended,
  {
    settings: {
      'better-tailwindcss': {
        // Tailwind CSS v4 入口样式文件路径
        entryPoint: 'src/styles/global.css',
      },
    },
  },
  // --- E2E 测试规范 ---
  {
    files: [
      '**/*.integ.ts',
      '**/*.e2e.ts',
    ],
    ...playwright.configs['flat/recommended'],
  },
  // --- Storybook 规范 ---
  ...storybook.configs['flat/recommended'],
  // --- 自定义规则覆盖 ---
  {
    rules: {
      'antfu/no-top-level-await': 'off', // 允许顶层 await
      'style/brace-style': ['error', '1tbs'], // 统一使用 1tbs 大括号风格
      'ts/consistent-type-definitions': ['error', 'type'], // 统一使用 type 而非 interface
      'react/purity': 'off', // 必要时允许非纯渲染逻辑
      'react/prefer-destructuring-assignment': 'off', // 不强制解构 props
      'react/exhaustive-deps': 'off', // 关闭 useEffect 依赖项强校验
      'node/prefer-global/process': 'off', // 允许使用 process.env
      'test/padding-around-all': 'error', // 测试用例块之间强制空行
      'test/prefer-lowercase-title': 'off', // 允许测试标题使用大写字母
      'jsdoc/require-jsdoc': 'off', // JSDoc 注释不强制要求
      'jsdoc/require-returns': 'off', // 不强制要求写 @returns
    },
  },
);
