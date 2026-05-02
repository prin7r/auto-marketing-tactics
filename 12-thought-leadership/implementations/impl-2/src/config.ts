import { z } from "zod";

const envSchema = z.object({
  // Anthropic
  ANTHROPIC_API_KEY: z.string().min(1),

  // LinkedIn
  LINKEDIN_ACCESS_TOKEN: z.string().min(1),
  LINKEDIN_PERSON_URN: z.string().min(1),
  LINKEDIN_ORG_URN: z.string().optional(),

  // VC.ru / Habr (unofficial)
  VCRU_TOKEN: z.string().optional(),
  HABR_TOKEN: z.string().optional(),

  // Telegram
  TG_BOT_TOKEN: z.string().min(1),
  TG_CHANNEL_ID: z.string().min(1),
  TG_ADMIN_CHAT_ID: z.string().min(1),

  // X (Twitter)
  X_API_KEY: z.string().optional(),
  X_API_SECRET: z.string().optional(),
  X_ACCESS_TOKEN: z.string().optional(),
  X_ACCESS_SECRET: z.string().optional(),
  X_BEARER_TOKEN: z.string().optional(),
  ENABLE_TWITTER: z
    .string()
    .transform((v) => v === "true")
    .default("false"),

  // Reddit
  REDDIT_CLIENT_ID: z.string().optional(),
  REDDIT_CLIENT_SECRET: z.string().optional(),
  REDDIT_USERNAME: z.string().optional(),
  REDDIT_PASSWORD: z.string().optional(),
  REDDIT_USER_AGENT: z
    .string()
    .optional()
    .default("thought-leadership-bot/1.0"),

  // YouTube
  YOUTUBE_OAUTH_JSON: z.string().optional().default("/app/secrets/youtube-oauth.json"),
  YOUTUBE_TOKEN_JSON: z.string().optional().default("/app/secrets/youtube-token.json"),

  // Transistor.fm
  TRANSISTOR_API_KEY: z.string().optional(),
  TRANSISTOR_SHOW_ID: z.string().optional(),

  // Zoom
  ZOOM_ACCOUNT_ID: z.string().optional(),
  ZOOM_CLIENT_ID: z.string().optional(),
  ZOOM_CLIENT_SECRET: z.string().optional(),

  // Infrastructure
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1).default("redis://localhost:6379"),

  // App
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error", "fatal"]).default("info"),
});

export type Env = z.infer<typeof envSchema>;

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment variables:");
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
