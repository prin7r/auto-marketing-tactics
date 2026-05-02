/**
 * commission-calculator.ts
 * Tiered commission engine + LTV-based bonuses for dual-market affiliate programs
 *
 * Supports:
 *  - Flat, percentage, tiered, recurring (SaaS), hybrid commission models
 *  - LTV-based tier upgrades (partner earns more as their referred customers retain)
 *  - Multi-currency: USD, EUR, RUB (with 2026 reference exchange rates)
 *  - Network-specific rate overrides (Impact vs Admitad vs PartnerStack)
 *  - Cookie attribution window enforcement
 *
 * Usage:
 *   import { CommissionCalculator } from "./commission-calculator";
 *   const calc = new CommissionCalculator(config);
 *   const result = calc.calculate(event);
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export type CommissionModel = "flat" | "percentage" | "tiered" | "recurring" | "hybrid";

export interface CommissionTier {
  min_monthly_gmv: number;  // USD equivalent
  rate: number;              // percentage (e.g., 0.10 = 10%)
  flat_bonus: number;        // USD per conversion on top of percentage
  label: string;             // e.g., "Bronze", "Silver", "Gold", "Platinum"
}

export interface CommissionConfig {
  model: CommissionModel;
  base_rate: number;               // default percentage (e.g., 0.10 = 10%)
  flat_rate_usd?: number;          // for flat model
  tiers?: CommissionTier[];        // for tiered model
  recurring_months?: number;       // for SaaS — how many months to pay commission
  recurring_rate?: number;         // rate for month 2+ (usually lower)
  ltv_bonus_threshold_usd?: number; // partner LTV threshold to unlock bonus rate
  ltv_bonus_rate?: number;         // bonus rate when LTV threshold reached
  attribution_window_days: number; // max days between click and conversion
  network_overrides?: Record<string, Partial<CommissionConfig>>;
  currency_rates?: Record<string, number>; // to USD (2026 reference)
}

export interface ConversionEvent {
  conversion_id: string;
  partner_id: string;
  network: string;
  sale_amount: number;
  currency: string;
  event_type: "sale" | "lead" | "install" | "trial" | "renewal";
  order_type?: "new" | "renewal" | "upgrade" | "addon";
  click_timestamp?: string;
  conversion_timestamp: string;
  partner_ltv_usd?: number;        // partner's cumulative referred customer LTV
  partner_monthly_gmv_usd?: number; // partner's last 30-day referred GMV
  is_recurring_month?: number;     // 1 = first month, 2+ = renewal months
}

export interface CommissionResult {
  conversion_id: string;
  partner_id: string;
  gross_commission_usd: number;
  gross_commission_local: number;
  currency: string;
  rate_applied: number;
  tier_label: string;
  model_used: CommissionModel;
  ltv_bonus_applied: boolean;
  ltv_bonus_amount_usd: number;
  attribution_valid: boolean;
  attribution_days: number | null;
  breakdown: CommissionBreakdown[];
}

export interface CommissionBreakdown {
  component: string;
  amount_usd: number;
  description: string;
}

// ─── Default Config (Dual-Market $300-3000/mo tier) ──────────────────────────

export const DEFAULT_CONFIG: CommissionConfig = {
  model: "tiered",
  base_rate: 0.10,  // 10% base commission
  attribution_window_days: 30,
  tiers: [
    { min_monthly_gmv: 0,      rate: 0.10, flat_bonus: 0,   label: "Bronze" },
    { min_monthly_gmv: 1000,   rate: 0.12, flat_bonus: 0,   label: "Silver" },
    { min_monthly_gmv: 5000,   rate: 0.15, flat_bonus: 5,   label: "Gold" },
    { min_monthly_gmv: 20000,  rate: 0.18, flat_bonus: 10,  label: "Platinum" },
    { min_monthly_gmv: 50000,  rate: 0.20, flat_bonus: 25,  label: "Diamond" },
  ],
  recurring_months: 12,
  recurring_rate: 0.05,  // 5% for month 2-12 on SaaS renewals
  ltv_bonus_threshold_usd: 10000,
  ltv_bonus_rate: 0.02,  // +2% when partner's referred customer LTV > $10k
  currency_rates: {
    USD: 1.0,
    EUR: 1.08,  // EUR/USD 2026 reference rate
    GBP: 1.26,
    RUB: 0.011, // RUB/USD ~90 RUB/USD (2026 reference)
    AED: 0.272,
    CNY: 0.138,
  },
  network_overrides: {
    // PartnerStack tends to have higher rates for B2B SaaS
    partnerstack: { base_rate: 0.15, model: "recurring" },
    // Admitad RU market uses lower rates due to lower average order values
    admitad: { base_rate: 0.07 },
    // Refersion D2C — percentage on product sale
    refersion: { base_rate: 0.10, model: "percentage" },
  },
};

// ─── Commission Calculator ────────────────────────────────────────────────────

export class CommissionCalculator {
  private config: CommissionConfig;

  constructor(config: CommissionConfig = DEFAULT_CONFIG) {
    this.config = this.mergeConfig(config);
  }

  private mergeConfig(base: CommissionConfig): CommissionConfig {
    return {
      ...DEFAULT_CONFIG,
      ...base,
      tiers: base.tiers || DEFAULT_CONFIG.tiers,
      currency_rates: { ...DEFAULT_CONFIG.currency_rates, ...(base.currency_rates || {}) },
      network_overrides: { ...DEFAULT_CONFIG.network_overrides, ...(base.network_overrides || {}) },
    };
  }

  // ─── Main Calculate ────────────────────────────────────────────────────────

  calculate(event: ConversionEvent): CommissionResult {
    // Apply network-specific overrides
    const effectiveConfig = this.applyNetworkOverride(event.network);

    // Attribution window check
    const attributionDays = this.getAttributionDays(event);
    const attributionValid = attributionDays === null ||
      attributionDays <= effectiveConfig.attribution_window_days;

    if (!attributionValid) {
      return this.zeroCommission(event, "Attribution window exceeded", attributionDays);
    }

    // Convert sale amount to USD for tier calculation
    const saleAmountUsd = this.toUsd(event.sale_amount, event.currency);

    // Determine effective model
    const model = effectiveConfig.model;
    const breakdown: CommissionBreakdown[] = [];
    let baseCommissionUsd = 0;

    switch (model) {
      case "flat":
        baseCommissionUsd = effectiveConfig.flat_rate_usd || 0;
        breakdown.push({
          component: "flat",
          amount_usd: baseCommissionUsd,
          description: `Flat rate: $${baseCommissionUsd}`,
        });
        break;

      case "percentage":
        baseCommissionUsd = saleAmountUsd * effectiveConfig.base_rate;
        breakdown.push({
          component: "percentage",
          amount_usd: baseCommissionUsd,
          description: `${(effectiveConfig.base_rate * 100).toFixed(1)}% of $${saleAmountUsd.toFixed(2)}`,
        });
        break;

      case "tiered": {
        const tier = this.selectTier(event.partner_monthly_gmv_usd || 0, effectiveConfig.tiers || []);
        baseCommissionUsd = saleAmountUsd * tier.rate + tier.flat_bonus;
        breakdown.push({
          component: "tiered_percentage",
          amount_usd: saleAmountUsd * tier.rate,
          description: `${tier.label}: ${(tier.rate * 100).toFixed(1)}% of $${saleAmountUsd.toFixed(2)}`,
        });
        if (tier.flat_bonus > 0) {
          breakdown.push({
            component: "tiered_flat_bonus",
            amount_usd: tier.flat_bonus,
            description: `${tier.label} flat bonus: $${tier.flat_bonus}`,
          });
        }
        break;
      }

      case "recurring": {
        const month = event.is_recurring_month || 1;
        const rate = month === 1 ? effectiveConfig.base_rate : (effectiveConfig.recurring_rate || 0.05);
        const remainingMonths = effectiveConfig.recurring_months || 12;
        if (month > remainingMonths) {
          return this.zeroCommission(event, `Recurring month ${month} exceeds window ${remainingMonths}`, attributionDays);
        }
        baseCommissionUsd = saleAmountUsd * rate;
        breakdown.push({
          component: "recurring",
          amount_usd: baseCommissionUsd,
          description: `Month ${month}/${remainingMonths}: ${(rate * 100).toFixed(1)}% of $${saleAmountUsd.toFixed(2)}`,
        });
        break;
      }

      case "hybrid": {
        // Hybrid: percentage + flat
        const tier = this.selectTier(event.partner_monthly_gmv_usd || 0, effectiveConfig.tiers || []);
        baseCommissionUsd = saleAmountUsd * tier.rate + (effectiveConfig.flat_rate_usd || 0);
        breakdown.push({
          component: "hybrid_percentage",
          amount_usd: saleAmountUsd * tier.rate,
          description: `${(tier.rate * 100).toFixed(1)}% of $${saleAmountUsd.toFixed(2)}`,
        });
        if (effectiveConfig.flat_rate_usd) {
          breakdown.push({
            component: "hybrid_flat",
            amount_usd: effectiveConfig.flat_rate_usd,
            description: `Flat component: $${effectiveConfig.flat_rate_usd}`,
          });
        }
        break;
      }
    }

    // LTV bonus
    let ltvBonusUsd = 0;
    const ltvBonusApplied =
      !!effectiveConfig.ltv_bonus_threshold_usd &&
      (event.partner_ltv_usd || 0) >= effectiveConfig.ltv_bonus_threshold_usd;

    if (ltvBonusApplied && effectiveConfig.ltv_bonus_rate) {
      ltvBonusUsd = saleAmountUsd * effectiveConfig.ltv_bonus_rate;
      breakdown.push({
        component: "ltv_bonus",
        amount_usd: ltvBonusUsd,
        description: `LTV bonus ${(effectiveConfig.ltv_bonus_rate * 100).toFixed(1)}%: partner LTV $${event.partner_ltv_usd?.toFixed(0)} ≥ threshold $${effectiveConfig.ltv_bonus_threshold_usd}`,
      });
    }

    const totalUsd = baseCommissionUsd + ltvBonusUsd;
    const totalLocal = this.fromUsd(totalUsd, event.currency);
    const tier = model === "tiered" || model === "hybrid"
      ? this.selectTier(event.partner_monthly_gmv_usd || 0, effectiveConfig.tiers || [])
      : { label: "N/A", rate: effectiveConfig.base_rate };

    return {
      conversion_id: event.conversion_id,
      partner_id: event.partner_id,
      gross_commission_usd: Math.round(totalUsd * 100) / 100,
      gross_commission_local: Math.round(totalLocal * 100) / 100,
      currency: event.currency,
      rate_applied: tier.rate,
      tier_label: tier.label || "N/A",
      model_used: model,
      ltv_bonus_applied: ltvBonusApplied,
      ltv_bonus_amount_usd: ltvBonusUsd,
      attribution_valid: attributionValid,
      attribution_days: attributionDays,
      breakdown,
    };
  }

  // ─── Helpers ───────────────────────────────────────────────────────────────

  private applyNetworkOverride(network: string): CommissionConfig {
    const overrides = this.config.network_overrides?.[network.toLowerCase()] || {};
    return { ...this.config, ...overrides };
  }

  private selectTier(partnerMonthlyGmvUsd: number, tiers: CommissionTier[]): CommissionTier {
    const sorted = [...tiers].sort((a, b) => b.min_monthly_gmv - a.min_monthly_gmv);
    return sorted.find((t) => partnerMonthlyGmvUsd >= t.min_monthly_gmv) || sorted[sorted.length - 1];
  }

  private toUsd(amount: number, currency: string): number {
    const rate = this.config.currency_rates?.[currency.toUpperCase()] || 1;
    return amount * rate;
  }

  private fromUsd(amountUsd: number, targetCurrency: string): number {
    const rate = this.config.currency_rates?.[targetCurrency.toUpperCase()] || 1;
    return amountUsd / rate;
  }

  private getAttributionDays(event: ConversionEvent): number | null {
    if (!event.click_timestamp) return null;
    const delta =
      new Date(event.conversion_timestamp).getTime() -
      new Date(event.click_timestamp).getTime();
    return delta / (1000 * 60 * 60 * 24);
  }

  private zeroCommission(
    event: ConversionEvent,
    reason: string,
    attributionDays: number | null
  ): CommissionResult {
    return {
      conversion_id: event.conversion_id,
      partner_id: event.partner_id,
      gross_commission_usd: 0,
      gross_commission_local: 0,
      currency: event.currency,
      rate_applied: 0,
      tier_label: "N/A",
      model_used: this.config.model,
      ltv_bonus_applied: false,
      ltv_bonus_amount_usd: 0,
      attribution_valid: false,
      attribution_days: attributionDays,
      breakdown: [{ component: "zero", amount_usd: 0, description: reason }],
    };
  }
}

// ─── CLI Demo ─────────────────────────────────────────────────────────────────

if (require.main === module) {
  const calc = new CommissionCalculator(DEFAULT_CONFIG);

  const testCases: ConversionEvent[] = [
    {
      conversion_id: "cvt_001",
      partner_id: "partner_abc",
      network: "impact",
      sale_amount: 299,
      currency: "USD",
      event_type: "sale",
      order_type: "new",
      click_timestamp: "2026-04-01T10:00:00Z",
      conversion_timestamp: "2026-04-02T14:30:00Z",
      partner_monthly_gmv_usd: 6500, // Gold tier
      partner_ltv_usd: 12000,        // LTV bonus unlocked
    },
    {
      conversion_id: "cvt_002",
      partner_id: "partner_ru_01",
      network: "admitad",
      sale_amount: 15000,
      currency: "RUB",
      event_type: "sale",
      conversion_timestamp: "2026-04-10T09:00:00Z",
      partner_monthly_gmv_usd: 800,  // Bronze tier
    },
    {
      conversion_id: "cvt_003",
      partner_id: "partner_saas",
      network: "partnerstack",
      sale_amount: 500,
      currency: "USD",
      event_type: "renewal",
      is_recurring_month: 3,
      conversion_timestamp: "2026-04-15T12:00:00Z",
    },
  ];

  for (const tc of testCases) {
    const result = calc.calculate(tc);
    console.log(`\n--- ${tc.conversion_id} (${tc.network}) ---`);
    console.log(`  Commission: ${result.currency} ${result.gross_commission_local.toFixed(2)} ($${result.gross_commission_usd.toFixed(2)} USD)`);
    console.log(`  Tier: ${result.tier_label} @ ${(result.rate_applied * 100).toFixed(1)}%`);
    console.log(`  Model: ${result.model_used}`);
    if (result.ltv_bonus_applied) {
      console.log(`  LTV Bonus: +$${result.ltv_bonus_amount_usd.toFixed(2)}`);
    }
    result.breakdown.forEach((b) => console.log(`    [${b.component}] $${b.amount_usd.toFixed(2)} — ${b.description}`));
  }
}
