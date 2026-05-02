import pg from "pg";
import { env } from "../config.js";

const { Pool } = pg;

let _pool: pg.Pool | null = null;

export function getPool(): pg.Pool {
  if (!_pool) {
    _pool = new Pool({ connectionString: env.DATABASE_URL, max: 10 });
    _pool.on("error", (err) => {
      console.error("[DB_ERROR] Pool error:", err.message);
    });
  }
  return _pool;
}

export async function query<T extends pg.QueryResultRow = pg.QueryResultRow>(
  sql: string,
  params?: unknown[]
): Promise<pg.QueryResult<T>> {
  return getPool().query<T>(sql, params);
}
