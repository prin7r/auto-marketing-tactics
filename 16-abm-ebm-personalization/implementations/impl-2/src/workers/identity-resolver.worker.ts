/**
 * Identity Resolver Worker
 * Batch-processes queued anonymous IDs for Clearbit + Demandbase IP enrichment.
 * Runs concurrently with configurable concurrency (WORKER_IDENTITY_RESOLVER_CONCURRENCY).
 */

import { Worker, Queue } from "bullmq";
import type { Job } from "bullmq";
import { Pool } from "pg";
import { Redis } from "ioredis";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";
import { enrichByDomain } from "../clients/clearbit.js";
import { getAccountByDomain } from "../clients/demandbase.js";
import { identify, group } from "../clients/rudderstack.js";

export const IDENTITY_QUEUE_NAME = "identity-resolver";

interface IdentityResolverJob {
  anonymousId: string;
  /** SHA-256 of the IP — used for audit trail only */
  ipHash: string;
  /** If domain is known from a previous partial match */
  domain?: string;
}

async function processIdentityJob(
  job: Job<IdentityResolverJob>,
  db: Pool
): Promise<void> {
  const { anonymousId, domain } = job.data;

  if (!domain) {
    logger.debug({ anonymousId }, "[IDENTITY_RESOLVER] no domain — skipping enrichment");
    return;
  }

  logger.info({ anonymousId, domain }, "[IDENTITY_RESOLVER] enriching account");

  // Clearbit domain enrichment
  const company = await enrichByDomain(domain);

  // Demandbase buying stage + intent
  const dbAccount = await getAccountByDomain(domain);

  if (!company && !dbAccount) {
    logger.debug({ domain }, "[IDENTITY_RESOLVER] no enrichment data found");
    return;
  }

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + config.DATA_RETENTION_DAYS);

  await db.query(
    `INSERT INTO account_identifications
       (anonymous_id, ip_hash, company_name, domain, industry,
        employee_range, country, buying_stage, intent_score, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     ON CONFLICT (anonymous_id) DO UPDATE SET
       company_name = COALESCE(EXCLUDED.company_name, account_identifications.company_name),
       domain = COALESCE(EXCLUDED.domain, account_identifications.domain),
       industry = COALESCE(EXCLUDED.industry, account_identifications.industry),
       employee_range = COALESCE(EXCLUDED.employee_range, account_identifications.employee_range),
       country = COALESCE(EXCLUDED.country, account_identifications.country),
       buying_stage = COALESCE(EXCLUDED.buying_stage, account_identifications.buying_stage),
       intent_score = COALESCE(EXCLUDED.intent_score, account_identifications.intent_score),
       expires_at = EXCLUDED.expires_at,
       updated_at = NOW()`,
    [
      anonymousId,
      job.data.ipHash,
      company?.name ?? dbAccount?.name ?? null,
      domain,
      company?.industry ?? dbAccount?.industry ?? null,
      company?.employeesRange ?? null,
      company?.country ?? dbAccount?.country ?? null,
      dbAccount?.buyingStage ?? null,
      dbAccount?.intentScore ?? null,
      expiresAt.toISOString(),
    ]
  );

  // Push to RudderStack CDP
  identify({
    userId: anonymousId,
    traits: {
      company: company?.name ?? dbAccount?.name,
      domain,
      industry: company?.industry,
    },
  });

  if (company?.name) {
    group({
      userId: anonymousId,
      groupId: domain,
      traits: {
        name: company.name,
        industry: company.industry,
        employeesRange: company.employeesRange,
        buyingStage: dbAccount?.buyingStage,
      },
    });
  }

  logger.info({ anonymousId, domain }, "[IDENTITY_RESOLVER] enrichment complete");
}

export function createIdentityQueue(redis: Redis): Queue<IdentityResolverJob> {
  return new Queue<IdentityResolverJob>(IDENTITY_QUEUE_NAME, {
    connection: redis,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: "exponential", delay: 5_000 },
    },
  });
}

export async function startIdentityResolverWorker(): Promise<void> {
  const redis = new Redis(config.REDIS_URL, { maxRetriesPerRequest: null });
  const db = new Pool({ connectionString: config.DATABASE_URL });

  const worker = new Worker<IdentityResolverJob>(
    IDENTITY_QUEUE_NAME,
    async (job) => processIdentityJob(job, db),
    {
      connection: redis,
      concurrency: config.WORKER_IDENTITY_RESOLVER_CONCURRENCY,
    }
  );

  worker.on("completed", (job) => {
    logger.debug({ jobId: job.id }, "[IDENTITY_RESOLVER] job completed");
  });
  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "[IDENTITY_RESOLVER] job failed");
  });

  logger.info(
    { concurrency: config.WORKER_IDENTITY_RESOLVER_CONCURRENCY },
    "[IDENTITY_RESOLVER] worker started"
  );

  process.on("SIGTERM", async () => {
    await worker.close();
    await db.end();
    redis.disconnect();
    process.exit(0);
  });
}

// Entry point
startIdentityResolverWorker().catch((err) => {
  logger.error(err, "[IDENTITY_RESOLVER] fatal startup error");
  process.exit(1);
});
