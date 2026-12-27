import { pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

// 本文件使用 Drizzle ORM（PostgreSQL 方言）定义数据库表结构。
//
// 修改数据库结构的标准流程：
// 1. 在本文件中新增或修改表定义；
// 2. 执行 `npm run db:generate`（或 `pnpm run db:generate`）生成迁移 SQL；
// 3. 开发模式下 `npm run dev` 会自动启动 PGlite 并执行迁移，也可手动执行 `npm run db:migrate`。

/** 示例 Todo 表（可按实际业务替换或移除） */
export const todoSchema = pgTable('todo', {
  id: serial('id').primaryKey(),
  ownerId: text('owner_id').notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  updatedAt: timestamp('updated_at', { mode: 'date' })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
  createdAt: timestamp('created_at', { mode: 'date' }).defaultNow().notNull(),
});
