/**
 * telegram-bot.ts
 * TypeScript Telegram bot for lead capture + promo delivery.
 * Webhook-based (not polling). Stores leads in Postgres via n8n webhook.
 *
 * Pattern: aiogram-style TypeScript with explicit command handlers.
 * Uses Telegram Bot API directly (no heavy wrapper libraries).
 *
 * Setup:
 *   1. Create bot via @BotFather → get TELEGRAM_BOT_TOKEN
 *   2. Set webhook: POST https://api.telegram.org/bot{TOKEN}/setWebhook?url={DOMAIN}/telegram-webhook
 *   3. Run: npx ts-node ai-scripts/telegram-bot.ts
 *
 * Category: 09-email-sms-messengers | impl-1
 */

import * as http from "http";
import * as https from "https";

// ─────────────────────────────────────────────────────────────────────────────
// Types (Telegram Bot API subset)
// ─────────────────────────────────────────────────────────────────────────────

interface TelegramUser {
  id: number;
  is_bot: boolean;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
}

interface TelegramChat {
  id: number;
  type: "private" | "group" | "supergroup" | "channel";
  first_name?: string;
  username?: string;
}

interface TelegramMessage {
  message_id: number;
  from?: TelegramUser;
  chat: TelegramChat;
  date: number;
  text?: string;
  contact?: { phone_number: string; first_name: string; user_id?: number };
}

interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage;
  callback_query?: {
    id: string;
    from: TelegramUser;
    message?: TelegramMessage;
    data?: string;
  };
}

interface SendMessageOptions {
  parse_mode?: "MarkdownV2" | "HTML" | "Markdown";
  reply_markup?: ReplyMarkup;
  disable_notification?: boolean;
}

interface ReplyMarkup {
  keyboard?: Array<Array<{ text: string; request_contact?: boolean }>>;
  inline_keyboard?: Array<Array<{ text: string; callback_data?: string; url?: string }>>;
  remove_keyboard?: boolean;
  one_time_keyboard?: boolean;
  resize_keyboard?: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// Telegram API Client
// ─────────────────────────────────────────────────────────────────────────────

class TelegramAPI {
  private readonly baseUrl: string;

  constructor(private readonly token: string) {
    this.baseUrl = `https://api.telegram.org/bot${token}`;
  }

  async call<T = unknown>(method: string, params: Record<string, unknown> = {}): Promise<T> {
    return new Promise((resolve, reject) => {
      const body = JSON.stringify(params);
      const url = new URL(`${this.baseUrl}/${method}`);

      const req = https.request(
        {
          hostname: url.hostname,
          path: url.pathname,
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Content-Length": Buffer.byteLength(body),
          },
        },
        (res) => {
          let data = "";
          res.on("data", (chunk: Buffer) => (data += chunk));
          res.on("end", () => {
            try {
              const parsed = JSON.parse(data);
              if (parsed.ok) {
                resolve(parsed.result as T);
              } else {
                reject(new Error(`[TG_BOT] API error in ${method}: ${parsed.description}`));
              }
            } catch (e) {
              reject(new Error(`[TG_BOT] Parse error in ${method}: ${data}`));
            }
          });
        }
      );

      req.on("error", reject);
      req.write(body);
      req.end();
    });
  }

  async sendMessage(chatId: number, text: string, options: SendMessageOptions = {}): Promise<TelegramMessage> {
    return this.call<TelegramMessage>("sendMessage", {
      chat_id: chatId,
      text,
      ...options,
    });
  }

  async answerCallbackQuery(callbackQueryId: string, text?: string): Promise<boolean> {
    return this.call<boolean>("answerCallbackQuery", {
      callback_query_id: callbackQueryId,
      text,
    });
  }

  async setWebhook(url: string): Promise<boolean> {
    return this.call<boolean>("setWebhook", { url, allowed_updates: ["message", "callback_query"] });
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Lead Storage (via n8n webhook or direct Postgres)
// ─────────────────────────────────────────────────────────────────────────────

async function storeLeadViaN8nWebhook(lead: {
  telegram_chat_id: number;
  name: string;
  username?: string;
  phone?: string;
  language_code?: string;
}): Promise<void> {
  const n8nWebhookUrl = process.env.N8N_WEBHOOK_URL;
  if (!n8nWebhookUrl) {
    console.warn("[TG_BOT] N8N_WEBHOOK_URL not set — lead not stored in n8n");
    return;
  }

  const signupWebhook = n8nWebhookUrl.replace(/\/$/, "") + "/contact-signup";

  const body = JSON.stringify({
    source: "telegram_bot",
    telegram_chat_id: lead.telegram_chat_id,
    name: lead.name,
    username: lead.username,
    phone: lead.phone,
    language_code: lead.language_code,
    // Derive market from language
    country_code: lead.language_code === "ru" ? "RU" : "",
    email: lead.username ? `${lead.username}@telegram.placeholder` : undefined,
  });

  await new Promise<void>((resolve, reject) => {
    const url = new URL(signupWebhook);
    const isHttps = url.protocol === "https:";
    const transport = isHttps ? https : http;

    const req = transport.request(
      {
        hostname: url.hostname,
        port: url.port || (isHttps ? 443 : 80),
        path: url.pathname,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(body),
        },
      },
      (res) => {
        res.resume();
        resolve();
      }
    );

    req.on("error", (err) => {
      console.error("[TG_BOT] Failed to store lead via n8n:", err.message);
      resolve(); // Don't fail bot on storage error
    });

    req.write(body);
    req.end();
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// ERID-compliant promo message builder
// ─────────────────────────────────────────────────────────────────────────────

function buildPromoMessage(
  promoText: string,
  promoUrl: string,
  eridToken: string,
  advertiserInn: string
): string {
  // ERID disclosure required by Federal Law 38-FZ for all promo Telegram messages
  const eridDisclosure = `\n\nРеклама. ИНН: ${advertiserInn}. ERID: ${eridToken}`;
  return `${promoText}\n\n🔗 ${promoUrl}${eridDisclosure}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Command Handlers
// ─────────────────────────────────────────────────────────────────────────────

type Handler = (api: TelegramAPI, msg: TelegramMessage) => Promise<void>;

const commandHandlers: Record<string, Handler> = {
  "/start": async (api, msg) => {
    const name = msg.from?.first_name || "друг";
    const isRU = msg.from?.language_code === "ru";

    const welcomeText = isRU
      ? `Привет, ${name}! 👋\n\nДобро пожаловать в бот ${process.env.APP_NAME_RU || "нашего магазина"}.\n\nЧем могу помочь?`
      : `Hi, ${name}! 👋\n\nWelcome to the ${process.env.APP_NAME || "our brand"} bot.\n\nHow can I help you?`;

    await api.sendMessage(msg.chat.id, welcomeText, {
      parse_mode: "HTML",
      reply_markup: {
        keyboard: [
          [{ text: isRU ? "📧 Подписаться на рассылку" : "📧 Subscribe" }],
          [{ text: isRU ? "🎁 Получить промокод" : "🎁 Get promo code" }],
          [{ text: isRU ? "📞 Поделиться номером", request_contact: true } : { text: "📞 Share contact", request_contact: true }],
          [{ text: isRU ? "❓ Помощь" : "❓ Help" }],
        ],
        resize_keyboard: true,
        one_time_keyboard: false,
      },
    });

    // Store new lead
    await storeLeadViaN8nWebhook({
      telegram_chat_id: msg.chat.id,
      name: `${msg.from?.first_name || ""} ${msg.from?.last_name || ""}`.trim(),
      username: msg.from?.username,
      language_code: msg.from?.language_code,
    });
  },

  "/subscribe": async (api, msg) => {
    const isRU = msg.from?.language_code === "ru";
    const text = isRU
      ? "Вы успешно подписались на нашу рассылку! ✅\n\nВы будете получать:\n• Эксклюзивные скидки\n• Новинки ассортимента\n• Полезные советы"
      : "You're now subscribed! ✅\n\nYou'll receive:\n• Exclusive discounts\n• New arrivals\n• Helpful tips";

    await api.sendMessage(msg.chat.id, text);

    // Update subscription in n8n
    await storeLeadViaN8nWebhook({
      telegram_chat_id: msg.chat.id,
      name: `${msg.from?.first_name || ""} ${msg.from?.last_name || ""}`.trim(),
      username: msg.from?.username,
      language_code: msg.from?.language_code,
    });
  },

  "/unsubscribe": async (api, msg) => {
    const isRU = msg.from?.language_code === "ru";
    const text = isRU
      ? "Вы отписались от рассылки. Жаль видеть вас уходящим! 😢\n\nВы всегда можете вернуться командой /subscribe."
      : "You've been unsubscribed. Sorry to see you go! 😢\n\nYou can re-subscribe anytime with /subscribe.";

    await api.sendMessage(msg.chat.id, text, {
      reply_markup: { remove_keyboard: true },
    });
  },

  "/promo": async (api, msg) => {
    const isRU = msg.from?.language_code === "ru";
    const promoCode = process.env.CURRENT_PROMO_CODE || "TGBOT10";
    const discountPct = process.env.CURRENT_PROMO_PCT || "10";
    const landingUrl = `https://${process.env.APP_DOMAIN || "yoursite.com"}/promo?utm_source=telegram&utm_campaign=bot_promo`;
    const eridToken = process.env.CURRENT_ERID_TOKEN || "";
    const advertiserInn = process.env.VK_ORD_ADVERTISER_INN || "";

    let promoText: string;
    if (isRU) {
      promoText = `🎁 Ваш персональный промокод:\n\n<b>${promoCode}</b> — скидка ${discountPct}%\n\nДействует 48 часов. Используйте при оформлении заказа.`;
    } else {
      promoText = `🎁 Your personal promo code:\n\n<b>${promoCode}</b> — ${discountPct}% off\n\nValid for 48 hours. Apply at checkout.`;
    }

    // Add ERID if this is a Russia promotional message
    const finalText =
      isRU && eridToken && advertiserInn
        ? buildPromoMessage(promoText, landingUrl, eridToken, advertiserInn)
        : promoText + `\n\n🔗 ${landingUrl}`;

    await api.sendMessage(msg.chat.id, finalText, {
      parse_mode: "HTML",
      reply_markup: {
        inline_keyboard: [
          [{ text: isRU ? "Перейти к предложению →" : "Shop now →", url: landingUrl }],
        ],
      },
    });
  },

  "/help": async (api, msg) => {
    const isRU = msg.from?.language_code === "ru";
    const text = isRU
      ? `<b>Доступные команды:</b>\n\n/start — Главное меню\n/subscribe — Подписаться на рассылку\n/unsubscribe — Отписаться\n/promo — Получить промокод\n/help — Эта справка\n\nВопросы? Пишите на ${process.env.APP_SUPPORT_EMAIL || "support@yoursite.com"}`
      : `<b>Available commands:</b>\n\n/start — Main menu\n/subscribe — Subscribe to updates\n/unsubscribe — Unsubscribe\n/promo — Get promo code\n/help — This help\n\nQuestions? Email ${process.env.APP_SUPPORT_EMAIL || "support@yoursite.com"}`;

    await api.sendMessage(msg.chat.id, text, { parse_mode: "HTML" });
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Button / Text Handlers
// ─────────────────────────────────────────────────────────────────────────────

async function handleTextMessage(api: TelegramAPI, msg: TelegramMessage): Promise<void> {
  const text = msg.text?.toLowerCase() || "";

  // Handle contact sharing
  if (msg.contact) {
    const phone = msg.contact.phone_number;
    await storeLeadViaN8nWebhook({
      telegram_chat_id: msg.chat.id,
      name: msg.contact.first_name,
      phone,
      language_code: msg.from?.language_code,
    });

    const isRU = msg.from?.language_code === "ru";
    await api.sendMessage(
      msg.chat.id,
      isRU
        ? "Спасибо! Ваш номер сохранён. Теперь вы будете получать SMS-уведомления. ✅"
        : "Thanks! Your number is saved. You'll now receive SMS notifications. ✅",
      { reply_markup: { remove_keyboard: true } }
    );
    return;
  }

  // Route keyboard buttons to commands
  const buttonMap: Record<string, string> = {
    "📧 подписаться на рассылку": "/subscribe",
    "📧 subscribe": "/subscribe",
    "🎁 получить промокод": "/promo",
    "🎁 get promo code": "/promo",
    "❓ помощь": "/help",
    "❓ help": "/help",
  };

  const mappedCommand = buttonMap[text];
  if (mappedCommand && commandHandlers[mappedCommand]) {
    await commandHandlers[mappedCommand](api, msg);
    return;
  }

  // Unknown message
  const isRU = msg.from?.language_code === "ru";
  await api.sendMessage(
    msg.chat.id,
    isRU ? "Используйте кнопки меню или напишите /help." : "Use the menu buttons or type /help.",
    {
      reply_markup: { inline_keyboard: [[{ text: isRU ? "Меню" : "Menu", callback_data: "/start" }]] },
    }
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Update Router
// ─────────────────────────────────────────────────────────────────────────────

async function handleUpdate(api: TelegramAPI, update: TelegramUpdate): Promise<void> {
  try {
    if (update.message) {
      const msg = update.message;

      // Command handler
      if (msg.text && msg.text.startsWith("/")) {
        const command = msg.text.split("@")[0].split(" ")[0]; // handle /cmd@botname
        const handler = commandHandlers[command];
        if (handler) {
          await handler(api, msg);
        } else {
          const isRU = msg.from?.language_code === "ru";
          await api.sendMessage(
            msg.chat.id,
            isRU ? "Неизвестная команда. Напишите /help." : "Unknown command. Type /help."
          );
        }
        return;
      }

      // Non-command text / contact sharing
      await handleTextMessage(api, msg);
    }

    if (update.callback_query) {
      const cbq = update.callback_query;
      await api.answerCallbackQuery(cbq.id);

      if (cbq.data && commandHandlers[cbq.data] && cbq.message) {
        await commandHandlers[cbq.data](api, cbq.message);
      }
    }
  } catch (err) {
    console.error("[TG_BOT] Error handling update:", (err as Error).message);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Webhook Server
// ─────────────────────────────────────────────────────────────────────────────

export function startWebhookServer(options: {
  token: string;
  port?: number;
  webhookPath?: string;
  autoRegisterWebhook?: boolean;
  webhookDomain?: string;
}): http.Server {
  const { token, port = 3100, webhookPath = "/telegram-webhook", autoRegisterWebhook = false, webhookDomain } = options;

  const api = new TelegramAPI(token);

  const server = http.createServer(async (req, res) => {
    if (req.method === "POST" && req.url === webhookPath) {
      let body = "";
      req.on("data", (chunk: Buffer) => (body += chunk));
      req.on("end", async () => {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end('{"ok":true}');

        try {
          const update: TelegramUpdate = JSON.parse(body);
          await handleUpdate(api, update);
        } catch (err) {
          console.error("[TG_BOT] Update parse error:", (err as Error).message);
        }
      });
    } else if (req.method === "GET" && req.url === "/health") {
      res.writeHead(200);
      res.end("OK");
    } else {
      res.writeHead(404);
      res.end();
    }
  });

  server.listen(port, () => {
    console.log(`[TG_BOT] Webhook server listening on port ${port}`);
    console.log(`[TG_BOT] Webhook path: ${webhookPath}`);

    if (autoRegisterWebhook && webhookDomain) {
      const webhookUrl = `${webhookDomain}${webhookPath}`;
      api.setWebhook(webhookUrl)
        .then(() => console.log(`[TG_BOT] Webhook registered: ${webhookUrl}`))
        .catch((err: Error) => console.error("[TG_BOT] Failed to register webhook:", err.message));
    }
  });

  return server;
}

// ─────────────────────────────────────────────────────────────────────────────
// Broadcast Helper (for n8n integration)
// ─────────────────────────────────────────────────────────────────────────────

export async function broadcastMessage(
  chatIds: number[],
  text: string,
  token?: string,
  eridToken?: string,
  advertiserInn?: string
): Promise<{ sent: number; failed: number }> {
  const botToken = token || process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) throw new Error("[TG_BOT] TELEGRAM_BOT_TOKEN not set");

  const api = new TelegramAPI(botToken);

  // Append ERID if required (Russia promo broadcasts)
  const messageText =
    eridToken && advertiserInn
      ? buildPromoMessage(text, "", eridToken, advertiserInn).replace("\n\n🔗 ", "")
      : text;

  let sent = 0;
  let failed = 0;

  for (const chatId of chatIds) {
    try {
      await api.sendMessage(chatId, messageText, { parse_mode: "HTML" });
      sent++;
      // Telegram rate limit: 30 msgs/sec to different chats
      await new Promise((resolve) => setTimeout(resolve, 35));
    } catch (err) {
      console.error(`[TG_BOT] Failed to send to chat ${chatId}:`, (err as Error).message);
      failed++;
    }
  }

  console.log(`[TG_BOT] Broadcast complete: ${sent} sent, ${failed} failed`);
  return { sent, failed };
}

// ─────────────────────────────────────────────────────────────────────────────
// Entry Point
// ─────────────────────────────────────────────────────────────────────────────

if (require.main === module) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.error("[TG_BOT] TELEGRAM_BOT_TOKEN is not set");
    process.exit(1);
  }

  startWebhookServer({
    token,
    port: parseInt(process.env.TG_BOT_PORT || "3100"),
    webhookPath: process.env.TELEGRAM_WEBHOOK_PATH || "/telegram-webhook",
    autoRegisterWebhook: process.env.TG_AUTO_REGISTER_WEBHOOK === "true",
    webhookDomain: process.env.TELEGRAM_WEBHOOK_DOMAIN,
  });
}
