/**
 * ERID Registrar Worker — МТС ОРД creative + contract registration
 * Job: "register-erid"
 *
 * ФЗ-38 compliance: EVERY paid influencer post in Russia MUST have ERID before publishing.
 * Fine: ₽100,000–500,000 per unmarked post.
 * This worker is the compliance gate — it blocks campaigns on failure.
 */

import { Worker, Job } from "bullmq";
import Redis from "ioredis";
import { Pool } from "pg";
import { MtsOrdClient } from "../clients/mts-ord.js";
import { getLogger } from "../lib/logger.js";

const log = getLogger().child({ module: "worker:erid-registrar" });

export interface EridRegistrarJob {
  eridRegistrationId: string; // DB row ID to update
  mtsContractId: string;
  advertiserId: string;
  advertiserLegal: string;
  creativeTitle: string;
  creativeText: string;
  mediaUrls?: string[];
  platform: string;
  targetUrl?: string;
}

export function createEridRegistrarWorker(opts: {
  redis: Redis;
  db: Pool;
  mtsOrd: MtsOrdClient;
}): Worker {
  return new Worker<EridRegistrarJob>(
    "register-erid",
    async (job: Job<EridRegistrarJob>) => {
      const {
        eridRegistrationId,
        mtsContractId,
        advertiserId,
        advertiserLegal,
        creativeTitle,
        creativeText,
        mediaUrls,
        platform,
        targetUrl,
      } = job.data;

      log.info({ eridRegistrationId, platform }, "ERID registration started");

      let creative;
      try {
        creative = await opts.mtsOrd.registerCreative({
          contractId: mtsContractId,
          advertiserId,
          title: creativeTitle,
          text: creativeText,
          mediaUrls,
          platform,
          targetUrl,
        });
      } catch (err) {
        // Registration failure BLOCKS the campaign (ФЗ-38 compliance gate)
        await opts.db.query(
          `UPDATE erid_registrations
           SET registration_status = 'rejected', updated_at = NOW()
           WHERE id = $1`,
          [eridRegistrationId]
        );

        await opts.db.query(
          `INSERT INTO alerts (alert_type, severity, title, description, related_id)
           VALUES ('erid_rejected', 'critical', $1, $2, $3)`,
          [
            `ERID registration FAILED — campaign blocked (ФЗ-38)`,
            `Creative registration with МТС ОРД failed: ${String(err)}. Campaign is BLOCKED per ФЗ-38 compliance policy.`,
            eridRegistrationId,
          ]
        );

        throw new Error(`ERID registration failed: ${String(err)}`);
      }

      const disclosure = MtsOrdClient.buildDisclosure(creative.eridToken, advertiserLegal);

      await opts.db.query(
        `UPDATE erid_registrations
         SET mts_creative_id = $1,
             erid_token = $2,
             erid_disclosure = $3,
             registration_status = $4,
             updated_at = NOW()
         WHERE id = $5`,
        [
          creative.creativeId,
          creative.eridToken,
          disclosure,
          creative.status,
          eridRegistrationId,
        ]
      );

      log.info(
        { eridRegistrationId, eridToken: creative.eridToken, status: creative.status },
        "ERID registered successfully — disclosure ready for influencer"
      );

      return {
        eridToken: creative.eridToken,
        disclosure,
        status: creative.status,
      };
    },
    {
      connection: opts.redis,
      concurrency: 5,
      // Retry on transient API failures
      limiter: { max: 10, duration: 60_000 },
    }
  );
}
