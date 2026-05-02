/**
 * fraud-detector.ts
 * Affiliate fraud detection: velocity rules + IP fingerprint + Claude Haiku 4.5 edge cases
 *
 * Usage:
 *   deno run --allow-net --allow-env fraud-detector.ts
 *   npx ts-node fraud-detector.ts
 *
 * Environment:
 *   ANTHROPIC_API_KEY — required for edge-case AI scoring
 *   REDIS_URL         — required for velocity counters
 *   DATABASE_URL      — required for partner history lookup
 */

import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "redis";
import { Pool } from "pg";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PostbackEvent {
  network: "impact" | "admitad" | "cj" | "refersion" | "unknown";
  conversion_id: string;
  partner_id: string;
  order_id: string;
  sale_amount: number;
  currency: string; // ISO 4217
  event_type: "sale" | "lead" | "install" | "trial";
  ip_address: string;
  user_agent?: string;
  click_timestamp?: string; // ISO 8601 — when affiliate link was clicked
  conversion_timestamp: string; // ISO 8601
  geo_country?: string;
}

export type FraudDecision = "APPROVE" | "HOLD" | "REJECT";

export interface FraudResult {
  conversion_id: string;
  decision: FraudDecision;
  score: number; // 0-100
  signals: FraudSignal[];
  ai_used: boolean;
  ai_reason?: string;
  processing_ms: number;
}

export interface FraudSignal {
  type: string;
  severity: "low" | "medium" | "high";
  score_contribution: number;
  detail: string;
}

// ─── Config ───────────────────────────────────────────────────────────────────

const FRAUD_SCORE_THRESHOLD_REJECT = parseInt(
  process.env.FRAUD_SCORE_THRESHOLD || "70"
);
const FRAUD_SCORE_THRESHOLD_AI_REVIEW = 40;
const VELOCITY_WINDOW_SECONDS = 86400; // 24 hours
const MAX_CONVERSIONS_PER_PARTNER_24H = 500;
const VELOCITY_CVR_MULTIPLIER = parseFloat(
  process.env.FRAUD_VELOCITY_THRESHOLD || "3.0"
);

// Known datacenter ASN prefixes (simplified — use MaxMind GeoIP2 in production)
const DATACENTER_IP_PREFIXES = [
  "104.21.", "172.67.", "192.168.", "10.", "127.", "169.254.",
  "198.41.", "104.16.", "104.17.", "104.18.", "104.19.", "104.20.",
];

// Known proxy/VPN indicators in User-Agent (partial list)
const PROXY_UA_PATTERNS = [
  /bot/i, /crawler/i, /spider/i, /scraper/i,
  /python-requests/i, /go-http-client/i, /curl\//i, /wget\//i,
];

// ─── Core Fraud Detector ──────────────────────────────────────────────────────

export class FraudDetector {
  private anthropic: Anthropic;
  private redis: ReturnType<typeof createClient> | null = null;
  private pg: Pool | null = null;

  constructor() {
    // Claude Haiku 4.5 — 2026 model, fast + cheap for edge case classification
    this.anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });
  }

  async init(): Promise<void> {
    if (process.env.REDIS_URL) {
      this.redis = createClient({ url: process.env.REDIS_URL });
      await this.redis.connect();
    }
    if (process.env.DATABASE_URL) {
      this.pg = new Pool({ connectionString: process.env.DATABASE_URL });
    }
  }

  async shutdown(): Promise<void> {
    if (this.redis) await this.redis.disconnect();
    if (this.pg) await this.pg.end();
  }

  // ─── Main Entry Point ──────────────────────────────────────────────────────

  async evaluate(event: PostbackEvent): Promise<FraudResult> {
    const startMs = Date.now();
    const signals: FraudSignal[] = [];

    // Layer 1: Fast deterministic rules (no I/O)
    signals.push(...this.checkIpRules(event));
    signals.push(...this.checkUserAgentRules(event));
    signals.push(...this.checkAmountRules(event));
    signals.push(...this.checkTimingRules(event));

    // Layer 2: Velocity checks (Redis)
    if (this.redis) {
      signals.push(...(await this.checkVelocityRules(event)));
    }

    // Layer 3: Historical partner check (Postgres)
    if (this.pg) {
      signals.push(...(await this.checkPartnerHistory(event)));
    }

    const ruleScore = signals.reduce((sum, s) => sum + s.score_contribution, 0);

    // Layer 4: AI edge case review (Claude Haiku 4.5)
    let aiUsed = false;
    let aiReason: string | undefined;
    let finalScore = ruleScore;

    if (
      ruleScore >= FRAUD_SCORE_THRESHOLD_AI_REVIEW &&
      ruleScore < FRAUD_SCORE_THRESHOLD_REJECT
    ) {
      const aiResult = await this.runAiFraudReview(event, signals, ruleScore);
      aiUsed = true;
      aiReason = aiResult.reason;
      // AI can add up to 30 points or reduce by 20 points
      finalScore = Math.max(0, Math.min(100, ruleScore + aiResult.score_delta));
    }

    const decision: FraudDecision =
      finalScore >= FRAUD_SCORE_THRESHOLD_REJECT
        ? "REJECT"
        : finalScore >= FRAUD_SCORE_THRESHOLD_AI_REVIEW
        ? "HOLD"
        : "APPROVE";

    return {
      conversion_id: event.conversion_id,
      decision,
      score: finalScore,
      signals,
      ai_used: aiUsed,
      ai_reason: aiReason,
      processing_ms: Date.now() - startMs,
    };
  }

  // ─── Rule Checks ──────────────────────────────────────────────────────────

  private checkIpRules(event: PostbackEvent): FraudSignal[] {
    const signals: FraudSignal[] = [];
    const ip = event.ip_address;

    if (!ip || ip === "unknown") {
      signals.push({
        type: "MISSING_IP",
        severity: "medium",
        score_contribution: 20,
        detail: "No IP address in postback",
      });
      return signals;
    }

    // Datacenter/proxy IP detection
    if (DATACENTER_IP_PREFIXES.some((prefix) => ip.startsWith(prefix))) {
      signals.push({
        type: "DATACENTER_IP",
        severity: "high",
        score_contribution: 25,
        detail: `IP ${ip} matches known datacenter/private range`,
      });
    }

    // IPv6 tunnel indicators (::ffff: mapped addresses from proxies)
    if (ip.startsWith("::ffff:")) {
      signals.push({
        type: "IPV6_TUNNEL",
        severity: "low",
        score_contribution: 10,
        detail: "IPv6-mapped IPv4 — possible proxy",
      });
    }

    return signals;
  }

  private checkUserAgentRules(event: PostbackEvent): FraudSignal[] {
    const signals: FraudSignal[] = [];
    const ua = event.user_agent || "";

    if (!ua) {
      signals.push({
        type: "MISSING_USER_AGENT",
        severity: "medium",
        score_contribution: 15,
        detail: "No User-Agent in conversion event",
      });
      return signals;
    }

    if (PROXY_UA_PATTERNS.some((pattern) => pattern.test(ua))) {
      signals.push({
        type: "BOT_USER_AGENT",
        severity: "high",
        score_contribution: 35,
        detail: `User-Agent matches bot/automation pattern: ${ua.substring(0, 80)}`,
      });
    }

    return signals;
  }

  private checkAmountRules(event: PostbackEvent): FraudSignal[] {
    const signals: FraudSignal[] = [];

    if (event.event_type === "sale" && event.sale_amount <= 0) {
      signals.push({
        type: "ZERO_SALE_AMOUNT",
        severity: "high",
        score_contribution: 30,
        detail: `Sale event with zero/negative amount: ${event.sale_amount}`,
      });
    }

    // Unrealistically high single transaction
    const maxReasonableAmounts: Record<string, number> = {
      USD: 50000, EUR: 45000, RUB: 4000000, GBP: 40000,
    };
    const max = maxReasonableAmounts[event.currency] || 50000;
    if (event.sale_amount > max) {
      signals.push({
        type: "ANOMALOUS_AMOUNT",
        severity: "medium",
        score_contribution: 20,
        detail: `Sale amount ${event.sale_amount} ${event.currency} exceeds reasonable maximum ${max}`,
      });
    }

    return signals;
  }

  private checkTimingRules(event: PostbackEvent): FraudSignal[] {
    const signals: FraudSignal[] = [];

    if (event.click_timestamp && event.conversion_timestamp) {
      const clickMs = new Date(event.click_timestamp).getTime();
      const conversionMs = new Date(event.conversion_timestamp).getTime();
      const deltaSeconds = (conversionMs - clickMs) / 1000;

      // Sub-60-second click-to-conversion is bot-like for most sale types
      if (deltaSeconds >= 0 && deltaSeconds < 60 && event.event_type === "sale") {
        signals.push({
          type: "INSTANT_CONVERSION",
          severity: "high",
          score_contribution: 30,
          detail: `Click-to-conversion in ${deltaSeconds.toFixed(1)}s — suspicious for sale event`,
        });
      }

      // Conversion before click (clock skew / spoofed timestamps)
      if (deltaSeconds < 0) {
        signals.push({
          type: "NEGATIVE_CLICK_DELTA",
          severity: "high",
          score_contribution: 40,
          detail: "Conversion timestamp precedes click — possible timestamp spoofing",
        });
      }

      // Very long window (cookie stuffing indicator — > 30 days)
      if (deltaSeconds > 30 * 86400) {
        signals.push({
          type: "STALE_CLICK",
          severity: "low",
          score_contribution: 10,
          detail: `Click-to-conversion ${Math.floor(deltaSeconds / 86400)} days — possible cookie stuffing`,
        });
      }
    }

    return signals;
  }

  private async checkVelocityRules(event: PostbackEvent): Promise<FraudSignal[]> {
    if (!this.redis) return [];
    const signals: FraudSignal[] = [];
    const key = `velocity:partner:${event.partner_id}:conversions`;

    try {
      // Increment conversion counter with 24h TTL
      const count = await this.redis.incr(key);
      await this.redis.expire(key, VELOCITY_WINDOW_SECONDS);

      if (count > MAX_CONVERSIONS_PER_PARTNER_24H) {
        signals.push({
          type: "HIGH_VELOCITY",
          severity: "high",
          score_contribution: 35,
          detail: `Partner ${event.partner_id} has ${count} conversions in 24h (max: ${MAX_CONVERSIONS_PER_PARTNER_24H})`,
        });
      }

      // Same IP multiple conversions in 1 hour
      const ipKey = `velocity:ip:${event.ip_address}:1h`;
      const ipCount = await this.redis.incr(ipKey);
      await this.redis.expire(ipKey, 3600);

      if (ipCount > 10) {
        signals.push({
          type: "IP_VELOCITY",
          severity: "medium",
          score_contribution: 20,
          detail: `IP ${event.ip_address} generated ${ipCount} conversions in 1 hour`,
        });
      }
    } catch (err) {
      console.warn("[FRAUD_DETECTOR] Redis velocity check failed:", err);
    }

    return signals;
  }

  private async checkPartnerHistory(event: PostbackEvent): Promise<FraudSignal[]> {
    if (!this.pg) return [];
    const signals: FraudSignal[] = [];

    try {
      const result = await this.pg.query(
        `SELECT
          p.status,
          COUNT(ff.id) as fraud_flag_count,
          AVG(c.sale_amount) as avg_conversion_amount,
          p.country
        FROM partners p
        LEFT JOIN fraud_flags ff ON ff.partner_id = p.network_partner_id
        LEFT JOIN conversions c ON c.partner_id = p.id AND c.created_at > NOW() - INTERVAL '30 days'
        WHERE p.network_partner_id = $1
        GROUP BY p.id, p.status, p.country`,
        [event.partner_id]
      );

      const partner = result.rows[0];
      if (!partner) {
        signals.push({
          type: "UNKNOWN_PARTNER",
          severity: "high",
          score_contribution: 25,
          detail: `Partner ID ${event.partner_id} not found in local database`,
        });
        return signals;
      }

      if (partner.status === "suspended" || partner.status === "blocked") {
        signals.push({
          type: "SUSPENDED_PARTNER",
          severity: "high",
          score_contribution: 50,
          detail: `Partner has status: ${partner.status}`,
        });
      }

      if (parseInt(partner.fraud_flag_count) > 5) {
        signals.push({
          type: "HIGH_FRAUD_HISTORY",
          severity: "medium",
          score_contribution: 20,
          detail: `Partner has ${partner.fraud_flag_count} historical fraud flags`,
        });
      }

      // Amount outlier vs partner's own history
      if (partner.avg_conversion_amount && event.sale_amount > 0) {
        const ratio = event.sale_amount / parseFloat(partner.avg_conversion_amount);
        if (ratio > VELOCITY_CVR_MULTIPLIER * 2) {
          signals.push({
            type: "AMOUNT_OUTLIER",
            severity: "medium",
            score_contribution: 15,
            detail: `Sale amount ${event.sale_amount} is ${ratio.toFixed(1)}x partner's 30-day average`,
          });
        }
      }
    } catch (err) {
      console.warn("[FRAUD_DETECTOR] Postgres history check failed:", err);
    }

    return signals;
  }

  // ─── AI Edge Case Review ──────────────────────────────────────────────────

  private async runAiFraudReview(
    event: PostbackEvent,
    signals: FraudSignal[],
    ruleScore: number
  ): Promise<{ score_delta: number; reason: string }> {
    try {
      const signalSummary = signals
        .map((s) => `${s.type} (${s.severity}, +${s.score_contribution}): ${s.detail}`)
        .join("\n");

      // claude-haiku-4-5: fast, cheap, accurate enough for binary fraud classification
      const response = await this.anthropic.messages.create({
        model: "claude-haiku-4-5",
        messages: [
          {
            role: "user",
            content: `You are a senior fraud analyst for an affiliate marketing platform. A conversion has been flagged for review with rule-based score ${ruleScore}/100. Analyze the signals and decide if this needs score adjustment.

Conversion:
- Network: ${event.network}
- Partner ID: ${event.partner_id}
- Sale Amount: ${event.sale_amount} ${event.currency}
- Event Type: ${event.event_type}
- IP: ${event.ip_address}
- Country: ${event.geo_country || "unknown"}
- Click-to-conversion: ${
              event.click_timestamp
                ? `${Math.round((new Date(event.conversion_timestamp).getTime() - new Date(event.click_timestamp).getTime()) / 1000)}s`
                : "unknown"
            }

Triggered signals:
${signalSummary || "None (borderline case)"}

Consider: Is this a legitimate edge case (e.g., mobile app install with short conversion window), or genuine fraud?

Respond ONLY with valid JSON (no markdown):
{"score_delta": <-20 to +30>, "confidence": <0-100>, "reason": "<brief explanation max 100 chars>"}`,
          },
        ],
        max_tokens: 150,
      });

      const content = response.content[0];
      if (content.type !== "text") {
        return { score_delta: 0, reason: "AI returned non-text response" };
      }

      const parsed = JSON.parse(content.text.trim());
      return {
        score_delta: Math.max(-20, Math.min(30, parsed.score_delta || 0)),
        reason: parsed.reason || "AI review complete",
      };
    } catch (err) {
      console.error("[FRAUD_DETECTOR] Claude Haiku 4.5 error:", err);
      return { score_delta: 0, reason: "AI review failed — rule score used" };
    }
  }
}

// ─── CLI / Express Integration ────────────────────────────────────────────────

// Standalone HTTP server for n8n HTTP Request node integration
if (require.main === module) {
  const express = require("express");
  const app = express();
  app.use(express.json());

  const detector = new FraudDetector();
  detector.init().then(() => {
    app.post("/fraud-check", async (req: any, res: any) => {
      try {
        const result = await detector.evaluate(req.body as PostbackEvent);
        res.json(result);
      } catch (err: any) {
        res.status(500).json({ error: err.message });
      }
    });

    app.listen(8081, () => {
      console.log("[FRAUD_DETECTOR] Service listening on :8081");
    });
  });
}
