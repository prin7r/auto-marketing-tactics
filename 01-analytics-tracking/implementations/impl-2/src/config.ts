import { z } from "zod";

const envSchema = z.object({
  // App
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("production"),
  LOG_LEVEL: z
    .enum(["trace", "debug", "info", "warn", "error", "fatal"])
    .default("info"),

  // GA4
  GA4_PROPERTY_ID: z.string().min(1),
  GA4_SERVICE_ACCOUNT_JSON: z.string().min(1),
  GA4_MP_API_SECRET: z.string().optional(),
  GA4_MEASUREMENT_ID: z.string().optional(),

  // Yandex Metrica
  YANDEX_COUNTER_ID: z.string().min(1),
  YANDEX_OAUTH_TOKEN: z.string().min(1),

  // Database
  DATABASE_URL: z.string().url(),

  // Redis
  REDIS_URL: z.string().min(1),

  // Privacy
  PII_HASH_SALT: z.string().min(16),

  // Worker schedules
  GA4_INGEST_CRON: z.string().default("0 3 * * *"),
  METRICA_LOGS_CRON: z.string().default("30 3 * * *"),
  UNIFIED_ROLLUP_CRON: z.string().default("0 5 * * *"),

  // Optional: ClickHouse upgrade path
  CLICKHOUSE_URL: z.string().url().optional(),
  CLICKHOUSE_DATABASE: z.string().optional(),
  CLICKHOUSE_USER: z.string().optional(),
  CLICKHOUSE_PASSWORD: z.string().optional(),
});

export type Config = z.infer<typeof envSchema>;

function loadConfig(): Config {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    const formatted = result.error.issues
      .map((i) => `  ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${formatted}`);
  }
  return result.data;
}

export const cfg: Config = loadConfig();
