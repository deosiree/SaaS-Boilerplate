# 可观测性收口模块（`feat/observability`）

> 本分支基于 `main` 基线增量收口企业级 SaaS **可观测性闭环（二开 2）**，打通 **Sentry 前后端错误监控 + 租户/用户上下文绑定 + LogTape 结构化日志自动注入 `org_id` / `user_id`**。基础工程配置与本地 PGlite 说明请参考 `main` 分支的 `README.md`。

---

## 一、核心设计目标与能力闭环

1. **服务端日志自动携带租户与用户上下文（LogTape + `AsyncLocalStorage`）**
   * 在 `src/libs/Logger.ts` 中启用 LogTape 原生 `contextLocalStorage`（基于 Node.js `AsyncLocalStorage`），并提供 `withLogContext()`。
   * 在异步请求作用域内，业务代码直接调用标准 `logger.info(...)` / `logger.error(...)`，输出的 JSON Lines 日志（及 Better Stack 上报负载）均会**自动附带 `org_id` 和 `user_id`**，并发请求之间严格隔离、互不串号。
2. **前后端统一 Sentry 上下文对齐**
   * **服务端**：通过 `src/libs/observability.ts` 的 `runWithAuthObservability()` 自动从 Clerk `auth()` 解析当前用户与组织，同时写入 LogTape 上下文和 `Sentry.setUser` / `Sentry.setTag('org_id', ...)`。
   * **浏览器端**：通过 `src/features/observability/SentryUserSync.tsx` 在控制台布局中同步 Clerk `useAuth()` 状态至 Sentry 浏览器实例；配合 `dashboard/error.tsx` 局部错误边界，确保客户端白屏/渲染异常也携带准确的 `user_id` 与 `org_id`。
3. **开发环境专用闭环自测工具（生产环境自动禁用）**
   * 提供仅在 `NODE_ENV === 'development'` 渲染的调试面板（`DevObservabilityPanel`）和受保护接口（`POST /api/observability/test-error`），可一键触发前端白屏与后端接口报错，直接验证本地 Spotlight（`localhost:8969`）与云端 Sentry 面板收报。

---

## 二、分支文件清单与职责

| 文件路径 | 职责说明 |
| :--- | :--- |
| `src/libs/Env.ts` | 声明可选 `NEXT_PUBLIC_SENTRY_DSN` 与 `NEXT_PUBLIC_SENTRY_DISABLED` 类型校验 |
| `.env` | 增加 `NEXT_PUBLIC_SENTRY_DSN` 注释占位提示 |
| `src/libs/Logger.ts` | 启用 `AsyncLocalStorage` 隐式上下文存储并导出 `withLogContext` |
| `src/libs/Logger.test.ts` | 验证 `org_id` / `user_id` 自动注入与并发异步分支上下文隔离（2 用例） |
| `src/libs/observability.ts` | 封装 `runWithAuthObservability()` 与 `reportObservabilityError()` |
| `src/libs/observability.test.ts` | 验证 Clerk 身份提取、Sentry 标签同步、无会话兜底与统一上报（3 用例） |
| `src/features/observability/SentryUserSync.tsx` | 浏览器端同步 Clerk `userId` / `orgId` 至 Sentry |
| `src/features/observability/DevObservabilityPanel.tsx` | 仅限开发态可见的测试报错调试面板 |
| `src/app/[locale]/(auth)/dashboard/error.tsx` | 控制台路由组错误边界（自动上报 Sentry 并支持点击恢复） |
| `src/app/api/observability/test-error/route.ts` | 仅限开发态生效的后端报错与上下文日志验证接口（非开发态返回 404） |
| `src/app/[locale]/(auth)/dashboard/layout.tsx` | 挂载 `SentryUserSync` 与条件渲染 `DevObservabilityPanel` |
| `src/locales/{zh,en,fr}.json` | 补齐 `DashboardError` 与 `Observability` 三语词条 |

---

## 三、环境变量与 Sentry 中文面板配置

在 `.env.local` 中配置（未填写 DSN 时，开发态会自动将错误发送至本地 Spotlight `http://localhost:8969`）：

```shell
# 前往 sentry.io 创建 Next.js 项目后复制 DSN 填入此处
NEXT_PUBLIC_SENTRY_DSN=https://你的公钥@oXXXX.ingest.sentry.io/XXXX

# 可选：生产日志转发至 Better Stack
# NEXT_PUBLIC_BETTER_STACK_SOURCE_TOKEN=
# NEXT_PUBLIC_BETTER_STACK_INGESTING_HOST=
```

> 💡 **如何把 Sentry 后台切换为简体中文**：登录 `sentry.io` -> 点击左下角头像 -> `Settings` -> `General` -> `Preferences` -> `Language` 选择 **`Simplified Chinese`** 并刷新页面即可。

---

## 四、业务代码接入规范

### 1. 服务端接口 / Server Action 自动注入上下文

```ts
import { logger } from '@/libs/Logger';
import { reportObservabilityError, runWithAuthObservability } from '@/libs/observability';

export async function POST() {
  return runWithAuthObservability(async () => {
    logger.info('开始处理租户业务请求'); // 自动附带 org_id 与 user_id

    try {
      // 业务逻辑...
    } catch (error) {
      const eventId = reportObservabilityError(error, { module: 'billing' });
      return Response.json({ error: '处理失败', eventId }, { status: 500 });
    }
  });
}
```

### 2. 非 HTTP 请求作用域（如后台队列 / Cron 任务）

```ts
import { logger, withLogContext } from '@/libs/Logger';

await withLogContext({ org_id: job.orgId, user_id: 'system' }, async () => {
  logger.info('异步任务执行完成'); // 自动附带指定 org_id 与 user_id
});
```

---

## 五、完整验证指南（可逐项复现）

### 1. 静态质量与单元测试门禁验证

```shell
pnpm exec next typegen     # 生成路由类型（含新增 /api/observability/test-error）
pnpm run check:types      # TypeScript 严格类型检查（预期 0 错误）
pnpm run lint             # ESLint 与 Tailwind 规范检查（预期 0 错误）
pnpm run check:deps       # Knip 检查未使用导出/依赖（预期 0 错误）
pnpm run check:i18n       # zh/en/fr 多语言词条一致性检查（预期全过）
pnpm run test             # Vitest 测试（预期 Logger.test.ts 2/2 与 observability.test.ts 3/3 通过）
```

### 2. 生产构建验证（确认测试按钮在生产态被裁剪/隔离）

```shell
# Windows PowerShell：
$env:NEXT_PUBLIC_SENTRY_DISABLED='true'; pnpm run build-local

# Linux / macOS / Git Bash：
NEXT_PUBLIC_SENTRY_DISABLED=true pnpm run build-local
```

### 3. 本地闭环实测步骤（前后端报错 + 日志上下文）

1. 在 `.env.local` 填入你的 `NEXT_PUBLIC_SENTRY_DSN`（如暂未填，也可直接用自带的本地 Spotlight `http://localhost:8969` 观察）。
2. 启动开发服务：`pnpm dev`。
3. 登录 `http://localhost:3000/dashboard`，页面底部会出现 **「可观测性调试面板（仅开发环境可见）」**：
   * **验证前端报错闭环**：点击 **「触发前端测试报错」** -> 页面进入 `DashboardError` 局部错误提示页（点「重试恢复」可恢复），同时在 Sentry 面板（或 `localhost:8969` Errors 栏）看到该前端异常，且标签中带有 `user` ID 和 `org_id`。
   * **验证后端报错与日志上下文**：点击 **「触发后端接口测试报错」** -> 面板显示返回的 HTTP 500 与 Sentry Event ID：
     * 在 **终端控制台** 观察输出的 JSON Line 日志：`properties` 中自动包含 `"org_id": "org_..."` 和 `"user_id": "user_..."`；
     * 在 **Sentry 面板** 看到服务端异常事件，且带有对应的用户与 `org_id` Tag。

---

## 六、基于本分支裁剪或复用说明

* **需要直接启用**：`git merge feat/observability` 即可将 LogTape 租户上下文与 Sentry 闭环整套带入主干。
* **仅保留部分能力**：若新项目不需要前端控制台调试面板，可忽略 `DevObservabilityPanel.tsx` 与 `api/observability/test-error/route.ts`，仅保留 `Logger.ts`、`observability.ts`、`SentryUserSync.tsx` 与 `dashboard/error.tsx`。
