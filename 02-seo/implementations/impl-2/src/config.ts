import { z } from "zod";

const envSchema = z.object({
  // Ahrefs
  AHREFS_TOKEN: z.string().min(1),

  // Google Search Console
  GSC_SERVICE_ACCOUNT_JSON: z.string().min(1),
  GSC_SITE_URL: z.string().url(),

  // Яндекс.Вебмастер
  YANDEX_WEBMASTER_TOKEN: z.string().min(1),
  YANDEX_WEBMASTER_USER_ID: z.string().min(1),
  YANDEX_WEBMASTER_HOST_ID: z.string().min(1),

  // Rush Analytics
  RUSH_ANALYTICS_KEY: z.string().min(1),

  // Text.ru
  TEXTRU_USERKEY: z.string().min(1),

  // SurferSEO
  SURFERSEO_API_KEY: z.string().min(1),

  // Infrastructure
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),

  // App
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error", "fatal"]).default("info"),

  // Crawler
  CRAWLER_CONTACT_EMAIL: z.string().email().default("seo-bot@example.com"),
  CRAWLER_RPS_PER_HOST: z.coerce.number().int().min(1).max(20).default(5),
});

function loadConfig() {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    const missing = result.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`[CONFIG] Missing or invalid env vars: ${missing}`);
  }
  return result.data;
}

export const config = loadConfig();
export type Config = typeof config;
