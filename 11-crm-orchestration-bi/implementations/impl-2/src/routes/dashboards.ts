import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { signEmbedUrl, getDashboardMeta } from "../clients/metabase.js";

const DashboardParamsSchema = z.object({
  params: z.record(z.union([z.string(), z.number(), z.boolean()])).optional(),
  expiresIn: z.number().int().min(60).max(86400).default(600),
  bordered: z.boolean().default(false),
  titled: z.boolean().default(true),
});

export async function dashboardRoutes(app: FastifyInstance): Promise<void> {
  /**
   * GET /dashboards/:id
   *
   * Returns a signed Metabase embed URL for the requested dashboard.
   * The frontend can render this URL in an <iframe>.
   *
   * Query params:
   *   - bordered: boolean
   *   - titled: boolean
   *   - expiresIn: seconds
   *   - Any additional params are forwarded as Metabase filter values.
   */
  app.get<{
    Params: { id: string };
    Querystring: Record<string, string>;
  }>("/dashboards/:id", async (req, reply) => {
    const dashboardId = parseInt(req.params.id, 10);
    if (isNaN(dashboardId)) {
      return reply.code(400).send({ error: "Invalid dashboard ID" });
    }

    const { bordered, titled, expiresIn, ...filterParams } = req.query;

    const opts = DashboardParamsSchema.parse({
      bordered: bordered === "true",
      titled: titled !== "false",
      expiresIn: expiresIn ? parseInt(expiresIn, 10) : undefined,
      params: Object.keys(filterParams).length ? filterParams : undefined,
    });

    const meta = await getDashboardMeta(dashboardId);
    if (!meta) {
      return reply.code(404).send({ error: "Dashboard not found" });
    }

    const embedUrl = signEmbedUrl({
      dashboardId,
      ...opts,
    });

    return reply.send({
      dashboardId,
      name: meta.name,
      embedUrl,
      expiresIn: opts.expiresIn,
    });
  });
}
