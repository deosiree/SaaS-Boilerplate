import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { Env } from '@/libs/Env';
import { logger } from '@/libs/Logger';
import * as schema from '@/models/Schema';

/**
 * 创建 PostgreSQL 连接池并返回绑定了 Schema 的 Drizzle 实例。
 * 本地开发连接 PGlite 服务，生产环境可对接 Neon 或任意标准 PostgreSQL。
 */
export const createDbConnection = () => {
  const pool = new Pool({
    connectionString: Env.DATABASE_URL,
  });

  pool.on('error', (error) => {
    logger.error(`Database pool error: ${error.message}`);
  });

  return drizzle({
    client: pool,
    schema,
  });
};
