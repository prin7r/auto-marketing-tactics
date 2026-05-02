/**
 * Influencer Fraud Check Worker — TrendHERO fake follower detection
 * Job: "fraud-check"
 * Runs after HypeAuditor vetting for deeper verification.
 */

import { Worker, Job } from "bullmq";
import Redis from "ioredis";
import { Pool } from "pg";
import { TrendHeroClient } from "../clients/trendhero.js";
import { getLogger } from "../lib/logger.js";

const log = getLogger().child({ module: "worker:influencer-fraud-check" });

export interface FraudCheckJob {
  influencerId: string;
  username: string;
  platform: "instagram" | "tiktok" | "youtube";
  maxFakePercent?: number;
}

export function createInfluencerFraudCheckWorker(opts: {
  redis: Redis;
  db: Pool;
  trendHero: TrendHeroClient;
}): Worker {
  return new Worker<FraudCheckJob>(
    "fraud-check",
    async (job: Job<FraudCheckJob>) => {
      const { influencerId, username, platform, maxFakePercent } = job.data;

      // TrendHERO only supports IG/TikTok/YT
      const supportedPlatforms = ["instagram", "tiktok", "youtube"] as const;
      type SupportedPlatform = (typeof supportedPlatforms)[number];
      if (!supportedPlatforms.includes(platform as SupportedPlatform)) {
        log.debug({ influencerId, platform }, "platform not supported by TrendHERO, skipping");
        return { skipped: true, reason: "unsupported platform for TrendHERO" };
      }

      const check = await opts.trendHero.checkFakeFollowers(
        username,
        platform as SupportedPlatform
      );

      const isSafe = opts.trendHero.isSafe(check, maxFakePercent);

      await opts.db.query(
        `UPDATE influencers
         SET trendhero_fake_percent = $1,
             trendhero_risk_level = $2,
             trendhero_check_id = $3,
             vet_passed = CASE
               WHEN $4 = FALSE THEN FALSE
               ELSE vet_passed
             END,
             vet_notes = CASE
               WHEN $4 = FALSE THEN $5
               ELSE vet_notes
             END,
             updated_at = NOW()
         WHERE id = $6`,
        [
          check.fakeFollowerPercent,
          check.riskLevel,
          check.checkId,
          isSafe,
          isSafe
            ? null
            : `TrendHERO: ${check.fakeFollowerPercent}% fake followers (${check.riskLevel} risk) — vetting revoked`,
          influencerId,
        ]
      );

      if (!isSafe) {
        await opts.db.query(
          `INSERT INTO alerts (alert_type, severity, title, description, related_id)
           VALUES ('fraud_detected', 'warning', $1, $2, $3)`,
          [
            `Influencer fraud detected: @${username}`,
            `TrendHERO: ${check.fakeFollowerPercent}% fake followers, risk: ${check.riskLevel}. Vetting revoked.`,
            influencerId,
          ]
        );
        log.warn(
          { username, fakePercent: check.fakeFollowerPercent, risk: check.riskLevel },
          "influencer fraud detected — vetting revoked"
        );
      } else {
        log.info(
          { username, fakePercent: check.fakeFollowerPercent, risk: check.riskLevel },
          "influencer fraud check passed"
        );
      }

      return {
        checkId: check.checkId,
        fakeFollowerPercent: check.fakeFollowerPercent,
        riskLevel: check.riskLevel,
        isSafe,
      };
    },
    {
      connection: opts.redis,
      concurrency: 3,
    }
  );
}
