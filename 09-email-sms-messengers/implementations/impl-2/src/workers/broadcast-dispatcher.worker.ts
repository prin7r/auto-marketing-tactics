/**
 * BullMQ worker: broadcast-dispatcher
 * Fan-out one broadcast job per subscriber to the appropriate channel.
 * Rate limits enforced per provider per channel.
 *
 * Provider RPS limits (2026):
 *   Customer.io Track API: 100 req/s
 *   Unisender:             10 req/s
 *   SMS.ru:                20 req/s
 *   Wazzup24:              10 req/s
 *   Telegram Bot API:      30 messages/s
 */
import { Worker, type Job } from "bullmq";
import { env } from "../config.js";
import { pool } from "../db.js";
import { unisender } from "../clients/unisender.js";
import { smsRu } from "../clients/sms-ru.js";
import { wazzup } from "../clients/wazzup.js";
import { telegramBot } from "../clients/telegram-bot.js";
import { customerIo } from "../clients/customer-io.js";
import { signUnsubscribeToken } from "../lib/unsubscribe-token.js";
import { logger } from "../lib/logger.js";

type BroadcastJob = {
  broadcastId: string;
  subscriberId: string;
  channels: string[];
  email?: {
    subject: string;
    html: string;
    from_name: string;
    from_email: string;
    listUnsubscribeUrl: string;
    erid?: string;
  };
  sms?: { text: string; erid?: string };
  whatsapp?: {
    text?: string;
    template_name?: string;
    template_params?: string[];
    erid?: string;
  };
  telegram?: { text: string; erid?: string };
  push?: { title: string; body: string; url?: string };
};

/** Simple in-memory token bucket per provider key */
const rateLimiters = new Map<string, { tokens: number; last: number; rps: number }>();

function acquireToken(key: string, rps: number): Promise<void> {
  return new Promise((resolve) => {
    const now = Date.now();
    const bucket = rateLimiters.get(key) ?? { tokens: rps, last: now, rps };

    const elapsed = (now - bucket.last) / 1000;
    bucket.tokens = Math.min(rps, bucket.tokens + elapsed * rps);
    bucket.last = now;

    if (bucket.tokens >= 1) {
      bucket.tokens -= 1;
      rateLimiters.set(key, bucket);
      resolve();
      return;
    }

    const waitMs = ((1 - bucket.tokens) / rps) * 1000;
    rateLimiters.set(key, bucket);
    setTimeout(resolve, waitMs);
  });
}

const worker = new Worker<BroadcastJob>(
  "broadcast",
  async (job: Job<BroadcastJob>) => {
    const { broadcastId, subscriberId, channels, email, sms, whatsapp, telegram } = job.data;

    // Look up subscriber details
    const row = await pool.query<{
      email: string | null;
      phone: string | null;
      geo_market: string;
      telegram_chat_id: string | null;
      whatsapp_chat_id: string | null;
      unsubscribed_at: Date | null;
    }>(
      `SELECT email, phone, geo_market, telegram_chat_id, whatsapp_chat_id, unsubscribed_at
       FROM subscribers WHERE external_id = $1`,
      [subscriberId]
    );

    if (row.rowCount === 0 || row.rows[0].unsubscribed_at) {
      logger.info({ subscriberId }, "broadcast:dispatcher:skip (unsub or unknown)");
      return;
    }

    const sub = row.rows[0];
    const deliveries: Array<{ channel: string; status: string; provider_id: string | null }> = [];

    for (const channel of channels) {
      try {
        if (channel === "email" && email && sub.email) {
          const unsubToken = signUnsubscribeToken({ subscriberId, channel: "email" });
          const unsubUrl = `${env.SERVICE_BASE_URL}/unsubscribe?token=${unsubToken}`;

          // Gmail/Yahoo compliance headers
          const listUnsubHeader = `<${unsubUrl}>, <mailto:unsub@${env.DKIM_DOMAIN}?subject=unsubscribe>`;

          if (sub.geo_market === "GLOBAL") {
            await acquireToken("customerio", 100);
            const deliveryId = await customerIo.sendTransactional({
              to: sub.email,
              transactional_message_id: "broadcast",
              message_data: {
                subject: email.subject,
                body: email.html,
                ...(email.erid ? { erid: email.erid } : {}),
              },
              headers: {
                "List-Unsubscribe": listUnsubHeader,
                "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
              },
            });
            deliveries.push({ channel: "email", status: "sent", provider_id: deliveryId });
          } else {
            await acquireToken("unisender", 10);
            const result = await unisender.sendEmail({
              to: sub.email,
              subject: email.subject,
              body: email.html,
              fromName: email.from_name,
              fromEmail: email.from_email,
              listUnsubscribeUrl: unsubUrl,
            });
            deliveries.push({ channel: "email", status: "sent", provider_id: result.job_id });
          }
        }

        if (channel === "sms" && sms && sub.phone) {
          await acquireToken("smsru", 20);
          const result = await smsRu.send(sub.phone, sms.text, sms.erid);
          deliveries.push({ channel: "sms", status: result.status === "OK" ? "sent" : "failed", provider_id: result.smsId ?? null });
        }

        if (channel === "whatsapp" && whatsapp && sub.whatsapp_chat_id) {
          await acquireToken("wazzup", 10);
          const sessionActive = await wazzup.isSessionActive(sub.whatsapp_chat_id);

          let providerId: string | null = null;
          if (sessionActive && whatsapp.text) {
            const res = await wazzup.sendMessage(sub.whatsapp_chat_id, whatsapp.text, "whatsapp", whatsapp.erid);
            providerId = res.messageId;
          } else if (whatsapp.template_name) {
            const res = await wazzup.sendTemplate(
              sub.whatsapp_chat_id,
              whatsapp.template_name,
              whatsapp.template_params ?? [],
              whatsapp.erid
            );
            providerId = res.messageId;
          }
          deliveries.push({ channel: "whatsapp", status: providerId ? "sent" : "skipped", provider_id: providerId });
        }

        if (channel === "telegram" && telegram && sub.telegram_chat_id) {
          await acquireToken("telegram", 30);
          const res = await telegramBot.sendMessage(
            sub.telegram_chat_id,
            telegram.text,
            telegram.erid
          );
          deliveries.push({ channel: "telegram", status: res.ok ? "sent" : "failed", provider_id: String(res.message_id ?? "") });
        }
      } catch (err) {
        logger.error({ subscriberId, channel, err: String(err) }, "broadcast:dispatcher:channel_error");
        deliveries.push({ channel, status: "error", provider_id: null });
      }
    }

    // Persist delivery records
    for (const d of deliveries) {
      await pool.query(
        `INSERT INTO deliveries (broadcast_id, subscriber_id, channel, status, provider_id, sent_at)
         VALUES ($1, $2, $3, $4, $5, NOW())`,
        [broadcastId, subscriberId, d.channel, d.status, d.provider_id]
      );
    }

    // Update broadcast sent count
    const sentCount = deliveries.filter((d) => d.status === "sent").length;
    if (sentCount > 0) {
      await pool.query(
        "UPDATE broadcasts SET sent_count = sent_count + $1 WHERE id = $2",
        [sentCount, broadcastId]
      );
    }
  },
  {
    connection: { url: env.REDIS_URL },
    concurrency: 20,
  }
);

worker.on("completed", (job) => {
  logger.debug({ jobId: job.id }, "broadcast:dispatcher:job_completed");
});

worker.on("failed", (job, err) => {
  logger.error({ jobId: job?.id, err: String(err) }, "broadcast:dispatcher:job_failed");
});

logger.info("broadcast-dispatcher worker started");
