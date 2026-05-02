import pg from "pg";
import { config } from "./config.js";
import { logger } from "./lib/logger.js";

const { Pool } = pg;

export const pool = new Pool({
  connectionString: config.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

pool.on("error", (err) => {
  logger.error({ err }, "[DB] Unexpected pool error");
});

export async function testConnection(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("SELECT 1");
    logger.info("[DB] PostgreSQL connection OK");
  } finally {
    client.release();
  }
}
