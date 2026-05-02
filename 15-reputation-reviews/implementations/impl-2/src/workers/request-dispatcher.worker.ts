/**
 * Request Dispatcher Worker — sends review invitation (magic-link to review).
 * Supports: email (SendGrid), SMS (SMSC.ru), WhatsApp (placeholder).
 */
import { Worker, type Job } from "bullmq";
import type { Pool } from "pg";
import type Redis from "ioredis";
import axios from "axios";
import { logger } from "../lib/logger.js";
import { config } from "../config.js";

export interface DispatchJobData {
  invitationId: string;
}

// Platform → review URL templates
const PLATFORM_URLS: Record<string, (id: string) => string> = {
  gbp: (id) => `https://search.google.com/local/writereview?placeid=${id}`,
  yandex_maps: (id) => `https://yandex.ru/maps/org/${id}/reviews/`,
  trustpilot: (id) => `https://www.trustpilot.com/evaluate/${id}`,
  g2: (id) => `https://www.g2.com/products/${id}/reviews`,
};

async function sendEmail(to: string, subject: string, html: string): Promise<void> {
  if (!config.SENDGRID_API_KEY) throw new Error("SENDGRID_API_KEY not configured");

  await axios.post(
    "https://api.sendgrid.com/v3/mail/send",
    {
      personalizations: [{ to: [{ email: to }] }],
      from: { email: "noreply@yourcompany.com", name: "Customer Success" },
      subject,
      content: [{ type: "text/html", value: html }],
    },
    {
      headers: {
        Authorization: `Bearer ${config.SENDGRID_API_KEY}`,
        "Content-Type": "application/json",
      },
    }
  );
}

async function sendSms(phone: string, text: string): Promise<void> {
  if (!config.SMSC_LOGIN || !config.SMSC_PASSWORD) throw new Error("SMSC credentials not configured");

  await axios.get("https://smsc.ru/sys/send.php", {
    params: {
      login: config.SMSC_LOGIN,
      psw: config.SMSC_PASSWORD,
      phones: phone,
      mes: text,
      charset: "utf-8",
    },
  });
}

export function startRequestDispatcherWorker(db: Pool, redis: Redis): Worker {
  const worker = new Worker<DispatchJobData>(
    "request-dispatcher",
    async (job: Job<DispatchJobData>) => {
      const { invitationId } = job.data;

      const result = await db.query(
        `SELECT inv.*, l.name AS location_name, l.country_code
         FROM invitations inv JOIN locations l ON l.id = inv.location_id
         WHERE inv.id = $1`,
        [invitationId]
      );

      if (!result.rows.length) {
        logger.warn({ invitationId }, "[DISPATCH] Invitation not found");
        return;
      }

      const inv = result.rows[0] as {
        id: string;
        customer_email: string | null;
        customer_phone: string | null;
        target_platform: string;
        channel: string;
        location_name: string;
        status: string;
      };

      if (inv.status !== "pending") {
        logger.debug({ invitationId, status: inv.status }, "[DISPATCH] Already processed");
        return;
      }

      // Build review URL
      const platformId = await (async () => {
        const locResult = await db.query(
          `SELECT gbp_location_name, yandex_business_id, trustpilot_business_unit, g2_product_id
           FROM locations l JOIN invitations i ON i.location_id = l.id WHERE i.id = $1`,
          [invitationId]
        );
        const loc = locResult.rows[0] as Record<string, string | null>;
        const platformKey: Record<string, string> = {
          gbp: "gbp_location_name",
          yandex_maps: "yandex_business_id",
          trustpilot: "trustpilot_business_unit",
          g2: "g2_product_id",
        };
        return loc[platformKey[inv.target_platform]] ?? "";
      })();

      const reviewUrl = PLATFORM_URLS[inv.target_platform]?.(platformId) ?? platformId;
      const subject = `Share your experience with ${inv.location_name}`;
      const html = `<p>Hi,</p><p>Thank you for choosing ${inv.location_name}! We'd love to hear about your experience.</p>
<p><a href="${reviewUrl}">Leave a review</a></p>
<p><small>This is a genuine request for your honest feedback. No incentives are offered or implied. FTC-compliant.</small></p>`;

      try {
        if (inv.channel === "email" && inv.customer_email) {
          await sendEmail(inv.customer_email, subject, html);
        } else if (inv.channel === "sms" && inv.customer_phone) {
          const smsText = `Поделитесь отзывом о ${inv.location_name}: ${reviewUrl}`;
          await sendSms(inv.customer_phone, smsText);
        } else {
          logger.warn({ invitationId, channel: inv.channel }, "[DISPATCH] Channel/contact mismatch");
        }

        await db.query(
          "UPDATE invitations SET status = 'sent', sent_at = NOW() WHERE id = $1",
          [invitationId]
        );
        logger.info({ invitationId, channel: inv.channel }, "[DISPATCH] Review request sent");
      } catch (err) {
        await db.query(
          "UPDATE invitations SET status = 'failed' WHERE id = $1",
          [invitationId]
        );
        throw err;
      }
    },
    { connection: redis, concurrency: 10 }
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "[DISPATCH] Request dispatcher job failed");
  });

  return worker;
}
