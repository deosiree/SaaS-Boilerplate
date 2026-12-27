# 开源企业级 SaaS Boilerplate（中文定制基线版）

<p align="center">
  <a href="https://react-saas.com"><img height="300" src="public/assets/images/nextjs-starter-banner.png?raw=true" alt="Next.js SaaS Template"></a>
</p>

🚀 本仓库基于 [ixartz/SaaS-Boilerplate](https://github.com/ixartz/SaaS-Boilerplate) 派生并完成中文工程化定制，内置 **Next.js 16 (App Router)**、**React 19**、**TypeScript**、**Tailwind CSS v4**、**Shadcn UI**、**Clerk 多租户鉴权**、**Drizzle ORM (PostgreSQL / PGlite)**、**next-intl（默认简体中文）**、**LogTape + Sentry** 以及完整的自动化质量门禁（ESLint、Knip、Commitlint、Vitest、Playwright）。

> 本模板的核心目标是在 AI 辅助开发场景下提供**极严苛的自动化质检门禁**，避免代码漂移并沉淀可裁剪的企业级基础设施模块。

---

## 核心技术栈与特性

- ⚡ **Next.js 16 App Router + React 19**（启用 React Compiler）
- 🔥 **严格 TypeScript 门禁**（`strict`、`noUncheckedIndexedAccess`、`noImplicitReturns` 等全开）
- 💎 **Tailwind CSS v4 + Shadcn UI / Radix UI**
- 🔒 **Clerk 认证与多租户组织体系**：支持组织创建/切换、成员邀请、角色权限、MFA、Passkeys 及用户模拟
- 📦 **Drizzle ORM + PostgreSQL**：本地开箱使用 **PGlite**（免 Docker 零配置），生产环境无缝对接 **Neon** 或标准 PostgreSQL
- 🌐 **多语言国际化（next-intl）**：已内置 `zh`（**默认简体中文**）、`en`、`fr`，支持 `check:i18n` 自动校验词条完整性
- ♻️ **T3 Env + Zod**：所有环境变量经过严格类型与启动期校验
- 📏 **全链路质量门禁**：ESLint（Antfu + Better Tailwind CSS）、Knip（死代码与依赖检查）、Lefthook Git Hooks、Commitlint（**强制中文提交描述**）
- 🦺 **测试体系**：Vitest（Node 单元测试 + Playwright Browser Mode 组件测试）、Playwright E2E、Storybook
- 🚨 **可观测性**：Sentry v10 错误监控 + 开发态 Spotlight + LogTape 结构化日志（支持 Better Stack）

---

## 环境要求

- **Node.js 24+**（已测试 `v26.x`）
- **npm**（CI 默认使用 `npm ci`）或 **pnpm**

---

## 快速开始

### 1. 安装依赖

```shell
npm install
# 或 pnpm install
```

### 2. 配置环境变量（Clerk 密钥获取指南）

> 💡 仅查看公开营销首页可先跳过此步（`.env` 自带示例公钥）；如需测试登录、注册及 `/dashboard` 控制台，必须完成以下配置。

1. **注册并创建 Clerk 应用**
   - 打开 [Clerk Dashboard](https://dashboard.clerk.com/) 注册并登录（若遇到 `Sign-ups from this network aren't allowed`，请在注册那一步临时关闭 VPN/代理，走本地直连或手机热点即可）；
   - 登录后点击 **Create application**，填写应用名称并勾选所需登录方式（如 Email、Google、GitHub）。
2. **获取两个核心密钥**
   - 进入新建的应用控制台，在左侧菜单找到 **`Configure`** -> **`API keys`**（部分布局为 `Configure` -> `Developers` -> `API keys`）；
   - 在 **Quick Copy** 区域切换至 **`Next.js`** 标签页：
     - **`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`**：直接复制以 `pk_test_...` 开头的公开密钥；
     - **`CLERK_SECRET_KEY`**：点击 **`Insert a new secret key`**（或显示/生成密钥按钮），复制以 `sk_test_...` 开头的服务端密钥（⚠️ 新生成的 Secret Key 仅完整展示一次，请立即保存）。
3. **开启多租户组织功能（必做）**
   - 在左侧菜单进入 **`Configure`** -> **`Organization settings`**，点击 **`Enable Organizations`**；
   - 成员模式推荐选择 **`Membership required`**（B2B 多租户强制归属组织，配合 `/onboarding/organization-selection` 流程）。
4. **写入 `.env.local`（已被 `.gitignore` 忽略）并重启开发服务**

```shell
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_你的_clerk_publishable_key
CLERK_SECRET_KEY=sk_test_你的_clerk_secret_key

# 可选：Sentry 错误上报（开发态不填会自动走本地 Spotlight）
NEXT_PUBLIC_SENTRY_DSN=
```

### 3. 启动本地开发

```shell
npm run dev
```

该命令会同时启动：
- 本地 PGlite PostgreSQL 服务并自动执行数据库迁移（`db-server:file`）
- Next.js 开发服务器（`http://localhost:3000`）
- Sentry Spotlight 本地错误面板

---

## 工程目录结构

```shell
.
├── README.md                       # 项目说明文档
├── commitlint.config.ts            # Git 提交规范（强制 Conventional Commits + 中文描述）
├── lefthook.yml                    # Git Hook 门禁（pre-commit / commit-msg）
├── knip.config.ts                  # 未使用文件/导出/依赖检测配置
├── drizzle.config.ts               # Drizzle ORM 迁移配置
├── migrations                      # 数据库迁移 SQL 文件
├── skills/saas-builder/SKILL.md    # AI 编程助手工程规范技能文件
├── src
│   ├── app                         # Next.js App Router 路由与页面
│   ├── components                  # 通用 UI 与 Shadcn 基础组件
│   ├── features                    # 业务特性组件
│   ├── libs                        # 基础设施封装（Env、DB、Logger、I18n 等）
│   ├── locales                     # 多语言词条（zh.json / en.json / fr.json）
│   ├── models                      # Drizzle 数据库表 Schema
│   ├── proxy.ts                    # Next.js 16 请求代理（Clerk + next-intl）
│   ├── instrumentation.ts          # Sentry 服务端/Edge 初始化
│   ├── instrumentation-client.ts   # Sentry 浏览器端初始化
│   ├── styles                      # Tailwind 全局样式与主题 Token
│   ├── templates                   # 营销页模板区块
│   ├── types                       # TypeScript 类型定义
│   └── utils                       # 工具函数与全局应用配置（AppConfig.ts）
└── tests
    ├── e2e                         # Playwright E2E 与 Checkly 巡检测试
    └── integration                 # 集成测试
```

---

## 质量门禁与常用命令

每次代码变更及提交前，建议（且 `lefthook` 会自动）执行以下门禁：

```shell
npx next typegen        # 生成 Next.js 路由与资源类型（首次拉取或新增路由后执行）
npm run check:types     # TypeScript 严格类型检查
npm run lint            # ESLint 代码与 Tailwind 规范检查
npm run check:deps      # Knip 检查未使用导出/依赖
npm run check:i18n      # 检查 zh.json / en.json / fr.json 词条同步
npm run test            # 运行 Vitest 单元测试与组件测试
```

### 数据库操作与本地存储原理

#### 为什么本地数据库不在 Docker 里？它在哪里？

本项目本地开发使用 **PGlite（`@electric-sql/pglite` + `@electric-sql/pglite-socket`）**——它是把完整的 PostgreSQL 编译为 WebAssembly 直接跑在 Node.js 进程里，实现**免 Docker 零配置开箱即跑**：

- **数据存放在哪**：持久化保存在项目根目录的 **`local.db`** 中（已被 `.gitignore` 忽略，不会提交到 Git）。
- **如何连接**：执行 `npm run dev`（或 `pnpm dev`）时，`db-server:file` 会在后台拉起监听 `127.0.0.1:5432` 的本地 PostgreSQL Socket 服务，将数据落盘到 `local.db` 并自动执行迁移；业务代码依然通过标准 `pg` 驱动连接 `.env` 里的 `DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/postgres`。
- **上线生产怎么切库**：部署时只需把环境变量 `DATABASE_URL` 换成云端 PostgreSQL（如 Neon、Supabase、RDS）或你自己 Docker 部署的 PostgreSQL 地址，**业务代码一行不用改**。
- **可视化查看表数据**：保持 `pnpm dev` / `npm run dev` 运行着（让 `5432` 端口在线），另开一个终端执行 `pnpm run db:studio`（或 `npm run db:studio`），即可打开 Drizzle Studio 查看所有表与数据。

#### 常用数据库命令

修改 `src/models/Schema.ts` 后，执行：

```shell
npm run db:generate     # 生成 Drizzle 迁移 SQL
npm run db:migrate      # 手动执行迁移（npm run dev 会自动执行）
npm run db:studio       # 打开 Drizzle Studio 可视化查看数据库（需先保持 dev 运行）
```

### 端到端测试（Playwright）

```shell
npx playwright install  # 首次在新环境运行前安装浏览器内核
npm run test:e2e        # 运行 E2E 测试
```

### 生产构建与本地验证

```shell
npm run build-local     # 使用内存版 PGlite 完成完整 Next.js 生产构建校验
npm run build-stats     # 启用 Bundle Analyzer 分析产物体积
```

---

## Git 提交规范（中文强制门禁）

项目通过 `lefthook.yml` + `commitlint.config.ts` 强制校验提交信息：

- **格式**：`<type>(<scope>): <中文描述>`（保留 Conventional Commits 前缀以便自动化生成变更日志）
- **规则**：`subject` 描述部分**必须包含中文字符**，长度建议控制在 100 字符以内。
- **示例**：
  - ✅ `feat(audit): 新增后端审计日志表与只读管理页面`
  - ✅ `docs: 汉化项目文档并配置中文提交规范`
  - ❌ `feat: add audit logs`（将被 Commitlint 拦截）

也可使用交互式提交向导：

```shell
npm run commit
```

---

## 多语言与定制指南

- 在代码中全局搜索 `FIXME:` 可快速定位所有待定制的产品占位项。
- 全局应用名称、支持语言与默认语言配置位于 `src/utils/AppConfig.ts`（当前默认语言为 `zh` 简体中文）。
- 新增界面文案时，请同步更新 `src/locales/zh.json`、`src/locales/en.json` 和 `src/locales/fr.json`，并运行 `npm run check:i18n` 校验。

---

## 可观测性与外部服务对接

- **Sentry 错误监控**：在 `.env.local` 中配置 `NEXT_PUBLIC_SENTRY_DSN` 即可在生产/开发环境中将异常上报至 Sentry；生产构建上传 Source Map 需在环境变量中配置 `SENTRY_ORGANIZATION` 与 `SENTRY_PROJECT`。
- **Better Stack 日志**：在环境变量中配置 `NEXT_PUBLIC_BETTER_STACK_SOURCE_TOKEN` 与 `NEXT_PUBLIC_BETTER_STACK_INGESTING_HOST` 后，LogTape 会自动同步上报结构化 JSON 日志。
- **Crowdin（可选）**：如不需要 Crowdin 自动同步，可在 GitHub Actions 中移除或禁用 `synchronize-with-crowdin` 任务，直接手动维护 `src/locales/*.json`。

---

## License

基于 MIT 协议开源，详见 [LICENSE](LICENSE)。
