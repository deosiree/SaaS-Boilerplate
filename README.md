# 后端审计日志模块（`feat/audit-logs`）

> 本分支基于 `main` 基线增量实现企业级 SaaS **多租户后端审计日志模块（二开 1）**，提供从数据库表结构、服务端零信任写入与自动脱敏、到控制台只读查询面板的完整闭环。基础工程配置与环境搭建说明请参考 `main` 分支的 `README.md`。

---

## 一、核心设计目标与安全边界

1. **服务端零信任身份与租户绑定**
   * 写入接口 `recordAuditLog()` 与查询接口 `listOrgAuditLogs()` 均直接通过 `@clerk/nextjs/server` 的 `await auth()` 获取当前登录 `userId` 和所属组织 `orgId`。
   * **严禁**从调用方入参或前端请求体接收 `orgId` / `actorId`，从源头杜绝跨租户越权写入与身份伪造。
2. **变更快照敏感字段自动脱敏**
   * 写入 `diff`（`before` / `after`）前自动执行递归脱敏 `sanitizeAuditDiff()`，将键名匹配 `password`、`secret`、`token`、`apiKey`/`api_key`、`authorization`、`cookie`、`credential` 的字段统一替换为 `'[REDACTED]'`（支持深层嵌套与数组，且设最大递归深度 `8` 防止环引用）。
3. **业务无感容错与可切换严格模式**
   * 默认模式下（`strict: false`），若审计落库失败仅记录结构化错误日志并上报 Sentry，不阻断主业务流程；涉及高合规场景（如账单/权限变更）可传 `strict: true` 强制抛出异常回滚。
4. **多租户只读隔离与成员可见性**
   * `/dashboard/audit-logs` 对同组织所有已认证成员开放只读查看，服务端查询强制附加 `WHERE org_id = auth().orgId`。

---

## 二、分支文件清单与职责

| 文件路径 | 职责说明 |
| :--- | :--- |
| `src/models/Schema.ts` | 新增 `auditLogsSchema`（`audit_logs` 表）及 `AuditActorType` / `AuditLogDiff` 类型定义 |
| `migrations/0001_silky_plazm.sql` | Drizzle 自动生成的 `audit_logs` 建表与索引迁移 SQL |
| `src/libs/audit.ts` | 封装 `recordAuditLog()`、`listOrgAuditLogs()` 与敏感字段递归脱敏逻辑 |
| `src/libs/audit.test.ts` | 审计模块 Vitest 单元测试（覆盖鉴权拦截、脱敏、异常处理、多租户查询共 6 个用例） |
| `src/app/[locale]/(auth)/dashboard/audit-logs/page.tsx` | 控制台只读审计日志列表页（筛选、分页、`diff` JSON 展开查看） |
| `src/app/[locale]/(auth)/dashboard/audit-logs/actions.ts` | 开发态专用的示例写入 Server Action（生产环境调用直接拒绝） |
| `src/app/[locale]/(auth)/dashboard/layout.tsx` | 在控制台顶部导航新增「审计日志」入口 |
| `src/locales/{zh,en,fr}.json` | 补齐审计日志导航及页面全部三语词条 |

---

## 三、数据库表结构（`audit_logs`）

| 字段名 | 类型 | 约束 | 说明 |
| :--- | :--- | :--- | :--- |
| `id` | `serial` | `PRIMARY KEY` | 自增主键 |
| `org_id` | `text` | `NOT NULL` | Clerk 组织 ID（租户隔离核心键） |
| `actor_id` | `text` | `NOT NULL` | 操作主体 ID（来自 Clerk `userId`） |
| `actor_type` | `text` | `NOT NULL DEFAULT 'user'` | 主体类型：`user` \| `ai` \| `system` |
| `action` | `text` | `NOT NULL` | 动作标识，推荐格式 `<资源>.<动词>`（如 `settings.updated`） |
| `target_type` | `text` | `NOT NULL` | 目标资源类型（如 `organization_settings`） |
| `target_id` | `text` | `NOT NULL` | 目标资源唯一标识 |
| `diff` | `jsonb` | `NULLABLE` | 脱敏后的 `{ before?: ..., after?: ... }` 变更快照 |
| `created_at` | `timestamp` | `NOT NULL DEFAULT now()` | 记录创建时间（UTC） |

**复合索引**：
* `audit_logs_org_created_idx (org_id, created_at)`：加速按租户时间倒序分页查询；
* `audit_logs_org_action_idx (org_id, action)`：加速按租户与动作筛选。

---

## 四、业务代码调用示例

在任意已登录且包含组织上下文的 Server Action / Route Handler 中直接调用：

```ts
import { recordAuditLog } from '@/libs/audit';

await recordAuditLog({
  actorType: 'user', // 可选：'user' | 'ai' | 'system'，默认 'user'
  action: 'project.updated',
  targetType: 'project',
  targetId: projectId,
  diff: {
    before: { name: oldName, apiKey: 'sk_old_xxx' }, // apiKey 会自动脱敏为 '[REDACTED]'
    after: { name: newName, apiKey: 'sk_new_yyy' },
  },
  strict: false, // 可选：高合规操作可设为 true
});
```

---

## 五、完整验证指南（可逐项复现）

### 1. 静态质量与单元测试门禁验证

在分支根目录执行全套自动化门禁：

```shell
pnpm exec next typegen     # 生成路由类型
pnpm run check:types      # TypeScript 严格类型检查（预期 0 错误）
pnpm run lint             # ESLint 与 Tailwind 规范检查（预期 0 错误）
pnpm run check:deps       # Knip 未使用导出/依赖检查（预期 0 错误）
pnpm run check:i18n       # zh/en/fr 多语言词条一致性检查（预期无缺失/未用 key）
pnpm run test             # Vitest 单元测试 + 浏览器组件测试（预期 src/libs/audit.test.ts 6/6 通过）
```

### 2. 数据库迁移与生产构建验证

验证 `0001_silky_plazm.sql` 可在 PostgreSQL/PGlite 上正确执行并完成 Next.js 生产构建：

```shell
# Windows PowerShell 示例：
$env:NEXT_PUBLIC_SENTRY_DISABLED='true'; pnpm run build-local

# Linux / macOS / Git Bash 示例：
NEXT_PUBLIC_SENTRY_DISABLED=true pnpm run build-local
```

**预期结果**：
* 控制台输出 `[✓] migrations applied successfully!`；
* 构建产物路由清单包含动态路由 `ƒ /[locale]/dashboard/audit-logs`。

### 3. 本地开发态功能端到端人工验证

确保已在 `.env.local` 配置好真实的 Clerk 密钥并开启 Organization：

1. **启动开发服务**：
   ```shell
   pnpm dev
   ```
2. **登录并进入页面**：
   * 访问 `http://localhost:3000`，登录账号并选择/创建一个组织（Organization）；
   * 点击控制台顶部导航栏的 **「审计日志」**，进入 `http://localhost:3000/dashboard/audit-logs`。
3. **验证写入与敏感字段脱敏**：
   * 在开发环境下，页面顶部会显示「写入示例审计日志」测试条；点击按钮触发 Server Action 写入一条测试数据；
   * 刷新/重验证后表格立即出现新记录，点击 **「查看变更对比」** 展开 JSON，确认 `webhookSecret` 已自动脱敏为 `"[REDACTED]"`（生产环境下该测试条自动隐藏，且后端 Action 会拒绝调用）。
4. **验证筛选与分页**：
   * 在筛选栏输入动作关键词（如 `settings`）、切换操作主体（`用户` / `AI 助手` / `系统`）或选择起止日期后点击「筛选」，观察 URL 查询参数与列表过滤结果一致；点击「重置」恢复默认列表。
5. **验证多租户数据隔离**：
   * 通过左上角组织切换器切换到另一个组织（或新建组织），确认「审计日志」列表完全看不到前一个组织的记录。

---

## 六、基于本分支裁剪或复用说明

* **如果新项目需要审计模块**：可直接从本分支合入（`git merge feat/audit-logs`），或按上方「分支文件清单」中的 8 组文件整体迁移并运行 `pnpm run db:migrate`。
* **如果新项目不需要审计模块**：保持 `main` 基线纯净不合入本分支即可，零额外依赖与表结构负担。
