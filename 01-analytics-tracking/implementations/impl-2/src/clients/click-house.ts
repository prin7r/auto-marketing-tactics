/**
 * Optional ClickHouse thin client — upgrade path for large event tables.
 *
 * Use case: when events table exceeds ~100M rows/month the PostgreSQL
 * partition strategy (monthly btree) starts showing query latency >2s.
 * Migrate `events` + `metrica_logs` to ClickHouse MergeTree while keeping
 * `unified_sessions`, `cohorts`, `ga4_daily_rollup` in PostgreSQL.
 *
 * This module is disabled when CLICKHOUSE_URL is not set.
 * All other code imports from this file — it's a transparent feature flag.
 */

import axios, { AxiosInstance } from "axios";
import { cfg } from "../config.js";
import { createLogger } from "../lib/logger.js";

const log = createLogger("clickhouse-client");

export interface ClickHouseInsertRow {
  [column: string]: string | number | boolean | null;
}

function buildClient(): AxiosInstance | null {
  if (!cfg.CLICKHOUSE_URL) {
    return null;
  }

  return axios.create({
    baseURL: cfg.CLICKHOUSE_URL,
    auth:
      cfg.CLICKHOUSE_USER
        ? {
            username: cfg.CLICKHOUSE_USER,
            password: cfg.CLICKHOUSE_PASSWORD ?? "",
          }
        : undefined,
    timeout: 60_000,
    headers: { "Content-Type": "text/plain" },
  });
}

let _ch: AxiosInstance | null | "uninit" = "uninit";

function getClient(): AxiosInstance | null {
  if (_ch === "uninit") _ch = buildClient();
  return _ch;
}

export function isClickHouseEnabled(): boolean {
  return getClient() !== null;
}

/**
 * Execute a query against ClickHouse. Returns null if ClickHouse is disabled.
 */
export async function query<T = Record<string, unknown>>(
  sql: string
): Promise<T[] | null> {
  const client = getClient();
  if (!client) return null;

  const db = cfg.CLICKHOUSE_DATABASE ?? "default";
  const res = await client.post(`/?query=${encodeURIComponent(sql)}&database=${db}&default_format=JSONEachRow`);
  const lines: string[] = (res.data as string)
    .split("\n")
    .filter((l) => l.trim().length > 0);

  return lines.map((line) => JSON.parse(line) as T);
}

/**
 * Bulk insert rows into a ClickHouse table using VALUES format.
 * Returns false (no-op) when ClickHouse is disabled.
 */
export async function insert(
  table: string,
  rows: ClickHouseInsertRow[]
): Promise<boolean> {
  const client = getClient();
  if (!client || rows.length === 0) return false;

  const db = cfg.CLICKHOUSE_DATABASE ?? "default";
  const columns = Object.keys(rows[0]);
  const values = rows
    .map(
      (row) =>
        `(${columns
          .map((col) => {
            const v = row[col];
            if (v === null) return "NULL";
            if (typeof v === "string") return `'${v.replace(/'/g, "\\'")}'`;
            return String(v);
          })
          .join(",")})`
    )
    .join(",\n");

  const sql = `INSERT INTO ${db}.${table} (${columns.join(",")}) VALUES ${values}`;

  try {
    await client.post("/", sql);
    log.debug(
      { table, rows: rows.length },
      "[CLICKHOUSE] Inserted %d rows into %s",
      rows.length,
      table
    );
    return true;
  } catch (err) {
    log.error({ err, table }, "[CLICKHOUSE] Insert failed");
    return false;
  }
}
