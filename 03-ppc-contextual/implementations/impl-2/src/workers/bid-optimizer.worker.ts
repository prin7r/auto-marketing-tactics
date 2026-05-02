/**
 * Bid Optimizer Worker
 *
 * BullMQ worker — rule-based bid adjustments on CPA/ROAS targets.
 * Runs after sync workers complete (depends on fresh performance data).
 *
 * Strategy:
 * 1. Pull all active bid rules from DB
 * 2. For each rule, query keyword performance over the window
 * 3. Calculate optimal bid using target CPA or target ROAS formula
 * 4. Apply safety clamps (min/max/cap)
 * 5. Write adjustments via Google Ads API + Yandex.Direct API
 * 6. Audit log every change
 *
 * Queue: bid-optimizer
 */
import { Worker, Queue, type Job } from "bullmq";
import { config } from "../config.js";
import { pool } from "../db.js";
import { applyKeywordBids } from "../clients/google-ads.js";
import { setBids as ydSetBids } from "../clients/yandex-direct.js";
import { logger } from "../lib/logger.js";

export const QUEUE_NAME = "bid-optimizer";

// ─── Queue ────────────────────────────────────────────────────────────────────

export const bidOptimizerQueue = new Queue(QUEUE_NAME, {
  connection: { url: config.REDIS_URL },
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 20_000 },
    removeOnComplete: 100,
    removeOnFail: 500,
  },
});

export async function scheduleBidOptimizer(): Promise<void> {
  // Hourly bid optimization — runs after sync (offset by 30 min)
  await bidOptimizerQueue.add(
    "optimize:bids",
    {},
    {
      repeat: { cron: "30 * * * *" },
      jobId: "hourly-bid-optimization",
    }
  );

  logger.info("[BID_OPTIMIZER] Scheduled hourly bid optimization");
}

// ─── Worker ───────────────────────────────────────────────────────────────────

export function startBidOptimizerWorker(): Worker {
  const worker = new Worker(
    QUEUE_NAME,
    async (job: Job) => {
      logger.info(
        { jobName: job.name, jobId: job.id },
        "[BID_OPTIMIZER] processing job"
      );

      if (job.name === "optimize:bids") {
        await optimizeBids();
      }
    },
    {
      connection: { url: config.REDIS_URL },
      concurrency: 1,
    }
  );

  worker.on("completed", (job) => {
    logger.info({ jobId: job.id }, "[BID_OPTIMIZER] job completed");
  });

  worker.on("failed", (job, err) => {
    logger.error(
      { jobId: job?.id, err },
      "[BID_OPTIMIZER] job failed"
    );
  });

  return worker;
}

// ─── Bid optimization logic ───────────────────────────────────────────────────

interface BidRule {
  id: string;
  name: string;
  platform: string;
  campaign_id: string | null;
  condition_json: {
    metric: string;
    operator: string;
    threshold: number;
    window_days: number;
  };
  action_json: {
    type: string;
    value?: number;
    cap_multiplier: number;
    min_bid_micros: number;
    max_bid_micros: number;
  };
}

interface KeywordPerf {
  id: string;
  platform: string;
  external_keyword_id: string;
  current_bid_micros: number;
  avg_cpa: number | null;
  avg_roas: number | null;
  avg_ctr: number | null;
  avg_conversion_rate: number | null;
  avg_cost: number | null;
}

async function optimizeBids(): Promise<void> {
  const rulesResult = await pool.query<BidRule>(
    "SELECT * FROM bid_rules WHERE is_active = true ORDER BY created_at ASC"
  );

  const rules = rulesResult.rows;

  if (rules.length === 0) {
    logger.info("[BID_OPTIMIZER] no active bid rules");
    return;
  }

  let totalAdjustments = 0;

  for (const rule of rules) {
    const adjustments = await processRule(rule);
    if (adjustments.length === 0) continue;

    // Split by platform
    const googleAdjs = adjustments.filter((a) => a.platform === "google");
    const ydAdjs = adjustments.filter((a) => a.platform === "yandex");

    await Promise.all([
      googleAdjs.length > 0
        ? applyKeywordBids(
            googleAdjs.map((a) => {
              const [adGroupId, criterionId] = a.external_keyword_id.split("~");
              return {
                adGroupId: adGroupId ?? "",
                criterionId: criterionId ?? "",
                bidMicros: a.new_bid_micros,
              };
            })
          )
        : Promise.resolve(),

      ydAdjs.length > 0
        ? ydSetBids(
            ydAdjs.map((a) => ({
              KeywordId: parseInt(a.external_keyword_id, 10),
              Bid: a.new_bid_micros,
            }))
          )
        : Promise.resolve(),
    ]);

    // Audit log
    const auditClient = await pool.connect();
    try {
      await auditClient.query("BEGIN");

      for (const adj of adjustments) {
        await auditClient.query(
          `UPDATE keywords SET current_bid_micros = $1, updated_at = NOW()
           WHERE id = $2`,
          [adj.new_bid_micros, adj.id]
        );

        await auditClient.query(
          `INSERT INTO bid_audit_log
             (keyword_id, platform, old_bid_micros, new_bid_micros, rule_id, reason)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            adj.id,
            adj.platform,
            adj.current_bid_micros,
            adj.new_bid_micros,
            rule.id,
            buildReason(rule),
          ]
        );
      }

      await auditClient.query("COMMIT");
    } catch (err) {
      await auditClient.query("ROLLBACK");
      logger.error({ err, ruleId: rule.id }, "[BID_OPTIMIZER] audit log error");
    } finally {
      auditClient.release();
    }

    totalAdjustments += adjustments.length;
    logger.info(
      { ruleId: rule.id, name: rule.name, adjustments: adjustments.length },
      "[BID_OPTIMIZER] rule applied"
    );
  }

  logger.info(
    { totalAdjustments, rules: rules.length },
    "[BID_OPTIMIZER] optimization complete"
  );
}

async function processRule(
  rule: BidRule
): Promise<
  Array<{
    id: string;
    platform: string;
    external_keyword_id: string;
    current_bid_micros: number;
    new_bid_micros: number;
  }>
> {
  const cond = rule.condition_json;
  const action = rule.action_json;

  const platformFilter =
    rule.platform !== "all" ? `AND k.platform = '${rule.platform}'` : "";
  const campaignFilter = rule.campaign_id
    ? `AND k.campaign_external_id = '${rule.campaign_id}'`
    : "";

  const query = `
    SELECT
      k.id,
      k.platform,
      k.external_keyword_id,
      k.current_bid_micros,
      AVG(pd.cpa) AS avg_cpa,
      AVG(pd.roas) AS avg_roas,
      CASE WHEN SUM(pd.impressions) > 0
           THEN SUM(pd.clicks)::float / SUM(pd.impressions) ELSE 0 END AS avg_ctr,
      CASE WHEN SUM(pd.clicks) > 0
           THEN SUM(pd.conversions)::float / SUM(pd.clicks) ELSE 0 END AS avg_conversion_rate,
      AVG(pd.cost_micros) AS avg_cost
    FROM keywords k
    JOIN performance_daily pd ON pd.keyword_id = k.id AND pd.platform = k.platform
    WHERE pd.date >= CURRENT_DATE - INTERVAL '${cond.window_days} days'
    AND k.status NOT IN ('removed', 'paused')
    ${platformFilter}
    ${campaignFilter}
    GROUP BY k.id, k.platform, k.external_keyword_id, k.current_bid_micros
    HAVING ${buildHavingClause(cond)}
  `;

  const result = await pool.query<KeywordPerf>(query).catch((err) => {
    logger.warn({ err, ruleId: rule.id }, "[BID_OPTIMIZER] perf query failed");
    return { rows: [] };
  });

  const adjustments = [];

  for (const kw of result.rows) {
    const newBid = calculateNewBid(kw, action);
    if (newBid !== kw.current_bid_micros) {
      adjustments.push({
        id: kw.id,
        platform: kw.platform,
        external_keyword_id: kw.external_keyword_id,
        current_bid_micros: kw.current_bid_micros,
        new_bid_micros: newBid,
      });
    }
  }

  return adjustments;
}

function calculateNewBid(
  kw: KeywordPerf,
  action: BidRule["action_json"]
): number {
  let newBid = kw.current_bid_micros;

  if (action.type === "adjust_bid_pct" && action.value != null) {
    newBid = Math.round(kw.current_bid_micros * (1 + action.value / 100));
  } else if (action.type === "set_bid_absolute" && action.value != null) {
    newBid = action.value;
  }

  // Safety clamps
  const maxBid = Math.min(
    action.max_bid_micros,
    kw.current_bid_micros * action.cap_multiplier
  );
  newBid = Math.max(action.min_bid_micros, Math.min(maxBid, newBid));

  return newBid;
}

function buildHavingClause(
  cond: BidRule["condition_json"]
): string {
  const opMap: Record<string, string> = {
    gt: ">",
    lt: "<",
    gte: ">=",
    lte: "<=",
    eq: "=",
  };
  const op = opMap[cond.operator] ?? "=";

  const metricExpr: Record<string, string> = {
    cpa: "AVG(pd.cpa)",
    roas: "AVG(pd.roas)",
    ctr: "CASE WHEN SUM(pd.impressions) > 0 THEN SUM(pd.clicks)::float / SUM(pd.impressions) ELSE 0 END",
    conversion_rate:
      "CASE WHEN SUM(pd.clicks) > 0 THEN SUM(pd.conversions)::float / SUM(pd.clicks) ELSE 0 END",
    cost: "AVG(pd.cost_micros)",
  };

  const expr = metricExpr[cond.metric] ?? `AVG(pd.${cond.metric})`;
  return `${expr} ${op} ${cond.threshold}`;
}

function buildReason(rule: BidRule): string {
  const c = rule.condition_json;
  return `Rule "${rule.name}": ${c.metric} ${c.operator} ${c.threshold} over ${c.window_days}d`;
}
