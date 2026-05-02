import { z } from "zod";
import "dotenv/config";

const EnvSchema = z.object({
  // ─── API credentials ────────────────────────────────────────────────────────
  COGNISM_TOKEN: z.string().min(10, "COGNISM_TOKEN required"),
  APOLLO_API_KEY: z.string().min(10, "APOLLO_API_KEY required"),
  BOMBORA_API_KEY: z.string().min(10, "BOMBORA_API_KEY required"),
  BOMBORA_TOPIC_IDS: z.string().default(""),
  SIXSENSE_API_KEY: z.string().min(10, "SIXSENSE_API_KEY required"),
  SIXSENSE_SEGMENT_IDS: z.string().default(""),
  CLEARBIT_KEY: z.string().min(10, "CLEARBIT_KEY required"),
  LINKEDIN_SN_TOKEN: z.string().min(10, "LINKEDIN_SN_TOKEN required"),

  // ─── Infrastructure ──────────────────────────────────────────────────────────
  DATABASE_URL: z.string().url("DATABASE_URL must be a valid postgresql:// URL"),
  REDIS_URL: z.string().url("REDIS_URL must be a valid redis:// URL"),

  // ─── App ────────────────────────────────────────────────────────────────────
  PORT: z.coerce.number().int().min(1024).max(65535).default(3000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("production"),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error", "fatal"]).default("info"),

  // ─── Worker config ───────────────────────────────────────────────────────────
  COGNISM_CONCURRENCY: z.coerce.number().int().min(1).max(20).default(5),
  APOLLO_DAILY_CREDIT_BUDGET: z.coerce.number().int().min(10).default(800),
  BOMBORA_CRON: z.string().default("0 2 * * *"),
  SIXSENSE_CRON: z.string().default("30 2 * * *"),
  ICP_SCORER_CRON: z.string().default("0 4 * * *"),

  // ─── ICP scoring weights ─────────────────────────────────────────────────────
  ICP_WEIGHT_FIRMOGRAPHIC: z.coerce.number().min(0).max(1).default(0.30),
  ICP_WEIGHT_INTENT: z.coerce.number().min(0).max(1).default(0.25),
  ICP_WEIGHT_TECHNOGRAPHIC: z.coerce.number().min(0).max(1).default(0.20),
  ICP_WEIGHT_ENGAGEMENT: z.coerce.number().min(0).max(1).default(0.15),
  ICP_WEIGHT_RECENCY: z.coerce.number().min(0).max(1).default(0.10),

  // ─── ICP firmographic targets ────────────────────────────────────────────────
  ICP_TARGET_INDUSTRIES: z.string().default("Software|Technology|SaaS|Cloud Computing"),
  ICP_TARGET_EMPLOYEE_MIN: z.coerce.number().int().default(50),
  ICP_TARGET_EMPLOYEE_MAX: z.coerce.number().int().default(5000),
  ICP_TARGET_REVENUE_MIN_USD: z.coerce.number().default(5_000_000),
  ICP_TARGET_REVENUE_MAX_USD: z.coerce.number().default(500_000_000),

  // ─── Tier thresholds ─────────────────────────────────────────────────────────
  HOT_SCORE_THRESHOLD: z.coerce.number().min(0).max(100).default(70),
  WARM_SCORE_THRESHOLD: z.coerce.number().min(0).max(100).default(40),
});

function parseConfig() {
  const result = EnvSchema.safeParse(process.env);
  if (!result.success) {
    const errors = result.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Configuration validation failed:\n${errors}`);
  }

  const cfg = result.data;

  // Validate weights sum to ~1.0 (allow ±0.01 float tolerance)
  const weightSum =
    cfg.ICP_WEIGHT_FIRMOGRAPHIC +
    cfg.ICP_WEIGHT_INTENT +
    cfg.ICP_WEIGHT_TECHNOGRAPHIC +
    cfg.ICP_WEIGHT_ENGAGEMENT +
    cfg.ICP_WEIGHT_RECENCY;
  if (Math.abs(weightSum - 1.0) > 0.01) {
    throw new Error(
      `ICP scoring weights must sum to 1.0 (got ${weightSum.toFixed(4)}). ` +
        `Check ICP_WEIGHT_* env vars.`
    );
  }

  return cfg;
}

export const config = parseConfig();
export type Config = typeof config;
