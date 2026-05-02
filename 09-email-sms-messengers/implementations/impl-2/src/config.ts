import { z } from "zod";

const EnvSchema = z.object({
  // Customer.io
  CUSTOMERIO_SITE_ID: z.string().min(1),
  CUSTOMERIO_API_KEY: z.string().min(1),
  CUSTOMERIO_APP_API_KEY: z.string().min(1),

  // Unisender
  UNISENDER_KEY: z.string().min(1),
  UNISENDER_DEFAULT_LIST_ID: z.coerce.number().default(0),

  // Mindbox
  MINDBOX_ENDPOINT_ID: z.string().min(1),
  MINDBOX_SECRET: z.string().min(1),

  // SMS.ru
  SMSRU_API_ID: z.string().min(1),
  SMSRU_FROM: z.string().default("Sender"),

  // Wazzup
  WAZZUP_KEY: z.string().min(1),
  WAZZUP_CHANNEL_ID: z.string().min(1),

  // Telegram
  TELEGRAM_BOT_TOKEN: z.string().min(1),

  // VAPID
  VAPID_PUBLIC_KEY: z.string().min(1),
  VAPID_PRIVATE_KEY: z.string().min(1),
  VAPID_SUBJECT: z.string().email().or(z.string().url()),

  // APNS
  APNS_TEAM_ID: z.string().min(1),
  APNS_KEY_ID: z.string().min(1),
  APNS_PRIVATE_KEY_BASE64: z.string().min(1),
  APNS_BUNDLE_ID: z.string().min(1),
  APNS_ENV: z.enum(["production", "development"]).default("production"),

  // FCM
  FCM_SERVICE_ACCOUNT_BASE64: z.string().min(1),

  // DKIM
  DKIM_PRIVATE_KEY_BASE64: z.string().min(1),
  DKIM_SELECTOR: z.string().default("mail"),
  DKIM_DOMAIN: z.string().min(1),

  // DB & queue
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),

  // Service
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("production"),
  LOG_LEVEL: z
    .enum(["trace", "debug", "info", "warn", "error", "fatal"])
    .default("info"),
  UNSUB_TOKEN_SECRET: z.string().min(32),
  SERVICE_BASE_URL: z.string().url(),
});

export type Env = z.infer<typeof EnvSchema>;

function parseEnv(): Env {
  const result = EnvSchema.safeParse(process.env);
  if (!result.success) {
    console.error(
      "Invalid environment variables:\n",
      result.error.flatten().fieldErrors
    );
    process.exit(1);
  }
  return result.data;
}

export const env = parseEnv();
