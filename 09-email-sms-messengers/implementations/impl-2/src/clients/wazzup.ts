/**
 * Wazzup24 API client — WhatsApp Business + Telegram routing
 * Docs: https://wazzup24.com/api/
 * Pricing 2026: от 3,500₽/мес за 1 канал
 * Note: WhatsApp messages outside 24h session window MUST use pre-approved templates
 */
import axios, { type AxiosInstance } from "axios";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";

const BASE_URL = "https://api.wazzup24.com/v3";

export type WazzupMessageType = "whatsapp" | "telegram";

export type WazzupSendResult = {
  messageId: string;
};

export type WazzupContact = {
  channelId: string;
  chatId: string; // phone for WA, user_id for TG
  chatType: WazzupMessageType;
  name?: string;
};

class WazzupClient {
  private http: AxiosInstance;

  constructor() {
    this.http = axios.create({
      baseURL: BASE_URL,
      headers: {
        Authorization: `Bearer ${env.WAZZUP_KEY}`,
        "Content-Type": "application/json",
      },
    });
  }

  /**
   * Send a free-form text message (valid within 24h session window for WhatsApp)
   * @param erid - Optional ERID token for ФЗ-38 promo compliance
   */
  async sendMessage(
    chatId: string,
    text: string,
    type: WazzupMessageType = "whatsapp",
    erid?: string
  ): Promise<WazzupSendResult> {
    const body = erid ? `${text}\n\nРеклама. ERID: ${erid}` : text;

    const res = await this.http.post<{ messageId: string }>("/message", {
      channelId: env.WAZZUP_CHANNEL_ID,
      chatId,
      chatType: type,
      text: body,
    });

    logger.info({ chatId, type, messageId: res.data.messageId }, "wazzup:sendMessage done");
    return { messageId: res.data.messageId };
  }

  /**
   * Send a WhatsApp template message (for cold/out-of-session outreach)
   * Templates must be pre-approved via WhatsApp Business Manager
   */
  async sendTemplate(
    chatId: string,
    templateName: string,
    params: string[],
    erid?: string
  ): Promise<WazzupSendResult> {
    const components = [{ type: "body", parameters: params.map((v) => ({ type: "text", text: v })) }];

    if (erid) {
      components.push({
        type: "footer",
        parameters: [{ type: "text", text: `Реклама. ERID: ${erid}` }],
      });
    }

    const res = await this.http.post<{ messageId: string }>("/message/template", {
      channelId: env.WAZZUP_CHANNEL_ID,
      chatId,
      chatType: "whatsapp",
      templateName,
      components,
    });

    logger.info({ chatId, templateName, messageId: res.data.messageId }, "wazzup:sendTemplate done");
    return { messageId: res.data.messageId };
  }

  /** Check if a WhatsApp session is active (within 24h window) */
  async isSessionActive(chatId: string): Promise<boolean> {
    try {
      const res = await this.http.get<{ session_active: boolean }>(
        `/contacts/${chatId}?channelId=${env.WAZZUP_CHANNEL_ID}`
      );
      return res.data.session_active === true;
    } catch {
      return false;
    }
  }

  /** Sync contacts into Wazzup address book */
  async syncContacts(contacts: WazzupContact[]): Promise<void> {
    await this.http.post("/contacts", { contacts });
    logger.debug({ count: contacts.length }, "wazzup:syncContacts done");
  }
}

export const wazzup = new WazzupClient();
