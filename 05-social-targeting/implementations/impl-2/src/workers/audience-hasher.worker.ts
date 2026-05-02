/**
 * Audience Hasher + Upload Worker
 * - SHA-256 normalizes + hashes PII per platform spec
 * - Uploads hashed audiences to each platform
 * - Raw PII only lives in the BullMQ job payload (in Redis) — never written to PostgreSQL
 * - ФЗ-152: audience_members table stores only hashes; raw purged after AUDIENCE_RETENTION_DAYS
 *
 * Meta spec: email lowercase trim, phone digits-only, drop leading +
 * LinkedIn: email lowercase trim SHA-256
 * TikTok: email lowercase trim SHA-256, phone digits E.164 SHA-256
 * VK: email lowercase trim SHA-256
 */

import { Queue, Worker, type Job } from "bullmq";
import { getRedis } from "../redis.js";
import { getPool } from "../db.js";
import { MetaClient } from "../clients/meta.js";
import { VkAdsClient } from "../clients/vk-ads.js";
import { LinkedInClient } from "../clients/linkedin.js";
import { TikTokClient } from "../clients/tiktok.js";
import { batchHashEmails, batchHashPhones } from "../lib/hash.js";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const QUEUE_NAME = "audience-hasher";

interface AudienceHashJobData {
  audienceId: string;
  name: string;
  platforms: ("meta" | "vk" | "linkedin" | "tiktok")[];
  emails: string[];
  phones: string[];
}

export const audienceHasherQueue = new Queue<AudienceHashJobData>(QUEUE_NAME, {
  connection: getRedis(),
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 3000 },
    removeOnComplete: 200,
    removeOnFail: 50,
  },
});

export function startAudienceHasherWorker(): Worker {
  const worker = new Worker<AudienceHashJobData>(
    QUEUE_NAME,
    async (job: Job<AudienceHashJobData>) => {
      const { audienceId, name, platforms, emails, phones } = job.data;
      logger.info(
        { audienceId, platforms, emailCount: emails.length, phoneCount: phones.length },
        "[AUDIENCE_HASHER] Processing audience upload job"
      );

      const pool = getPool();
      const externalIds: Record<string, string> = {};

      for (const platform of platforms) {
        try {
          let externalId: string | null = null;

          switch (platform) {
            case "meta": {
              const meta = new MetaClient();
              // Create the custom audience first
              const audience = await meta.createCustomAudience({
                name,
                subtype: "CUSTOM",
                customer_file_source: "USER_PROVIDED_ONLY",
              });

              // Build schema + hashed data matrix
              const schemaFields: string[] = [];
              const dataRows: string[][] = [];

              const hashedEmails = batchHashEmails(emails, "meta");
              const hashedPhones = batchHashPhones(phones, "meta");

              const maxLen = Math.max(hashedEmails.length, hashedPhones.length);
              if (hashedEmails.length) schemaFields.push("EMAIL");
              if (hashedPhones.length) schemaFields.push("PHONE");

              for (let i = 0; i < maxLen; i++) {
                const row: string[] = [];
                if (hashedEmails.length) row.push(hashedEmails[i] ?? "");
                if (hashedPhones.length) row.push(hashedPhones[i] ?? "");
                if (row.some((v) => v !== "")) dataRows.push(row);
              }

              await meta.addCustomAudienceMembers(audience.id, schemaFields, dataRows);
              externalId = audience.id;
              break;
            }

            case "vk": {
              const vk = new VkAdsClient();
              const group = await vk.createRetargetingGroup({
                name,
                lifetime: config.AUDIENCE_RETENTION_DAYS,
              });

              const hashedEmails = batchHashEmails(emails, "vk");
              const hashedPhones = batchHashPhones(phones, "vk");
              const contacts = [...hashedEmails, ...hashedPhones].join("\n");

              await vk.importTargetContacts(group.id, contacts);
              externalId = String(group.id);
              break;
            }

            case "linkedin": {
              const li = new LinkedInClient();
              const hashedEmails = batchHashEmails(emails, "linkedin");

              const audience = await li.createMatchedAudience({
                name,
                type: "LIST",
                listPayload: {
                  schema: ["SHA256_EMAIL"],
                  data: hashedEmails.map((e) => [e]),
                },
              });
              externalId = audience.id;
              break;
            }

            case "tiktok": {
              const tt = new TikTokClient();
              const customAudience = await tt.createCustomAudience({
                audience_name: name,
                audience_type: "CUSTOMER_FILE_VALUE",
              });

              const hashedEmails = batchHashEmails(emails, "tiktok");
              const hashedPhones = batchHashPhones(phones, "tiktok");

              if (hashedEmails.length) {
                await tt.uploadAudienceFile({
                  audience_id: customAudience.audience_id,
                  id_type: "EMAIL_SHA256",
                  data: hashedEmails,
                });
              }

              if (hashedPhones.length) {
                await tt.uploadAudienceFile({
                  audience_id: customAudience.audience_id,
                  id_type: "PHONE_SHA256",
                  data: hashedPhones,
                });
              }

              externalId = customAudience.audience_id;
              break;
            }
          }

          if (externalId) {
            externalIds[platform] = externalId;
            logger.info(
              { audienceId, platform, externalId },
              "[AUDIENCE_HASHER] Uploaded to platform"
            );
          }

          // Store only hashes in DB (never raw PII) — ФЗ-152 compliance
          const allHashedEmails = batchHashEmails(emails, platform);
          const allHashedPhones = batchHashPhones(phones as string[], platform);

          for (const hash of [...allHashedEmails, ...allHashedPhones]) {
            if (!hash) continue;
            await pool.query(
              `INSERT INTO audience_members (audience_id, hash_value, platform, inserted_at)
               VALUES ($1, $2, $3, NOW())
               ON CONFLICT DO NOTHING`,
              [audienceId, hash, platform]
            );
          }
        } catch (err) {
          logger.error({ err, platform, audienceId }, "[AUDIENCE_HASHER] Platform upload failed");
        }
      }

      // Update audience status and external IDs
      await pool.query(
        `UPDATE audiences
         SET status = 'active', external_ids = $2, updated_at = NOW()
         WHERE id = $1`,
        [audienceId, JSON.stringify(externalIds)]
      );

      logger.info(
        { audienceId, externalIds },
        "[AUDIENCE_HASHER] Audience upload complete"
      );
    },
    {
      connection: getRedis(),
      concurrency: config.WORKER_CONCURRENCY,
    }
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "[AUDIENCE_HASHER] Job failed");
  });

  return worker;
}
