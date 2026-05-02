/**
 * personalization.ts
 * Claude claude-haiku-4-5 subject line + body personalization.
 * Supports batch processing with prompt caching (~70% cost reduction).
 *
 * Usage:
 *   npx ts-node ai-scripts/personalization.ts --contacts contacts.json --output personalized.json
 *
 * Cost estimate: ~$0.0004 per contact with caching (claude-haiku-4-5, April 2026)
 *
 * Category: 09-email-sms-messengers | impl-1
 * Model: claude-haiku-4-5 ONLY (never claude-3-haiku, never GPT-4/3.5)
 */

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export interface ContactProfile {
  contact_id: string;
  email: string;
  name?: string;
  geo_market: "RU" | "GLOBAL";
  language?: string; // "ru" | "en" | "ar" etc.
  last_purchase_category?: string;
  total_orders?: number;
  lifetime_value?: number;
  last_open_days_ago?: number;
  favorite_categories?: string[];
  is_vip?: boolean;
  acquisition_source?: string;
}

export interface PersonalizedCopy {
  contact_id: string;
  email: string;
  geo_market: string;
  subject: string;
  preview_text: string;
  first_paragraph: string;
  cta_text: string;
  language: string;
  cached: boolean;
  tokens_used?: number;
}

export interface PersonalizationOptions {
  campaignType: "welcome" | "promo" | "winback" | "cart_recovery" | "newsletter";
  brandName?: string;
  promoCode?: string;
  discountPct?: number;
  productCategory?: string;
  landingUrl?: string;
  batchSize?: number; // default 100
  dryRun?: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// System prompt (cached — never changes between batches)
// ─────────────────────────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `You are an expert e-commerce email copywriter specializing in DTC brands and Russian consumer apps.
Your task is to personalize email subject lines and body copy based on contact profiles.

Rules:
1. Subject lines: max 50 characters, avoid spam triggers (FREE!, !!!, ALL CAPS), create curiosity or urgency
2. Preview text: max 90 characters, complements the subject, never redundant
3. First paragraph: 2-3 sentences, warm, conversational, directly relevant to the contact's history
4. CTA text: max 25 characters, action-oriented, specific
5. For Russian contacts (geo_market=RU): write in Russian, use ты/вы based on brand tone (вы for premium, ты for casual)
6. For VIP contacts: acknowledge their status subtly, offer exclusivity
7. Never promise what you cannot deliver; never use misleading discounts
8. Always return valid JSON — no markdown, no extra text

Respond with JSON: {"subject": "...", "preview_text": "...", "first_paragraph": "...", "cta_text": "..."}`;

// ─────────────────────────────────────────────────────────────────────────────
// Anthropic API Call with Caching
// ─────────────────────────────────────────────────────────────────────────────

async function callClaude(
  contactBatch: ContactProfile[],
  options: PersonalizationOptions,
  apiKey: string
): Promise<PersonalizedCopy[]> {
  const { campaignType, brandName = "Our Brand", promoCode, discountPct, productCategory, landingUrl } = options;

  // Build a single prompt for all contacts in batch (more efficient)
  const contactsJson = JSON.stringify(
    contactBatch.map((c) => ({
      id: c.contact_id,
      name: c.name || "",
      geo: c.geo_market,
      lang: c.language || (c.geo_market === "RU" ? "ru" : "en"),
      last_purchase: c.last_purchase_category || "",
      orders: c.total_orders || 0,
      ltv: c.lifetime_value || 0,
      last_open_days: c.last_open_days_ago || 999,
      fav_cats: (c.favorite_categories || []).join(", "),
      is_vip: c.is_vip || false,
      source: c.acquisition_source || "",
    })),
    null,
    2
  );

  const userPrompt = `Campaign type: ${campaignType}
Brand: ${brandName}
${promoCode ? `Promo code: ${promoCode} (${discountPct || 10}% off)` : ""}
${productCategory ? `Product focus: ${productCategory}` : ""}
${landingUrl ? `Landing URL context: ${landingUrl}` : ""}

Personalize for each contact below. Return a JSON array where each item has:
{ "id": "<contact_id>", "subject": "...", "preview_text": "...", "first_paragraph": "...", "cta_text": "..." }

Contacts:
${contactsJson}

Return ONLY the JSON array, no other text.`;

  const requestBody = {
    model: "claude-haiku-4-5", // 2025 model — DO NOT change to claude-3-haiku
    max_tokens: Math.min(contactBatch.length * 200, 4096),
    system: [
      {
        type: "text",
        text: SYSTEM_PROMPT,
        cache_control: { type: "ephemeral" }, // Prompt caching — reduces cost ~70%
      },
    ],
    messages: [{ role: "user", content: userPrompt }],
  };

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-beta": "prompt-caching-2024-07-31",
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `[PERSONALIZATION] Anthropic API error ${response.status}: ${errorText}`
    );
  }

  const data = await response.json() as {
    content: Array<{ text: string }>;
    usage?: { input_tokens: number; output_tokens: number; cache_read_input_tokens?: number };
  };
  const text = data.content[0]?.text || "[]";
  const usage = data.usage;
  const cachedTokens = usage?.cache_read_input_tokens || 0;
  const wasCached = cachedTokens > 0;

  let parsed: Array<{ id: string; subject: string; preview_text: string; first_paragraph: string; cta_text: string }>;
  try {
    // Strip potential markdown code fences
    const clean = text.replace(/^```json\n?/, "").replace(/\n?```$/, "").trim();
    parsed = JSON.parse(clean);
  } catch {
    console.error("[PERSONALIZATION] Failed to parse Claude response:", text.substring(0, 200));
    // Fall back to default copy for all contacts in batch
    parsed = contactBatch.map((c) => ({
      id: c.contact_id,
      subject: c.geo_market === "RU" ? `${brandName} — специально для вас` : `${brandName} — just for you`,
      preview_text: c.geo_market === "RU" ? "Откройте, чтобы узнать" : "Open to discover",
      first_paragraph:
        c.geo_market === "RU"
          ? `Привет${c.name ? ", " + c.name : ""}! У нас есть кое-что интересное для вас.`
          : `Hi${c.name ? " " + c.name : ""}! We have something special for you.`,
      cta_text: c.geo_market === "RU" ? "Посмотреть →" : "Shop now →",
    }));
  }

  return parsed.map((item, i) => {
    const contact = contactBatch.find((c) => c.contact_id === item.id) || contactBatch[i];
    return {
      contact_id: item.id || contact?.contact_id || "",
      email: contact?.email || "",
      geo_market: contact?.geo_market || "GLOBAL",
      subject: item.subject,
      preview_text: item.preview_text,
      first_paragraph: item.first_paragraph,
      cta_text: item.cta_text,
      language: contact?.language || (contact?.geo_market === "RU" ? "ru" : "en"),
      cached: wasCached,
      tokens_used: usage ? usage.input_tokens + usage.output_tokens : undefined,
    };
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Batch Processor
// ─────────────────────────────────────────────────────────────────────────────

export async function personalizeContacts(
  contacts: ContactProfile[],
  options: PersonalizationOptions,
  apiKey?: string
): Promise<PersonalizedCopy[]> {
  const key = apiKey || process.env.ANTHROPIC_API_KEY;
  if (!key) {
    throw new Error("[PERSONALIZATION] ANTHROPIC_API_KEY is not set");
  }

  const { batchSize = 100, dryRun = false } = options;
  const results: PersonalizedCopy[] = [];

  if (dryRun) {
    console.log(`[PERSONALIZATION] Dry run — would process ${contacts.length} contacts in ${Math.ceil(contacts.length / batchSize)} batches`);
    return contacts.map((c) => ({
      contact_id: c.contact_id,
      email: c.email,
      geo_market: c.geo_market,
      subject: "[DRY RUN] Subject line",
      preview_text: "[DRY RUN] Preview text",
      first_paragraph: "[DRY RUN] First paragraph",
      cta_text: "[DRY RUN] CTA",
      language: c.geo_market === "RU" ? "ru" : "en",
      cached: false,
    }));
  }

  // Process in batches
  for (let i = 0; i < contacts.length; i += batchSize) {
    const batch = contacts.slice(i, i + batchSize);
    console.log(
      `[PERSONALIZATION] Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(contacts.length / batchSize)} (${batch.length} contacts)`
    );

    const batchResults = await callClaude(batch, options, key);
    results.push(...batchResults);

    // Rate limiting: small delay between batches to avoid 429s
    if (i + batchSize < contacts.length) {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }

  const cachedCount = results.filter((r) => r.cached).length;
  const totalTokens = results.reduce((sum, r) => sum + (r.tokens_used || 0), 0);

  console.log(`[PERSONALIZATION] Complete: ${results.length} contacts personalized`);
  console.log(`[PERSONALIZATION] Cache hits: ${cachedCount}/${results.length} (reduces cost ~70%)`);
  if (totalTokens) console.log(`[PERSONALIZATION] Estimated total tokens: ${totalTokens}`);

  return results;
}

// ─────────────────────────────────────────────────────────────────────────────
// A/B Subject Line Generator
// ─────────────────────────────────────────────────────────────────────────────

export async function generateABSubjectLines(
  campaignContext: string,
  geoMarket: "RU" | "GLOBAL",
  variants = 3,
  apiKey?: string
): Promise<string[]> {
  const key = apiKey || process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("[PERSONALIZATION] ANTHROPIC_API_KEY is not set");

  const lang = geoMarket === "RU" ? "Russian" : "English";
  const prompt = `Campaign: ${campaignContext}\nLanguage: ${lang}\n\nGenerate ${variants} distinct A/B test subject line variants.\nRules:\n- Max 50 chars each\n- Each uses a different psychological trigger: (1) curiosity, (2) urgency/scarcity, (3) benefit/value\n- No spam words (FREE!, !!!)\n\nReturn JSON array of strings: ["variant1", "variant2", "variant3"]`;

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-haiku-4-5",
      max_tokens: 256,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!response.ok) throw new Error("[PERSONALIZATION] A/B generation failed");
  const data = await response.json() as { content: Array<{ text: string }> };
  const text = data.content[0]?.text || "[]";

  try {
    const clean = text.replace(/^```json\n?/, "").replace(/\n?```$/, "").trim();
    return JSON.parse(clean);
  } catch {
    return [campaignContext]; // fallback
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// CLI Entry Point
// ─────────────────────────────────────────────────────────────────────────────

async function main() {
  const args = process.argv.slice(2);

  const getArg = (flag: string) => {
    const i = args.indexOf(flag);
    return i !== -1 ? args[i + 1] : undefined;
  };

  const contactsPath = getArg("--contacts");
  const outputPath = getArg("--output");
  const campaign = (getArg("--campaign") || "welcome") as PersonalizationOptions["campaignType"];
  const brand = getArg("--brand") || process.env.APP_NAME || "Brand";
  const dryRun = args.includes("--dry-run");

  if (!contactsPath) {
    console.error("[PERSONALIZATION] Usage: ts-node personalization.ts --contacts contacts.json --output personalized.json [--campaign welcome] [--brand BrandName] [--dry-run]");
    process.exit(1);
  }

  const fs = await import("fs");
  const contacts: ContactProfile[] = JSON.parse(
    fs.readFileSync(contactsPath, "utf-8")
  );

  console.log(`[PERSONALIZATION] Loaded ${contacts.length} contacts from ${contactsPath}`);
  console.log(`[PERSONALIZATION] Campaign: ${campaign}, Brand: ${brand}, Dry run: ${dryRun}`);

  const results = await personalizeContacts(contacts, {
    campaignType: campaign,
    brandName: brand,
    dryRun,
  });

  if (outputPath) {
    fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
    console.log(`[PERSONALIZATION] Results written to ${outputPath}`);
  } else {
    console.log(JSON.stringify(results, null, 2));
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error("[PERSONALIZATION] Fatal:", err);
    process.exit(1);
  });
}
