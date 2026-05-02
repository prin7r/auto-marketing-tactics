import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  MARKET_MODE: z.enum(["global", "ru"]).default("global"),

  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),

  AYRSHARE_API_KEY: z.string().min(1),
  AYRSHARE_REGION: z.string().default("eu"),

  TIKTOK_CLIENT_KEY: z.string().min(1),
  TIKTOK_CLIENT_SECRET: z.string().min(1),
  TIKTOK_ACCESS_TOKEN: z.string().min(1),

  IG_ACCESS_TOKEN: z.string().min(1),
  IG_ACCOUNT_ID: z.string().min(1),

  FB_PAGE_TOKEN: z.string().min(1),
  FB_PAGE_ID: z.string().min(1),

  VK_ACCESS_TOKEN: z.string().min(1),
  VK_GROUP_ID: z.string().min(1),
  VK_RATE_LIMIT_RPS: z.coerce.number().default(3),

  TG_BOT_TOKEN: z.string().min(1),
  TG_CHANNEL: z.string().min(1),

  YT_OAUTH_JSON: z.string().min(1),

  BRAND24_TOKEN: z.string().min(1),
  BRAND24_PROJECT_IDS: z.string().min(1),

  HYPEAUDITOR_KEY: z.string().min(1),

  ANTHROPIC_API_KEY: z.string().min(1),

  META_WEBHOOK_VERIFY_TOKEN: z.string().default(""),
  META_APP_SECRET: z.string().default(""),
  VK_WEBHOOK_SECRET: z.string().default(""),
  TG_WEBHOOK_SECRET: z.string().default(""),
});

function parseConfig() {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `  ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Configuration validation failed:\n${issues}`);
  }
  return result.data;
}

export type Config = z.infer<typeof envSchema>;
export const config: Config = parseConfig();

/** Returns true when Meta (IG/FB) routes are allowed */
export function isMetaAllowed(): boolean {
  return config.MARKET_MODE === "global";
}
