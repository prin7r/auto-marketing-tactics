/**
 * BullMQ worker: dkim-spf-checker
 * Weekly DNS verification of DKIM, SPF, and DMARC records.
 * Alerts via logger (integrate with alerting system of choice).
 *
 * Gmail/Yahoo Feb 2024 compliance:
 *   - SPF: v=spf1 must resolve with ~all or -all
 *   - DKIM: 2048-bit key recommended, must sign with From domain
 *   - DMARC: p=quarantine or p=reject (p=none is only acceptable during warm-up)
 */
import { Worker, Queue, type Job } from "bullmq";
import { promises as dns } from "dns";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";

const QUEUE_NAME = "dkim-checker";

type DkimJob = { trigger: "weekly" | "manual"; domain?: string };

type DnsCheckResult = {
  check: string;
  domain: string;
  record: string | null;
  valid: boolean;
  issue?: string;
};

async function resolveTxt(name: string): Promise<string | null> {
  try {
    const records = await dns.resolveTxt(name);
    return records.flat().join(" ");
  } catch {
    return null;
  }
}

async function checkSpf(domain: string): Promise<DnsCheckResult> {
  const record = await resolveTxt(domain);
  const spfRecord = record?.split(" ").find((s) => s.startsWith("v=spf1")) ?? null;

  if (!spfRecord) {
    return { check: "SPF", domain, record: null, valid: false, issue: "No SPF TXT record found" };
  }

  const hasAll = spfRecord.includes("~all") || spfRecord.includes("-all");
  return {
    check: "SPF",
    domain,
    record: spfRecord,
    valid: hasAll,
    issue: hasAll ? undefined : "SPF record missing ~all or -all",
  };
}

async function checkDkim(domain: string, selector: string): Promise<DnsCheckResult> {
  const dkimDomain = `${selector}._domainkey.${domain}`;
  const record = await resolveTxt(dkimDomain);

  if (!record) {
    return { check: "DKIM", domain: dkimDomain, record: null, valid: false, issue: "No DKIM TXT record" };
  }

  const hasPublicKey = record.includes("p=") && !record.includes("p=;") && !record.includes("p= ");
  const has2048 = record.includes(";") && record.length > 400; // 2048-bit keys are long

  return {
    check: "DKIM",
    domain: dkimDomain,
    record: record.slice(0, 120) + "...",
    valid: hasPublicKey,
    issue: !hasPublicKey
      ? "DKIM public key missing or revoked (p=)"
      : !has2048
      ? "WARN: DKIM key may be shorter than 2048-bit (recommended)"
      : undefined,
  };
}

async function checkDmarc(domain: string): Promise<DnsCheckResult> {
  const dmarcDomain = `_dmarc.${domain}`;
  const record = await resolveTxt(dmarcDomain);

  if (!record) {
    return { check: "DMARC", domain: dmarcDomain, record: null, valid: false, issue: "No DMARC record" };
  }

  const policyMatch = record.match(/p=(none|quarantine|reject)/);
  const policy = policyMatch?.[1];
  const hasRua = record.includes("rua=");

  const valid = policy === "quarantine" || policy === "reject";
  return {
    check: "DMARC",
    domain: dmarcDomain,
    record,
    valid,
    issue: !valid
      ? `DMARC policy is '${policy ?? "missing"}' — must be quarantine or reject for Gmail/Yahoo compliance`
      : !hasRua
      ? "WARN: No rua= aggregate report URI configured"
      : undefined,
  };
}

const worker = new Worker<DkimJob>(
  QUEUE_NAME,
  async (job: Job<DkimJob>) => {
    const domain = job.data.domain ?? env.DKIM_DOMAIN;
    const selector = env.DKIM_SELECTOR;

    logger.info({ domain, selector }, "dkim-checker:start");

    const [spfResult, dkimResult, dmarcResult] = await Promise.all([
      checkSpf(domain),
      checkDkim(domain, selector),
      checkDmarc(domain),
    ]);

    const results = [spfResult, dkimResult, dmarcResult];
    const failures = results.filter((r) => !r.valid);

    for (const r of results) {
      if (!r.valid) {
        logger.error({ ...r }, "dkim-checker:FAIL");
      } else if (r.issue) {
        logger.warn({ ...r }, "dkim-checker:WARN");
      } else {
        logger.info({ check: r.check, domain: r.domain }, "dkim-checker:OK");
      }
    }

    if (failures.length > 0) {
      logger.error(
        { domain, failures: failures.map((f) => f.check) },
        "dkim-checker:CRITICAL — Gmail/Yahoo deliverability at risk!"
      );
    } else {
      logger.info({ domain }, "dkim-checker:all checks passed");
    }

    return { domain, results, failCount: failures.length };
  },
  { connection: { url: env.REDIS_URL }, concurrency: 1 }
);

// Schedule weekly on Monday at 04:00 UTC
const dkimQueue = new Queue<DkimJob>(QUEUE_NAME, { connection: { url: env.REDIS_URL } });

async function scheduleWeeklyCheck(): Promise<void> {
  await dkimQueue.upsertJobScheduler(
    "weekly-dkim-check",
    { pattern: "0 4 * * 1" },
    { name: "dkim-check", data: { trigger: "weekly" } }
  );
  logger.info("dkim-checker:scheduler registered (cron 0 4 * * 1)");
}

scheduleWeeklyCheck().catch((err) =>
  logger.error({ err: String(err) }, "dkim-checker:scheduler failed")
);

worker.on("completed", (job, returnValue) => {
  logger.info({ jobId: job.id, failCount: returnValue.failCount }, "dkim-checker:completed");
});

worker.on("failed", (job, err) => {
  logger.error({ jobId: job?.id, err: String(err) }, "dkim-checker:failed");
});

logger.info("dkim-spf-checker worker started");
