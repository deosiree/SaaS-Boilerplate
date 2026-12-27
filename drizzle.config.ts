import { defineConfig } from 'drizzle-kit';

/** Drizzle Kit 数据库迁移与 Studio 配置 */
export default defineConfig({
  out: './migrations',
  schema: './src/models/Schema.ts',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? '',
  },
  verbose: true,
  strict: true,
});
