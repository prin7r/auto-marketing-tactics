import pg from "pg";
import { config } from "./config.js";
import { logger } from "./lib/logger.js";

const { Pool } = pg;

export const pool = new Pool({
  connectionString: config.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
  // PostgreSQL 15+ statement_timeout safety net
  options: "--statement-timeout=30000",
});

pool.on("error", (err) => {
  logger.error({ error: err.message }, "[DB] Unexpected pool error");
});

pool.on("connect", () => {
  logger.debug("[DB] New connection acquired from pool");
});

export async function closePool(): Promise<void> {
  await pool.end();
  logger.info("[DB] Pool closed");
}
