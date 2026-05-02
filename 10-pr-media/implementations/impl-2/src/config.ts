import { z } from "zod";

const envSchema = z.object({
  // Media monitoring
  BRAND24_TOKEN: z.string().min(1),
  YOUSCAN_TOKEN: z.string().min(1),

  // Journalist DB
  MUCKRACK_KEY: z.string().min(1),

  // Influencer vetting
  HYPEAUDITOR_KEY: z.string().min(1),
  TRENDHERO_KEY: z.string().min(1),

  // Distribution (optional)
  CISION_KEY: z.string().optional(),

  // AI
  ANTHROPIC_API_KEY: z.string().min(1),

  // МТС ОРД (ERID)
  MTS_ORD_LOGIN: z.string().min(1),
  MTS_ORD_PASSWORD: z.string().min(1),
  MTS_ORD_BASE_URL: z
    .string()
    .url()
    .default("https://ord.mts.ru/api/v1"),

  // Database
  DATABASE_URL: z.string().url(),

  // Redis
  REDIS_URL: z.string().url().default("redis://localhost:6379"),

  // App
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace"])
    .default("info"),

  // Monitoring config
  BRAND24_PROJECT_IDS: z
    .string()
    .transform((s) => s.split(",").map((x) => x.trim()).filter(Boolean)),
  YOUSCAN_TOPIC_IDS: z
    .string()
    .transform((s) => s.split(",").map((x) => x.trim()).filter(Boolean)),

  // Crisis detection
  CRISIS_NEGATIVE_SPIKE_THRESHOLD: z.coerce.number().default(50),
  CRISIS_WINDOW_MINUTES: z.coerce.number().default(60),

  // Webhook
  WEBHOOK_SECRET: z.string().min(16),
});

export type Config = z.infer<typeof envSchema>;

let _config: Config | null = null;

export function getConfig(): Config {
  if (!_config) {
    const result = envSchema.safeParse(process.env);
    if (!result.success) {
      const missing = result.error.issues
        .map((i) => `  ${i.path.join(".")}: ${i.message}`)
        .join("\n");
      throw new Error(`Invalid environment configuration:\n${missing}`);
    }
    _config = result.data;
  }
  return _config;
}

export function resetConfig(): void {
  _config = null;
}
