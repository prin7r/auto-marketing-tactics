/**
 * Telegram Bot client (raw fetch, webhook-based)
 * Docs: https://core.telegram.org/bots/api
 */
import axios, { type AxiosInstance } from "axios";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";

const BASE = `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}`;

export type TgSendResult = {
  ok: boolean;
  message_id?: number;
  error_code?: number;
  description?: string;
};

class TelegramBotClient {
  private http: AxiosInstance;

  constructor() {
    this.http = axios.create({ baseURL: BASE });
  }

  /** Send a text message to a chat_id */
  async sendMessage(
    chatId: number | string,
    text: string,
    erid?: string,
    parseMode: "HTML" | "Markdown" = "HTML"
  ): Promise<TgSendResult> {
    const body = erid ? `${text}\n\n<i>Реклама. ERID: ${erid}</i>` : text;
    const res = await this.http.post<TgSendResult>("/sendMessage", {
      chat_id: chatId,
      text: body,
      parse_mode: parseMode,
    });
    logger.debug({ chatId }, "telegram:sendMessage done");
    return res.data;
  }

  /** Send a photo with caption */
  async sendPhoto(
    chatId: number | string,
    photoUrl: string,
    caption?: string
  ): Promise<TgSendResult> {
    const res = await this.http.post<TgSendResult>("/sendPhoto", {
      chat_id: chatId,
      photo: photoUrl,
      caption,
      parse_mode: "HTML",
    });
    return res.data;
  }

  /** Register a webhook URL for incoming messages */
  async setWebhook(url: string): Promise<boolean> {
    const res = await this.http.post<{ ok: boolean; result: boolean }>(
      "/setWebhook",
      { url }
    );
    logger.info({ url, ok: res.data.ok }, "telegram:setWebhook");
    return res.data.result;
  }

  /** Get current webhook info */
  async getWebhookInfo(): Promise<Record<string, unknown>> {
    const res = await this.http.get<{ result: Record<string, unknown> }>(
      "/getWebhookInfo"
    );
    return res.data.result;
  }
}

export const telegramBot = new TelegramBotClient();
