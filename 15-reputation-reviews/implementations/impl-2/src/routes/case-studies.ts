import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { z } from "zod";
import { draftCaseStudy } from "../clients/anthropic.js";
import { logger } from "../lib/logger.js";

const CreateCaseStudySchema = z.object({
  review_id: z.string().uuid(),
  product_or_service: z.string().min(1),
  industry: z.string().optional(),
  // Override AI draft if needed
  headline_override: z.string().optional(),
});

const ApproveCaseStudySchema = z.object({
  approved_by: z.string().min(1),
  published_url: z.string().url().optional(),
});

export function registerCaseStudyRoutes(app: FastifyInstance, db: Pool): void {
  // POST /case-studies — AI-draft a case study from a review
  app.post<{ Body: z.infer<typeof CreateCaseStudySchema> }>("/case-studies", async (req, reply) => {
    const parsed = CreateCaseStudySchema.safeParse(req.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

    const { review_id, product_or_service, industry, headline_override } = parsed.data;

    const reviewResult = await db.query(
      `SELECT r.*, l.name AS location_name
       FROM reviews r JOIN locations l ON l.id = r.location_id
       WHERE r.id = $1`,
      [review_id]
    );
    if (!reviewResult.rows.length) return reply.status(404).send({ error: "Review not found" });

    const rev = reviewResult.rows[0] as {
      id: string; text: string; rating: number;
      reviewer_display_name: string; location_name: string;
    };

    if (rev.rating < 4) {
      return reply.status(422).send({ error: "Case studies can only be generated from 4-5 star reviews" });
    }

    const draft = await draftCaseStudy({
      reviewText: rev.text,
      reviewerDisplayName: rev.reviewer_display_name,
      rating: rev.rating,
      productOrService: product_or_service,
      companyName: rev.location_name,
      industry,
    });

    const result = await db.query(
      `INSERT INTO case_studies (location_id, source_review_id, headline, problem, solution, result, quote)
       SELECT r.location_id, r.id, $2, $3, $4, $5, $6
       FROM reviews r WHERE r.id = $1
       RETURNING *`,
      [
        review_id,
        headline_override ?? draft.headline,
        draft.problem,
        draft.solution,
        draft.result,
        draft.quote,
      ]
    );

    // Mark review as used for case study
    await db.query("UPDATE reviews SET is_case_study_source = TRUE WHERE id = $1", [review_id]);

    logger.info({ case_study_id: result.rows[0].id, review_id }, "Case study drafted");
    return reply.status(201).send(result.rows[0]);
  });

  // GET /case-studies — list with optional status filter
  app.get<{ Querystring: { status?: string; location_id?: string; limit?: string } }>(
    "/case-studies",
    async (req, reply) => {
      const { status, location_id, limit = "20" } = req.query;
      const conds: string[] = [];
      const params: unknown[] = [];
      let p = 1;
      if (status)      { conds.push(`cs.status = $${p++}`);       params.push(status); }
      if (location_id) { conds.push(`cs.location_id = $${p++}`);  params.push(location_id); }
      params.push(parseInt(limit, 10));
      const where = conds.length ? `WHERE ${conds.join(" AND ")}` : "";
      const result = await db.query(
        `SELECT cs.*, l.name AS location_name
         FROM case_studies cs JOIN locations l ON l.id = cs.location_id
         ${where} ORDER BY cs.created_at DESC LIMIT $${p}`,
        params
      );
      return reply.send({ data: result.rows, total: result.rowCount });
    }
  );

  // PATCH /case-studies/:id/approve
  app.patch<{ Params: { id: string }; Body: z.infer<typeof ApproveCaseStudySchema> }>(
    "/case-studies/:id/approve",
    async (req, reply) => {
      const parsed = ApproveCaseStudySchema.safeParse(req.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const result = await db.query(
        `UPDATE case_studies
         SET status = 'approved', approved_by = $1, published_url = $2, updated_at = NOW()
         WHERE id = $3 AND status = 'draft' RETURNING *`,
        [parsed.data.approved_by, parsed.data.published_url ?? null, req.params.id]
      );
      if (!result.rows.length) return reply.status(404).send({ error: "Case study not found or not in draft status" });
      return reply.send(result.rows[0]);
    }
  );
}
