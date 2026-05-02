/**
 * Telegram Bot API client
 * Docs: https://core.telegram.org/bots/api
 */
import axios from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

function botBaseUrl(): string {
  return `https://api.telegram.org/bot${config.TG_BOT_TOKEN}`;
}

async function tgCall<T>(
  method: string,
  params: Record<string, unknown>
): Promise<T> {
  const { data } = await axios.post(`${botBaseUrl()}/${method}`, params, {
    timeout: 30_000,
  });

  if (!data.ok) {
    throw new Error(`Telegram API error: ${data.description ?? "unknown"}`);
  }

  return data.result as T;
}

export interface TelegramMessage {
  message_id: number;
  chat: { id: number };
  text?: string;
  caption?: string;
  from?: { id: number; username?: string; first_name: string };
}

export async function sendMessage(
  text: string,
  chatId: string = config.TG_CHANNEL,
  parseMode: "Markdown" | "HTML" | "MarkdownV2" = "Markdown"
): Promise<TelegramMessage> {
  logger.debug({ chatId }, "[TELEGRAM_CLIENT] Sending message");
  return tgCall<TelegramMessage>("sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: parseMode,
    disable_web_page_preview: false,
  });
}

export async function sendPhoto(
  photoUrl: string,
  caption: string,
  chatId: string = config.TG_CHANNEL
): Promise<TelegramMessage> {
  logger.debug({ chatId }, "[TELEGRAM_CLIENT] Sending photo");
  return tgCall<TelegramMessage>("sendPhoto", {
    chat_id: chatId,
    photo: photoUrl,
    caption,
    parse_mode: "Markdown",
  });
}

export async function sendVideo(
  videoUrl: string,
  caption: string,
  chatId: string = config.TG_CHANNEL
): Promise<TelegramMessage> {
  logger.debug({ chatId }, "[TELEGRAM_CLIENT] Sending video");
  return tgCall<TelegramMessage>("sendVideo", {
    chat_id: chatId,
    video: videoUrl,
    caption,
    parse_mode: "Markdown",
    supports_streaming: true,
  });
}

export async function sendMediaGroup(
  mediaItems: { type: "photo" | "video"; media: string; caption?: string }[],
  chatId: string = config.TG_CHANNEL
): Promise<TelegramMessage[]> {
  logger.debug({ count: mediaItems.length, chatId }, "[TELEGRAM_CLIENT] Sending media group");
  return tgCall<TelegramMessage[]>("sendMediaGroup", {
    chat_id: chatId,
    media: mediaItems,
  });
}

export async function forwardStory(
  mediaUrl: string,
  isVideo: boolean,
  chatId: string = config.TG_CHANNEL
): Promise<TelegramMessage> {
  // Telegram stories are sent as regular video/photo to channel — no dedicated story API for bots
  if (isVideo) {
    return sendVideo(mediaUrl, "", chatId);
  }
  return sendPhoto(mediaUrl, "", chatId);
}

export async function setWebhook(webhookUrl: string): Promise<void> {
  await tgCall("setWebhook", { url: webhookUrl });
  logger.info({ webhookUrl }, "[TELEGRAM_CLIENT] Webhook set");
}

export async function answerMessage(
  chatId: number | string,
  replyToMessageId: number,
  text: string
): Promise<TelegramMessage> {
  return tgCall<TelegramMessage>("sendMessage", {
    chat_id: chatId,
    reply_to_message_id: replyToMessageId,
    text,
    parse_mode: "Markdown",
  });
}
