/**
 * ai-scripts/anomaly-detector.ts
 * EWMA (Exponentially Weighted Moving Average) anomaly detection helper.
 * Called from workflow-3-alerting.json Code node.
 *
 * Can also be run standalone:
 *   deno run --allow-env anomaly-detector.ts
 *   npx ts-node anomaly-detector.ts
 *
 * Algorithm:
 *  1. Build EWMA baseline from N-day historical data per metric/market/platform
 *  2. Compute current window value (last 1h, 3h, or 24h)
 *  3. Compare current vs baseline with configurable % threshold
 *  4. Return AnomalyResult[] sorted by severity (critical first)
 */

import type {
  AnomalyResult,
  AnomalySeverity,
  AnomalyType,
  Market,
} from "./event-schema.ts";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface MetricDataPoint {
  timestamp: Date;
  value: number;
  market: Market;
  platform: string;
  metric: string;
}

export interface EWMAState {
  ewma: number;
  variance: number;
  last_updated: Date;
}

export interface AnomalyDetectorConfig {
  /** EWMA smoothing factor α (0.0–1.0). Lower = smoother. Default: 0.3 */
  alpha: number;
  /** Minimum % deviation to trigger warning. Default: 20 */
  warning_threshold_pct: number;
  /** Minimum % deviation to trigger critical. Default: 50 */
  critical_threshold_pct: number;
  /** Minimum absolute value before checking (avoids noise on low traffic). Default: 50 */
  min_count: number;
  /** Lookback window in days for baseline. Default: 14 */
  baseline_days: number;
}

export const DEFAULT_CONFIG: AnomalyDetectorConfig = {
  alpha: parseFloat(process.env.EWMA_ALPHA ?? "0.3"),
  warning_threshold_pct: parseFloat(
    process.env.ANOMALY_THRESHOLD_PCT ?? "20"
  ),
  critical_threshold_pct: 50,
  min_count: parseFloat(process.env.ANOMALY_MIN_COUNT ?? "50"),
  baseline_days: 14,
};

// ---------------------------------------------------------------------------
// Core EWMA functions
// ---------------------------------------------------------------------------

/**
 * Update EWMA state with a new observation.
 * Uses Welford-style incremental variance for anomaly width estimation.
 */
export function updateEWMA(
  state: EWMAState | null,
  value: number,
  alpha: number
): EWMAState {
  if (state === null) {
    return {
      ewma: value,
      variance: 0,
      last_updated: new Date(),
    };
  }
  const delta = value - state.ewma;
  const newEwma = alpha * value + (1 - alpha) * state.ewma;
  // EWMA variance (Welford incr): var_t = (1-α) * (var_{t-1} + α * delta²)
  const newVariance = (1 - alpha) * (state.variance + alpha * delta * delta);
  return {
    ewma: newEwma,
    variance: newVariance,
    last_updated: new Date(),
  };
}

/**
 * Build EWMA baselines from a historical time series.
 * Returns a map keyed by `${market}:${platform}:${metric}`.
 */
export function buildEWMABaselines(
  dataPoints: MetricDataPoint[],
  config: AnomalyDetectorConfig
): Map<string, EWMAState> {
  const states = new Map<string, EWMAState>();

  // Sort by timestamp ascending
  const sorted = [...dataPoints].sort(
    (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
  );

  for (const dp of sorted) {
    const key = `${dp.market}:${dp.platform}:${dp.metric}`;
    const current = states.get(key) ?? null;
    states.set(key, updateEWMA(current, dp.value, config.alpha));
  }

  return states;
}

// ---------------------------------------------------------------------------
// Anomaly detection
// ---------------------------------------------------------------------------

export interface CurrentWindowMetric {
  market: Market;
  platform: string;
  metric: string;
  current_value: number;
  window_hours: number;
}

/**
 * Compare current window values against EWMA baselines.
 * Baseline is scaled from daily to the current window (hourly by default).
 */
export function detectAnomalies(
  currentMetrics: CurrentWindowMetric[],
  baselines: Map<string, EWMAState>,
  config: AnomalyDetectorConfig = DEFAULT_CONFIG
): AnomalyResult[] {
  const results: AnomalyResult[] = [];

  for (const metric of currentMetrics) {
    const key = `${metric.market}:${metric.platform}:${metric.metric}`;
    const baseline = baselines.get(key);

    if (!baseline) continue;

    // Scale daily EWMA to the current window
    const scaledBaseline = (baseline.ewma / 24) * metric.window_hours;

    // Skip if baseline or current value is below minimum count
    if (scaledBaseline < config.min_count && metric.current_value < config.min_count) {
      continue;
    }

    if (scaledBaseline <= 0) continue;

    const deviationPct =
      ((metric.current_value - scaledBaseline) / scaledBaseline) * 100;

    const absDeviation = Math.abs(deviationPct);

    let severity: AnomalySeverity | null = null;
    let anomalyType: AnomalyType | null = null;

    if (deviationPct < 0) {
      // Drop
      if (absDeviation >= config.critical_threshold_pct) {
        severity = "critical";
        anomalyType = metric.metric === "revenue" ? "revenue_anomaly" : "event_drop";
      } else if (absDeviation >= config.warning_threshold_pct) {
        severity = "warning";
        anomalyType = metric.metric === "conversions" ? "conversion_drop" : "event_drop";
      }
    } else {
      // Spike — only info unless 3x baseline
      if (absDeviation >= 200) {
        severity = "warning";
        anomalyType = "event_spike";
      } else if (absDeviation >= 100) {
        severity = "info";
        anomalyType = "event_spike";
      }
    }

    if (severity !== null && anomalyType !== null) {
      results.push({
        type: anomalyType,
        market: metric.market,
        platform: metric.platform,
        metric: metric.metric,
        current_value: metric.current_value,
        baseline_value: Math.round(scaledBaseline),
        deviation_pct: Math.round(deviationPct),
        severity,
        detected_at: new Date().toISOString(),
      });
    }
  }

  // Sort: critical first, then warning, then info
  const severityOrder: Record<AnomalySeverity, number> = {
    critical: 0,
    warning: 1,
    info: 2,
  };

  return results.sort(
    (a, b) => severityOrder[a.severity] - severityOrder[b.severity]
  );
}

// ---------------------------------------------------------------------------
// Convenience: process ClickHouse query results directly
// ---------------------------------------------------------------------------

export interface CHBaselineRow {
  market: string;
  platform: string;
  day: string;
  daily_events: string | number;
  daily_conversions: string | number;
  daily_revenue: string | number;
}

export interface CHCurrentRow {
  market: string;
  platform: string;
  current_1h: string | number;
  current_24h: string | number;
}

/**
 * Full pipeline: ClickHouse rows → anomalies.
 * This is the function called by workflow-3 Code node.
 */
export function processClickHouseAnomalies(
  baselineRows: CHBaselineRow[],
  currentRows: CHCurrentRow[],
  config: AnomalyDetectorConfig = DEFAULT_CONFIG
): AnomalyResult[] {
  // Build historical data points
  const dataPoints: MetricDataPoint[] = [];

  for (const row of baselineRows) {
    const day = new Date(row.day);
    const market = row.market as Market;

    dataPoints.push(
      {
        timestamp: day,
        value: parseFloat(String(row.daily_events)),
        market,
        platform: row.platform,
        metric: "events",
      },
      {
        timestamp: day,
        value: parseFloat(String(row.daily_conversions)),
        market,
        platform: row.platform,
        metric: "conversions",
      },
      {
        timestamp: day,
        value: parseFloat(String(row.daily_revenue)),
        market,
        platform: row.platform,
        metric: "revenue",
      }
    );
  }

  const baselines = buildEWMABaselines(dataPoints, config);

  // Build current window metrics
  const currentMetrics: CurrentWindowMetric[] = [];

  for (const row of currentRows) {
    const market = row.market as Market;

    currentMetrics.push(
      {
        market,
        platform: row.platform,
        metric: "events",
        current_value: parseFloat(String(row.current_1h)),
        window_hours: 1,
      },
      {
        market,
        platform: row.platform,
        metric: "events",
        current_value: parseFloat(String(row.current_24h)),
        window_hours: 24,
      }
    );
  }

  return detectAnomalies(currentMetrics, baselines, config);
}

// ---------------------------------------------------------------------------
// Standalone test (run directly)
// ---------------------------------------------------------------------------

if (import.meta.main) {
  console.log("[ANOMALY_DETECTOR] Running self-test...");

  const mockBaseline: CHBaselineRow[] = Array.from({ length: 14 }, (_, i) => ({
    market: "ru",
    platform: "yandex_metrica",
    day: new Date(Date.now() - i * 86400000).toISOString().split("T")[0],
    daily_events: 1000 + Math.random() * 200,
    daily_conversions: 50 + Math.random() * 10,
    daily_revenue: 25000 + Math.random() * 5000,
  }));

  // Simulate a 60% drop
  const mockCurrent: CHCurrentRow[] = [
    {
      market: "ru",
      platform: "yandex_metrica",
      current_1h: 15, // Way below ~41 hourly baseline
      current_24h: 400,
    },
    {
      market: "global",
      platform: "ga4",
      current_1h: 45,
      current_24h: 950,
    },
  ];

  const anomalies = processClickHouseAnomalies(
    mockBaseline,
    mockCurrent,
    DEFAULT_CONFIG
  );

  console.log(`[ANOMALY_DETECTOR] Found ${anomalies.length} anomaly(s):`);
  for (const a of anomalies) {
    console.log(
      `  [${a.severity.toUpperCase()}] ${a.type} — ${a.market}/${a.platform}/${a.metric} | current=${a.current_value} baseline=${a.baseline_value} dev=${a.deviation_pct}%`
    );
  }
}
