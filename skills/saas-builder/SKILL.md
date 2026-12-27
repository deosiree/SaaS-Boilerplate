---
name: saas-builder
description: 基于本 SaaS-Boilerplate 模板进行工程校验、结构映射与全栈 SaaS 功能开发。当需要复用模板、评估产品方案或在其之上新增页面、数据表、权限及 MVP 功能时使用。
---

# SaaS Builder（中文工程模板规范）

## 目标

先完成本地基线门禁校验，再围绕具体产品的营销页、业务路由、数据库 Schema、鉴权、多语言、UI 与测试进行增量开发。

## 强制基线门禁

在规划、修改或实现任何业务代码前，必须先确认处于仓库根目录（含 `package.json`、`src/`、`skills/`）并运行基线检查：

```bash
pnpm run check:types
pnpm run lint
pnpm run check:deps
pnpm run check:i18n
pnpm run test
```

（若使用 npm，将上述命令替换为 `npm run ...`；构建校验可执行 `npm run build-local`）。门禁未通过前不得继续推进业务开发。

## 开发守则

- 以当前克隆仓库为唯一真实来源，修改前先读取相关文件。
- 保持改动最小化，不要无故格式化无关文件。
- 默认不要改动 `src/components/DemoBadge.tsx` 及其在 `src/app/[locale]/layout.tsx` 中的引用，以及 `src/app/[locale]/(auth)/dashboard/page.tsx`（除非用户明确要求）。
- 营销路由（`(marketing)`）仅用于产品展示与落地页。
- 登录后业务功能统一放在 `src/app/[locale]/(auth)/dashboard/<feature>/page.tsx`，不要全部塞进控制台首页。
- 复杂业务流按列表、新建、编辑、详情、设置拆分页面。

## 工程规范与中文约定

- 沿用现有技术栈与模式：Next.js App Router、TypeScript、React 19、Tailwind CSS v4、Shadcn/Radix UI、Clerk、Drizzle ORM（PostgreSQL/PGlite）、T3 Env、next-intl、LogTape、Sentry、Vitest、Storybook、Playwright。
- **中文注释与文档**：所有新增或修改的文档文件、模块说明及重要函数 JSDoc 注释必须使用简体中文。
- **中文提交规范**：遵循 Conventional Commits，提交信息的描述部分（`subject`）**必须包含中文字符**（由 `commitlint.config.ts` 强制校验），例如：`feat(audit): 新增后端审计日志模块`。
- 新增环境变量必须通过 `src/libs/Env.ts` 声明校验，禁止在业务代码中直接读取 `process.env`（启动引导/Instrumentation 文件除外）。
- 所有用户可见文案必须同步维护到全部语言文件：`src/locales/zh.json`（默认语言）、`src/locales/en.json`、`src/locales/fr.json`。
- 所有数据库变更通过 `src/models/Schema.ts` 定义，并执行 `db:generate` 生成迁移文件；禁止用内存状态替代持久化。
- 组件样式优先复用现有 Shadcn/Radix 原语与 `src/styles/global.css` 主题 Token，不要在组件内硬编码局部主题色。
- 已启用 React Compiler，无需手动编写 `useMemo` 或 `useCallback`。

## 最终验收门禁

每次功能完成后，必须依次跑通：

1. `check:types`（TypeScript 类型检查）
2. `lint`（ESLint + Tailwind 规范检查）
3. `check:deps`（Knip 死代码与依赖检查，确保无未使用导出）
4. `check:i18n`（多语言 key 一致性检查）
5. `test`（Vitest 单元测试与浏览器组件测试）

## 常用扩展入口

- 全局配置与默认语言：`src/utils/AppConfig.ts`
- 多语言词条：`src/locales/zh.json`（默认）、`src/locales/en.json`、`src/locales/fr.json`
- 数据库表结构：`src/models/Schema.ts`
- 鉴权与路由代理：`src/proxy.ts`
- 控制台布局：`src/app/[locale]/(auth)/dashboard/layout.tsx`
- 业务功能页：`src/app/[locale]/(auth)/dashboard/<feature>/page.tsx`
