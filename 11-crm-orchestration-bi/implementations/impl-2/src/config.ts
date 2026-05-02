import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error"]).default("info"),

  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),

  HUBSPOT_ACCESS_TOKEN: z.string().min(1),

  AMOCRM_SUBDOMAIN: z.string().min(1),
  AMOCRM_CLIENT_ID: z.string().min(1),
  AMOCRM_CLIENT_SECRET: z.string().min(1),
  AMOCRM_REFRESH_TOKEN: z.string().min(1),

  BITRIX24_WEBHOOK: z.string().url(),

  SNOWFLAKE_ACCOUNT: z.string().min(1),
  SNOWFLAKE_USER: z.string().min(1),
  SNOWFLAKE_PASSWORD: z.string().min(1),
  SNOWFLAKE_WAREHOUSE: z.string().default("COMPUTE_WH"),
  SNOWFLAKE_DATABASE: z.string().default("CRM_DWH"),
  SNOWFLAKE_SCHEMA: z.string().default("RAW"),

  HIGHTOUCH_API_KEY: z.string().min(1),

  METABASE_URL: z.string().url(),
  METABASE_SESSION: z.string().min(1),
  METABASE_EMBED_SECRET: z.string().min(1),

  DBT_CLOUD_TOKEN: z.string().min(1),
  DBT_CLOUD_ACCOUNT_ID: z.string().min(1),
  DBT_CLOUD_JOB_ID: z.string().min(1),

  ENCRYPTION_KEY: z.string().length(64, "Must be 32-byte hex (64 chars)"),
});

function parseEnv() {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    const missing = result.error.issues
      .map((i) => `  ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Environment validation failed:\n${missing}`);
  }
  return result.data;
}

export const config = parseEnv();
export type Config = z.infer<typeof envSchema>;
