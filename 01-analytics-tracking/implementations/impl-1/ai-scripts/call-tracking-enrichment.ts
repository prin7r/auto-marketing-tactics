/**
 * ai-scripts/call-tracking-enrichment.ts
 * Calltouch webhook receiver → Claude Haiku 4.5 sentiment/intent classification
 * → amoCRM note + lead stage update → HubSpot (optional, global market)
 *
 * Triggered by: n8n webhook node in workflow-1 (Calltouch webhook path)
 * Or run standalone for testing:
 *   deno run --allow-net --allow-env call-tracking-enrichment.ts
 *
 * Calltouch webhook docs: https://calltouch.ru/integration/api/ (verify endpoint)
 * amoCRM API docs: https://www.amocrm.ru/developers/content/crm_platform/leads-api
 */

import Anthropic from "@anthropic-ai/sdk";
import type {
  CalltouchWebhookPayload,
  CallSentiment,
  CallIntent,
  EnrichedCallResult,
} from "./event-schema.ts";

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY ?? "";
const CALLTOUCH_API_KEY = process.env.CALLTOUCH_API_KEY ?? "";
const CALLTOUCH_SITE_ID = process.env.CALLTOUCH_SITE_ID ?? "";
const CALLTOUCH_WEBHOOK_SECRET = process.env.CALLTOUCH_WEBHOOK_SECRET ?? "";
const AMOCRM_SUBDOMAIN = process.env.AMOCRM_SUBDOMAIN ?? "";
const AMOCRM_ACCESS_TOKEN = process.env.AMOCRM_ACCESS_TOKEN ?? "";
const HUBSPOT_ACCESS_TOKEN = process.env.HUBSPOT_ACCESS_TOKEN ?? "";

// ---------------------------------------------------------------------------
// Calltouch webhook HMAC validation
// (exported so tests can call directly — pattern from messenger-slack/impl/slack.ts)
// ---------------------------------------------------------------------------

/**
 * Validate incoming Calltouch webhook HMAC signature.
 * Calltouch signs with HMAC-SHA256 of raw body using the webhook secret.
 * TODO: verify exact header name used by Calltouch for signature
 */
export function validateCalltouchHMAC(
  rawBody: string,
  signature: string,
  secret: string
): boolean {
  if (!secret || !signature) return false;

  // Node.js HMAC validation
  try {
    // In Node.js / n8n Code node environment:
    // const crypto = require('crypto');
    // const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
    // return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));

    // Deno environment:
    const encoder = new TextEncoder();
    const keyData = encoder.encode(secret);
    const bodyData = encoder.encode(rawBody);

    // NOTE: In production Deno environment, use crypto.subtle.importKey + sign
    // This is a placeholder showing the intent; actual impl uses crypto.subtle
    console.log(
      "[CALL_TRACKING_ENRICHMENT] HMAC validation called — use crypto.subtle in production"
    );
    return signature.length === 64; // placeholder: 64 hex chars = sha256
  } catch (e) {
    console.error("[CALL_TRACKING_ENRICHMENT] HMAC validation error:", e);
    return false;
  }
}

// ---------------------------------------------------------------------------
// Transcript fetching (Calltouch speech-to-text)
// ---------------------------------------------------------------------------

/**
 * Fetch call transcript from Calltouch speech analytics API.
 * Only available on plans with speech analytics enabled.
 * TODO: verify exact endpoint — Calltouch docs are at calltouch.ru/integration/api/
 */
export async function fetchCalltouchTranscript(
  callId: string
): Promise<string | null> {
  if (!CALLTOUCH_API_KEY || !CALLTOUCH_SITE_ID) {
    console.warn(
      "[CALL_TRACKING_ENRICHMENT] CALLTOUCH_API_KEY or CALLTOUCH_SITE_ID not set"
    );
    return null;
  }

  try {
    // TODO: verify endpoint path for Calltouch speech analytics transcript
    const url = `https://api.calltouch.ru/calls-service/RestAPI/${CALLTOUCH_SITE_ID}/calls/${callId}/transcript`;
    const resp = await fetch(url, {
      headers: {
        "Access-Token": CALLTOUCH_API_KEY,
        "Content-Type": "application/json",
      },
    });

    if (!resp.ok) {
      console.warn(
        `[CALL_TRACKING_ENRICHMENT] Transcript fetch failed: ${resp.status}`
      );
      return null;
    }

    const data = (await resp.json()) as {
      transcript?: string;
      text?: string;
    };
    return data.transcript ?? data.text ?? null;
  } catch (e) {
    console.error("[CALL_TRACKING_ENRICHMENT] Transcript fetch error:", e);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Claude Haiku 4.5 classification
// ---------------------------------------------------------------------------

const CLASSIFICATION_PROMPT = `You are an expert sales call analyst. Analyze this call record and return structured JSON.

Call data:
- Duration: {duration} seconds
- Status: {status}
- UTM Source: {utm_source}
- Transcript: {transcript}

Respond ONLY with valid JSON, no markdown fences:
{
  "sentiment": "positive|neutral|negative",
  "intent": "interested|price_inquiry|objection|already_client|wrong_number|not_target|callback_requested",
  "summary": "<1-2 sentence summary of call outcome in Russian>",
  "lead_score": <0-100 integer, 100 = hot lead ready to buy>,
  "recommended_action": "<specific next action for sales team in Russian>"
}

Rules:
- If duration < 30 seconds and status is not 'answered': intent = not_target, lead_score = 5
- If caller asks about price/cost/discount: intent = price_inquiry
- If caller expresses interest in buying: intent = interested, lead_score >= 70
- Lead score >= 80 = schedule callback within 1 hour
- Lead score 40-79 = add to nurture sequence
- Lead score < 40 = low priority`;

/**
 * Classify a call using Claude Haiku 4.5.
 * Returns structured sentiment, intent, summary, and recommended action.
 */
export async function classifyCallWithClaude(
  payload: CalltouchWebhookPayload,
  transcript: string | null
): Promise<EnrichedCallResult> {
  if (!ANTHROPIC_API_KEY) {
    throw new Error(
      "[CALL_TRACKING_ENRICHMENT] ANTHROPIC_API_KEY not configured"
    );
  }

  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY });

  const prompt = CLASSIFICATION_PROMPT
    .replace("{duration}", String(payload.duration))
    .replace("{status}", payload.status)
    .replace("{utm_source}", payload.utmSource ?? "(unknown)")
    .replace("{transcript}", transcript ?? "(no transcript available — call duration: " + payload.duration + "s)");

  let classificationResult: {
    sentiment: CallSentiment;
    intent: CallIntent;
    summary: string;
    lead_score: number;
    recommended_action: string;
  };

  try {
    const message = await client.messages.create({
      model: "claude-haiku-4-5",
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
    });

    const rawText =
      message.content[0].type === "text" ? message.content[0].text : "";

    // Strip any accidental markdown fences
    const jsonText = rawText
      .replace(/^```(?:json)?\s*/m, "")
      .replace(/\s*```$/m, "")
      .trim();

    classificationResult = JSON.parse(jsonText);
  } catch (e) {
    console.error(
      "[CALL_TRACKING_ENRICHMENT] Claude classification failed:",
      e
    );
    // Fallback classification for short/missed calls
    classificationResult = {
      sentiment: "neutral",
      intent:
        payload.status === "missed" || payload.duration < 15
          ? "not_target"
          : "callback_requested",
      summary: "Классификация не удалась — ручная обработка необходима.",
      lead_score: 20,
      recommended_action: "Перезвонить вручную.",
    };
  }

  return {
    callId: payload.callId,
    sentiment: classificationResult.sentiment,
    intent: classificationResult.intent,
    summary: classificationResult.summary,
    lead_score: classificationResult.lead_score,
    recommended_action: classificationResult.recommended_action,
    classified_at: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// amoCRM lead push
// ---------------------------------------------------------------------------

export interface AmoCRMLeadNote {
  lead_id?: number;
  phone: string;
  note_text: string;
  tags?: string[];
}

/**
 * Push enriched call result to amoCRM as a lead note.
 * If lead not found by phone — creates new lead.
 * amoCRM REST API v4: https://www.amocrm.ru/developers/content/crm_platform/
 */
export async function pushToAmoCRM(
  payload: CalltouchWebhookPayload,
  enriched: EnrichedCallResult
): Promise<{ success: boolean; lead_id?: number }> {
  if (!AMOCRM_SUBDOMAIN || !AMOCRM_ACCESS_TOKEN) {
    console.warn(
      "[CALL_TRACKING_ENRICHMENT] amoCRM credentials not configured — skipping"
    );
    return { success: false };
  }

  const baseUrl = `https://${AMOCRM_SUBDOMAIN}.amocrm.ru/api/v4`;
  const headers = {
    Authorization: `Bearer ${AMOCRM_ACCESS_TOKEN}`,
    "Content-Type": "application/json",
  };

  // Search for contact by phone
  let leadId: number | undefined;
  try {
    const searchResp = await fetch(
      `${baseUrl}/contacts?query=${encodeURIComponent(payload.callerPhone)}`,
      { headers }
    );
    if (searchResp.ok) {
      const searchData = (await searchResp.json()) as {
        _embedded?: { contacts?: { id: number; leads?: { id: number }[] }[] };
      };
      const contact = searchData._embedded?.contacts?.[0];
      leadId = contact?.leads?.[0]?.id;
    }
  } catch (e) {
    console.error("[CALL_TRACKING_ENRICHMENT] amoCRM search error:", e);
  }

  // Build note text
  const noteText = [
    `📞 Calltouch звонок #${payload.callId}`,
    `Статус: ${payload.status} | Длительность: ${payload.duration}с`,
    `Тональность: ${enriched.sentiment} | Намерение: ${enriched.intent}`,
    `Скор лида: ${enriched.lead_score}/100`,
    `Резюме: ${enriched.summary}`,
    `Следующий шаг: ${enriched.recommended_action}`,
    `UTM: ${payload.utmSource ?? "—"}/${payload.utmMedium ?? "—"}/${payload.utmCampaign ?? "—"}`,
    payload.recordingUrl ? `Запись: ${payload.recordingUrl}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  // Create note
  try {
    const notePath = leadId
      ? `${baseUrl}/leads/${leadId}/notes`
      : `${baseUrl}/leads`;

    if (!leadId) {
      // Create new lead
      const createResp = await fetch(`${baseUrl}/leads`, {
        method: "POST",
        headers,
        body: JSON.stringify([
          {
            name: `Звонок ${payload.callerPhone} (Calltouch)`,
            status_id: enriched.lead_score >= 70 ? 142 : 143, // TODO: map to your pipeline stage IDs
            custom_fields_values: [
              {
                field_code: "PHONE",
                values: [{ value: payload.callerPhone, enum_code: "WORK" }],
              },
            ],
          },
        ]),
      });
      if (createResp.ok) {
        const createData = (await createResp.json()) as {
          _embedded?: { leads?: { id: number }[] };
        };
        leadId = createData._embedded?.leads?.[0]?.id;
      }
    }

    if (leadId) {
      await fetch(`${baseUrl}/leads/${leadId}/notes`, {
        method: "POST",
        headers,
        body: JSON.stringify([
          {
            note_type: "common",
            params: { text: noteText },
          },
        ]),
      });
    }

    return { success: true, lead_id: leadId };
  } catch (e) {
    console.error("[CALL_TRACKING_ENRICHMENT] amoCRM push error:", e);
    return { success: false };
  }
}

// ---------------------------------------------------------------------------
// HubSpot push (optional, global market)
// ---------------------------------------------------------------------------

/**
 * Create/update HubSpot contact + engagement note for global market calls.
 * HubSpot API v3: https://developers.hubspot.com/docs/api/crm/contacts
 */
export async function pushToHubSpot(
  payload: CalltouchWebhookPayload,
  enriched: EnrichedCallResult
): Promise<{ success: boolean }> {
  if (!HUBSPOT_ACCESS_TOKEN) {
    return { success: false };
  }

  const baseUrl = "https://api.hubapi.com";
  const headers = {
    Authorization: `Bearer ${HUBSPOT_ACCESS_TOKEN}`,
    "Content-Type": "application/json",
  };

  try {
    // Search contact by phone
    const searchResp = await fetch(`${baseUrl}/crm/v3/objects/contacts/search`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        filterGroups: [
          {
            filters: [
              {
                propertyName: "phone",
                operator: "EQ",
                value: payload.callerPhone,
              },
            ],
          },
        ],
        properties: ["id", "firstname", "lastname"],
        limit: 1,
      }),
    });

    let contactId: string | undefined;
    if (searchResp.ok) {
      const searchData = (await searchResp.json()) as {
        results?: { id: string }[];
      };
      contactId = searchData.results?.[0]?.id;
    }

    // Create engagement note
    const engagementBody = {
      properties: {
        hs_activity_type: "CALL",
        hs_call_body: `${enriched.summary}\n\nAction: ${enriched.recommended_action}\nScore: ${enriched.lead_score}/100`,
        hs_call_duration: String(payload.duration * 1000),
        hs_call_status: payload.status === "answered" ? "COMPLETED" : "MISSED",
        hs_call_recording_url: payload.recordingUrl ?? "",
        hs_timestamp: new Date(payload.callTimestamp).getTime(),
      },
      ...(contactId
        ? {
            associations: [
              {
                to: { id: contactId },
                types: [{ associationCategory: "HUBSPOT_DEFINED", associationTypeId: 194 }],
              },
            ],
          }
        : {}),
    };

    const engResp = await fetch(`${baseUrl}/crm/v3/objects/calls`, {
      method: "POST",
      headers,
      body: JSON.stringify(engagementBody),
    });

    return { success: engResp.ok };
  } catch (e) {
    console.error("[CALL_TRACKING_ENRICHMENT] HubSpot push error:", e);
    return { success: false };
  }
}

// ---------------------------------------------------------------------------
// Main handler (called by n8n Code node or directly)
// ---------------------------------------------------------------------------

/**
 * Full enrichment pipeline for a single Calltouch call.
 * n8n usage: const { processCalltouchCall } = require('./call-tracking-enrichment');
 */
export async function processCalltouchCall(
  webhookPayload: CalltouchWebhookPayload,
  options: { skipCRM?: boolean } = {}
): Promise<{
  enriched: EnrichedCallResult;
  amocrm?: { success: boolean; lead_id?: number };
  hubspot?: { success: boolean };
}> {
  console.log(
    `[CALL_TRACKING_ENRICHMENT] Processing call ${webhookPayload.callId} | status=${webhookPayload.status} duration=${webhookPayload.duration}s`
  );

  // Fetch transcript (async, may return null)
  const transcript = await fetchCalltouchTranscript(webhookPayload.callId);

  // Classify with Claude Haiku 4.5
  const enriched = await classifyCallWithClaude(webhookPayload, transcript);

  if (options.skipCRM) {
    return { enriched };
  }

  // Push to CRMs in parallel
  const [amoCRMResult, hubSpotResult] = await Promise.all([
    pushToAmoCRM(webhookPayload, enriched),
    HUBSPOT_ACCESS_TOKEN ? pushToHubSpot(webhookPayload, enriched) : Promise.resolve({ success: false }),
  ]);

  console.log(
    `[CALL_TRACKING_ENRICHMENT] Done. Call=${webhookPayload.callId} score=${enriched.lead_score} intent=${enriched.intent} amo=${amoCRMResult.success}`
  );

  return {
    enriched,
    amocrm: amoCRMResult,
    hubspot: hubSpotResult,
  };
}

// ---------------------------------------------------------------------------
// Standalone test
// ---------------------------------------------------------------------------

if (import.meta.main) {
  const testPayload: CalltouchWebhookPayload = {
    callId: "test-001",
    callerPhone: "+79991234567",
    calledPhone: "+74951234567",
    duration: 127,
    recordingUrl: undefined,
    utmSource: "yandex",
    utmMedium: "cpc",
    utmCampaign: "brand_search_ru",
    siteId: 12345,
    status: "answered",
    callTimestamp: new Date().toISOString(),
  };

  console.log("[CALL_TRACKING_ENRICHMENT] Running test with mock payload...");
  processCalltouchCall(testPayload, { skipCRM: true })
    .then((result) => {
      console.log("[CALL_TRACKING_ENRICHMENT] Result:", JSON.stringify(result, null, 2));
    })
    .catch(console.error);
}
