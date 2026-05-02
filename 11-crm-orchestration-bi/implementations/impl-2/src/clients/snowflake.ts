import snowflake from "snowflake-sdk";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

snowflake.configure({ logLevel: "ERROR" });

let _connection: snowflake.Connection | null = null;

export async function getSnowflakeConnection(): Promise<snowflake.Connection> {
  if (_connection) return _connection;

  const conn = snowflake.createConnection({
    account: config.SNOWFLAKE_ACCOUNT,
    username: config.SNOWFLAKE_USER,
    password: config.SNOWFLAKE_PASSWORD,
    warehouse: config.SNOWFLAKE_WAREHOUSE,
    database: config.SNOWFLAKE_DATABASE,
    schema: config.SNOWFLAKE_SCHEMA,
    application: "crm-orchestration-bi-impl2",
  });

  await new Promise<void>((resolve, reject) => {
    conn.connect((err) => {
      if (err) reject(err);
      else resolve();
    });
  });

  _connection = conn;
  logger.info("Snowflake connection established");
  return conn;
}

export async function executeQuery<T = Record<string, unknown>>(
  sql: string,
  binds: unknown[] = []
): Promise<T[]> {
  const conn = await getSnowflakeConnection();
  return new Promise((resolve, reject) => {
    conn.execute({
      sqlText: sql,
      binds: binds as snowflake.Binds,
      complete: (err, _stmt, rows) => {
        if (err) {
          logger.error({ err, sql: sql.slice(0, 200) }, "Snowflake query error");
          reject(err);
        } else {
          resolve((rows ?? []) as T[]);
        }
      },
    });
  });
}

/**
 * Build a safe parameterised INSERT for a single row into a Snowflake stage table.
 * Returns [sql, binds].
 */
export function buildStageInsert(
  table: string,
  record: Record<string, unknown>
): [string, unknown[]] {
  const keys = Object.keys(record);
  const cols = keys.map((k) => k.toUpperCase()).join(", ");
  const placeholders = keys.map(() => "?").join(", ");
  const binds = keys.map((k) => record[k]);
  return [`INSERT INTO ${table} (${cols}) VALUES (${placeholders})`, binds];
}

/** Trigger COPY INTO for a given stage table (bulk load from internal stage). */
export async function copyIntoFromStage(
  targetTable: string,
  stageRef: string
): Promise<void> {
  const sql = `COPY INTO ${targetTable}
    FROM ${stageRef}
    FILE_FORMAT = (TYPE = JSON NULL_IF = ('NULL', 'null') STRIP_OUTER_ARRAY = TRUE)
    ON_ERROR = 'CONTINUE'
    PURGE = TRUE`;
  await executeQuery(sql);
  logger.info({ targetTable, stageRef }, "COPY INTO completed");
}

export async function destroyConnection(): Promise<void> {
  if (!_connection) return;
  await new Promise<void>((resolve) => {
    _connection!.destroy(() => resolve());
  });
  _connection = null;
}
