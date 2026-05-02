import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

const envSchema = z.object({
  // App
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().default(3000),
  LOG_LEVEL: z
    .enum(["trace", "debug", "info", "warn", "error", "fatal"])
    .default("info"),

  // Google Ads
  GOOGLE_ADS_DEVELOPER_TOKEN: z.string().min(1),
  GOOGLE_ADS_CLIENT_ID: z.string().min(1),
  GOOGLE_ADS_CLIENT_SECRET: z.string().min(1),
  GOOGLE_ADS_REFRESH_TOKEN: z.string().min(1),
  GOOGLE_ADS_CUSTOMER_ID: z.string().min(1),
  GOOGLE_ADS_LOGIN_CUSTOMER_ID: z.string().optional(),
  GOOGLE_ADS_DAILY_OPS_LIMIT: z.coerce.number().default(15_000),

  // Яндекс.Директ
  YANDEX_DIRECT_TOKEN: z.string().min(1),
  YANDEX_DIRECT_LOGIN: z.string().optional(),
  YANDEX_DIRECT_SANDBOX: z
    .string()
    .transform((v) => v === "true")
    .default("false"),
  YANDEX_DIRECT_UNITS_WARN_THRESHOLD: z.coerce.number().default(500_000),

  // Microsoft Ads
  MICROSOFT_ADS_DEVELOPER_TOKEN: z.string().optional(),
  MICROSOFT_ADS_CLIENT_ID: z.string().optional(),
  MICROSOFT_ADS_CLIENT_SECRET: z.string().optional(),
  MICROSOFT_ADS_REFRESH_TOKEN: z.string().optional(),
  MICROSOFT_ADS_CUSTOMER_ID: z.string().optional(),
  MICROSOFT_ADS_ACCOUNT_ID: z.string().optional(),

  // ERID / ОРД-медиатор
  ERID_MEDIATOR_PROVIDER: z
    .enum(["ozon", "medianation", "vk", "mts"])
    .default("ozon"),
  ERID_MEDIATOR_ID: z.string().min(1),
  ERID_MEDIATOR_API_KEY: z.string().min(1),
  ERID_MEDIATOR_API_URL: z
    .string()
    .url()
    .default("https://api.ozon.ru/v1/ord"),

  // Infrastructure
  DATABASE_URL: z
    .string()
    .url()
    .default("postgresql://ppc:ppc_secret@localhost:5432/ppc_contextual"),
  REDIS_URL: z.string().url().default("redis://localhost:6379"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    "[CONFIG] Invalid environment variables:",
    JSON.stringify(parsed.error.flatten().fieldErrors, null, 2)
  );
  process.exit(1);
}

export const config = parsed.data;
export type Config = typeof config;
