/**
 * pitch-personalizer.ts
 * Generate account-specific ABM pitch materials using Claude Opus 4.7.
 * Uses Claude Haiku 4.5 for fast triage/filtering before Opus personalization.
 *
 * Generates per account:
 *   - Email subject line (A/B variant pair)
 *   - Email opening paragraph (ultra-specific, 3 sentences)
 *   - LinkedIn InMail first message (≤ 150 chars)
 *   - 1-liner for Sendoso card insert
 *   - SDR talk track opener (cold call, ≤ 30 seconds)
 *
 * Usage:
 *   deno run --allow-env --allow-net ai-scripts/pitch-personalizer.ts --domain=example.com
 *   deno run --allow-env --allow-net ai-scripts/pitch-personalizer.ts --batch --tier=HOT
 *
 * Cost estimate (2026):
 *   Opus 4.7: ~$0.015 per 1K input tokens, ~$0.075 per 1K output tokens
 *   Per account: ~$0.04–0.10 (400 input + 300 output tokens avg)
 *   100 HOT accounts: ~$4–10/day
 */

import Anthropic from "npm:@anthropic-ai/sdk@^0.28.0";
import { Client as PgClient } from "npm:pg@^8.12.0";

// ── Types ──────────────────────────────────────────────────────────────────

export interface AccountContext {
  domain: string;
  company_name: string;
  industry?: string;
  employee_count?: number;
  technologies?: string[];
  bombora_topics?: string[];
  sixsense_buying_stage?: string;
  tier: "HOT" | "WARM" | "COLD";
  composite_score: number;
  tier_reason?: string;
  our_company: string;
  our_website: string;
  our_icp_description: string;
}

export interface PitchBundle {
  domain: string;
  company_name: string;
  tier: string;
  email_subject_a: string;
  email_subject_b: string;
  email_opener: string;
  linkedin_inmail: string;
  sendoso_card_insert: string;
  sdr_talk_track: string;
  model_used: string;
  generated_at: string;
  triage_passed: boolean;
}

// ── System Prompt ──────────────────────────────────────────────────────────

const PITCH_SYSTEM_PROMPT = `You are an elite B2B SaaS account executive specializing in ABM outreach.
Your pitches are:
- Hyper-specific: reference the company's exact context (industry, tech stack, buying signals)
- Concise: no fluff, no generic opener ("I hope this finds you well" is banned)
- Insight-led: start with a relevant business observation, not a product pitch
- Human: conversational, not corporate

You NEVER use:
- Generic openers ("My name is...", "I wanted to reach out...")
- Feature lists
- Superlatives ("best-in-class", "leading", "innovative")
- Spam-trigger phrases ("limited time", "exclusive offer", "don't miss out")`;

// ── Haiku Triage ───────────────────────────────────────────────────────────

/**
 * Use Claude Haiku 4.5 to quickly triage whether an account has enough
 * context for a personalized pitch, or needs manual review.
 * Cost: ~$0.0005 per account (fast, cheap filtering).
 */
async function triageAccount(
  client: Anthropic,
  account: AccountContext
): Promise<{ worthy: boolean; reason: string }> {
  const contextSummary = [
    `Company: ${account.company_name} (${account.domain})`,
    `Industry: ${account.industry || "Unknown"}`,
    `Size: ${account.employee_count ?? "Unknown"} employees`,
    `Tech: ${(account.technologies ?? []).slice(0, 5).join(", ") || "Unknown"}`,
    `ABM Tier: ${account.tier} (score: ${account.composite_score})`,
    `Intent signals: ${(account.bombora_topics ?? []).slice(0, 3).join(", ") || "None"}`,
  ].join("\n");

  const response = await client.messages.create({
    model: "claude-haiku-4-5",
    messages: [
      {
        role: "user",
        content: `Assess whether this account has enough context for a highly personalized B2B pitch.
Respond with JSON only: {"worthy": true/false, "reason": "1-sentence explanation"}

Account context:
${contextSummary}

Criteria for "worthy":
- Industry is known and specific
- Has at least one signal (tech stack, intent topic, or buying stage)
- Company is identifiable (not generic like "Software Company")`,
      },
    ],
  });

  const text = response.content[0]?.type === "text" ? response.content[0].text : "{}";
  try {
    const parsed = JSON.parse(text.match(/\{[\s\S]+\}/)?.[0] ?? "{}");
    return { worthy: parsed.worthy ?? false, reason: parsed.reason ?? "no reason" };
  } catch {
    return { worthy: true, reason: "triage parse failed — assuming worthy" };
  }
}

// ── Pitch Generator ────────────────────────────────────────────────────────

/**
 * Generate a full pitch bundle using Claude Opus 4.7.
 * Returns structured PitchBundle.
 */
async function generatePitch(
  client: Anthropic,
  account: AccountContext
): Promise<PitchBundle> {
  const prompt = `Generate a complete ABM outreach pitch bundle for this target account.

TARGET ACCOUNT:
- Company: ${account.company_name}
- Website: ${account.domain}
- Industry: ${account.industry ?? "Unknown"}
- Employees: ${account.employee_count ?? "Unknown"}
- Technologies detected: ${(account.technologies ?? []).slice(0, 8).join(", ") || "Unknown"}
- Bombora intent topics: ${(account.bombora_topics ?? []).slice(0, 4).join(", ") || "None detected"}
- 6sense buying stage: ${account.sixsense_buying_stage ?? "Unknown"}
- ABM tier: ${account.tier} (composite score: ${account.composite_score}/100)
- Intent signals: ${account.tier_reason ?? "Not specified"}

YOUR COMPANY:
- Name: ${account.our_company}
- Website: ${account.our_website}
- ICP: ${account.our_icp_description}

Generate ALL of the following in a single JSON object:

{
  "email_subject_a": "Subject line variant A (max 8 words, curiosity-driven)",
  "email_subject_b": "Subject line variant B (max 8 words, insight-driven, different angle from A)",
  "email_opener": "Opening paragraph (exactly 3 sentences). Sentence 1: specific business observation about their company or industry. Sentence 2: connect to a pain point they likely face given their context. Sentence 3: one clear question to open dialogue. Do NOT mention your product in this paragraph.",
  "linkedin_inmail": "First LinkedIn InMail message (max 150 characters). Direct, specific, no pitch.",
  "sendoso_card_insert": "Text for physical gift card insert (max 40 words). Warm, specific, human.",
  "sdr_talk_track": "Cold call opener (max 30 seconds / 75 words). Problem-first, not pitch-first. Include the exact first sentence."
}

Return ONLY the JSON object. No markdown, no explanation.`;

  const response = await client.messages.create({
    model: "claude-opus-4-7",
    messages: [{ role: "user", content: prompt }],
    system: PITCH_SYSTEM_PROMPT,
  });

  const rawText = response.content[0]?.type === "text" ? response.content[0].text : "{}";

  let parsed: Partial<PitchBundle> = {};
  try {
    const jsonMatch = rawText.match(/\{[\s\S]+\}/);
    parsed = JSON.parse(jsonMatch?.[0] ?? "{}");
  } catch (err) {
    console.error(`[ABM_PITCH] JSON parse failed for ${account.company_name}:`, err);
  }

  return {
    domain: account.domain,
    company_name: account.company_name,
    tier: account.tier,
    email_subject_a: parsed.email_subject_a ?? "Quick question about your pipeline",
    email_subject_b: parsed.email_subject_b ?? `${account.company_name} + intent data`,
    email_opener: parsed.email_opener ?? "",
    linkedin_inmail: (parsed.linkedin_inmail ?? "").slice(0, 150),
    sendoso_card_insert: (parsed.sendoso_card_insert ?? "").slice(0, 200),
    sdr_talk_track: parsed.sdr_talk_track ?? "",
    model_used: "claude-opus-4-7",
    generated_at: new Date().toISOString(),
    triage_passed: true,
  };
}

// ── Batch Processor ────────────────────────────────────────────────────────

export async function batchGeneratePitches(
  tier: "HOT" | "WARM" = "HOT",
  limit = 50
): Promise<PitchBundle[]> {
  const anthropic = new Anthropic({
    apiKey: Deno.env.get("ANTHROPIC_API_KEY") ?? "",
  });

  const db = new PgClient({ connectionString: Deno.env.get("DATABASE_URL") ?? "" });
  await db.connect();

  const { rows } = await db.query<AccountContext>(
    `SELECT domain, company_name, industry, employee_count, technologies,
            bombora_topics, sixsense_buying_stage, tier, composite_score, tier_reason
     FROM accounts
     WHERE tier = $1
       AND (pitch_generated_at IS NULL OR pitch_generated_at < NOW() - INTERVAL '7 days')
     ORDER BY composite_score DESC
     LIMIT $2`,
    [tier, limit]
  );

  const ourCompany = Deno.env.get("COMPANY_NAME") ?? "Your Company";
  const ourWebsite = Deno.env.get("COMPANY_WEBSITE") ?? "";
  const ourIcpDescription = Deno.env.get("COMPANY_ICP_DESCRIPTION") ?? "";

  console.info(`[ABM_PITCH] Processing ${rows.length} ${tier} accounts`);
  const results: PitchBundle[] = [];

  for (const row of rows) {
    const account: AccountContext = {
      ...row,
      our_company: ourCompany,
      our_website: ourWebsite,
      our_icp_description: ourIcpDescription,
    };

    try {
      // Step 1: Haiku triage (fast + cheap)
      const triage = await triageAccount(anthropic, account);

      if (!triage.worthy) {
        console.warn(`[ABM_PITCH] Skipping ${account.company_name}: ${triage.reason}`);
        results.push({
          ...account,
          email_subject_a: "",
          email_subject_b: "",
          email_opener: "",
          linkedin_inmail: "",
          sendoso_card_insert: "",
          sdr_talk_track: "",
          model_used: "claude-haiku-4-5",
          generated_at: new Date().toISOString(),
          triage_passed: false,
          tier: account.tier,
          domain: account.domain,
          company_name: account.company_name,
        });
        continue;
      }

      // Step 2: Opus 4.7 full pitch generation
      const pitch = await generatePitch(anthropic, account);
      results.push(pitch);

      // Write to Postgres pitches table
      await db.query(
        `INSERT INTO pitches (domain, company_name, tier, email_subject_a, email_subject_b,
           email_opener, linkedin_inmail, sendoso_card_insert, sdr_talk_track,
           model_used, generated_at, triage_passed)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
         ON CONFLICT (domain)
         DO UPDATE SET
           email_subject_a = EXCLUDED.email_subject_a,
           email_subject_b = EXCLUDED.email_subject_b,
           email_opener = EXCLUDED.email_opener,
           linkedin_inmail = EXCLUDED.linkedin_inmail,
           sendoso_card_insert = EXCLUDED.sendoso_card_insert,
           sdr_talk_track = EXCLUDED.sdr_talk_track,
           generated_at = EXCLUDED.generated_at`,
        [
          pitch.domain, pitch.company_name, pitch.tier,
          pitch.email_subject_a, pitch.email_subject_b,
          pitch.email_opener, pitch.linkedin_inmail,
          pitch.sendoso_card_insert, pitch.sdr_talk_track,
          pitch.model_used, pitch.generated_at, pitch.triage_passed,
        ]
      );

      // Update accounts table
      await db.query(
        "UPDATE accounts SET pitch_generated_at = NOW() WHERE domain = $1",
        [pitch.domain]
      );

      console.info(`[ABM_PITCH] Pitch generated: ${account.company_name} (${account.domain})`);

      // Rate limit: Anthropic Opus 4.7 API (2026 limits — verify)
      await new Promise((r) => setTimeout(r, 1000));

    } catch (err) {
      console.error(`[ABM_PITCH] Failed for ${account.company_name}:`, err);
    }
  }

  await db.end();
  console.info(`[ABM_PITCH] Complete: ${results.filter((r) => r.triage_passed).length}/${results.length} pitches generated`);
  return results;
}

// ── CLI entrypoint ─────────────────────────────────────────────────────────

if (import.meta.main) {
  const args = Deno.args;

  if (args.includes("--batch")) {
    const tierArg = args.find((a) => a.startsWith("--tier="))?.split("=")[1];
    const tier = (tierArg === "WARM" ? "WARM" : "HOT") as "HOT" | "WARM";
    const limitArg = args.find((a) => a.startsWith("--limit="))?.split("=")[1];
    const limit = limitArg ? parseInt(limitArg) : 50;
    await batchGeneratePitches(tier, limit);

  } else if (args.some((a) => a.startsWith("--domain="))) {
    const domain = args.find((a) => a.startsWith("--domain="))?.split("=")[1];
    if (!domain) { console.error("Usage: --domain=example.com"); Deno.exit(1); }

    const db = new PgClient({ connectionString: Deno.env.get("DATABASE_URL") ?? "" });
    await db.connect();
    const { rows } = await db.query<AccountContext>(
      "SELECT * FROM accounts WHERE domain = $1 LIMIT 1",
      [domain]
    );
    await db.end();

    if (!rows.length) { console.error(`Account not found: ${domain}`); Deno.exit(1); }

    const anthropic = new Anthropic({ apiKey: Deno.env.get("ANTHROPIC_API_KEY") ?? "" });
    const account: AccountContext = {
      ...rows[0],
      our_company: Deno.env.get("COMPANY_NAME") ?? "",
      our_website: Deno.env.get("COMPANY_WEBSITE") ?? "",
      our_icp_description: Deno.env.get("COMPANY_ICP_DESCRIPTION") ?? "",
    };

    const pitch = await generatePitch(anthropic, account);
    console.info(JSON.stringify(pitch, null, 2));

  } else {
    console.info([
      "Usage:",
      "  --batch [--tier=HOT|WARM] [--limit=N]   Generate pitches for all accounts of given tier",
      "  --domain=example.com                     Generate pitch for single account",
    ].join("\n"));
  }
}
