import TelegramBot from "node-telegram-bot-api";
import { env } from "../config.js";

let _bot: TelegramBot | null = null;

function getBot(): TelegramBot {
  if (!_bot) {
    _bot = new TelegramBot(env.TG_BOT_TOKEN, { polling: false });
  }
  return _bot;
}

export interface TelegramSendResult {
  messageId: number;
  channelId: string;
}

/**
 * Send a text message to the configured channel.
 * Supports Markdown (parseMode=Markdown) or plain text.
 */
export async function sendToChannel(
  text: string,
  parseMode: "Markdown" | "HTML" | "plain" = "plain"
): Promise<TelegramSendResult> {
  const bot = getBot();
  const channelId = env.TG_CHANNEL_ID;
  const opts =
    parseMode !== "plain"
      ? ({ parse_mode: parseMode } as Parameters<typeof bot.sendMessage>[2])
      : {};

  const msg = await bot.sendMessage(channelId, text, opts);
  return { messageId: msg.message_id, channelId };
}

/**
 * Send a draft-alert notification to the admin (for VC.ru / Habr manual-paste workflow).
 */
export async function sendAdminAlert(text: string): Promise<void> {
  const bot = getBot();
  await bot.sendMessage(env.TG_ADMIN_CHAT_ID, text, { parse_mode: "Markdown" });
}
