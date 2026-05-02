import pg from "pg";
import { getConfig } from "./config.js";

const { Pool } = pg;

let _pool: pg.Pool | null = null;

export function getDb(): pg.Pool {
  if (!_pool) {
    const cfg = getConfig();
    _pool = new Pool({ connectionString: cfg.DATABASE_URL });
  }
  return _pool;
}

export async function closeDb(): Promise<void> {
  if (_pool) {
    await _pool.end();
    _pool = null;
  }
}
