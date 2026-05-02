/**
 * ad-copy-generator.ts
 * Claude Sonnet 4.6 RSA headline + description generator for Google Ads.
 * Enforces character limits and RSA pinning conventions.
 *
 * Google Ads RSA limits (as of 2026, TODO: verify current limits):
 *  - Headlines: up to 15, each max 30 characters
 *  - Descriptions: up to 4, each max 90 characters
 *  - Display path: 2 fields × max 15 characters each
 *  - Pinned positions: pin 1, 2, or 3 for headlines; 1 or 2 for descriptions
 */

import Anthropic from "@anthropic-ai/sdk";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ProductContext {
  name: string;
  category: string;
  keyFeatures: string[];
  targetAudience: string;
  uniqueSellingPoints: string[];
  priceRange?: string;
  brandName?: string;
  landingPageUrl?: string;
  language: "ru" | "en";
  tone: "professional" | "casual" | "urgent" | "benefit-focused";
}

export interface RsaAsset {
  text: string;
  charCount: number;
  pinPosition?: 1 | 2 | 3;  // for headlines; 1 or 2 for descriptions
}

export interface RsaAdCopy {
  headlines: RsaAsset[];         // 10–15 headlines
  descriptions: RsaAsset[];      // 2–4 descriptions
  displayPath1?: string;         // max 15 chars
  displayPath2?: string;         // max 15 chars
  qualityScore: number;          // 1–10 estimated quality
  variationNote: string;
  generatedAt: string;
}

export interface GenerationRequest {
  product: ProductContext;
  existingAds?: RsaAdCopy[];     // for variation/refresh
  targetKeywords: string[];      // keywords to embed naturally
  countHeadlines?: number;       // default 15
  countDescriptions?: number;    // default 4
}

// ─── Character limit validators ───────────────────────────────────────────────

export const HEADLINE_MAX_CHARS = 30;
export const DESCRIPTION_MAX_CHARS = 90;
export const DISPLAY_PATH_MAX_CHARS = 15;

export function validateHeadline(text: string): { valid: boolean; chars: number; issue?: string } {
  const chars = text.length;
  if (chars > HEADLINE_MAX_CHARS) {
    return { valid: false, chars, issue: `exceeds ${HEADLINE_MAX_CHARS} chars by ${chars - HEADLINE_MAX_CHARS}` };
  }
  if (chars < 5) {
    return { valid: false, chars, issue: "too short (min 5 chars)" };
  }
  return { valid: true, chars };
}

export function validateDescription(text: string): { valid: boolean; chars: number; issue?: string } {
  const chars = text.length;
  if (chars > DESCRIPTION_MAX_CHARS) {
    return { valid: false, chars, issue: `exceeds ${DESCRIPTION_MAX_CHARS} chars by ${chars - DESCRIPTION_MAX_CHARS}` };
  }
  if (chars < 20) {
    return { valid: false, chars, issue: "too short (min 20 chars)" };
  }
  return { valid: true, chars };
}

/** Trim text to max length, breaking at word boundary */
export function trimToLimit(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  const trimmed = text.slice(0, maxChars);
  const lastSpace = trimmed.lastIndexOf(" ");
  return lastSpace > 0 ? trimmed.slice(0, lastSpace).trimEnd() : trimmed;
}

// ─── Prompt builders ──────────────────────────────────────────────────────────

function buildSystemPrompt(language: "ru" | "en"): string {
  if (language === "ru") {
    return `Ты эксперт по контекстной рекламе Google Ads. Твоя задача — писать тексты RSA-объявлений (Responsive Search Ads) для Google Ads.

ЖЁСТКИЕ ОГРАНИЧЕНИЯ (нарушение = брак):
- Заголовки (headlines): МАКСИМУМ 30 символов каждый (включая пробелы)
- Описания (descriptions): МАКСИМУМ 90 символов каждое (включая пробелы)
- Пути отображения (display path): МАКСИМУМ 15 символов каждый

ТРЕБОВАНИЯ К КАЧЕСТВУ:
- Каждый заголовок должен быть уникальным и нести отдельную мысль
- Не дублировать ключевые слова в похожих заголовках
- Использовать конкретные цифры и факты где возможно (например: "Доставка за 1 день")
- Включать призыв к действию минимум в 2 заголовках и 1 описании
- Не использовать заглавные буквы в каждом слове (только Title Case для брендов)
- Не упоминать конкурентов
- Описания должны расширять смысл заголовков, не повторять их

ФОРМАТ ОТВЕТА: только JSON, без markdown, без объяснений.`;
  }

  return `You are a Google Ads RSA (Responsive Search Ads) copy expert. Your task is to write high-converting ad copy.

HARD LIMITS (violation = reject):
- Headlines: MAXIMUM 30 characters each (including spaces)
- Descriptions: MAXIMUM 90 characters each (including spaces)
- Display paths: MAXIMUM 15 characters each

QUALITY REQUIREMENTS:
- Each headline must be unique and carry a distinct message
- Do not duplicate keywords across similar headlines
- Use specific numbers and facts where possible (e.g. "Ships in 1 Day")
- Include a call-to-action in at least 2 headlines and 1 description
- Do not use ALL CAPS (Title Case for brand names only)
- Do not mention competitors
- Descriptions must expand on headline themes, not repeat them

RESPONSE FORMAT: JSON only, no markdown, no explanations.`;
}

function buildUserPrompt(req: GenerationRequest): string {
  const { product, targetKeywords, countHeadlines = 15, countDescriptions = 4 } = req;
  const lang = product.language;

  const keywordsStr = targetKeywords.slice(0, 10).join(", ");

  const schema = JSON.stringify({
    headlines: Array(countHeadlines).fill({ text: "string (max 30 chars)", pinPosition: "1|2|3|null" }),
    descriptions: Array(countDescriptions).fill({ text: "string (max 90 chars)", pinPosition: "1|2|null" }),
    displayPath1: "string (max 15 chars)",
    displayPath2: "string (max 15 chars)",
    qualityScore: "number 1-10",
    variationNote: "string"
  }, null, 2);

  if (lang === "ru") {
    return `Создай ${countHeadlines} заголовков и ${countDescriptions} описаний для Google Ads RSA-объявления.

ПРОДУКТ: ${product.name}
КАТЕГОРИЯ: ${product.category}
БРЕНД: ${product.brandName || "не указан"}
ЦЕНОВОЙ ДИАПАЗОН: ${product.priceRange || "не указан"}
КЛЮЧЕВЫЕ ОСОБЕННОСТИ: ${product.keyFeatures.join(", ")}
ЦЕЛЕВАЯ АУДИТОРИЯ: ${product.targetAudience}
УТП: ${product.uniqueSellingPoints.join("; ")}
ТОН: ${product.tone}
КЛЮЧЕВЫЕ СЛОВА (включи органично): ${keywordsStr}

ОБЯЗАТЕЛЬНЫЕ ПИНЫ:
- Заголовок на позиции 1: название продукта или бренда
- Заголовок на позиции 2: главное УТП
- Описание на позиции 1: развёрнутый бенефит + CTA

Верни JSON строго по схеме:
${schema}`;
  }

  return `Generate ${countHeadlines} headlines and ${countDescriptions} descriptions for a Google Ads RSA ad.

PRODUCT: ${product.name}
CATEGORY: ${product.category}
BRAND: ${product.brandName || "not specified"}
PRICE RANGE: ${product.priceRange || "not specified"}
KEY FEATURES: ${product.keyFeatures.join(", ")}
TARGET AUDIENCE: ${product.targetAudience}
USPs: ${product.uniqueSellingPoints.join("; ")}
TONE: ${product.tone}
TARGET KEYWORDS (include naturally): ${keywordsStr}

REQUIRED PINS:
- Position 1 headline: product name or brand
- Position 2 headline: primary USP
- Position 1 description: detailed benefit + CTA

Return JSON exactly per this schema:
${schema}`;
}

// ─── Main generator ───────────────────────────────────────────────────────────

export async function generateRsaAdCopy(
  req: GenerationRequest,
  anthropicApiKey: string,
): Promise<RsaAdCopy> {
  const client = new Anthropic({ apiKey: anthropicApiKey });

  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 2000,
    system: buildSystemPrompt(req.product.language),
    messages: [{ role: "user", content: buildUserPrompt(req) }],
  });

  const rawText = message.content[0].type === "text" ? message.content[0].text : "";

  let parsed: Partial<RsaAdCopy>;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error(`[AD_COPY_GEN] Failed to parse Claude response as JSON: ${rawText.slice(0, 200)}`);
  }

  // Validate and clamp all assets
  const headlines: RsaAsset[] = (parsed.headlines || []).map((h: { text: string; pinPosition?: number }) => {
    const validation = validateHeadline(h.text || "");
    const text = validation.valid ? h.text : trimToLimit(h.text || "", HEADLINE_MAX_CHARS);
    return {
      text,
      charCount: text.length,
      pinPosition: h.pinPosition as 1 | 2 | 3 | undefined,
    };
  });

  const descriptions: RsaAsset[] = (parsed.descriptions || []).map((d: { text: string; pinPosition?: number }) => {
    const validation = validateDescription(d.text || "");
    const text = validation.valid ? d.text : trimToLimit(d.text || "", DESCRIPTION_MAX_CHARS);
    return {
      text,
      charCount: text.length,
      pinPosition: d.pinPosition as 1 | 2 | undefined,
    };
  });

  // Validate minimums
  if (headlines.length < 3) {
    throw new Error(`[AD_COPY_GEN] Too few headlines generated: ${headlines.length} (minimum 3 required)`);
  }
  if (descriptions.length < 2) {
    throw new Error(`[AD_COPY_GEN] Too few descriptions generated: ${descriptions.length} (minimum 2 required)`);
  }

  return {
    headlines,
    descriptions,
    displayPath1: trimToLimit(parsed.displayPath1 || "", DISPLAY_PATH_MAX_CHARS),
    displayPath2: trimToLimit(parsed.displayPath2 || "", DISPLAY_PATH_MAX_CHARS),
    qualityScore: parsed.qualityScore || 7,
    variationNote: parsed.variationNote || "",
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Format RSA copy for Google Ads API mutate operation.
 * Returns the ad asset structure expected by AdGroupAd.ad.responsive_search_ad.
 * TODO: verify — Google Ads API v16 responsive_search_ad field names
 */
export function formatForGoogleAdsApi(copy: RsaAdCopy): Record<string, unknown> {
  return {
    responsiveSearchAd: {
      headlines: copy.headlines.map((h) => ({
        text: h.text,
        ...(h.pinPosition ? { pinnedField: `HEADLINE_${h.pinPosition}` } : {}),
      })),
      descriptions: copy.descriptions.map((d) => ({
        text: d.text,
        ...(d.pinPosition ? { pinnedField: `DESCRIPTION_${d.pinPosition}` } : {}),
      })),
      path1: copy.displayPath1,
      path2: copy.displayPath2,
    },
  };
}

/**
 * Quick validation helper: check all assets in a copy object.
 * Returns a list of violations; empty array = all good.
 */
export function validateCopy(copy: RsaAdCopy): string[] {
  const issues: string[] = [];

  copy.headlines.forEach((h, idx) => {
    const v = validateHeadline(h.text);
    if (!v.valid) issues.push(`Headline ${idx + 1}: ${v.issue}`);
  });

  copy.descriptions.forEach((d, idx) => {
    const v = validateDescription(d.text);
    if (!v.valid) issues.push(`Description ${idx + 1}: ${v.issue}`);
  });

  if (copy.displayPath1 && copy.displayPath1.length > DISPLAY_PATH_MAX_CHARS) {
    issues.push(`displayPath1 too long: ${copy.displayPath1.length} > ${DISPLAY_PATH_MAX_CHARS}`);
  }

  if (copy.displayPath2 && copy.displayPath2.length > DISPLAY_PATH_MAX_CHARS) {
    issues.push(`displayPath2 too long: ${copy.displayPath2.length} > ${DISPLAY_PATH_MAX_CHARS}`);
  }

  if (copy.headlines.length < 3 || copy.headlines.length > 15) {
    issues.push(`Headlines count out of range: ${copy.headlines.length} (must be 3–15)`);
  }

  if (copy.descriptions.length < 2 || copy.descriptions.length > 4) {
    issues.push(`Descriptions count out of range: ${copy.descriptions.length} (must be 2–4)`);
  }

  return issues;
}
