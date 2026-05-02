import { z } from "zod";

const EnvSchema = z.object({
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("production"),
  LOG_LEVEL: z.string().default("info"),

  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),

  META_CATALOG_ID: z.string(),
  META_ACCESS_TOKEN: z.string(),
  META_PIXEL_ID: z.string(),

  GMC_MERCHANT_ID: z.string(),
  GMC_SERVICE_ACCOUNT: z.string(),

  YA_FEED_ID: z.string(),
  YA_DIRECT_TOKEN: z.string(),
  YA_METRIKA_COUNTER_ID: z.string(),
  YA_METRIKA_TOKEN: z.string(),

  CRITEO_CLIENT_ID: z.string(),
  CRITEO_CLIENT_SECRET: z.string(),

  ADMITAD_TOKEN: z.string(),
  ADMITAD_CAMPAIGN_CODE: z.string(),
  ADMITAD_POSTBACK_SECRET: z.string(),

  INTERNAL_API_KEY: z.string(),

  SHOP_BASE_URL: z.string().url(),
  SHOP_NAME: z.string().default("My Shop"),
  FEED_REGENERATE_CRON: z.string().default("0 * * * *"),
});

export type Env = z.infer<typeof EnvSchema>;

function parseEnv(): Env {
  const result = EnvSchema.safeParse(process.env);
  if (!result.success) {
    const missing = result.error.errors.map((e) => e.path.join(".")).join(", ");
    throw new Error(`[CONFIG] Missing or invalid env vars: ${missing}`);
  }
  return result.data;
}

export const env = parseEnv();
