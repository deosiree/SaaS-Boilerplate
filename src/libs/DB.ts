import { createDbConnection } from '@/utils/DBConnection';
import { Env } from './Env';

declare global {
  // eslint-disable-next-line vars-on-top
  var cachedDrizzle: ReturnType<typeof createDbConnection> | undefined;
}

// 将数据库连接缓存到 globalThis 上，避免 Next.js 开发态热更新（HMR）反复创建连接池
const db = globalThis.cachedDrizzle ?? createDbConnection();

// 仅在非生产环境下写入全局缓存
if (Env.NODE_ENV !== 'production') {
  globalThis.cachedDrizzle = db;
}

export { db };
