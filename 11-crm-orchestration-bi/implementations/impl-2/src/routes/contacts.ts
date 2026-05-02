import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { upsertContact as hsUpsertContact } from "../clients/hubspot.js";
import { executeQuery, buildStageInsert } from "../clients/snowflake.js";
import { DWH } from "../lib/dwh-schema.js";
import { logger } from "../lib/logger.js";

const CreateContactSchema = z.object({
  email: z.string().email(),
  firstname: z.string().min(1).optional(),
  lastname: z.string().min(1).optional(),
  phone: z.string().optional(),
  company: z.string().optional(),
  source: z.string().default("api"),
  /** Extra CRM-specific properties */
  properties: z.record(z.string()).optional(),
});

type CreateContactBody = z.infer<typeof CreateContactSchema>;

export async function contactRoutes(app: FastifyInstance): Promise<void> {
  /**
   * POST /contacts
   *
   * Warehouse-first dual-write:
   * 1. Write raw row to Snowflake RAW.CONTACTS_STAGE
   * 2. Write to HubSpot (primary global CRM)
   * 3. BullMQ worker picks up Snowflake stage → dbt transforms → Hightouch
   *    syncs back enriched attributes to CRM (async, not blocking)
   *
   * ФЗ-152: email / phone are masked in Snowflake via Dynamic Data Masking
   * policies (see snowflake/001_dwh_init.sql); only privileged roles see PII.
   */
  app.post<{ Body: CreateContactBody }>("/contacts", async (req, reply) => {
    const body = CreateContactSchema.parse(req.body);

    // 1. Write to Snowflake stage (warehouse-first)
    const stageRow = {
      INGESTED_AT: new Date().toISOString(),
      SOURCE_SYSTEM: "api",
      SOURCE: body.source,
      EMAIL: body.email,
      FIRSTNAME: body.firstname ?? null,
      LASTNAME: body.lastname ?? null,
      PHONE: body.phone ?? null,
      COMPANY: body.company ?? null,
      RAW_PAYLOAD: JSON.stringify(body),
    };

    const [sql, binds] = buildStageInsert(DWH.raw.contactsStage, stageRow);
    await executeQuery(sql, binds);
    logger.info({ email: "[REDACTED]" }, "Contact staged in Snowflake");

    // 2. Dual-write to HubSpot
    const hubspotId = await hsUpsertContact({
      email: body.email,
      firstname: body.firstname,
      lastname: body.lastname,
      phone: body.phone,
      company: body.company,
      source: body.source,
      ...(body.properties ?? {}),
    });

    return reply.code(201).send({
      ok: true,
      hubspotId,
      message:
        "Contact staged in Snowflake + written to HubSpot. Reverse ETL via Hightouch will sync enriched data back asynchronously.",
    });
  });

  /** GET /contacts/search?email=... — quick lookup from Snowflake */
  app.get<{ Querystring: { email?: string } }>(
    "/contacts/search",
    async (req, reply) => {
      const { email } = req.query;
      if (!email) return reply.code(400).send({ error: "email query param required" });

      const rows = await executeQuery<{ EMAIL: string; FIRSTNAME: string; HUBSPOT_ID: string }>(
        `SELECT EMAIL, FIRSTNAME, LASTNAME, COMPANY, HUBSPOT_CONTACT_ID
         FROM ${DWH.staging.contacts}
         WHERE EMAIL = ?
         LIMIT 10`,
        [email]
      );

      return reply.send({ data: rows });
    }
  );
}
