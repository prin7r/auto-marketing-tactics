/**
 * POST /broadcasts — one-off multi-channel broadcast
 * GET  /broadcasts/:id/stats — delivery statistics
 *
 * Gmail/Yahoo Feb 2024: all email broadcasts inject List-Unsubscribe-Post header
 * ФЗ-38: RU promo broadcasts carry ERID token in footer
 */
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";
import { pool } from "../db.js";
import { broadcastQueue } from "../queue.js";
import { signUnsubscribeToken } from "../lib/unsubscribe-token.js";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";

const ChannelSchema = z.enum(["email", "sms", "whatsapp", "telegram", "push"]);

const BroadcastSchema = z.object({
  name: z.string().min(1),
  channels: z.array(ChannelSchema).min(1),
  // Targeting: explicit list OR segment name
  subscriber_ids: z.array(z.string()).optional(),
  segment: z.string().optional(),
  // Message per channel
  email: z
    .object({
      subject: z.string().min(1),
      html: z.string().min(1),
      from_name: z.string().min(1),
      from_email: z.string().email(),
    })
    .optional(),
  sms: z.object({ text: z.string().min(1) }).optional(),
  whatsapp: z
    .object({
      text: z.string().optional(),
      template_name: z.string().optional(),
      template_params: z.array(z.string()).optional(),
    })
    .optional(),
  telegram: z.object({ text: z.string().min(1) }).optional(),
  push: z
    .object({
      title: z.string().min(1),
      body: z.string().min(1),
      url: z.string().url().optional(),
    })
    .optional(),
  // RU promo: optional ERID token (pre-registered with VK ОРД)
  erid: z.string().optional(),
  // Schedule for future send
  send_at: z.string().datetime().optional(),
});

export async function broadcastsRoutes(app: FastifyInstance): Promise<void> {
  // Create a broadcast
  app.post<{ Body: unknown }>("/broadcasts", async (req, reply) => {
    const parsed = BroadcastSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid payload", details: parsed.error.flatten() });
    }

    const bc = parsed.data;
    const broadcastId = uuidv4();
    const delay = bc.send_at
      ? Math.max(0, new Date(bc.send_at).getTime() - Date.now())
      : 0;

    // Resolve subscriber ids if segment provided
    let subscriberIds: string[] = bc.subscriber_ids ?? [];
    if (bc.segment && subscriberIds.length === 0) {
      const rows = await pool.query<{ external_id: string }>(
        "SELECT external_id FROM subscribers WHERE segment_tags @> $1 AND unsubscribed_at IS NULL",
        [JSON.stringify([bc.segment])]
      );
      subscriberIds = rows.rows.map((r) => r.external_id);
    }

    if (subscriberIds.length === 0) {
      return reply.code(400).send({ error: "No subscribers targeted" });
    }

    // Persist broadcast record
    await pool.query(
      `INSERT INTO broadcasts (id, name, channels, erid, status, total_recipients, created_at)
       VALUES ($1, $2, $3, $4, 'queued', $5, NOW())`,
      [broadcastId, bc.name, JSON.stringify(bc.channels), bc.erid ?? null, subscriberIds.length]
    );

    // Enqueue one job per subscriber (fan-out inside the worker)
    for (const sid of subscriberIds) {
      const token = signUnsubscribeToken({ subscriberId: sid, channel: "all" });
      const unsubUrl = `${env.SERVICE_BASE_URL}/unsubscribe?token=${token}`;

      await broadcastQueue.add(
        "dispatch",
        {
          broadcastId,
          subscriberId: sid,
          channels: bc.channels,
          email: bc.email
            ? {
                ...bc.email,
                listUnsubscribeUrl: unsubUrl,
                erid: bc.erid,
              }
            : undefined,
          sms: bc.sms ? { ...bc.sms, erid: bc.erid } : undefined,
          whatsapp: bc.whatsapp ? { ...bc.whatsapp, erid: bc.erid } : undefined,
          telegram: bc.telegram ? { ...bc.telegram, erid: bc.erid } : undefined,
          push: bc.push,
        },
        {
          delay,
          attempts: 3,
          backoff: { type: "exponential", delay: 5000 },
        }
      );
    }

    logger.info({ broadcastId, recipients: subscriberIds.length }, "broadcast:queued");
    return reply.code(202).send({ id: broadcastId, recipients: subscriberIds.length });
  });

  // Get broadcast stats
  app.get<{ Params: { id: string } }>("/broadcasts/:id/stats", async (req, reply) => {
    const { id } = req.params;

    const bcRow = await pool.query(
      "SELECT id, name, status, total_recipients, created_at FROM broadcasts WHERE id = $1",
      [id]
    );
    if (bcRow.rowCount === 0) {
      return reply.code(404).send({ error: "Broadcast not found" });
    }

    const stats = await pool.query(
      `SELECT channel, status, COUNT(*)::int AS count
       FROM deliveries
       WHERE broadcast_id = $1
       GROUP BY channel, status`,
      [id]
    );

    return reply.send({
      broadcast: bcRow.rows[0],
      deliveries: stats.rows,
    });
  });
}
