import { FastifyInstance } from "fastify";
import { z } from "zod";
import { Pool } from "pg";
import { MuckRackClient } from "../clients/muckrack.js";
import { getLogger } from "../lib/logger.js";

const log = getLogger().child({ module: "route:journalists" });

const JournalistFindSchema = z.object({
  query: z.string().optional(),
  beat: z.string().optional(),
  outlet: z.string().optional(),
  location: z.string().optional(),
  limit: z.number().int().min(1).max(50).optional().default(20),
});

export async function journalistRoutes(
  app: FastifyInstance,
  opts: { db: Pool; muckrack: MuckRackClient }
): Promise<void> {
  /**
   * POST /journalists/find — Search Muck Rack by topic/beat, cache in DB
   */
  app.post("/journalists/find", async (req, reply) => {
    const body = JournalistFindSchema.safeParse(req.body);
    if (!body.success) {
      return reply.status(400).send({ error: body.error.flatten() });
    }

    const journalists = await opts.muckrack.searchJournalists(body.data);

    // Upsert into local DB for tracking
    for (const j of journalists) {
      await opts.db.query(
        `INSERT INTO journalists (id, name, outlet, email, beat, twitter_handle, linkedin_url,
            audience_size, location, recent_articles)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         ON CONFLICT (id) DO UPDATE SET
           email = EXCLUDED.email,
           beat = EXCLUDED.beat,
           recent_articles = EXCLUDED.recent_articles,
           updated_at = NOW()`,
        [
          j.id,
          j.name,
          j.outlet,
          j.email ?? null,
          j.beat,
          j.twitterHandle ?? null,
          j.linkedinUrl ?? null,
          j.audienceSize ?? null,
          j.location ?? null,
          JSON.stringify(j.recentArticles),
        ]
      );
    }

    log.info({ found: journalists.length, query: body.data }, "journalists found and cached");
    return reply.send({ count: journalists.length, items: journalists });
  });

  /**
   * POST /journalists/:id/reveal — Reveal contact details via Muck Rack
   */
  app.post<{ Params: { id: string } }>(
    "/journalists/:id/reveal",
    async (req, reply) => {
      const contact = await opts.muckrack.revealContact(req.params.id);

      await opts.db.query(
        `UPDATE journalists SET email = $1, email_verified = TRUE, updated_at = NOW() WHERE id = $2`,
        [contact.email, req.params.id]
      );

      log.info({ journalistId: req.params.id, email: contact.email }, "contact revealed");
      return reply.send(contact);
    }
  );

  /**
   * GET /journalists — List cached journalists
   */
  app.get("/journalists", async (req, reply) => {
    const query = z
      .object({
        outlet: z.string().optional(),
        beat: z.string().optional(),
        limit: z.coerce.number().int().min(1).max(200).optional().default(50),
        offset: z.coerce.number().int().min(0).optional().default(0),
      })
      .safeParse(req.query);
    if (!query.success) return reply.status(400).send({ error: query.error.flatten() });

    const conditions: string[] = [];
    const params: unknown[] = [];
    let p = 1;

    if (query.data.outlet) {
      conditions.push(`outlet ILIKE $${p++}`);
      params.push(`%${query.data.outlet}%`);
    }
    if (query.data.beat) {
      conditions.push(`$${p++} = ANY(beat)`);
      params.push(query.data.beat);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const result = await opts.db.query(
      `SELECT id, name, outlet, email, beat, twitter_handle, audience_size, location, updated_at
       FROM journalists ${where}
       ORDER BY audience_size DESC NULLS LAST
       LIMIT $${p} OFFSET $${p + 1}`,
      [...params, query.data.limit, query.data.offset]
    );

    return reply.send({ count: result.rowCount, items: result.rows });
  });
}
