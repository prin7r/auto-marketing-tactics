import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Pool } from "pg";
import { checkGate, getExperiment } from "../clients/statsig.js";
import {
  createGBFeatureFlag,
  listGBFeatureFlags,
  getGrowthBookClient,
  loadGrowthBookFeatures,
} from "../clients/growthbook.js";
import { logger } from "../lib/logger.js";

const CreateFlagSchema = z.object({
  id: z.string().min(1).max(128).regex(/^[a-z0-9_-]+$/),
  description: z.string().optional(),
  defaultValue: z.unknown(),
  valueType: z.enum(["boolean", "string", "number", "json"]),
  environments: z.record(
    z.object({
      enabled: z.boolean(),
      rules: z.array(z.unknown()).optional(),
    })
  ),
  tags: z.array(z.string()).optional(),
});

const EvaluateFlagSchema = z.object({
  flagKey: z.string().min(1),
  userId: z.string().min(1),
  attributes: z.record(z.unknown()).optional(),
});

type CreateFlagBody = z.infer<typeof CreateFlagSchema>;
type EvaluateFlagQuery = z.infer<typeof EvaluateFlagSchema>;

export async function flagRoutes(
  app: FastifyInstance,
  opts: { db: Pool }
): Promise<void> {
  /**
   * POST /flags
   * Creates a feature flag in GrowthBook and persists metadata to DB.
   */
  app.post<{ Body: CreateFlagBody }>("/flags", async (req, reply) => {
    const parsed = CreateFlagSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.flatten() });
    }
    const body = parsed.data;

    await createGBFeatureFlag({
      id: body.id,
      description: body.description,
      defaultValue: body.defaultValue,
      valueType: body.valueType,
      environments: body.environments,
      tags: body.tags,
    });

    await opts.db.query(
      `INSERT INTO flags (key, description, value_type, default_value, environments_json)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (key) DO UPDATE
         SET description = EXCLUDED.description,
             value_type = EXCLUDED.value_type,
             default_value = EXCLUDED.default_value,
             environments_json = EXCLUDED.environments_json,
             updated_at = NOW()`,
      [
        body.id,
        body.description ?? null,
        body.valueType,
        JSON.stringify(body.defaultValue),
        JSON.stringify(body.environments),
      ]
    );

    logger.info({ flagKey: body.id }, "[FLAGS] feature flag created");
    return reply.code(201).send({ id: body.id });
  });

  /**
   * GET /flags/evaluate?flagKey=X&userId=Y&attributes=JSON
   * Server-side flag evaluation via both Statsig (gate check) and GrowthBook.
   */
  app.get<{ Querystring: EvaluateFlagQuery }>(
    "/flags/evaluate",
    async (req, reply) => {
      const parsed = EvaluateFlagSchema.safeParse(req.query);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.flatten() });
      }
      const { flagKey, userId, attributes } = parsed.data;

      // Statsig gate check
      const statsigEnabled = await checkGate(
        { userID: userId, custom: attributes },
        flagKey
      );

      // GrowthBook evaluation
      const gb = getGrowthBookClient({ id: userId, ...attributes });
      await loadGrowthBookFeatures(gb);
      const gbFeature = gb.getFeatureValue(flagKey, false);

      // Also check Statsig experiment config for this key
      const expConfig = await getExperiment(
        { userID: userId, custom: attributes },
        flagKey
      );
      const statsigVariant = expConfig.get("variant", null);

      logger.debug(
        { flagKey, userId, statsigEnabled, gbFeature },
        "[FLAGS] flag evaluated"
      );

      return reply.send({
        flagKey,
        userId,
        statsig: { enabled: statsigEnabled, variant: statsigVariant },
        growthbook: { value: gbFeature },
      });
    }
  );

  /**
   * GET /flags
   * List all flags from GrowthBook.
   */
  app.get("/flags", async (_req, reply) => {
    const flags = await listGBFeatureFlags();
    return reply.send({ flags });
  });
}
