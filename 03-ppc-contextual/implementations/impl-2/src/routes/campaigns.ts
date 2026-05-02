import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { pool } from "../db.js";
import {
  gaqlQuery,
  buildCampaignQuery,
} from "../clients/google-ads.js";
import { getCampaigns } from "../clients/yandex-direct.js";
import { logger } from "../lib/logger.js";

// ─── Schemas ──────────────────────────────────────────────────────────────────

const CreateCampaignBody = z.object({
  name: z.string().min(1).max(255),
  platforms: z.array(z.enum(["google", "yandex"])).min(1),
  budget_daily_rub: z.number().positive(),
  /** ERID token is REQUIRED for any creative targeting Russian users (ФЗ-38) */
  erid_token: z.string().min(20).max(40),
  objective: z.enum(["conversions", "leads", "traffic", "brand_awareness"]),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  target_cpa_rub: z.number().positive().optional(),
  target_roas: z.number().positive().optional(),
  notes: z.string().optional(),
});

type CreateCampaignBody = z.infer<typeof CreateCampaignBody>;

// ─── Routes ───────────────────────────────────────────────────────────────────

export async function campaignRoutes(app: FastifyInstance): Promise<void> {
  /**
   * POST /campaigns
   * Create a unified campaign record spanning Google + Yandex platforms.
   *
   * ФЗ-38 COMPLIANCE: erid_token is required. The system will reject
   * campaign creation if no valid ERID token is provided.
   */
  app.post<{ Body: CreateCampaignBody }>("/campaigns", {
    schema: {
      body: {
        type: "object",
        required: ["name", "platforms", "budget_daily_rub", "erid_token", "objective", "start_date"],
        properties: {
          name: { type: "string" },
          platforms: { type: "array", items: { type: "string" } },
          budget_daily_rub: { type: "number" },
          erid_token: { type: "string" },
          objective: { type: "string" },
          start_date: { type: "string" },
          end_date: { type: "string" },
          target_cpa_rub: { type: "number" },
          target_roas: { type: "number" },
          notes: { type: "string" },
        },
      },
    },
    handler: async (request, reply) => {
      const parsed = CreateCampaignBody.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }

      const body = parsed.data;

      // ФЗ-38 gate: validate ERID token format before proceeding
      if (!/^[A-Za-z0-9]{20,40}$/.test(body.erid_token)) {
        logger.warn(
          { erid_token: body.erid_token },
          "[CAMPAIGNS] ФЗ-38 rejected: invalid ERID token format"
        );
        return reply.status(422).send({
          error: "ФЗ-38 compliance failure: invalid ERID token format",
          code: "ERID_INVALID",
          detail:
            "All creatives targeting Russian users require a valid ERID token from a registered ОРД. " +
            "Register your creative via POST /erid/register first.",
        });
      }

      const client = await pool.connect();
      try {
        await client.query("BEGIN");

        const result = await client.query<{ id: string }>(
          `INSERT INTO campaigns
             (name, platforms, budget_daily_rub, erid_token, objective,
              start_date, end_date, target_cpa_rub, target_roas, notes, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'draft')
           RETURNING id`,
          [
            body.name,
            body.platforms,
            body.budget_daily_rub,
            body.erid_token,
            body.objective,
            body.start_date,
            body.end_date ?? null,
            body.target_cpa_rub ?? null,
            body.target_roas ?? null,
            body.notes ?? null,
          ]
        );

        await client.query("COMMIT");

        const campaignId = result.rows[0]?.id;

        logger.info(
          { campaignId, name: body.name, platforms: body.platforms },
          "[CAMPAIGNS] campaign created"
        );

        return reply.status(201).send({
          id: campaignId,
          name: body.name,
          platforms: body.platforms,
          status: "draft",
          erid_token: body.erid_token,
        });
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      } finally {
        client.release();
      }
    },
  });

  /**
   * GET /campaigns/:id
   * Unified campaign status: local record + live platform data from Google + Yandex.
   */
  app.get<{ Params: { id: string } }>("/campaigns/:id", {
    handler: async (request, reply) => {
      const { id } = request.params;

      const dbResult = await pool.query(
        "SELECT * FROM campaigns WHERE id = $1",
        [id]
      );

      if (dbResult.rows.length === 0) {
        return reply.status(404).send({ error: "Campaign not found" });
      }

      const campaign = dbResult.rows[0] as Record<string, unknown>;
      const platforms = campaign["platforms"] as string[];

      const liveData: Record<string, unknown> = {};

      // Fetch live Google Ads data if linked
      if (
        platforms.includes("google") &&
        campaign["google_campaign_id"]
      ) {
        try {
          const rows = await gaqlQuery(buildCampaignQuery(String(campaign["google_campaign_id"])));
          liveData["google"] = rows[0] ?? null;
        } catch (err) {
          logger.warn(
            { campaignId: id, err },
            "[CAMPAIGNS] failed to fetch Google Ads live data"
          );
          liveData["google"] = { error: "fetch_failed" };
        }
      }

      // Fetch live Yandex data if linked
      if (
        platforms.includes("yandex") &&
        campaign["yandex_campaign_id"]
      ) {
        try {
          const ydCampaigns = await getCampaigns();
          const ydCampaign = ydCampaigns.find(
            (c) => c.Id === Number(campaign["yandex_campaign_id"])
          );
          liveData["yandex"] = ydCampaign ?? null;
        } catch (err) {
          logger.warn(
            { campaignId: id, err },
            "[CAMPAIGNS] failed to fetch Yandex.Direct live data"
          );
          liveData["yandex"] = { error: "fetch_failed" };
        }
      }

      return reply.send({
        ...campaign,
        live: liveData,
      });
    },
  });

  /**
   * GET /campaigns
   * List all campaigns with pagination.
   */
  app.get<{
    Querystring: { page?: string; limit?: string; status?: string };
  }>("/campaigns", {
    handler: async (request, reply) => {
      const page = Math.max(1, parseInt(request.query.page ?? "1", 10));
      const limit = Math.min(100, parseInt(request.query.limit ?? "20", 10));
      const offset = (page - 1) * limit;
      const status = request.query.status;

      let query = "SELECT * FROM campaigns";
      const params: unknown[] = [];

      if (status) {
        params.push(status);
        query += ` WHERE status = $${params.length}`;
      }

      query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
      params.push(limit, offset);

      const result = await pool.query(query, params);
      const countResult = await pool.query(
        "SELECT COUNT(*) FROM campaigns" + (status ? " WHERE status = $1" : ""),
        status ? [status] : []
      );

      return reply.send({
        data: result.rows,
        pagination: {
          page,
          limit,
          total: parseInt(countResult.rows[0]?.count ?? "0", 10),
        },
      });
    },
  });
}
