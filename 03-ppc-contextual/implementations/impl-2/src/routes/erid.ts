import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { pool } from "../db.js";
import {
  registerCreative,
  getRegistrationStatus,
  isValidEridToken,
  formatEridMarker,
  type CreativeRegistrationInput,
} from "../clients/erid-ord.js";
import { logger } from "../lib/logger.js";

// ─── Schemas ──────────────────────────────────────────────────────────────────

const RegisterEridBody = z.object({
  internal_id: z.string().min(1),
  advertiser_name: z.string().min(1),
  advertiser_inn: z.string().regex(/^\d{10}(\d{2})?$/, "INN must be 10 or 12 digits"),
  platform: z.enum(["google", "yandex", "bing", "other"]),
  creative_text: z.string().min(1).max(10_000),
  target_url: z.string().url(),
  format: z.enum(["banner", "text", "video", "native"]),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  budget_rub: z.number().positive().optional(),
});

type RegisterEridBody = z.infer<typeof RegisterEridBody>;

// ─── Routes ───────────────────────────────────────────────────────────────────

export async function eridRoutes(app: FastifyInstance): Promise<void> {
  /**
   * POST /erid/register
   * Register a creative with the ОРД-медиатор and receive ERID token.
   *
   * Required by ФЗ-38 for ALL advertising creatives targeting Russian users.
   * This must be called BEFORE campaign creation — the campaign endpoint
   * requires a valid erid_token.
   *
   * Pricing (2026): OZON ОРД has a free tier; MTS ОРД and Medianation are
   * also free for small volume. VK Медиатор is free for VK traffic.
   */
  app.post<{ Body: RegisterEridBody }>("/erid/register", {
    handler: async (request, reply) => {
      const parsed = RegisterEridBody.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }

      const body = parsed.data;

      // Check if this internal_id was already registered
      const existing = await pool.query(
        "SELECT id, erid_token, status FROM erid_registrations WHERE internal_id = $1",
        [body.internal_id]
      );

      if (existing.rows.length > 0) {
        const row = existing.rows[0] as {
          id: string;
          erid_token: string;
          status: string;
        };
        if (row.status === "registered") {
          logger.info(
            { internalId: body.internal_id, eridToken: row.erid_token },
            "[ERID] returning cached registration"
          );
          return reply.send({
            id: row.id,
            erid_token: row.erid_token,
            erid_marker: formatEridMarker(row.erid_token),
            status: row.status,
            cached: true,
          });
        }
      }

      const input: CreativeRegistrationInput = {
        internalId: body.internal_id,
        advertiserName: body.advertiser_name,
        advertiserInn: body.advertiser_inn,
        platform: body.platform,
        creativeText: body.creative_text,
        targetUrl: body.target_url,
        format: body.format,
        startDate: body.start_date,
        endDate: body.end_date,
        budgetRub: body.budget_rub,
      };

      let registration;
      try {
        registration = await registerCreative(input);
      } catch (err) {
        logger.error(
          { err, internalId: body.internal_id },
          "[ERID] ОРД registration failed"
        );

        // Persist failure for audit trail
        await pool.query(
          `INSERT INTO erid_registrations
             (internal_id, platform, advertiser_inn, advertiser_name, status, error_message, creative_text, target_url)
           VALUES ($1, $2, $3, $4, 'failed', $5, $6, $7)
           ON CONFLICT (internal_id) DO UPDATE
             SET status = 'failed', error_message = EXCLUDED.error_message, updated_at = NOW()`,
          [
            body.internal_id,
            body.platform,
            body.advertiser_inn,
            body.advertiser_name,
            err instanceof Error ? err.message : String(err),
            body.creative_text.slice(0, 500),
            body.target_url,
          ]
        );

        return reply.status(502).send({
          error: "ОРД-медиатор registration failed",
          detail:
            err instanceof Error ? err.message : "Unknown error from ОРД API",
          code: "ERID_REGISTRATION_FAILED",
          compliance_note:
            "ФЗ-38 requires successful ERID registration before ad launch. Do not proceed.",
        });
      }

      // Persist successful registration
      const insertResult = await pool.query<{ id: string }>(
        `INSERT INTO erid_registrations
           (internal_id, platform, advertiser_inn, advertiser_name,
            erid_token, registration_id, mediator_ref, status,
            creative_text, target_url, start_date, end_date, budget_rub)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         ON CONFLICT (internal_id) DO UPDATE
           SET erid_token = EXCLUDED.erid_token,
               registration_id = EXCLUDED.registration_id,
               status = EXCLUDED.status,
               updated_at = NOW()
         RETURNING id`,
        [
          body.internal_id,
          body.platform,
          body.advertiser_inn,
          body.advertiser_name,
          registration.eridToken,
          registration.registrationId,
          registration.mediatorRef,
          registration.status,
          body.creative_text.slice(0, 500),
          body.target_url,
          body.start_date,
          body.end_date,
          body.budget_rub ?? null,
        ]
      );

      return reply.status(201).send({
        id: insertResult.rows[0]?.id,
        erid_token: registration.eridToken,
        erid_marker: formatEridMarker(registration.eridToken),
        registration_id: registration.registrationId,
        mediator_ref: registration.mediatorRef,
        status: registration.status,
        expires_at: registration.expiresAt,
        compliance: {
          law: "ФЗ-38",
          required_placement:
            "Include 'erid: <TOKEN>' visibly in ad creative text",
          penalty_for_violation: "Up to ₽500,000 per violation",
        },
      });
    },
  });

  /**
   * GET /erid/:id/status
   * Check the current status of an ERID registration.
   */
  app.get<{ Params: { id: string } }>("/erid/:id/status", {
    handler: async (request, reply) => {
      const { id } = request.params;

      // Look up in local DB first
      const dbResult = await pool.query(
        `SELECT id, internal_id, erid_token, registration_id,
                mediator_ref, status, error_message, created_at, updated_at
         FROM erid_registrations
         WHERE id = $1 OR internal_id = $1`,
        [id]
      );

      if (dbResult.rows.length === 0) {
        return reply.status(404).send({ error: "ERID registration not found" });
      }

      const row = dbResult.rows[0] as {
        id: string;
        internal_id: string;
        erid_token: string | null;
        registration_id: string | null;
        mediator_ref: string | null;
        status: string;
        error_message: string | null;
        created_at: string;
        updated_at: string;
      };

      // If pending, poll ОРД for fresh status
      if (row.status === "pending" && row.registration_id) {
        try {
          const liveStatus = await getRegistrationStatus(row.registration_id);

          if (liveStatus.status !== row.status) {
            await pool.query(
              `UPDATE erid_registrations
               SET status = $1, erid_token = COALESCE($2, erid_token), updated_at = NOW()
               WHERE id = $3`,
              [liveStatus.status, liveStatus.eridToken ?? null, row.id]
            );
            row.status = liveStatus.status;
            if (liveStatus.eridToken) row.erid_token = liveStatus.eridToken;
          }
        } catch (err) {
          logger.warn(
            { err, registrationId: row.registration_id },
            "[ERID] failed to poll live status"
          );
        }
      }

      return reply.send({
        id: row.id,
        internal_id: row.internal_id,
        erid_token: row.erid_token,
        erid_marker: row.erid_token
          ? formatEridMarker(row.erid_token)
          : null,
        erid_valid:
          row.erid_token ? isValidEridToken(row.erid_token) : false,
        registration_id: row.registration_id,
        mediator_ref: row.mediator_ref,
        status: row.status,
        error_message: row.error_message,
        created_at: row.created_at,
        updated_at: row.updated_at,
      });
    },
  });

  /**
   * GET /erid
   * List all ERID registrations with optional status filter.
   */
  app.get<{
    Querystring: { status?: string; platform?: string; limit?: string };
  }>("/erid", {
    handler: async (request, reply) => {
      const limit = Math.min(
        500,
        parseInt(request.query.limit ?? "50", 10)
      );
      const params: unknown[] = [limit];
      let sql = `
        SELECT id, internal_id, platform, advertiser_inn, erid_token,
               status, created_at, updated_at, target_url
        FROM erid_registrations
        WHERE 1=1
      `;

      if (request.query.status) {
        params.push(request.query.status);
        sql += ` AND status = $${params.length}`;
      }
      if (request.query.platform) {
        params.push(request.query.platform);
        sql += ` AND platform = $${params.length}`;
      }

      sql += ` ORDER BY created_at DESC LIMIT $1`;

      const result = await pool.query(sql, params);
      return reply.send({ data: result.rows, count: result.rows.length });
    },
  });
}
