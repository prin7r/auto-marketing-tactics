import jwt from "jsonwebtoken";
import axios from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

export interface EmbedUrlOptions {
  dashboardId: number;
  params?: Record<string, string | number | boolean>;
  /** Expiry in seconds, default 600 */
  expiresIn?: number;
  bordered?: boolean;
  titled?: boolean;
}

/**
 * Sign a Metabase embed URL using the shared embed secret (JWT).
 * The resulting URL can be used in an iframe.
 *
 * See: https://www.metabase.com/docs/latest/embedding/signed-embedding
 */
export function signEmbedUrl(opts: EmbedUrlOptions): string {
  const {
    dashboardId,
    params = {},
    expiresIn = 600,
    bordered = false,
    titled = true,
  } = opts;

  const payload = {
    resource: { dashboard: dashboardId },
    params,
    exp: Math.round(Date.now() / 1000) + expiresIn,
  };

  const token = jwt.sign(payload, config.METABASE_EMBED_SECRET, {
    algorithm: "HS256",
  });

  const iframeUrl = new URL("/embed/dashboard/" + token, config.METABASE_URL);
  iframeUrl.hash = `bordered=${bordered}&titled=${titled}`;

  logger.debug({ dashboardId }, "Metabase embed URL signed");
  return iframeUrl.toString();
}

/** Get a Metabase dashboard metadata (requires session auth). */
export async function getDashboardMeta(
  dashboardId: number
): Promise<{ id: number; name: string; description?: string } | null> {
  try {
    const res = await axios.get<{ id: number; name: string; description?: string }>(
      `${config.METABASE_URL}/api/dashboard/${dashboardId}`,
      { headers: { "X-Metabase-Session": config.METABASE_SESSION } }
    );
    return res.data;
  } catch {
    return null;
  }
}
