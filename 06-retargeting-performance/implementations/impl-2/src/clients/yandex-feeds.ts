import axios from "axios";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";
import { generateYML, YMLOffer, YMLShop } from "../lib/yml.js";

const YA_DIRECT_API = "https://api.direct.yandex.com/json/v5";

export interface YaFeedMeta {
  feedId: string;
  name: string;
  url?: string;
  /** Pre-generated YML content to upload (if not URL-based) */
  ymlContent?: string;
}

/**
 * Update feed metadata in Яндекс.Директ (name/URL).
 * The actual feed content is served by /feeds/:platform.xml endpoint.
 */
export async function updateFeedUrl(feedUrl: string): Promise<void> {
  const body = {
    method: "update",
    params: {
      Feeds: [
        {
          Id: Number(env.YA_FEED_ID),
          Name: "RetargetingFeed",
          Source: "URL",
          Url: feedUrl,
        },
      ],
    },
  };
  try {
    const resp = await axios.post(`${YA_DIRECT_API}/feeds`, body, {
      headers: { Authorization: `Bearer ${env.YA_DIRECT_TOKEN}`, "Client-Login": "agcy" },
    });
    logger.info({ resp: resp.data }, "[YANDEX_FEEDS] feed URL updated");
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.error({ err: msg }, "[YANDEX_FEEDS] updateFeedUrl error");
    throw err;
  }
}

/**
 * Build a YML string from products for Яндекс.Маркет.
 */
export function buildYML(
  offers: YMLOffer[],
  categories: YMLShop["categories"],
  currencies: YMLShop["currencies"]
): string {
  const shop: YMLShop = {
    name: env.SHOP_NAME,
    company: env.SHOP_NAME,
    url: env.SHOP_BASE_URL,
    currencies,
    categories,
    offers,
  };
  return generateYML(shop);
}
