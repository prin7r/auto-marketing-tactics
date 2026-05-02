import { z } from "zod";

const envSchema = z.object({
  // Statsig
  STATSIG_SERVER_KEY: z.string().min(1),

  // GrowthBook
  GROWTHBOOK_HOST: z.string().url().default("http://localhost:3100"),
  GROWTHBOOK_CLIENT_KEY: z.string().min(1),
  GROWTHBOOK_API_SECRET: z.string().min(1),

  // Mutiny
  MUTINY_API_KEY: z.string().min(1),
  MUTINY_BASE_URL: z.string().url().default("https://api.mutinyhq.com/v1"),

  // Demandbase
  DEMANDBASE_TOKEN: z.string().min(1),
  DEMANDBASE_BASE_URL: z
    .string()
    .url()
    .default("https://api.demandbase.com/v3"),

  // Terminus
  TERMINUS_TOKEN: z.string().min(1),
  TERMINUS_BASE_URL: z
    .string()
    .url()
    .default("https://api.terminus.software/v1"),

  // Clearbit
  CLEARBIT_KEY: z.string().min(1),
  CLEARBIT_BASE_URL: z
    .string()
    .url()
    .default("https://reveal.clearbit.com/v1"),

  // RudderStack
  RUDDERSTACK_DATAPLANE_URL: z.string().url(),
  RUDDERSTACK_WRITE_KEY: z.string().min(1),

  // Database
  DATABASE_URL: z.string().min(1),

  // Redis
  REDIS_URL: z.string().url().default("redis://localhost:6379"),

  // App
  APP_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  APP_HOST: z.string().default("0.0.0.0"),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace"])
    .default("info"),

  // Workers
  WORKER_EXPERIMENT_STATS_CRON: z.string().default("0 2 * * *"),
  WORKER_IDENTITY_RESOLVER_CONCURRENCY: z.coerce.number().int().min(1).default(5),
  WORKER_AUDIENCE_SYNC_CONCURRENCY: z.coerce.number().int().min(1).default(3),

  // Privacy / compliance
  DATA_RETENTION_DAYS: z.coerce.number().int().min(1).default(180),
  RESPECT_DNT: z
    .string()
    .transform((v) => v === "true" || v === "1")
    .default("true"),
});

function parseEnv() {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    console.error(
      "[CONFIG] Environment validation failed:",
      result.error.flatten()
    );
    process.exit(1);
  }
  return result.data;
}

export type Config = z.infer<typeof envSchema>;
export const config: Config = parseEnv();
