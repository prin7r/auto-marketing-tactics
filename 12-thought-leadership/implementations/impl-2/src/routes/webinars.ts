import { FastifyInstance } from "fastify";
import { z } from "zod";
import { getDb } from "../lib/db.js";
import { createWebinar } from "../clients/zoom.js";
import crypto from "crypto";

const createWebinarSchema = z.object({
  topic: z.string().min(1).max(300),
  startTime: z.string().datetime(),
  durationMinutes: z.number().int().min(30).max(480),
  agenda: z.string().optional(),
  password: z.string().optional(),
  hostEmail: z.string().email(),
});

export async function webinarsRoutes(app: FastifyInstance): Promise<void> {
  /**
   * POST /webinars
   * Creates a Zoom Webinar via Server-to-Server OAuth.
   * Stores session record in webinar_sessions.
   */
  app.post("/webinars", async (req, reply) => {
    const body = createWebinarSchema.safeParse(req.body);
    if (!body.success) {
      return reply.status(400).send({ error: "Validation failed", details: body.error.flatten() });
    }

    const { topic, startTime, durationMinutes, agenda, password, hostEmail } = body.data;
    const sessionId = crypto.randomUUID();
    const db = await getDb();

    const result = await createWebinar({
      topic,
      startTime,
      durationMinutes,
      agenda,
      password,
      hostEmail,
    });

    await db.query(
      `INSERT INTO webinar_sessions (session_id, zoom_webinar_id, topic, start_time, duration_minutes, join_url, registration_url, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
      [sessionId, result.webinarId, topic, result.startTime, durationMinutes, result.joinUrl, result.registrationUrl]
    );

    return reply.status(201).send({
      sessionId,
      zoomWebinarId: result.webinarId,
      joinUrl: result.joinUrl,
      registrationUrl: result.registrationUrl,
      startTime: result.startTime,
    });
  });

  /**
   * GET /webinars — list upcoming webinar sessions
   */
  app.get("/webinars", async (_req, reply) => {
    const db = await getDb();
    const { rows } = await db.query(
      `SELECT session_id, zoom_webinar_id, topic, start_time, duration_minutes,
              join_url, registration_url, created_at
       FROM webinar_sessions
       WHERE start_time >= NOW()
       ORDER BY start_time ASC
       LIMIT 20`
    );
    return reply.send({ webinars: rows });
  });
}
