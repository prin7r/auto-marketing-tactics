/**
 * ai-scripts/variant-generator.ts
 * Claude claude-opus-4-5 — A/B copy variant generator for B2B SaaS ABM/EBM stack.
 *
 * Generates personalized headline / subheadline / CTA / value-proposition variants
 * for an A/B experiment based on hypothesis, target persona, and account-level context.
 *
 * Usage (standalone):
 *   deno run --allow-env --allow-net variant-generator.ts
 *   npx ts-node variant-generator.ts
 *
 * Called from:
 *   n8n workflow-2-experiment-lifecycle.json Code node "Merge Generated Copy"
 */

import Anthropic from "npm:@anthropic-ai/sdk@0.27.3";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ExperimentInput {
  name: string;
  hypothesis: string;
  primary_metric: string;
  variants: VariantSpec[];
  persona?: PersonaContext;
  page_context?: PageContext;
}

export interface VariantSpec {
  name: string;
  description: string;
  positioning_angle?: string; // e.g. "ROI-focused", "pain-point-focused", "social-proof"
}

export interface PersonaContext {
  title?: string;           // e.g. "VP Marketing"
  company_size?: string;    // e.g. "50-500 employees"
  industry?: string;        // e.g. "B2B SaaS"
  pain_points?: string[];
  buying_stage?: "awareness" | "consideration" | "decision";
}

export interface PageContext {
  page_type: "homepage" | "pricing" | "features" | "landing" | "demo";
  current_headline?: string;
  current_cta?: string;
}

export interface GeneratedVariant {
  variant_name: string;
  headline: string;           // max 10 words
  subheadline: string;        // max 20 words
  cta_text: string;           // max 5 words
  value_proposition: string;  // 1 sentence, benefit-focused
  positioning_rationale: string; // why this copy angle for this variant
  seo_meta_description?: string; // optional, for landing pages
}

export interface VariantGenerationResult {
  experiment_name: string;
  generated_variants: GeneratedVariant[];
  generation_metadata: {
    model: string;
    generated_at: string;
    persona_used: boolean;
    page_context_used: boolean;
  };
}

// ---------------------------------------------------------------------------
// Prompt builder
// ---------------------------------------------------------------------------

function buildPrompt(input: ExperimentInput): string {
  const variantList = input.variants
    .filter(v => v.name !== "control")
    .map((v, i) => `${i + 1}. **${v.name}**: ${v.description}${v.positioning_angle ? ` (angle: ${v.positioning_angle})` : ""}`)
    .join("\n");

  const personaSection = input.persona
    ? `\n**Target Persona:**
- Role: ${input.persona.title || "B2B SaaS buyer"}
- Company size: ${input.persona.company_size || "mid-market"}
- Industry: ${input.persona.industry || "B2B SaaS"}
- Buying stage: ${input.persona.buying_stage || "consideration"}
- Key pain points: ${(input.persona.pain_points || ["unclear ROI", "slow onboarding"]).join(", ")}`
    : "";

  const pageSection = input.page_context
    ? `\n**Page Context:**
- Page type: ${input.page_context.page_type}
- Current headline: "${input.page_context.current_headline || "N/A"}"
- Current CTA: "${input.page_context.current_cta || "N/A"}"`
    : "";

  return `You are a B2B SaaS conversion copywriter specializing in account-based marketing (ABM) and product-led growth (PLG). Your job is to generate high-converting A/B test copy variants.

**Experiment:** ${input.name}
**Hypothesis:** ${input.hypothesis}
**Metric to improve:** ${input.primary_metric}
${personaSection}
${pageSection}

**Variants to generate copy for:**
${variantList}

**Rules:**
1. Each headline must be ≤10 words, benefit-focused, no buzzwords
2. Each subheadline must be ≤20 words, specific and concrete (include number or outcome if possible)
3. Each CTA must be ≤5 words, action verb + outcome (not just "Get Started")
4. Value proposition: 1 sentence, quantified benefit where possible
5. Positioning rationale: 1 sentence explaining the psychological angle
6. For B2B SaaS: use ROI, time-to-value, risk-reduction, or social-proof angles
7. Avoid: "revolutionary", "cutting-edge", "seamless", "leverage", "synergy"
8. Control variant copy is already set — generate ONLY for non-control variants

Return ONLY a valid JSON array (no markdown fences, no explanation):
[
  {
    "variant_name": "string",
    "headline": "string",
    "subheadline": "string",
    "cta_text": "string",
    "value_proposition": "string",
    "positioning_rationale": "string",
    "seo_meta_description": "string or null"
  }
]`;
}

// ---------------------------------------------------------------------------
// Main generator
// ---------------------------------------------------------------------------

export async function generateVariants(
  input: ExperimentInput,
  apiKey?: string,
): Promise<VariantGenerationResult> {
  const key = apiKey || Deno.env.get("ANTHROPIC_API_KEY") || process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("ANTHROPIC_API_KEY is required");

  const client = new Anthropic({ apiKey: key });

  const message = await client.messages.create({
    model: "claude-opus-4-5",
    messages: [
      {
        role: "user",
        content: buildPrompt(input),
      },
    ],
  });

  const rawText = message.content
    .filter(b => b.type === "text")
    .map(b => (b as { type: "text"; text: string }).text)
    .join("");

  let generatedVariants: GeneratedVariant[] = [];
  try {
    // Extract JSON array from response (handle any leading/trailing text)
    const jsonMatch = rawText.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      generatedVariants = JSON.parse(jsonMatch[0]);
    }
  } catch (e) {
    console.error("[VARIANT_GENERATOR] JSON parse error:", e);
    // Return empty — caller handles graceful degradation
  }

  return {
    experiment_name: input.name,
    generated_variants: generatedVariants,
    generation_metadata: {
      model: "claude-opus-4-5",
      generated_at: new Date().toISOString(),
      persona_used: !!input.persona,
      page_context_used: !!input.page_context,
    },
  };
}

// ---------------------------------------------------------------------------
// Batch variant generation (for multi-page experiments)
// ---------------------------------------------------------------------------

export async function generateVariantsBatch(
  experiments: ExperimentInput[],
  apiKey?: string,
  concurrency = 3,
): Promise<VariantGenerationResult[]> {
  const results: VariantGenerationResult[] = [];

  for (let i = 0; i < experiments.length; i += concurrency) {
    const batch = experiments.slice(i, i + concurrency);
    const batchResults = await Promise.allSettled(
      batch.map(exp => generateVariants(exp, apiKey))
    );
    for (const r of batchResults) {
      if (r.status === "fulfilled") results.push(r.value);
      else console.error("[VARIANT_GENERATOR] Batch item failed:", r.reason);
    }
  }

  return results;
}

// ---------------------------------------------------------------------------
// Copy quality scorer — validates generated variants meet quality bar
// ---------------------------------------------------------------------------

export function scoreVariantQuality(variant: GeneratedVariant): {
  score: number;
  issues: string[];
} {
  const issues: string[] = [];
  let score = 100;

  const bannedWords = ["revolutionary", "cutting-edge", "seamless", "leverage", "synergy",
    "robust", "scalable", "innovative", "disruptive", "paradigm"];

  const allText = [variant.headline, variant.subheadline, variant.cta_text,
    variant.value_proposition].join(" ").toLowerCase();

  // Check banned words
  for (const word of bannedWords) {
    if (allText.includes(word)) {
      issues.push(`Contains banned word: "${word}"`);
      score -= 10;
    }
  }

  // Check headline length
  const headlineWords = variant.headline.trim().split(/\s+/).length;
  if (headlineWords > 10) {
    issues.push(`Headline too long: ${headlineWords} words (max 10)`);
    score -= 15;
  }

  // Check subheadline length
  const subWords = variant.subheadline.trim().split(/\s+/).length;
  if (subWords > 20) {
    issues.push(`Subheadline too long: ${subWords} words (max 20)`);
    score -= 10;
  }

  // Check CTA length
  const ctaWords = variant.cta_text.trim().split(/\s+/).length;
  if (ctaWords > 5) {
    issues.push(`CTA too long: ${ctaWords} words (max 5)`);
    score -= 10;
  }

  // Check for generic CTAs
  const genericCTAs = ["get started", "learn more", "click here", "sign up", "try now"];
  if (genericCTAs.includes(variant.cta_text.toLowerCase().trim())) {
    issues.push(`Generic CTA: "${variant.cta_text}" — too weak for B2B ABM`);
    score -= 20;
  }

  return { score: Math.max(0, score), issues };
}

// ---------------------------------------------------------------------------
// CLI entry point (standalone test)
// ---------------------------------------------------------------------------

if (import.meta.main || require?.main === module) {
  const testInput: ExperimentInput = {
    name: "Homepage Hero — ROI vs. Speed vs. Social Proof",
    hypothesis: "Showing quantified ROI in the hero headline will increase demo requests vs. control",
    primary_metric: "demo_request_rate",
    variants: [
      { name: "control", description: "Current: generic 'All-in-one marketing platform'" },
      {
        name: "roi_headline",
        description: "Quantified ROI angle",
        positioning_angle: "ROI-focused",
      },
      {
        name: "speed_headline",
        description: "Time-to-value angle",
        positioning_angle: "speed-focused",
      },
      {
        name: "social_proof",
        description: "Customer name-drop + outcome",
        positioning_angle: "social-proof",
      },
    ],
    persona: {
      title: "VP Marketing",
      company_size: "100-500 employees",
      industry: "B2B SaaS",
      pain_points: ["unclear attribution", "slow experimentation", "low demo conversion"],
      buying_stage: "consideration",
    },
    page_context: {
      page_type: "homepage",
      current_headline: "All your marketing in one place",
      current_cta: "Start free trial",
    },
  };

  console.log("[VARIANT_GENERATOR] Generating variants for test experiment...");
  generateVariants(testInput).then(result => {
    console.log("[VARIANT_GENERATOR] Result:");
    console.log(JSON.stringify(result, null, 2));

    console.log("\n[VARIANT_GENERATOR] Quality scores:");
    for (const v of result.generated_variants) {
      const { score, issues } = scoreVariantQuality(v);
      console.log(`  ${v.variant_name}: ${score}/100${issues.length ? " — " + issues.join(", ") : " OK"}`);
    }
  }).catch(e => console.error("[VARIANT_GENERATOR] Error:", e));
}
