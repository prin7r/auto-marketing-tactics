/**
 * POST /users — upsert subscriber to Customer.io + Unisender + Mindbox
 * Detects geo_market by phone prefix or explicit field.
 * Stores consent record per ФЗ-152 (consent_ip, consent_at).
 */
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { pool } from "../db.js";
import { customerIo } from "../clients/customer-io.js";
import { unisender } from "../clients/unisender.js";
import { mindbox } from "../clients/mindbox.js";
import { logger } from "../lib/logger.js";

const UserSchema = z.object({
  id: z.string().min(1),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  name: z.string().optional(),
  geo_market: z.enum(["RU", "GLOBAL"]).optional(),
  // Consent fields (required by ФЗ-152 for RU; GDPR for EU)
  consent_channel: z
    .enum(["email", "sms", "push", "all"])
    .default("email"),
  consent_version: z.string().default("1.0"),
  attributes: z.record(z.unknown()).optional(),
});

type User = z.infer<typeof UserSchema>;

function detectGeoMarket(user: User): "RU" | "GLOBAL" {
  if (user.geo_market) return user.geo_market;
  if (user.phone && (user.phone.startsWith("+7") || user.phone.startsWith("8"))) {
    return "RU";
  }
  return "GLOBAL";
}

export async function usersRoutes(app: FastifyInstance): Promise<void> {
  app.post<{ Body: unknown }>("/users", async (req, reply) => {
    const parsed = UserSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid payload", details: parsed.error.flatten() });
    }

    const user = parsed.data;
    const geoMarket = detectGeoMarket(user);
    const clientIp = req.headers["x-forwarded-for"] ?? req.socket.remoteAddress ?? "unknown";

    // 1. Upsert to local DB with consent record (ФЗ-152)
    await pool.query(
      `INSERT INTO subscribers
         (external_id, email, phone, name, geo_market, consent_channel, consent_version,
          consent_ip, consent_at, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,NOW(),NOW(),NOW())
       ON CONFLICT (external_id) DO UPDATE SET
         email = EXCLUDED.email,
         phone = EXCLUDED.phone,
         name = EXCLUDED.name,
         geo_market = EXCLUDED.geo_market,
         consent_channel = EXCLUDED.consent_channel,
         consent_version = EXCLUDED.consent_version,
         updated_at = NOW()`,
      [
        user.id,
        user.email ?? null,
        user.phone ?? null,
        user.name ?? null,
        geoMarket,
        user.consent_channel,
        user.consent_version,
        clientIp,
      ]
    );

    // 2. Sync to ESPs based on geo_market
    const tasks: Promise<unknown>[] = [];

    if (geoMarket === "GLOBAL" && user.email) {
      tasks.push(
        customerIo.identify({
          id: user.id,
          email: user.email,
          phone: user.phone,
          name: user.name,
          geo_market: geoMarket,
          ...user.attributes,
        })
      );
    }

    if (geoMarket === "RU") {
      if (user.email) {
        tasks.push(
          unisender.subscribe({
            email: user.email,
            name: user.name,
            fields: { geo_market: geoMarket },
          })
        );
      }

      tasks.push(
        mindbox.upsertCustomer(user.id, {
          email: user.email,
          mobilePhone: user.phone,
          firstName: user.name,
          subscriptions: [
            {
              pointOfContact: "Email",
              isSubscribed: user.consent_channel === "email" || user.consent_channel === "all",
            },
            {
              pointOfContact: "Sms",
              isSubscribed: user.consent_channel === "sms" || user.consent_channel === "all",
            },
          ],
        })
      );
    }

    const results = await Promise.allSettled(tasks);
    const errors = results
      .filter((r): r is PromiseRejectedResult => r.status === "rejected")
      .map((r) => String(r.reason));

    if (errors.length > 0) {
      logger.warn({ userId: user.id, errors }, "user:upsert partial failure");
    }

    logger.info({ userId: user.id, geoMarket }, "user:upsert done");
    return reply.code(200).send({
      id: user.id,
      geo_market: geoMarket,
      synced: results.length - errors.length,
      errors: errors.length > 0 ? errors : undefined,
    });
  });
}
