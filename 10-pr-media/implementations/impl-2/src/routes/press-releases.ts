import { FastifyInstance } from "fastify";
import { z } from "zod";
import { Pool } from "pg";
import { AnthropicClient } from "../clients/anthropic.js";
import { getLogger } from "../lib/logger.js";

const log = getLogger().child({ module: "route:press-releases" });

const CreatePressReleaseSchema = z.object({
  companyName: z.string().min(1),
  announcementTitle: z.string().min(5),
  keyFacts: z.array(z.string()).min(1).max(10),
  quotes: z
    .array(
      z.object({
        person: z.string(),
        title: z.string(),
        text: z.string(),
      })
    )
    .optional(),
  boilerplate: z.string().min(10),
  language: z.enum(["en", "ru", "bilingual"]).optional().default("bilingual"),
});

const UpdateStatusSchema = z.object({
  status: z.enum(["draft", "review", "approved", "distributed"]),
  distributedVia: z.array(z.string()).optional(),
});

export async function pressReleaseRoutes(
  app: FastifyInstance,
  opts: { db: Pool; anthropic: AnthropicClient }
): Promise<void> {
  /**
   * POST /press-releases — AI-assisted drafting via Claude Sonnet 4.6
   */
  app.post("/press-releases", async (req, reply) => {
    const body = CreatePressReleaseSchema.safeParse(req.body);
    if (!body.success) {
      return reply.status(400).send({ error: body.error.flatten() });
    }

    const draft = await opts.anthropic.draftPressRelease({
      companyName: body.data.companyName,
      announcementTitle: body.data.announcementTitle,
      keyFacts: body.data.keyFacts,
      quotes: body.data.quotes,
      boilerplate: body.data.boilerplate,
      language: body.data.language,
    });

    // Separate EN/RU if bilingual
    let bodyEn = draft.body;
    let bodyRu: string | null = null;
    if (body.data.language === "bilingual" && draft.body.includes("---RU---")) {
      const parts = draft.body.split("---RU---");
      bodyEn = parts[0]!.trim();
      bodyRu = parts[1]?.trim() ?? null;
    }

    const result = await opts.db.query(
      `INSERT INTO press_releases (headline, body, body_ru, company_name, language, key_facts, quotes)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING *`,
      [
        draft.headline,
        bodyEn,
        bodyRu,
        body.data.companyName,
        body.data.language,
        JSON.stringify(body.data.keyFacts),
        JSON.stringify(body.data.quotes ?? []),
      ]
    );

    log.info(
      { id: result.rows[0]!.id, headline: draft.headline },
      "press release drafted via Claude Sonnet 4.6"
    );
    return reply.status(201).send(result.rows[0]);
  });

  /**
   * PATCH /press-releases/:id/status
   */
  app.patch<{ Params: { id: string } }>(
    "/press-releases/:id/status",
    async (req, reply) => {
      const body = UpdateStatusSchema.safeParse(req.body);
      if (!body.success) {
        return reply.status(400).send({ error: body.error.flatten() });
      }

      const distributionAt =
        body.data.status === "distributed" ? new Date().toISOString() : null;

      const result = await opts.db.query(
        `UPDATE press_releases
         SET status = $1, distributed_via = $2, distribution_at = $3, updated_at = NOW()
         WHERE id = $4 RETURNING *`,
        [
          body.data.status,
          body.data.distributedVia ?? null,
          distributionAt,
          req.params.id,
        ]
      );

      if (result.rows.length === 0) {
        return reply.status(404).send({ error: "press release not found" });
      }
      return reply.send(result.rows[0]);
    }
  );

  /**
   * GET /press-releases
   */
  app.get("/press-releases", async (req, reply) => {
    const query = z.object({
      status: z
        .enum(["draft", "review", "approved", "distributed", "all"])
        .optional()
        .default("all"),
      limit: z.coerce.number().int().min(1).max(100).optional().default(20),
      offset: z.coerce.number().int().min(0).optional().default(0),
    }).safeParse(req.query);
    if (!query.success) return reply.status(400).send({ error: query.error.flatten() });

    const where = query.data.status !== "all" ? "WHERE status = $1" : "";
    const params: unknown[] = query.data.status !== "all" ? [query.data.status] : [];
    const p = params.length + 1;

    const result = await opts.db.query(
      `SELECT id, headline, company_name, language, status, distributed_via, distribution_at, created_at
       FROM press_releases ${where}
       ORDER BY created_at DESC LIMIT $${p} OFFSET $${p + 1}`,
      [...params, query.data.limit, query.data.offset]
    );

    return reply.send({ count: result.rowCount, items: result.rows });
  });

  /**
   * GET /press-releases/:id
   */
  app.get<{ Params: { id: string } }>("/press-releases/:id", async (req, reply) => {
    const result = await opts.db.query(
      "SELECT * FROM press_releases WHERE id = $1",
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return reply.status(404).send({ error: "press release not found" });
    }
    return reply.send(result.rows[0]);
  });
}
