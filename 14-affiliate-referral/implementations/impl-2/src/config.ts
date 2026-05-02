import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  HOST: z.string().default("0.0.0.0"),

  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),

  // Impact.com
  IMPACT_SID: z.string().min(1),
  IMPACT_AUTH_TOKEN: z.string().min(1),
  IMPACT_PROGRAM_ID: z.string().min(1),
  IMPACT_POSTBACK_SECRET: z.string().min(16),

  // Admitad
  ADMITAD_CLIENT_ID: z.string().min(1),
  ADMITAD_CLIENT_SECRET: z.string().min(1),
  ADMITAD_SCOPE: z.string().default("advcampaigns manage_advcampaigns statistics"),
  ADMITAD_CAMPAIGN_CODE: z.string().min(1),
  ADMITAD_POSTBACK_KEY: z.string().min(8),

  // PartnerStack
  PARTNERSTACK_PUBLIC_KEY: z.string().min(1),
  PARTNERSTACK_PRIVATE_KEY: z.string().min(1),
  PARTNERSTACK_GROUP_KEY: z.string().default("default"),

  // Everflow
  EVERFLOW_API_KEY: z.string().min(1),
  EVERFLOW_NETWORK_ID: z.string().min(1),

  // Where.is
  WHERE_IS_API_KEY: z.string().min(1),

  // Short-link
  SHORT_LINK_DOMAIN: z.string().url(),
  SHORT_LINK_HMAC_SECRET: z.string().min(32),

  // Stripe Connect
  STRIPE_SECRET_KEY: z.string().startsWith("sk_"),
  STRIPE_WEBHOOK_SECRET: z.string().startsWith("whsec_"),

  // Tinkoff Business
  TINKOFF_TERMINAL_KEY: z.string().min(1),
  TINKOFF_SECRET_KEY: z.string().min(1),
  TINKOFF_API_URL: z.string().url().default("https://business.tinkoff.ru/openapi"),

  // Fraud thresholds
  FRAUD_CVR_MULTIPLIER: z.coerce.number().positive().default(3.0),
  FRAUD_MAX_CLICKS_PER_IP_HOUR: z.coerce.number().int().positive().default(500),
  FRAUD_AUTO_REJECT_SCORE: z.coerce.number().int().min(0).max(100).default(70),

  // Commission rules
  COMMISSION_BASE_RATE: z.coerce.number().min(0).max(1).default(0.1),
  COMMISSION_PAYOUT_THRESHOLD_USD_CENTS: z.coerce.number().int().positive().default(5000),
  COMMISSION_PAYOUT_THRESHOLD_RUB_KOPECKS: z.coerce.number().int().positive().default(50000),

  // GDPR
  GDPR_IP_ANONYMIZE_AFTER_DAYS: z.coerce.number().int().positive().default(90),
});

function loadConfig() {
  const result = EnvSchema.safeParse(process.env);
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `  ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Configuration validation failed:\n${issues}`);
  }
  return result.data;
}

export type Config = z.infer<typeof EnvSchema>;

let _config: Config | null = null;

export function getConfig(): Config {
  if (!_config) _config = loadConfig();
  return _config;
}
