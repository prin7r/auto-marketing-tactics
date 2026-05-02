import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { createDeal, getDeal } from "../clients/hubspot.js";
import { executeQuery, buildStageInsert } from "../clients/snowflake.js";
import { DWH } from "../lib/dwh-schema.js";
import { logger } from "../lib/logger.js";

const CreateDealSchema = z.object({
  dealname: z.string().min(1),
  amount: z.number().nonnegative().optional(),
  dealstage: z.string().default("appointmentscheduled"),
  pipeline: z.string().default("default"),
  closedate: z.string().datetime().optional(),
  contactEmail: z.string().email().optional(),
  source: z.string().default("api"),
  properties: z.record(z.string()).optional(),
});

type CreateDealBody = z.infer<typeof CreateDealSchema>;

export async function dealRoutes(app: FastifyInstance): Promise<void> {
  /** POST /deals — creates deal in HubSpot + stages in Snowflake */
  app.post<{ Body: CreateDealBody }>("/deals", async (req, reply) => {
    const body = CreateDealSchema.parse(req.body);

    // Warehouse-first: stage the deal row
    const stageRow = {
      INGESTED_AT: new Date().toISOString(),
      SOURCE_SYSTEM: "api",
      DEALNAME: body.dealname,
      AMOUNT: body.amount ?? null,
      DEALSTAGE: body.dealstage,
      PIPELINE: body.pipeline,
      CLOSEDATE: body.closedate ?? null,
      CONTACT_EMAIL: body.contactEmail ?? null,
      RAW_PAYLOAD: JSON.stringify(body),
    };
    const [sql, binds] = buildStageInsert(DWH.raw.dealsStage, stageRow);
    await executeQuery(sql, binds);

    // Write to HubSpot
    const hubspotDealId = await createDeal({
      dealname: body.dealname,
      amount: body.amount?.toString(),
      dealstage: body.dealstage,
      pipeline: body.pipeline,
      closedate: body.closedate,
      ...(body.properties ?? {}),
    } as Parameters<typeof createDeal>[0]);

    logger.info({ dealId: hubspotDealId }, "Deal created");

    return reply.code(201).send({ ok: true, hubspotDealId });
  });

  /** GET /deals/:id — fetches deal from HubSpot (near-real-time) */
  app.get<{ Params: { id: string } }>("/deals/:id", async (req, reply) => {
    const deal = await getDeal(req.params.id);
    if (!deal) return reply.code(404).send({ error: "Deal not found" });
    return reply.send(deal);
  });
}
