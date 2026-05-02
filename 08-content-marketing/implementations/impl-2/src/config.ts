import { z } from "zod";

const envSchema = z.object({
  // Anthropic
  ANTHROPIC_API_KEY: z.string().min(1),

  // Ghost
  GHOST_ADMIN_URL: z.string().url().default("http://localhost:2368"),
  GHOST_ADMIN_KEY: z.string().optional(),

  // Strapi
  STRAPI_URL: z.string().url().optional(),
  STRAPI_TOKEN: z.string().optional(),

  // Contentful
  CONTENTFUL_SPACE_ID: z.string().optional(),
  CONTENTFUL_MANAGEMENT_TOKEN: z.string().optional(),
  CONTENTFUL_ENVIRONMENT: z.string().default("master"),

  // SurferSEO
  SURFERSEO_KEY: z.string().optional(),

  // Text.ru
  TEXTRU_KEY: z.string().optional(),

  // Grammarly
  GRAMMARLY_CLIENT_ID: z.string().optional(),
  GRAMMARLY_CLIENT_SECRET: z.string().optional(),

  // DB / Cache
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().default("redis://localhost:6379"),

  // Server
  PORT: z.coerce.number().default(3100),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error", "fatal"]).default("info"),

  // ФЗ-149 — minimum 6 months (180 days)
  PUBLICATION_LOG_RETENTION_DAYS: z.coerce.number().min(180).default(180),
});

export type Config = z.infer<typeof envSchema>;

let _config: Config | null = null;

export function getConfig(): Config {
  if (_config) return _config;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const msg = parsed.error.issues
      .map((i) => `  ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Environment validation failed:\n${msg}`);
  }
  _config = parsed.data;
  return _config;
}
