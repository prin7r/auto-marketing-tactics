/**
 * bid-math.ts
 * ROAS-based bid adjustment math library for dual-stack PPC automation.
 * Used by n8n Code nodes (workflow-1-bid-rules) and can be imported directly.
 *
 * Design:
 *  - Pure functions — no side effects, no API calls
 *  - All calculations in normalized units (ROAS as ratio, cost in base currency units)
 *  - Daily budget clamp prevents runaway spend regardless of ROAS signal
 *  - Every public function is self-documented via JSDoc
 */

// ─── Types ───────────────────────────────────────────────────────────────────

export interface BidRuleConfig {
  /** Target ROAS as ratio (e.g. 3.5 = 350%) */
  targetRoas: number;
  /** Maximum single-run bid increase as percentage (e.g. 25 = +25%) */
  maxIncreasePct: number;
  /** Maximum single-run bid decrease as percentage (e.g. 30 = -30%) */
  maxDecreasePct: number;
  /** Minimum campaign spend (currency units) to take action. Below this: skip. */
  minSpendThreshold: number;
  /** Maximum allowed daily budget multiplier vs. current daily budget */
  dailyBudgetCapMultiplier: number;
  /** Absolute minimum bid (currency units). Platform-specific. */
  absoluteMinBid: number;
  /** Absolute maximum bid (currency units). Platform-specific. */
  absoluteMaxBid: number;
}

export interface CampaignStats {
  campaignId: string;
  campaignName: string;
  platform: "google" | "yandex";
  roas7d: number;
  spend7d: number;
  conversions7d: number;
  currentBid?: number;        // for keyword-level bids
  currentTargetRoas?: number; // for tROAS campaign-level
  currentDailyBudget?: number;
}

export interface BidAdjustment {
  campaignId: string;
  campaignName: string;
  platform: "google" | "yandex";
  action: "increase" | "decrease" | "no_change" | "skip";
  reason: string;
  adjustmentPct: number;
  /** Old value (bid, tROAS, or daily budget depending on what's being adjusted) */
  oldValue: number;
  /** New value after applying adjustment + caps */
  newValue: number;
  roasActual: number;
  roasTarget: number;
  roasDelta: number;
}

// ─── Default config ───────────────────────────────────────────────────────────

export const DEFAULT_GOOGLE_CONFIG: BidRuleConfig = {
  targetRoas: 3.5,
  maxIncreasePct: 25,
  maxDecreasePct: 30,
  minSpendThreshold: 10,   // $10 USD
  dailyBudgetCapMultiplier: 1.5,
  absoluteMinBid: 0.01,    // $0.01 USD
  absoluteMaxBid: 50.0,    // $50 USD
};

export const DEFAULT_YANDEX_CONFIG: BidRuleConfig = {
  targetRoas: 3.0,
  maxIncreasePct: 20,
  maxDecreasePct: 25,
  minSpendThreshold: 750,  // ~750 RUB (~$10)
  dailyBudgetCapMultiplier: 1.3,
  absoluteMinBid: 30,      // 30 RUB (Яндекс.Директ minimum)
  absoluteMaxBid: 5000,    // 5000 RUB
};

// ─── Core bid math functions ───────────────────────────────────────────────────

/**
 * Calculate the raw adjustment percentage based on actual vs. target ROAS.
 * Uses a piecewise linear function:
 *   - roas < 50% of target → max decrease
 *   - roas 50–95% of target → proportional decrease
 *   - roas 95–110% of target → no change (within tolerance band)
 *   - roas 110–150% of target → small increase
 *   - roas > 150% of target → proportional increase up to max
 */
export function rawAdjustmentPct(
  actualRoas: number,
  targetRoas: number,
  maxIncreasePct: number,
  maxDecreasePct: number,
): number {
  if (targetRoas <= 0) return 0;
  const ratio = actualRoas / targetRoas;

  if (ratio < 0.5) {
    // Very low ROAS — apply full decrease
    return -maxDecreasePct;
  } else if (ratio < 0.95) {
    // Below target — proportional decrease
    const scale = (0.95 - ratio) / 0.45; // 0 at ratio=0.95, 1 at ratio=0.5
    return -Math.round(scale * maxDecreasePct);
  } else if (ratio <= 1.1) {
    // Within tolerance band (±10%) — no change
    return 0;
  } else if (ratio <= 1.5) {
    // Above target — proportional increase
    const scale = (ratio - 1.1) / 0.4; // 0 at ratio=1.1, 1 at ratio=1.5
    return Math.round(scale * maxIncreasePct * 0.6); // conservative scaling
  } else {
    // Well above target — apply larger increase to capture volume
    return Math.round(Math.min(maxIncreasePct, (ratio - 1.0) * 15));
  }
}

/**
 * Apply adjustment percentage to a bid value with all safety caps applied.
 * Returns the new bid value, clamped to [absoluteMinBid, absoluteMaxBid]
 * and to [currentBid * (1 - maxDecreasePct/100), currentBid * (1 + maxIncreasePct/100)].
 */
export function applyBidAdjustment(
  currentBid: number,
  adjustmentPct: number,
  config: Pick<BidRuleConfig, "maxIncreasePct" | "maxDecreasePct" | "absoluteMinBid" | "absoluteMaxBid">,
): number {
  if (currentBid <= 0) return currentBid;

  const multiplier = 1 + adjustmentPct / 100;
  const unclamped = currentBid * multiplier;

  // Per-run caps
  const maxBid = currentBid * (1 + config.maxIncreasePct / 100);
  const minBid = currentBid * (1 - config.maxDecreasePct / 100);
  const perRunClamped = Math.max(minBid, Math.min(maxBid, unclamped));

  // Absolute platform caps
  return Math.max(config.absoluteMinBid, Math.min(config.absoluteMaxBid, perRunClamped));
}

/**
 * Apply daily budget cap.
 * Ensures proposed new daily budget never exceeds originalDailyBudget * capMultiplier.
 * Also enforces platform minimum (300 RUB for Яндекс, no strict minimum for Google).
 */
export function applyDailyBudgetCap(
  currentBudget: number,
  proposedBudget: number,
  capMultiplier: number,
  platformMin: number = 0,
): number {
  const cap = currentBudget * capMultiplier;
  return Math.max(platformMin, Math.min(cap, proposedBudget));
}

/**
 * Main entry point: compute bid adjustment for a single campaign.
 * Returns a BidAdjustment object with the action and new value.
 */
export function computeCampaignAdjustment(
  stats: CampaignStats,
  config: BidRuleConfig,
): BidAdjustment {
  // Skip if insufficient spend data
  if (stats.spend7d < config.minSpendThreshold) {
    return {
      campaignId: stats.campaignId,
      campaignName: stats.campaignName,
      platform: stats.platform,
      action: "skip",
      reason: "insufficient_spend",
      adjustmentPct: 0,
      oldValue: stats.currentTargetRoas || stats.currentBid || 0,
      newValue: stats.currentTargetRoas || stats.currentBid || 0,
      roasActual: stats.roas7d,
      roasTarget: config.targetRoas,
      roasDelta: stats.roas7d - config.targetRoas,
    };
  }

  const adjustmentPct = rawAdjustmentPct(
    stats.roas7d,
    config.targetRoas,
    config.maxIncreasePct,
    config.maxDecreasePct,
  );

  if (adjustmentPct === 0) {
    return {
      campaignId: stats.campaignId,
      campaignName: stats.campaignName,
      platform: stats.platform,
      action: "no_change",
      reason: "within_tolerance_band",
      adjustmentPct: 0,
      oldValue: stats.currentTargetRoas || stats.currentBid || 0,
      newValue: stats.currentTargetRoas || stats.currentBid || 0,
      roasActual: stats.roas7d,
      roasTarget: config.targetRoas,
      roasDelta: stats.roas7d - config.targetRoas,
    };
  }

  // Determine what to adjust: tROAS (Google campaign-level) vs keyword bid vs daily budget
  let oldValue = 0;
  let newValue = 0;
  let adjustmentTarget = "unknown";

  if (stats.currentTargetRoas != null && stats.currentTargetRoas > 0) {
    // Adjust tROAS target
    adjustmentTarget = "target_roas";
    oldValue = stats.currentTargetRoas;
    newValue = applyBidAdjustment(oldValue, adjustmentPct, {
      maxIncreasePct: config.maxIncreasePct,
      maxDecreasePct: config.maxDecreasePct,
      absoluteMinBid: 1.0,   // tROAS minimum 100% (1.0)
      absoluteMaxBid: 20.0,  // tROAS maximum 2000%
    });
  } else if (stats.currentDailyBudget != null && stats.currentDailyBudget > 0) {
    // Adjust daily budget as proxy for bid pressure
    adjustmentTarget = "daily_budget";
    oldValue = stats.currentDailyBudget;
    const proposed = oldValue * (1 + adjustmentPct / 100);
    newValue = applyDailyBudgetCap(
      oldValue,
      proposed,
      config.dailyBudgetCapMultiplier,
      stats.platform === "yandex" ? 30000 : 0, // 30000 micros = 300 RUB for Yandex (if stored as integer units)
    );
  } else if (stats.currentBid != null && stats.currentBid > 0) {
    // Keyword-level bid adjustment
    adjustmentTarget = "keyword_bid";
    oldValue = stats.currentBid;
    newValue = applyBidAdjustment(oldValue, adjustmentPct, config);
  }

  return {
    campaignId: stats.campaignId,
    campaignName: stats.campaignName,
    platform: stats.platform,
    action: adjustmentPct > 0 ? "increase" : "decrease",
    reason: `roas_${stats.roas7d < config.targetRoas ? "below" : "above"}_target_${adjustmentTarget}`,
    adjustmentPct,
    oldValue,
    newValue,
    roasActual: stats.roas7d,
    roasTarget: config.targetRoas,
    roasDelta: stats.roas7d - config.targetRoas,
  };
}

/**
 * Batch-process multiple campaigns.
 * Returns only actionable adjustments (excludes skip + no_change).
 */
export function computeBatchAdjustments(
  statsList: CampaignStats[],
  configOverrides?: Partial<Record<"google" | "yandex", BidRuleConfig>>,
): BidAdjustment[] {
  const googleConfig = { ...DEFAULT_GOOGLE_CONFIG, ...(configOverrides?.google || {}) };
  const yandexConfig = { ...DEFAULT_YANDEX_CONFIG, ...(configOverrides?.yandex || {}) };

  return statsList
    .map((stats) => {
      const config = stats.platform === "google" ? googleConfig : yandexConfig;
      return computeCampaignAdjustment(stats, config);
    })
    .filter((adj) => adj.action !== "skip" && adj.action !== "no_change");
}

/**
 * Utility: validate ROAS value is within reasonable bounds.
 * Flags suspicious values that likely indicate broken conversion tracking.
 */
export function validateRoas(roas: number): { valid: boolean; warning?: string } {
  if (roas < 0) return { valid: false, warning: "negative_roas_impossible" };
  if (roas === 0) return { valid: true, warning: "zero_roas_check_tracking" };
  if (roas > 50) return { valid: true, warning: "very_high_roas_verify_conversion_values" };
  return { valid: true };
}

/**
 * Utility: compute daily spend pace vs. budget.
 * Returns percentage of daily budget consumed.
 * Input: daily budget, current day's spend so far, current hour (0-23).
 */
export function spendPacePercent(
  dailyBudget: number,
  spendSoFar: number,
  currentHour: number,
): number {
  if (dailyBudget <= 0) return 0;
  if (currentHour <= 0) return 0;
  // Expected spend at this hour (linear baseline)
  const expectedPct = currentHour / 24;
  const actualPct = spendSoFar / dailyBudget;
  // Pace index: >100 means overpacing, <100 means underpacing
  return expectedPct > 0 ? (actualPct / expectedPct) * 100 : 0;
}

/**
 * Utility: check if adding bid increase would breach daily budget cap.
 * Returns the safe max increase percentage given remaining budget headroom.
 */
export function safeBudgetHeadroom(
  dailyBudget: number,
  spentToday: number,
  capMultiplier: number,
  proposedIncreasePct: number,
): number {
  const maxAllowedSpend = dailyBudget * capMultiplier;
  const remainingHeadroom = maxAllowedSpend - spentToday;
  const remainingBudgetPct = remainingHeadroom / dailyBudget;
  // Don't allow increases if we've already spent >90% of cap
  if (remainingBudgetPct < 0.1) return 0;
  return Math.min(proposedIncreasePct, Math.round(remainingBudgetPct * 100));
}
