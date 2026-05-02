import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Pool } from "pg";
import {
  createGBExperiment,
  getGBExperimentResults,
} from "../clients/growthbook.js";
import { logger } from "../lib/logger.js";

const CreateExperimentSchema = z.object({
  name: z.string().min(1).max(255),
  hypothesis: z.string().min(1),
  description: z.string().optional(),
  metric: z.string().min(1),
  minimumDetectableEffect: z.number().positive().optional(),
  variants: z
    .array(
      z.object({
        name: z.string().min(1),
        description: z.string().optional(),
      })
    )
    .min(2),
  tags: z.array(z.string()).optional(),
  trafficSplit: z.number().min(0.01).max(1).default(0.1),
  statsigExperimentKey: z.string().optional(),
});

type CreateExperimentBody = z.infer<typeof CreateExperimentSchema>;

export async function experimentRoutes(
  app: FastifyInstance,
  opts: { db: Pool }
): Promise<void> {
  /**
   * POST /experiments
   * Creates an experiment in both Statsig (rollout config) and GrowthBook (feature flag + results).
   */
  app.post<{ Body: CreateExperimentBody }>("/experiments", async (req, reply) => {
    const parsed = CreateExperimentSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.flatten() });
    }
    const body = parsed.data;

    // Create in GrowthBook
    let gbId: string | null = null;
    try {
      const gb = await createGBExperiment({
        name: body.name,
        hypothesis: body.hypothesis,
        description: body.description,
        metrics: [body.metric],
        variations: body.variants,
        tags: body.tags,
      });
      gbId = gb.id;
    } catch (err) {
      logger.warn({ err }, "[EXPERIMENTS] GrowthBook experiment creation failed");
    }

    // Persist to DB
    const result = await opts.db.query<{ id: string }>(
      `INSERT INTO experiments
         (name, hypothesis, description, metric, variants_json, traffic_split,
          growthbook_experiment_id, statsig_experiment_key, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'draft')
       RETURNING id`,
      [
        body.name,
        body.hypothesis,
        body.description ?? null,
        body.metric,
        JSON.stringify(body.variants),
        body.trafficSplit,
        gbId,
        body.statsigExperimentKey ?? null,
      ]
    );

    const experimentId = result.rows[0].id;
    logger.info({ experimentId, gbId }, "[EXPERIMENTS] experiment created");

    return reply.code(201).send({ id: experimentId, growthbookId: gbId });
  });

  /**
   * GET /experiments/:id/results
   * Fetches unified results from GrowthBook + local DB assignments.
   */
  app.get<{ Params: { id: string } }>(
    "/experiments/:id/results",
    async (req, reply) => {
      const { id } = req.params;

      const expRow = await opts.db.query<{
        id: string;
        name: string;
        hypothesis: string;
        metric: string;
        status: string;
        growthbook_experiment_id: string | null;
        created_at: string;
      }>(
        `SELECT id, name, hypothesis, metric, status, growthbook_experiment_id, created_at
         FROM experiments WHERE id = $1`,
        [id]
      );

      if (expRow.rows.length === 0) {
        return reply.code(404).send({ error: "Experiment not found" });
      }
      const exp = expRow.rows[0];

      // Assignment counts from DB
      const assignmentCounts = await opts.db.query<{
        variant: string;
        count: string;
        conversions: string;
      }>(
        `SELECT variant, COUNT(*) AS count,
                SUM(CASE WHEN converted_at IS NOT NULL THEN 1 ELSE 0 END) AS conversions
         FROM assignments
         WHERE experiment_id = $1
         GROUP BY variant`,
        [id]
      );

      let gbResults: unknown = null;
      if (exp.growthbook_experiment_id) {
        try {
          gbResults = await getGBExperimentResults(exp.growthbook_experiment_id);
        } catch (err) {
          logger.warn({ err }, "[EXPERIMENTS] failed to fetch GB results");
        }
      }

      return reply.send({
        experiment: exp,
        assignments: assignmentCounts.rows,
        growthbookResults: gbResults,
      });
    }
  );

  /**
   * GET /experiments
   * List all experiments with status.
   */
  app.get("/experiments", async (_req, reply) => {
    const rows = await opts.db.query(
      `SELECT id, name, hypothesis, metric, status, traffic_split,
              growthbook_experiment_id, statsig_experiment_key, created_at
       FROM experiments
       ORDER BY created_at DESC
       LIMIT 100`
    );
    return reply.send({ experiments: rows.rows });
  });
}
