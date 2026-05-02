import { getConfig } from "../config.js";

export interface FraudSignals {
  /** Clicks in the last 1 hour from this IP */
  clicksPerIpHour: number;
  /** Clicks in the last 1 hour for this partner_id */
  clicksPerPartnerHour: number;
  /** Partner's conversion rate vs. median conversion rate (ratio) */
  partnerCvrVsMedian: number;
  /** True if click device fingerprint ≠ conversion device fingerprint */
  deviceMismatch: boolean;
  /** True if IP is a known datacenter/proxy ASN (from Redis set) */
  isDatacenterIp: boolean;
  /** True if this click_id was already seen (duplicate) */
  isDuplicateClickId: boolean;
  /** Milliseconds between click and conversion (negative = invalid) */
  clickToConversionMs: number;
  /** True if geo of click IP doesn't match declared partner market */
  geoMismatch: boolean;
}

export interface FraudResult {
  score: number; // 0–100; ≥ FRAUD_AUTO_REJECT_SCORE = auto-reject
  flags: string[];
  verdict: "clean" | "hold" | "reject";
}

/**
 * Heuristic fraud scoring. Each signal contributes an additive penalty.
 * Weights are tuned for dual-market (RU+global) B2C/SaaS use cases.
 *
 * Scoring bands:
 *   0–29  → clean  (approve immediately)
 *  30–59  → hold   (manual review queue)
 *  60–100 → reject (auto-reject)
 */
export function computeFraudScore(signals: FraudSignals): FraudResult {
  const config = getConfig();
  let score = 0;
  const flags: string[] = [];

  // ── Duplicate click_id (highest signal, nearly definitive) ────────────────
  if (signals.isDuplicateClickId) {
    score += 60;
    flags.push("DUPLICATE_CLICK_ID");
  }

  // ── IP click velocity ──────────────────────────────────────────────────────
  const ipRatio = signals.clicksPerIpHour / config.FRAUD_MAX_CLICKS_PER_IP_HOUR;
  if (ipRatio >= 1.0) {
    score += 30;
    flags.push("IP_CLICK_FLOOD");
  } else if (ipRatio >= 0.5) {
    score += 12;
    flags.push("IP_CLICK_ELEVATED");
  }

  // ── Datacenter / proxy IP ─────────────────────────────────────────────────
  if (signals.isDatacenterIp) {
    score += 20;
    flags.push("DATACENTER_IP");
  }

  // ── Partner CVR vs. median ─────────────────────────────────────────────────
  if (signals.partnerCvrVsMedian > config.FRAUD_CVR_MULTIPLIER) {
    score += 25;
    flags.push("CVR_ANOMALY");
  } else if (signals.partnerCvrVsMedian > config.FRAUD_CVR_MULTIPLIER * 0.66) {
    score += 10;
    flags.push("CVR_ELEVATED");
  }

  // ── Device fingerprint mismatch ───────────────────────────────────────────
  if (signals.deviceMismatch) {
    score += 15;
    flags.push("DEVICE_MISMATCH");
  }

  // ── Geo mismatch ──────────────────────────────────────────────────────────
  if (signals.geoMismatch) {
    score += 10;
    flags.push("GEO_MISMATCH");
  }

  // ── Click-to-conversion timing anomalies ─────────────────────────────────
  if (signals.clickToConversionMs < 0) {
    // Conversion before click — invalid sequence
    score += 40;
    flags.push("CONVERSION_BEFORE_CLICK");
  } else if (signals.clickToConversionMs < 2000) {
    // < 2 seconds: bot-speed conversion
    score += 20;
    flags.push("INSTANT_CONVERSION");
  } else if (signals.clickToConversionMs > 7 * 24 * 60 * 60 * 1000) {
    // > 7 days: outside attribution window
    score += 15;
    flags.push("STALE_CLICK_WINDOW");
  }

  // Clamp 0–100
  score = Math.min(100, Math.max(0, score));

  let verdict: FraudResult["verdict"];
  if (score >= config.FRAUD_AUTO_REJECT_SCORE) {
    verdict = "reject";
  } else if (score >= 30) {
    verdict = "hold";
  } else {
    verdict = "clean";
  }

  return { score, flags, verdict };
}
