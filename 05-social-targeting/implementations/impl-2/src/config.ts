import { z } from "zod";

const envSchema = z.object({
  // Server
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error"]).default("info"),

  // Database
  DATABASE_URL: z.string().url(),

  // Redis
  REDIS_URL: z.string().url(),

  // Meta Marketing API
  META_APP_ID: z.string().min(1),
  META_APP_SECRET: z.string().min(1),
  META_ACCESS_TOKEN: z.string().min(1),
  META_AD_ACCOUNT_ID: z.string().min(1),
  META_API_VERSION: z.string().default("v20.0"),

  // VK Ads API
  VK_ADS_TOKEN: z.string().min(1),
  VK_ADS_ACCOUNT_ID: z.coerce.number(),

  // Telegram Ads
  TG_ADS_OWNER_ID: z.string().min(1),
  TG_ADS_TOKEN: z.string().min(1),

  // LinkedIn Marketing API
  LINKEDIN_ACCESS_TOKEN: z.string().min(1),
  LINKEDIN_REFRESH_TOKEN: z.string().default(""),
  LINKEDIN_CLIENT_ID: z.string().default(""),
  LINKEDIN_CLIENT_SECRET: z.string().default(""),
  LINKEDIN_ACCOUNT_ID: z.string().min(1),

  // TikTok Business API
  TIKTOK_ADVERTISER_ID: z.string().min(1),
  TIKTOK_ACCESS_TOKEN: z.string().min(1),

  // ERID / ORD
  ERID_MEDIATOR_ID: z.string().min(1),
  ERID_ORD_TOKEN: z.string().min(1),
  ERID_ORD_PROVIDER: z.enum(["vk", "yandex", "mts"]).default("vk"),

  // Business config
  AUDIENCE_RETENTION_DAYS: z.coerce.number().default(30),
  WORKER_CONCURRENCY: z.coerce.number().default(5),
  META_BATCH_SIZE: z.coerce.number().max(50).default(50),
});

export type Config = z.infer<typeof envSchema>;

function loadConfig(): Config {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    const missing = result.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("\n  ");
    throw new Error(`[CONFIG] Invalid environment variables:\n  ${missing}`);
  }
  return result.data;
}

export const config = loadConfig();
