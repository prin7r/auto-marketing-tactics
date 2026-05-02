import type { FastifyInstance } from "fastify";
import { getDailyOpsUsed } from "../clients/google-ads.js";
import { getOperatorUnitsBalance } from "../clients/yandex-direct.js";
import { config } from "../config.js";

export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get("/health", async (_req, reply) => {
    return reply.send({
      status: "ok",
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      version: "1.0.0",
    });
  });

  app.get("/health/detailed", async (_req, reply) => {
    const ydUnits = getOperatorUnitsBalance();
    const googleOpsUsed = getDailyOpsUsed();

    return reply.send({
      status: "ok",
      timestamp: new Date().toISOString(),
      platforms: {
        google_ads: {
          configured: Boolean(config.GOOGLE_ADS_DEVELOPER_TOKEN),
          daily_ops_used: googleOpsUsed,
          daily_ops_limit: config.GOOGLE_ADS_DAILY_OPS_LIMIT,
          ops_pct: Math.round(
            (googleOpsUsed / config.GOOGLE_ADS_DAILY_OPS_LIMIT) * 100
          ),
        },
        yandex_direct: {
          configured: Boolean(config.YANDEX_DIRECT_TOKEN),
          sandbox: config.YANDEX_DIRECT_SANDBOX,
          operator_units_remaining:
            ydUnits === Infinity ? "not_yet_polled" : ydUnits,
        },
        microsoft_ads: {
          configured: Boolean(config.MICROSOFT_ADS_DEVELOPER_TOKEN),
        },
        erid_ord: {
          provider: config.ERID_MEDIATOR_PROVIDER,
          mediator_id: config.ERID_MEDIATOR_ID,
        },
      },
    });
  });
}
