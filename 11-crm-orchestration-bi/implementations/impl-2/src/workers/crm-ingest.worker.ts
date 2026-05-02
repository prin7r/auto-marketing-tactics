/**
 * crm-ingest.worker
 *
 * Pulls CRM object changes from HubSpot / amoCRM / Bitrix24 via webhooks
 * and a polling fallback, then lands rows in Snowflake raw.* tables.
 *
 * BullMQ queue: "crm-ingest"
 * Jobs:
 *   - { type: "hubspot-webhook", payload: HubSpotWebhookEvent[] }
 *   - { type: "amocrm-webhook", payload: AmoWebhookEvent }
 *   - { type: "bitrix24-webhook", payload: Bx24WebhookEvent }
 *   - { type: "poll-hubspot" }  — scheduled fallback polling
 *   - { type: "poll-amocrm" }
 *   - { type: "poll-bitrix24" }
 */

import { Worker, Queue, type Job } from "bullmq";
import IORedis from "ioredis";
import { config } from "../config.js";
import { executeQuery, buildStageInsert } from "../clients/snowflake.js";
import { getDeal } from "../clients/hubspot.js";
import { getLead as getAmoLead } from "../clients/amocrm.js";
import { listLeadsSince as listBx24Since } from "../clients/bitrix24.js";
import { DWH } from "../lib/dwh-schema.js";
import { logger } from "../lib/logger.js";

export type IngestJobData =
  | { type: "hubspot-webhook"; payload: unknown[] }
  | { type: "amocrm-webhook"; payload: unknown }
  | { type: "bitrix24-webhook"; payload: unknown }
  | { type: "poll-hubspot" }
  | { type: "poll-amocrm" }
  | { type: "poll-bitrix24" };

export const INGEST_QUEUE = "crm-ingest";

export function createIngestQueue(redis: IORedis): Queue<IngestJobData> {
  return new Queue<IngestJobData>(INGEST_QUEUE, { connection: redis });
}

async function handleHubSpotWebhook(events: unknown[]): Promise<void> {
  for (const evt of events as Array<{
    objectId: number;
    subscriptionType: string;
    portalId: number;
    occurredAt: number;
  }>) {
    const row = {
      INGESTED_AT: new Date().toISOString(),
      OBJECT_ID: String(evt.objectId),
      SUBSCRIPTION_TYPE: evt.subscriptionType,
      PORTAL_ID: String(evt.portalId),
      OCCURRED_AT: new Date(evt.occurredAt).toISOString(),
      RAW_PAYLOAD: JSON.stringify(evt),
    };
    const [sql, binds] = buildStageInsert(DWH.raw.hubspotContacts, row);
    await executeQuery(sql, binds);
  }
  logger.info({ count: events.length }, "[CRM_INGEST] HubSpot webhook events staged");
}

async function handleAmoCrmWebhook(payload: unknown): Promise<void> {
  const row = {
    INGESTED_AT: new Date().toISOString(),
    RAW_PAYLOAD: JSON.stringify(payload),
  };
  const [sql, binds] = buildStageInsert(DWH.raw.amocrmLeads, row);
  await executeQuery(sql, binds);
  logger.info("[CRM_INGEST] amoCRM webhook event staged");
}

async function handleBitrix24Webhook(payload: unknown): Promise<void> {
  const row = {
    INGESTED_AT: new Date().toISOString(),
    RAW_PAYLOAD: JSON.stringify(payload),
  };
  const [sql, binds] = buildStageInsert(DWH.raw.bitrix24Leads, row);
  await executeQuery(sql, binds);
  logger.info("[CRM_INGEST] Bitrix24 webhook event staged");
}

async function pollBitrix24(): Promise<void> {
  const since = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(); // last 2h
  const leads = await listBx24Since(since);
  for (const lead of leads) {
    const row = {
      INGESTED_AT: new Date().toISOString(),
      LEAD_ID: lead.ID ?? null,
      TITLE: lead.TITLE,
      STATUS_ID: lead.STATUS_ID ?? null,
      RAW_PAYLOAD: JSON.stringify(lead),
    };
    const [sql, binds] = buildStageInsert(DWH.raw.bitrix24Leads, row);
    await executeQuery(sql, binds);
  }
  logger.info({ count: leads.length }, "[CRM_INGEST] Bitrix24 poll complete");
}

export function startIngestWorker(redis: IORedis): Worker<IngestJobData> {
  const worker = new Worker<IngestJobData>(
    INGEST_QUEUE,
    async (job: Job<IngestJobData>) => {
      switch (job.data.type) {
        case "hubspot-webhook":
          await handleHubSpotWebhook(job.data.payload);
          break;
        case "amocrm-webhook":
          await handleAmoCrmWebhook(job.data.payload);
          break;
        case "bitrix24-webhook":
          await handleBitrix24Webhook(job.data.payload);
          break;
        case "poll-hubspot":
          // HubSpot polling: in production use HubSpot native webhooks;
          // fallback polling stub — logs and skips when webhooks are configured
          logger.debug("[CRM_INGEST] HubSpot poll (using webhooks in prod)");
          break;
        case "poll-amocrm":
          logger.debug("[CRM_INGEST] amoCRM poll (using webhooks in prod)");
          break;
        case "poll-bitrix24":
          await pollBitrix24();
          break;
        default:
          logger.warn({ type: (job.data as { type: string }).type }, "[CRM_INGEST] Unknown job type");
      }
    },
    { connection: redis, concurrency: 5 }
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "[CRM_INGEST] Job failed");
  });

  logger.info("[CRM_INGEST] Worker started");
  return worker;
}
