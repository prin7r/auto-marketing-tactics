import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { executeQuery } from "../clients/snowflake.js";
import { logger } from "../lib/logger.js";

/**
 * Allow-list of safe read-only statements.
 * Prevents DDL/DML injection through the query endpoint.
 */
const ALLOWED_PREFIXES = ["SELECT", "WITH", "SHOW", "DESCRIBE"];

function isSafeQuery(sql: string): boolean {
  const first = sql.trim().toUpperCase().split(/\s+/)[0];
  return ALLOWED_PREFIXES.includes(first);
}

const RunQuerySchema = z.object({
  sql: z
    .string()
    .min(5)
    .refine(isSafeQuery, {
      message:
        "Only SELECT / WITH / SHOW / DESCRIBE statements are permitted via this endpoint.",
    }),
  /** Positional bind parameters (? placeholders) */
  params: z.array(z.union([z.string(), z.number(), z.null()])).default([]),
  /** Max rows to return (capped at 10 000) */
  limit: z.number().int().min(1).max(10_000).default(1_000),
});

type RunQueryBody = z.infer<typeof RunQuerySchema>;

export async function queryRoutes(app: FastifyInstance): Promise<void> {
  /**
   * POST /queries
   *
   * Safe Snowflake SQL runner.
   * - Only SELECT/WITH/SHOW/DESCRIBE allowed (no DDL/DML).
   * - Uses positional bind parameters (?) to prevent injection.
   * - Results capped at `limit` rows.
   *
   * Intended for BI/analytics use-cases and ad-hoc reporting.
   */
  app.post<{ Body: RunQueryBody }>("/queries", async (req, reply) => {
    const { sql, params, limit } = RunQuerySchema.parse(req.body);

    // Append LIMIT if not already present
    const safeSql = /\bLIMIT\s+\d+/i.test(sql) ? sql : `${sql} LIMIT ${limit}`;

    logger.info({ sqlPreview: safeSql.slice(0, 120) }, "Executing Snowflake query");

    const rows = await executeQuery(safeSql, params);

    return reply.send({
      rowCount: rows.length,
      data: rows,
    });
  });
}
