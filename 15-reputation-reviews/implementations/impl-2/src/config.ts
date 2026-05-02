import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(3000),
  LOG_LEVEL: z.string().default("info"),

  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),

  GBP_SERVICE_ACCOUNT_JSON: z.string(),
  YANDEX_MAPS_TOKEN: z.string(),
  DGIS_TOKEN: z.string(),
  TRUSTPILOT_KEY: z.string(),
  TRUSTPILOT_SECRET: z.string(),
  TRUSTPILOT_BUSINESS_UNIT_ID: z.string(),
  G2_API_KEY: z.string(),
  BIRDEYE_API_KEY: z.string(),
  ANTHROPIC_API_KEY: z.string(),

  SLACK_WEBHOOK_URL: z.string().url().optional(),
  TELEGRAM_BOT_TOKEN: z.string().optional(),
  TELEGRAM_CHAT_ID: z.string().optional(),

  SENDGRID_API_KEY: z.string().optional(),
  SMSC_LOGIN: z.string().optional(),
  SMSC_PASSWORD: z.string().optional(),
});

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:");
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const config = parsed.data;
export type Config = typeof config;
