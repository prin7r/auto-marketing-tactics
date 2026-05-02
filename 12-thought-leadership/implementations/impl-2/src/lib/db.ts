import pg from "pg";
import { env } from "../config.js";
import { logger } from "./logger.js";

const { Pool } = pg;

let _pool: pg.Pool | null = null;

export async function getDb(): Promise<pg.Pool> {
  if (!_pool) {
    _pool = new Pool({ connectionString: env.DATABASE_URL });
    _pool.on("error", (err) => {
      logger.error({ err: err.message }, "[DB] Pool error");
    });
    // Verify connection
    const client = await _pool.connect();
    client.release();
    logger.info("[DB] PostgreSQL pool connected");
  }
  return _pool;
}

export async function closeDb(): Promise<void> {
  if (_pool) {
    await _pool.end();
    _pool = null;
  }
}
