#!/usr/bin/env deno run --allow-net --allow-env
/**
 * CPA Fraud Classifier
 *
 * Two-stage pipeline:
 *   Stage 1 — Rule-based deterministic rules (fast, no API cost):
 *     IP velocity, click speed, bot UA, zero amount, proxy/VPN/TOR flags
 *
 *   Stage 2 — Claude 4.5 Haiku pattern detection (only for ambiguous cases):
 *     Cluster-level patterns: same device across multiple affiliates,
 *     geographic inconsistency, conversion rate anomaly vs. historic baseline
 *
 * Called by n8n Workflow 3 (fraud filter) and by scripts/reconcile-postbacks.sh
 * for batch re-classification of pending postbacks.
 *
 * IPQS Fraud Score thresholds (per Appendix B, 06-comparison-and-selection.md):
 *   0–30:   Clean — approve
 *   31–49:  Caution — approve + flag for monitoring
 *   50–74:  Suspicious — Claude review
 *   75–100: Block — reject without Claude call
 */

export interface PostbackRecord {
  id: string;
  source: "admitad" | "impact";
  click_id: string;
  order_id: string;
  amount: number;
  currency: string;
  client_ip: string;
  user_agent: string;
  received_at: string;
  // Enrichment from IPQS
  ipqs_score?: number;
  ipqs_proxy?: boolean;
  ipqs_vpn?: boolean;
  ipqs_tor?: boolean;
  ipqs_bot_status?: string;
  // Context from PostgreSQL
  ip_velocity_24h?: number;
  click_to_convert_seconds?: number;
  // Sub-affiliate ID
  sub_affiliate_id?: string;
}

export interface FraudResult {
  decision: "approve" | "review" | "block";
  stage: "rules" | "claude" | "rules+claude";
  fraud_score: number;
  signals: string[];
  confidence: number;
  reason: string;
}

// ─── Stage 1: Rule-Based Classifier ─────────────────────────────────────────

export function classifyByRules(postback: PostbackRecord): FraudResult {
  let score = 0;
  const signals: string[] = [];

  // Rule 1: IPQS hard block threshold
  const ipqsScore = postback.ipqs_score ?? 0;
  if (ipqsScore >= 75) {
    score += 40;
    signals.push(`ipqs_score_high:${ipqsScore}`);
  } else if (ipqsScore >= 50) {
    score += 15;
    signals.push(`ipqs_score_medium:${ipqsScore}`);
  }

  // Rule 2: Anonymous network flags
  if (postback.ipqs_tor) {
    score += 30;
    signals.push("tor_exit_node");
  }
  if (postback.ipqs_proxy || postback.ipqs_vpn) {
    score += 15;
    signals.push("proxy_or_vpn");
  }

  // Rule 3: IP velocity (clicks in 24h from same IP)
  const velocity = postback.ip_velocity_24h ?? 0;
  if (velocity > 50) {
    score += 25;
    signals.push(`ip_velocity_critical:${velocity}`);
  } else if (velocity > 20) {
    score += 10;
    signals.push(`ip_velocity_elevated:${velocity}`);
  }

  // Rule 4: Click-to-conversion speed < 3s (cookie stuffing / bot)
  const speed = postback.click_to_convert_seconds ?? 9999;
  if (speed >= 0 && speed < 3) {
    score += 30;
    signals.push(`click_speed_instant:${speed.toFixed(2)}s`);
  } else if (speed >= 3 && speed < 10) {
    score += 10;
    signals.push(`click_speed_fast:${speed.toFixed(2)}s`);
  }

  // Rule 5: Bot/spider UA patterns
  const ua = (postback.user_agent || "").toLowerCase();
  const botPatterns = ["bot", "crawler", "spider", "headless", "phantomjs", "selenium", "puppeteer", "playwright"];
  if (botPatterns.some((p) => ua.includes(p))) {
    score += 20;
    signals.push("bot_user_agent");
  }

  // Rule 6: Zero or negative order amount
  if (postback.amount <= 0) {
    score += 20;
    signals.push(`zero_amount:${postback.amount}`);
  }

  // Rule 7: Known IPQS bot classifications
  const botStatus = (postback.ipqs_bot_status || "").toLowerCase();
  if (["bad", "attack", "high_risk"].some((s) => botStatus.includes(s))) {
    score += 25;
    signals.push(`ipqs_bot_status:${botStatus}`);
  }

  score = Math.min(score, 100);

  let decision: "approve" | "review" | "block";
  if (score >= 75) {
    decision = "block";
  } else if (score >= 50) {
    decision = "review";
  } else {
    decision = "approve";
  }

  return {
    decision,
    stage: "rules",
    fraud_score: score,
    signals,
    confidence: decision === "block" ? 0.95 : decision === "approve" ? 0.90 : 0.50,
    reason: signals.length > 0 ? signals.join(", ") : "clean",
  };
}

// ─── Stage 2: Claude 4.5 Haiku Pattern Detector ──────────────────────────────

export async function classifyWithClaude(
  postback: PostbackRecord,
  rulesResult: FraudResult,
  historicalContext?: Record<string, unknown>
): Promise<FraudResult> {
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) {
    console.warn("[FRAUD_CLASSIFIER_WARN] ANTHROPIC_API_KEY not set — falling back to rules decision");
    return { ...rulesResult, stage: "rules" };
  }

  const prompt = `You are a CPA affiliate fraud analyst. Analyze this postback and return a JSON decision.

POSTBACK DATA:
${JSON.stringify(postback, null, 2)}

RULES PRE-ASSESSMENT:
- Fraud score: ${rulesResult.fraud_score}/100
- Signals: ${rulesResult.signals.join(", ") || "none"}
- Rules decision: ${rulesResult.decision}

HISTORICAL CONTEXT:
${historicalContext ? JSON.stringify(historicalContext, null, 2) : "Not provided"}

FRAUD PATTERNS TO DETECT:
1. Cookie stuffing: conversion in < 3s of click, or while user was on different site
2. Click farming: clustered conversions from IP ranges, same device across multiple affiliates
3. Coupon last-click hijacking: browser extension fires affiliate cookie at checkout overriding legitimate source
4. Bot conversions: headless browser signals, missing mouse movement patterns, datacenter IP
5. Refund fraud: conversions that will be refunded after affiliate payout (detect by amount anomaly vs. category baseline)

Return ONLY valid JSON in this exact format:
{
  "decision": "approve" | "block" | "review",
  "confidence": 0.0-1.0,
  "primary_signal": "string describing main fraud indicator or 'clean'",
  "additional_signals": ["optional", "additional", "signals"],
  "reason": "one sentence explanation"
}`;

  try {
    const resp = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 300,
      }),
    });

    if (!resp.ok) {
      const err = await resp.text();
      console.error(`[FRAUD_CLASSIFIER_ERROR] Claude API error: ${err}`);
      return { ...rulesResult, stage: "rules" };
    }

    const data = await resp.json();
    const content = data.content?.[0]?.text || "{}";

    let claudeResult: Record<string, unknown>;
    try {
      // Extract JSON from response (Claude may wrap in markdown)
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      claudeResult = JSON.parse(jsonMatch?.[0] || content);
    } catch {
      console.error(`[FRAUD_CLASSIFIER_ERROR] Failed to parse Claude response: ${content}`);
      return { ...rulesResult, stage: "rules" };
    }

    const claudeDecision = String(claudeResult.decision || "review") as "approve" | "review" | "block";
    const claudeConfidence = Number(claudeResult.confidence || 0.5);
    const claudeSignals = [
      String(claudeResult.primary_signal || ""),
      ...(Array.isArray(claudeResult.additional_signals) ? claudeResult.additional_signals.map(String) : []),
    ].filter(Boolean);

    // Merge: take the more conservative decision between rules and Claude
    const decisions = { approve: 0, review: 1, block: 2 };
    const finalDecision =
      decisions[claudeDecision] > decisions[rulesResult.decision]
        ? claudeDecision
        : rulesResult.decision;

    const mergedSignals = [...new Set([...rulesResult.signals, ...claudeSignals])];
    // Recalculate score: boost by Claude confidence if blocking
    const adjustedScore =
      finalDecision === "block"
        ? Math.max(rulesResult.fraud_score, Math.round(claudeConfidence * 100))
        : rulesResult.fraud_score;

    return {
      decision: finalDecision,
      stage: "rules+claude",
      fraud_score: Math.min(adjustedScore, 100),
      signals: mergedSignals,
      confidence: claudeConfidence,
      reason: String(claudeResult.reason || rulesResult.reason),
    };
  } catch (e) {
    console.error(`[FRAUD_CLASSIFIER_ERROR] Claude call exception: ${e.message}`);
    return { ...rulesResult, stage: "rules" };
  }
}

// ─── Main Entry Point ─────────────────────────────────────────────────────────

export async function classifyPostback(
  postback: PostbackRecord,
  historicalContext?: Record<string, unknown>
): Promise<FraudResult> {
  // Stage 1: deterministic rules
  const rulesResult = classifyByRules(postback);

  // Stage 2: Claude only for ambiguous cases (score 50–74)
  if (rulesResult.decision === "review") {
    return await classifyWithClaude(postback, rulesResult, historicalContext);
  }

  return rulesResult;
}

// ─── CLI mode for batch processing ───────────────────────────────────────────

if (import.meta.main) {
  const decoder = new TextDecoder();
  const inputBytes = new Uint8Array(1024 * 1024 * 5);
  // deno-lint-ignore no-deprecated-deno-api
  const bytesRead = await Deno.read(Deno.stdin.rid, inputBytes) ?? 0;
  const input = decoder.decode(inputBytes.subarray(0, bytesRead)).trim();

  if (!input) {
    console.error("Provide postback JSON via stdin");
    Deno.exit(1);
  }

  let postback: PostbackRecord;
  try {
    postback = JSON.parse(input);
  } catch (e) {
    console.error(`Failed to parse input: ${e.message}`);
    Deno.exit(1);
  }

  const result = await classifyPostback(postback);
  console.log(JSON.stringify(result, null, 2));
}
