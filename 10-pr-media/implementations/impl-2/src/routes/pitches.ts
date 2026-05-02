import { FastifyInstance } from "fastify";
import { z } from "zod";
import { Pool } from "pg";
import { Queue } from "bullmq";
import { AnthropicClient } from "../clients/anthropic.js";
import { MuckRackClient } from "../clients/muckrack.js";
import { getLogger } from "../lib/logger.js";

const log = getLogger().child({ module: "route:pitches" });

const CreatePitchSchema = z.object({
  journalistId: z.string().min(1),
  announcementSummary: z.string().min(20),
  companyName: z.string().min(1),
  announcementRef: z.string().optional(),
  language: z.enum(["en", "ru", "bilingual"]).optional().default("en"),
});

const SendPitchSchema = z.object({
  method: z.enum(["email", "linkedin", "direct"]).optional().default("email"),
  notes: z.string().optional(),
});

export async function pitchRoutes(
  app: FastifyInstance,
  opts: {
    db: Pool;
    anthropic: AnthropicClient;
    muckrack: MuckRackClient;
    pitchQueue: Queue;
  }
): Promise<void> {
  /**
   * POST /pitches — Generate personalized pitch via Claude Sonnet 4.6
   */
  app.post("/pitches", async (req, reply) => {
    const body = CreatePitchSchema.safeParse(req.body);
    if (!body.success) {
      return reply.status(400).send({ error: body.error.flatten() });
    }
    const { journalistId, announcementSummary, companyName, announcementRef, language } = body.data;

    // Load journalist from DB or fetch from Muck Rack
    let jRow = await opts.db.query(
      "SELECT * FROM journalists WHERE id = $1",
      [journalistId]
    );

    if (jRow.rows.length === 0) {
      const j = await opts.muckrack.getJournalist(journalistId);
      if (!j) {
        return reply.status(404).send({ error: "journalist not found" });
      }
      await opts.db.query(
        `INSERT INTO journalists (id, name, outlet, email, beat, twitter_handle, linkedin_url, audience_size, location, recent_articles)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         ON CONFLICT (id) DO UPDATE SET updated_at = NOW()`,
        [j.id, j.name, j.outlet, j.email ?? null, j.beat, j.twitterHandle ?? null, j.linkedinUrl ?? null, j.audienceSize ?? null, j.location ?? null, JSON.stringify(j.recentArticles)]
      );
      jRow = await opts.db.query("SELECT * FROM journalists WHERE id = $1", [journalistId]);
    }

    const journalist = jRow.rows[0]!;
    const recentArticles: { title: string; url: string }[] = Array.isArray(journalist.recent_articles)
      ? journalist.recent_articles
      : JSON.parse(journalist.recent_articles as string ?? "[]");

    const pitch = await opts.anthropic.personalizeJournalistPitch({
      journalistName: journalist.name as string,
      outletName: journalist.outlet as string,
      beat: (journalist.beat as string[]) ?? [],
      recentArticles,
      companyName,
      announcementSummary,
      language,
    });

    const result = await opts.db.query(
      `INSERT INTO pitches (journalist_id, journalist_name, outlet, subject, body, language, announcement_ref)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING *`,
      [
        journalistId,
        journalist.name,
        journalist.outlet,
        pitch.subject,
        pitch.body,
        language,
        announcementRef ?? null,
      ]
    );

    log.info({ pitchId: result.rows[0]!.id, journalist: journalist.name }, "pitch generated");
    return reply.status(201).send(result.rows[0]);
  });

  /**
   * POST /pitches/:id/send — Mark pitch as sent (actual email sending external)
   */
  app.post<{ Params: { id: string } }>("/pitches/:id/send", async (req, reply) => {
    const body = SendPitchSchema.safeParse(req.body);
    if (!body.success) {
      return reply.status(400).send({ error: body.error.flatten() });
    }

    const pitch = await opts.db.query(
      "SELECT * FROM pitches WHERE id = $1",
      [req.params.id]
    );
    if (pitch.rows.length === 0) {
      return reply.status(404).send({ error: "pitch not found" });
    }
    if (pitch.rows[0]!.status !== "draft") {
      return reply.status(409).send({ error: "pitch already sent" });
    }

    const updated = await opts.db.query(
      `UPDATE pitches SET status = 'sent', sent_at = NOW(), send_method = $1, notes = $2, updated_at = NOW()
       WHERE id = $3 RETURNING *`,
      [body.data.method, body.data.notes ?? null, req.params.id]
    );

    // Enqueue for tracking
    await opts.pitchQueue.add("track-pitch", { pitchId: req.params.id }, {
      delay: 24 * 60 * 60 * 1000, // check open status after 24h
    });

    log.info({ pitchId: req.params.id, method: body.data.method }, "pitch marked as sent");
    return reply.send(updated.rows[0]);
  });

  /**
   * GET /pitches — List pitches with stats
   */
  app.get("/pitches", async (req, reply) => {
    const query = z.object({
      status: z.enum(["draft", "sent", "opened", "replied", "declined", "all"]).optional().default("all"),
      journalist_id: z.string().optional(),
      limit: z.coerce.number().int().min(1).max(200).optional().default(50),
      offset: z.coerce.number().int().min(0).optional().default(0),
    }).safeParse(req.query);
    if (!query.success) return reply.status(400).send({ error: query.error.flatten() });

    const conditions: string[] = [];
    const params: unknown[] = [];
    let p = 1;

    if (query.data.status !== "all") {
      conditions.push(`status = $${p++}`);
      params.push(query.data.status);
    }
    if (query.data.journalist_id) {
      conditions.push(`journalist_id = $${p++}`);
      params.push(query.data.journalist_id);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const result = await opts.db.query(
      `SELECT id, journalist_id, journalist_name, outlet, subject, language, status, sent_at, opened_at, replied_at, created_at
       FROM pitches ${where}
       ORDER BY created_at DESC
       LIMIT $${p} OFFSET $${p + 1}`,
      [...params, query.data.limit, query.data.offset]
    );

    return reply.send({ count: result.rowCount, items: result.rows });
  });

  /**
   * GET /pitches/stats — Pitch response rate from view
   */
  app.get("/pitches/stats", async (_req, reply) => {
    const result = await opts.db.query(
      "SELECT * FROM v_pitch_response_rate ORDER BY week DESC LIMIT 12"
    );
    return reply.send(result.rows);
  });
}
