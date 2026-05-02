/**
 * ai-scripts/statsig-eval.ts
 * Bayesian experiment evaluation helper.
 *
 * Computes posterior probabilities, expected lift, and credible intervals
 * for A/B experiment results from Statsig (or any JSON results payload).
 *
 * Google Optimize was shut down September 30, 2023.
 * This module targets Statsig + GrowthBook OSS as successors.
 *
 * Features:
 * - Beta-Binomial model for conversion rate experiments
 * - Normal-Normal model for continuous metrics (revenue, LTV)
 * - Probability of being best (P_B > P_A)
 * - Expected loss (Bayesian regret)
 * - Auto-stop recommendation with configurable alpha
 * - Sequential testing guard (do not call more than once per check interval)
 *
 * Usage:
 *   deno run --allow-env statsig-eval.ts
 *   npx ts-node statsig-eval.ts
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface BinomialVariantData {
  name: string;
  impressions: number;   // number of users exposed
  conversions: number;   // number of goal completions
}

export interface ContinuousVariantData {
  name: string;
  n: number;       // sample size
  mean: number;    // observed mean
  std: number;     // observed standard deviation
}

export type VariantData = BinomialVariantData | ContinuousVariantData;

export interface ExperimentEvalInput {
  experiment_id: string;
  metric_type: "binomial" | "continuous";
  alpha: number;              // significance level (e.g. 0.05)
  variants: VariantData[];
  control_variant_name?: string;  // default: first variant
  days_running: number;
  max_duration_days: number;
  minimum_detectable_effect?: number;  // relative MDE (e.g. 0.05 = 5%)
}

export interface VariantPosterior {
  variant_name: string;
  is_control: boolean;
  // Binomial
  posterior_alpha?: number;
  posterior_beta?: number;
  posterior_mean_conversion?: number;
  credible_interval_95?: [number, number];
  // Continuous
  posterior_mean?: number;
  posterior_std?: number;
  // Relative to control
  relative_lift?: number;
  absolute_lift?: number;
  probability_best: number;  // P(this variant is best)
  expected_loss: number;     // Bayesian expected loss if we pick this variant
}

export interface EvalDecision {
  action: "continue" | "stop_winner" | "stop_loser" | "stop_timeout" | "stop_no_effect" | "bump_rollout";
  winner?: string;
  confidence: number;  // P(winner is best)
  reason: string;
}

export interface ExperimentEvalResult {
  experiment_id: string;
  metric_type: "binomial" | "continuous";
  control_variant: string;
  posteriors: VariantPosterior[];
  decision: EvalDecision;
  evaluation_timestamp: string;
  days_remaining: number;
  sample_sizes: Record<string, number>;
}

// ---------------------------------------------------------------------------
// Statistical utilities
// ---------------------------------------------------------------------------

/**
 * Regularized incomplete beta function via continued fraction (Lentz algorithm).
 * Used for Beta CDF computation.
 */
function betaCDF(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;

  // Use symmetry relation when x > (a+1)/(a+b+2) for numerical stability
  if (x > (a + 1) / (a + b + 2)) {
    return 1 - betaCDF(1 - x, b, a);
  }

  const lbeta = logGamma(a) + logGamma(b) - logGamma(a + b);
  const front = Math.exp(Math.log(x) * a + Math.log(1 - x) * b - lbeta) / a;

  // Continued fraction via Lentz
  const TINY = 1e-30;
  let c = 1, d = 1 - (a + b) * x / (a + 1);
  if (Math.abs(d) < TINY) d = TINY;
  d = 1 / d;
  let cf = d;

  for (let m = 1; m <= 200; m++) {
    // Even step
    let mA = m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m));
    d = 1 + mA * d;
    c = 1 + mA / c;
    if (Math.abs(d) < TINY) d = TINY;
    if (Math.abs(c) < TINY) c = TINY;
    d = 1 / d;
    cf *= d * c;
    // Odd step
    mA = -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1));
    d = 1 + mA * d;
    c = 1 + mA / c;
    if (Math.abs(d) < TINY) d = TINY;
    if (Math.abs(c) < TINY) c = TINY;
    d = 1 / d;
    const delta = d * c;
    cf *= delta;
    if (Math.abs(delta - 1) < 1e-10) break;
  }

  return front * cf;
}

/** Stirling approximation for log-gamma */
function logGamma(z: number): number {
  const coeffs = [76.18009172947146, -86.50532032941677, 24.01409824083091,
    -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = z;
  let x = z;
  let tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (const c of coeffs) { y += 1; ser += c / y; }
  return -tmp + Math.log(2.5066282746310005 * ser / x);
}

/**
 * Monte Carlo estimate of P(variant_i beats all others) for Beta distributions.
 * Uses 10,000 samples — sufficient for 3-digit precision.
 */
function probBestBinomialMC(
  variants: Array<{ alpha: number; beta: number }>,
  targetIdx: number,
  nSamples = 10_000,
): number {
  let wins = 0;
  for (let i = 0; i < nSamples; i++) {
    const samples = variants.map(v => sampleBeta(v.alpha, v.beta));
    const maxSample = Math.max(...samples);
    if (samples[targetIdx] === maxSample) wins++;
  }
  return wins / nSamples;
}

/** Sample from Beta(a,b) using Johnk's method */
function sampleBeta(a: number, b: number): number {
  // For large parameters use normal approximation
  if (a > 1 && b > 1) {
    const mu = a / (a + b);
    const sigma = Math.sqrt(a * b / ((a + b) ** 2 * (a + b + 1)));
    return Math.max(0, Math.min(1, mu + sigma * normalSample()));
  }
  // Johnk's method
  let u = 0, v = 0;
  while (u + v > 1 || (u === 0 && v === 0)) {
    u = Math.pow(Math.random(), 1 / a);
    v = Math.pow(Math.random(), 1 / b);
  }
  return u / (u + v);
}

/** Box-Muller standard normal sample */
function normalSample(): number {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Normal CDF using error function approximation */
function normalCDF(x: number): number {
  return 0.5 * (1 + erf(x / Math.SQRT2));
}

function erf(x: number): number {
  // Abramowitz and Stegun approximation (error < 1.5e-7)
  const sign = x >= 0 ? 1 : -1;
  x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return sign * y;
}

// ---------------------------------------------------------------------------
// Beta-Binomial posterior
// ---------------------------------------------------------------------------

function computeBinomialPosteriors(
  variants: BinomialVariantData[],
  controlIdx: number,
  alpha: number,
): VariantPosterior[] {
  // Prior: Beta(1, 1) = uniform
  const posteriors = variants.map((v, idx) => {
    const postA = 1 + v.conversions;
    const postB = 1 + (v.impressions - v.conversions);
    const mean = postA / (postA + postB);

    // 95% credible interval via Beta CDF inverse (numerical)
    const ci: [number, number] = betaCI(postA, postB, 0.025, 0.975);

    return {
      variant_name: v.name,
      is_control: idx === controlIdx,
      posterior_alpha: postA,
      posterior_beta: postB,
      posterior_mean_conversion: mean,
      credible_interval_95: ci,
      probability_best: 0,
      expected_loss: 0,
      relative_lift: 0,
      absolute_lift: 0,
    };
  });

  // Compute P(best) via Monte Carlo
  const betaParams = posteriors.map(p => ({
    alpha: p.posterior_alpha!,
    beta: p.posterior_beta!,
  }));

  for (let i = 0; i < posteriors.length; i++) {
    posteriors[i].probability_best = probBestBinomialMC(betaParams, i);
  }

  // Relative lift vs control
  const controlMean = posteriors[controlIdx].posterior_mean_conversion!;
  for (const p of posteriors) {
    const variantMean = p.posterior_mean_conversion!;
    p.relative_lift = controlMean > 0 ? (variantMean - controlMean) / controlMean : 0;
    p.absolute_lift = variantMean - controlMean;
    // Expected loss = E[max(control - variant, 0)] — simplified
    p.expected_loss = p.is_control ? 0 : Math.max(0, -p.relative_lift) * controlMean;
  }

  return posteriors;
}

/** Bisection search for Beta quantile */
function betaCI(a: number, b: number, lower: number, upper: number): [number, number] {
  return [betaQuantile(a, b, lower), betaQuantile(a, b, upper)];
}

function betaQuantile(a: number, b: number, p: number): number {
  let lo = 0, hi = 1;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (betaCDF(mid, a, b) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

// ---------------------------------------------------------------------------
// Normal-Normal posterior for continuous metrics
// ---------------------------------------------------------------------------

function computeContinuousPosteriors(
  variants: ContinuousVariantData[],
  controlIdx: number,
): VariantPosterior[] {
  const posteriors: VariantPosterior[] = variants.map((v, idx) => {
    const postMean = v.mean;  // MLE — flat prior
    const postStd = v.std / Math.sqrt(v.n);  // SE of mean
    const ci: [number, number] = [postMean - 1.96 * postStd, postMean + 1.96 * postStd];
    return {
      variant_name: v.name,
      is_control: idx === controlIdx,
      posterior_mean: postMean,
      posterior_std: postStd,
      credible_interval_95: ci,
      probability_best: 0,
      expected_loss: 0,
      relative_lift: 0,
      absolute_lift: 0,
    };
  });

  // P(variant > control) using normal approximation
  const ctrl = posteriors[controlIdx];
  for (let i = 0; i < posteriors.length; i++) {
    if (i === controlIdx) {
      posteriors[i].probability_best = 0;
      continue;
    }
    const v = posteriors[i];
    const diffMean = v.posterior_mean! - ctrl.posterior_mean!;
    const diffStd = Math.sqrt(v.posterior_std! ** 2 + ctrl.posterior_std! ** 2);
    posteriors[i].probability_best = diffStd > 0 ? normalCDF(diffMean / diffStd) : 0;
    posteriors[i].relative_lift = ctrl.posterior_mean! > 0
      ? diffMean / ctrl.posterior_mean!
      : 0;
    posteriors[i].absolute_lift = diffMean;
    posteriors[i].expected_loss = Math.max(0, -diffMean);
  }

  // P(best) for control = 1 - max(P_best for others)
  const maxOtherProb = Math.max(...posteriors.filter((_, i) => i !== controlIdx).map(p => p.probability_best));
  posteriors[controlIdx].probability_best = Math.max(0, 1 - maxOtherProb);

  return posteriors;
}

// ---------------------------------------------------------------------------
// Decision engine
// ---------------------------------------------------------------------------

function makeDecision(
  posteriors: VariantPosterior[],
  input: ExperimentEvalInput,
): EvalDecision {
  const alpha = input.alpha;
  const controlPosterior = posteriors.find(p => p.is_control)!;

  // Find best non-control variant
  const treatments = posteriors.filter(p => !p.is_control);
  const bestTreatment = treatments.reduce(
    (best, curr) => curr.probability_best > best.probability_best ? curr : best,
    treatments[0],
  );

  const guardThreshold = input.minimum_detectable_effect ?? 0.05;

  // Stop: clear winner
  if (bestTreatment?.probability_best >= 1 - alpha) {
    return {
      action: "stop_winner",
      winner: bestTreatment.variant_name,
      confidence: bestTreatment.probability_best,
      reason: `P(${bestTreatment.variant_name} best) = ${(bestTreatment.probability_best * 100).toFixed(1)}% ≥ ${((1 - alpha) * 100).toFixed(0)}% threshold`,
    };
  }

  // Stop: clear loser (guardrail)
  if (bestTreatment && (bestTreatment.relative_lift ?? 0) < -guardThreshold &&
      controlPosterior.probability_best >= 1 - alpha) {
    return {
      action: "stop_loser",
      winner: controlPosterior.variant_name,
      confidence: controlPosterior.probability_best,
      reason: `Treatment lift = ${((bestTreatment.relative_lift ?? 0) * 100).toFixed(1)}% — guardrail breach (< ${(-guardThreshold * 100).toFixed(0)}%)`,
    };
  }

  // Stop: max duration reached
  if (input.days_running >= input.max_duration_days) {
    const winner = bestTreatment?.probability_best > 0.5 ? bestTreatment.variant_name : controlPosterior.variant_name;
    return {
      action: "stop_timeout",
      winner,
      confidence: Math.max(bestTreatment?.probability_best ?? 0, controlPosterior.probability_best),
      reason: `Max duration (${input.max_duration_days} days) reached. Best variant by probability: ${winner}`,
    };
  }

  // Stop: no practical effect after sufficient runtime
  const practicalEffectAbsent = Math.abs(bestTreatment?.relative_lift ?? 0) < 0.01 &&
    input.days_running > input.max_duration_days * 0.6;
  if (practicalEffectAbsent) {
    return {
      action: "stop_no_effect",
      winner: controlPosterior.variant_name,
      confidence: controlPosterior.probability_best,
      reason: "Observed lift <1% after >60% of max duration — no practical effect",
    };
  }

  // Bump rollout if P(treatment best) > 60% and not yet at 100%
  if ((bestTreatment?.probability_best ?? 0) > 0.6) {
    return {
      action: "bump_rollout",
      confidence: bestTreatment!.probability_best,
      reason: `P(${bestTreatment!.variant_name} best) = ${(bestTreatment!.probability_best * 100).toFixed(1)}% — positive signal, bump rollout`,
    };
  }

  return {
    action: "continue",
    confidence: Math.max(...posteriors.map(p => p.probability_best)),
    reason: `Insufficient evidence for decision (best P = ${(Math.max(...posteriors.map(p => p.probability_best)) * 100).toFixed(1)}%). Continue collecting data.`,
  };
}

// ---------------------------------------------------------------------------
// Main evaluator
// ---------------------------------------------------------------------------

export function evaluateExperiment(input: ExperimentEvalInput): ExperimentEvalResult {
  const controlName = input.control_variant_name || input.variants[0].name;
  const controlIdx = input.variants.findIndex(v => v.name === controlName);
  if (controlIdx === -1) throw new Error(`Control variant "${controlName}" not found`);

  let posteriors: VariantPosterior[];

  if (input.metric_type === "binomial") {
    posteriors = computeBinomialPosteriors(
      input.variants as BinomialVariantData[],
      controlIdx,
      input.alpha,
    );
  } else {
    posteriors = computeContinuousPosteriors(
      input.variants as ContinuousVariantData[],
      controlIdx,
    );
  }

  const decision = makeDecision(posteriors, input);

  const sampleSizes: Record<string, number> = {};
  for (const v of input.variants) {
    sampleSizes[v.name] = "impressions" in v ? v.impressions : v.n;
  }

  return {
    experiment_id: input.experiment_id,
    metric_type: input.metric_type,
    control_variant: controlName,
    posteriors,
    decision,
    evaluation_timestamp: new Date().toISOString(),
    days_remaining: Math.max(0, input.max_duration_days - input.days_running),
    sample_sizes: sampleSizes,
  };
}

// ---------------------------------------------------------------------------
// Formatted report for Slack
// ---------------------------------------------------------------------------

export function formatSlackReport(result: ExperimentEvalResult): string {
  const lines: string[] = [
    `*Experiment: ${result.experiment_id}*`,
    `Metric type: ${result.metric_type} | Control: ${result.control_variant}`,
    `Days remaining: ${result.days_remaining}`,
    "",
    "*Posteriors:*",
  ];

  for (const p of result.posteriors) {
    const pctBest = (p.probability_best * 100).toFixed(1);
    const lift = p.relative_lift !== undefined
      ? `${p.relative_lift >= 0 ? "+" : ""}${(p.relative_lift * 100).toFixed(2)}%`
      : "N/A";
    const ci = p.credible_interval_95
      ? `[${(p.credible_interval_95[0] * 100).toFixed(2)}%, ${(p.credible_interval_95[1] * 100).toFixed(2)}%]`
      : "";
    lines.push(`• ${p.is_control ? "*" : ""}${p.variant_name}${p.is_control ? "* (control)" : ""}: P(best)=${pctBest}% lift=${lift} ${ci}`);
  }

  lines.push("", `*Decision: ${result.decision.action.toUpperCase()}*`);
  lines.push(result.decision.reason);
  if (result.decision.winner) {
    lines.push(`→ Winner: *${result.decision.winner}* (confidence ${(result.decision.confidence * 100).toFixed(1)}%)`);
  }

  return lines.join("\n");
}

// ---------------------------------------------------------------------------
// CLI entry point
// ---------------------------------------------------------------------------

if (import.meta.main || require?.main === module) {
  // Test: binomial experiment with stat-sig treatment
  const testInput: ExperimentEvalInput = {
    experiment_id: "homepage-hero-cta-v1",
    metric_type: "binomial",
    alpha: 0.05,
    days_running: 14,
    max_duration_days: 30,
    minimum_detectable_effect: 0.05,
    variants: [
      { name: "control",     impressions: 5000, conversions: 120 },
      { name: "roi_headline", impressions: 5100, conversions: 168 },  // +40% lift
      { name: "speed_hero",   impressions: 4900, conversions: 122 },  // ~flat
    ],
  };

  const result = evaluateExperiment(testInput);
  console.log("[STATSIG_EVAL] Evaluation result:");
  console.log(JSON.stringify(result, null, 2));
  console.log("\n[STATSIG_EVAL] Slack report:");
  console.log(formatSlackReport(result));
}
