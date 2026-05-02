import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { pool } from "../db.js";
import { applyKeywordBids } from "../clients/google-ads.js";
import { setBids as ydSetBids } from "../clients/yandex-direct.js";
import { logger } from "../lib/logger.js";

// ─── Schemas ──────────────────────────────────────────────────────────────────

const BidRuleBody = z.object({
  name: z.string().min(1),
  platform: z.enum(["google", "yandex", "all"]),
  campaign_id: z.string().optional(),
  condition: z.object({
    metric: z.enum(["cpa", "roas", "ctr", "conversion_rate", "cost"]),
    operator: z.enum(["gt", "lt", "gte", "lte", "eq"]),
    threshold: z.number(),
    window_days: z.number().int().min(1).max(90).default(7),
  }),
  action: z.object({
    type: z.enum(["adjust_bid_pct", "set_bid_absolute", "pause", "enable"]),
    value: z.number().optional(),
    /** Max multiplier cap (e.g. 3.0 = max 3x original bid) */
    cap_multiplier: z.number().positive().default(3),
    /** Min bid in currency micros */
    min_bid_micros: z.number().nonnegative().default(10_000),
    /** Max bid in currency micros */
    max_bid_micros: z.number().positive().default(500_000_000),
  }),
  is_active: z.boolean().default(true),
});

type BidRuleBody = z.infer<typeof BidRuleBody>;

const ApplyBidsBody = z.object({
  rule_id: z.string().optional(),
  campaign_id: z.string().optional(),
  dry_run: z.boolean().default(false),
});

// ─── Bid adjustment math ─────────────────────────────────────────────────────

function clampBid(
  newBidMicros: number,
  originalBidMicros: number,
  minBidMicros: number,
  maxBidMicros: number,
  capMultiplier: number
): number {
  const cappedMax = Math.min(maxBidMicros, originalBidMicros * capMultiplier);
  return Math.max(minBidMicros, Math.min(cappedMax, newBidMicros));
}

// ─── Routes ───────────────────────────────────────────────────────────────────

export async function biddingRoutes(app: FastifyInstance): Promise<void> {
  /**
   * POST /bidding/rules
   * Create a bid adjustment rule (rule is stored; applied by worker or /bidding/apply).
   */
  app.post<{ Body: BidRuleBody }>("/bidding/rules", {
    handler: async (request, reply) => {
      const parsed = BidRuleBody.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }

      const body = parsed.data;

      const result = await pool.query<{ id: string }>(
        `INSERT INTO bid_rules (name, platform, campaign_id, condition_json, action_json, is_active)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id`,
        [
          body.name,
          body.platform,
          body.campaign_id ?? null,
          JSON.stringify(body.condition),
          JSON.stringify(body.action),
          body.is_active,
        ]
      );

      logger.info(
        { ruleId: result.rows[0]?.id, name: body.name },
        "[BIDDING] bid rule created"
      );

      return reply.status(201).send({
        id: result.rows[0]?.id,
        name: body.name,
        platform: body.platform,
        is_active: body.is_active,
      });
    },
  });

  /**
   * GET /bidding/rules
   * List all active bid rules.
   */
  app.get("/bidding/rules", {
    handler: async (_request, reply) => {
      const result = await pool.query(
        "SELECT * FROM bid_rules ORDER BY created_at DESC"
      );
      return reply.send({ data: result.rows });
    },
  });

  /**
   * POST /bidding/apply
   * Apply bid adjustments for all active rules (or specific rule/campaign).
   * In dry_run mode, returns what would change without mutating anything.
   */
  app.post<{ Body: z.infer<typeof ApplyBidsBody> }>("/bidding/apply", {
    handler: async (request, reply) => {
      const parsed = ApplyBidsBody.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }

      const { rule_id, campaign_id, dry_run } = parsed.data;

      // Fetch rules to apply
      let rulesQuery =
        "SELECT * FROM bid_rules WHERE is_active = true";
      const rulesParams: unknown[] = [];

      if (rule_id) {
        rulesParams.push(rule_id);
        rulesQuery += ` AND id = $${rulesParams.length}`;
      }
      if (campaign_id) {
        rulesParams.push(campaign_id);
        rulesQuery += ` AND (campaign_id = $${rulesParams.length} OR campaign_id IS NULL)`;
      }

      const rulesResult = await pool.query(rulesQuery, rulesParams);
      const rules = rulesResult.rows as Array<{
        id: string;
        name: string;
        platform: string;
        campaign_id: string | null;
        condition_json: Record<string, unknown>;
        action_json: Record<string, unknown>;
      }>;

      if (rules.length === 0) {
        return reply.send({ applied: 0, adjustments: [], dry_run });
      }

      const adjustments: Array<{
        platform: string;
        keyword_id: string;
        original_bid_micros: number;
        new_bid_micros: number;
        rule_id: string;
        reason: string;
      }> = [];

      for (const rule of rules) {
        const action = rule.action_json as BidRuleBody["action"];
        const condition = rule.condition_json as BidRuleBody["condition"];

        // Fetch keywords with performance data that trigger the condition
        const perfQuery = `
          SELECT
            k.id,
            k.platform,
            k.external_keyword_id,
            k.current_bid_micros,
            pd.${condition.metric} as metric_value
          FROM keywords k
          JOIN performance_daily pd ON k.id = pd.keyword_id
          WHERE pd.date >= CURRENT_DATE - INTERVAL '${condition.window_days} days'
          ${rule.campaign_id ? "AND k.campaign_id = $1" : ""}
          ${rule.platform !== "all" ? `AND k.platform = '${rule.platform}'` : ""}
          GROUP BY k.id, k.platform, k.external_keyword_id, k.current_bid_micros,
                   pd.${condition.metric}
          HAVING ${buildMetricHaving(condition)}
        `;

        const perfParams = rule.campaign_id ? [rule.campaign_id] : [];
        const keywords = await pool.query(perfQuery, perfParams).catch((err) => {
          logger.warn({ err, rule: rule.id }, "[BIDDING] perf query failed");
          return { rows: [] };
        });

        for (const kw of keywords.rows as Array<{
          id: string;
          platform: string;
          external_keyword_id: string;
          current_bid_micros: number;
          metric_value: number;
        }>) {
          let newBidMicros = kw.current_bid_micros;

          if (action.type === "adjust_bid_pct" && action.value != null) {
            newBidMicros = Math.round(
              kw.current_bid_micros * (1 + action.value / 100)
            );
          } else if (
            action.type === "set_bid_absolute" &&
            action.value != null
          ) {
            newBidMicros = action.value;
          }

          newBidMicros = clampBid(
            newBidMicros,
            kw.current_bid_micros,
            action.min_bid_micros,
            action.max_bid_micros,
            action.cap_multiplier
          );

          if (newBidMicros !== kw.current_bid_micros) {
            adjustments.push({
              platform: kw.platform,
              keyword_id: kw.external_keyword_id,
              original_bid_micros: kw.current_bid_micros,
              new_bid_micros: newBidMicros,
              rule_id: rule.id,
              reason: `${condition.metric} ${condition.operator} ${condition.threshold}`,
            });
          }
        }
      }

      if (dry_run) {
        return reply.send({
          applied: 0,
          would_apply: adjustments.length,
          adjustments,
          dry_run: true,
        });
      }

      // Apply real adjustments
      const googleAdjs = adjustments
        .filter((a) => a.platform === "google")
        .map((a) => {
          const [adGroupId, criterionId] = a.keyword_id.split("~");
          return {
            adGroupId: adGroupId ?? "",
            criterionId: criterionId ?? "",
            bidMicros: a.new_bid_micros,
          };
        });

      const yandexAdjs = adjustments.filter((a) => a.platform === "yandex");

      await Promise.all([
        googleAdjs.length > 0
          ? applyKeywordBids(googleAdjs)
          : Promise.resolve(),
        yandexAdjs.length > 0
          ? ydSetBids(
              yandexAdjs.map((a) => ({
                KeywordId: parseInt(a.keyword_id, 10),
                Bid: a.new_bid_micros,
              }))
            )
          : Promise.resolve(),
      ]);

      // Update local bid records and audit log
      if (adjustments.length > 0) {
        const updateClient = await pool.connect();
        try {
          await updateClient.query("BEGIN");
          for (const adj of adjustments) {
            await updateClient.query(
              `UPDATE keywords SET current_bid_micros = $1, updated_at = NOW()
               WHERE external_keyword_id = $2 AND platform = $3`,
              [adj.new_bid_micros, adj.keyword_id, adj.platform]
            );
            await updateClient.query(
              `INSERT INTO bid_audit_log
                 (keyword_id, platform, old_bid_micros, new_bid_micros, rule_id, reason)
               SELECT id, $2, $3, $4, $5, $6
               FROM keywords
               WHERE external_keyword_id = $1 AND platform = $2`,
              [
                adj.keyword_id,
                adj.platform,
                adj.original_bid_micros,
                adj.new_bid_micros,
                adj.rule_id,
                adj.reason,
              ]
            );
          }
          await updateClient.query("COMMIT");
        } catch (err) {
          await updateClient.query("ROLLBACK");
          logger.error({ err }, "[BIDDING] failed to update audit log");
        } finally {
          updateClient.release();
        }
      }

      logger.info(
        { applied: adjustments.length },
        "[BIDDING] bid adjustments applied"
      );

      return reply.send({
        applied: adjustments.length,
        adjustments,
        dry_run: false,
      });
    },
  });
}

function buildMetricHaving(
  condition: BidRuleBody["condition"]
): string {
  const opMap: Record<string, string> = {
    gt: ">",
    lt: "<",
    gte: ">=",
    lte: "<=",
    eq: "=",
  };
  const op = opMap[condition.operator] ?? "=";
  return `AVG(pd.${condition.metric}) ${op} ${condition.threshold}`;
}
