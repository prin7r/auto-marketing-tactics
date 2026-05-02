/**
 * Tests for unified rollup dedup logic.
 * Exercises the merge algorithm without any DB or Redis connections.
 */

import { describe, it, expect, vi } from "vitest";
import * as crypto from "crypto";

// ── Bootstrap env ──────────────────────────────────────────────────────────────
process.env.GA4_PROPERTY_ID = "properties/123456789";
process.env.GA4_SERVICE_ACCOUNT_JSON = "/nonexistent/sa.json";
process.env.YANDEX_COUNTER_ID = "99887766";
process.env.YANDEX_OAUTH_TOKEN = "y0_test";
process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test";
process.env.REDIS_URL = "redis://localhost:6379";
process.env.PII_HASH_SALT = "test_salt_for_unified_rollup_unit_tests_long_enough";

// ── Inline the merge logic for unit testing ────────────────────────────────────
// We extract the pure merge function logic so we can test it without BullMQ/pg.

interface GA4Row {
  date: string;
  source: string;
  medium: string;
  campaignName: string;
  sessions: number;
  activeUsers: number;
  conversions: number;
  bounceRate: number;
  averageSessionDuration: number;
}

interface MetricaRow {
  session_date: string;
  client_id_hash: string;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  traffic_source: string;
  device_category: string;
  region_id: number;
  sessions: number;
}

interface UnifiedRow {
  session_date: string;
  client_id_hash: string;
  source: string;
  medium: string;
  campaign_name: string;
  sessions_ga4: number;
  sessions_metrica: number;
  sessions_unified: number;
  active_users: number;
  conversions: number;
  market: "ru" | "global" | "both";
  data_sources: string;
}

const TEST_SALT = "test_salt_for_unified_rollup_unit_tests_long_enough";

function hashId(raw: string): string {
  return crypto.createHmac("sha256", TEST_SALT).update(raw).digest("hex");
}

function mergeData(
  ga4Rows: GA4Row[],
  metricaRows: MetricaRow[],
  date: string
): UnifiedRow[] {
  const result: UnifiedRow[] = [];

  const metricaIndex = new Map<string, MetricaRow[]>();
  for (const m of metricaRows) {
    const key = `${m.utm_source}::${m.utm_medium}::${m.utm_campaign}`;
    if (!metricaIndex.has(key)) metricaIndex.set(key, []);
    metricaIndex.get(key)!.push(m);
  }

  const matchedKeys = new Set<string>();

  for (const ga4 of ga4Rows) {
    const joinKey = `${ga4.source}::${ga4.medium}::${ga4.campaignName}`;
    const metricaMatches = metricaIndex.get(joinKey) ?? [];
    const totalMetricaSessions = metricaMatches.reduce(
      (s, m) => s + m.sessions,
      0
    );
    const hasBoth = metricaMatches.length > 0;
    const clientIdHash = hashId(
      `ga4:${date}:${ga4.source}:${ga4.medium}:${ga4.campaignName}`
    );

    result.push({
      session_date: date,
      client_id_hash: clientIdHash,
      source: ga4.source,
      medium: ga4.medium,
      campaign_name: ga4.campaignName,
      sessions_ga4: ga4.sessions,
      sessions_metrica: totalMetricaSessions,
      sessions_unified: Math.max(ga4.sessions, totalMetricaSessions),
      active_users: ga4.activeUsers,
      conversions: ga4.conversions,
      market: hasBoth ? "both" : "global",
      data_sources: hasBoth ? "ga4,metrica" : "ga4",
    });

    matchedKeys.add(joinKey);
  }

  // Metrica-only rows
  for (const [key, rows] of metricaIndex.entries()) {
    if (matchedKeys.has(key)) continue;
    for (const m of rows) {
      result.push({
        session_date: date,
        client_id_hash: m.client_id_hash,
        source: m.utm_source || m.traffic_source || "(direct)",
        medium: m.utm_medium || "(none)",
        campaign_name: m.utm_campaign || "(not set)",
        sessions_ga4: 0,
        sessions_metrica: m.sessions,
        sessions_unified: m.sessions,
        active_users: 0,
        conversions: 0,
        market: "ru",
        data_sources: "metrica",
      });
    }
  }

  return result;
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("Unified Rollup — merge logic", () => {
  const DATE = "2026-04-17";

  describe("GA4-only data (no Metrica match)", () => {
    it("produces global rows when no metrica data is present", () => {
      const ga4: GA4Row[] = [
        {
          date: DATE,
          source: "google",
          medium: "cpc",
          campaignName: "brand",
          sessions: 100,
          activeUsers: 90,
          conversions: 10,
          bounceRate: 0.4,
          averageSessionDuration: 120,
        },
      ];

      const result = mergeData(ga4, [], DATE);

      expect(result).toHaveLength(1);
      expect(result[0].market).toBe("global");
      expect(result[0].data_sources).toBe("ga4");
      expect(result[0].sessions_ga4).toBe(100);
      expect(result[0].sessions_metrica).toBe(0);
      expect(result[0].sessions_unified).toBe(100);
      expect(result[0].conversions).toBe(10);
    });
  });

  describe("Metrica-only data (no GA4 match)", () => {
    it("produces ru rows when no GA4 data is present", () => {
      const metrica: MetricaRow[] = [
        {
          session_date: DATE,
          client_id_hash: hashId("user_ru_1"),
          utm_source: "ya_direct",
          utm_medium: "cpc",
          utm_campaign: "ru_brand",
          traffic_source: "advert",
          device_category: "mobile",
          region_id: 1,
          sessions: 55,
        },
      ];

      const result = mergeData([], metrica, DATE);

      expect(result).toHaveLength(1);
      expect(result[0].market).toBe("ru");
      expect(result[0].data_sources).toBe("metrica");
      expect(result[0].sessions_ga4).toBe(0);
      expect(result[0].sessions_metrica).toBe(55);
      expect(result[0].sessions_unified).toBe(55);
    });
  });

  describe("Both sources have matching data", () => {
    it("merges on source::medium::campaign and marks as both", () => {
      const ga4: GA4Row[] = [
        {
          date: DATE,
          source: "yandex",
          medium: "cpc",
          campaignName: "spring_sale",
          sessions: 200,
          activeUsers: 180,
          conversions: 20,
          bounceRate: 0.35,
          averageSessionDuration: 90,
        },
      ];

      const metrica: MetricaRow[] = [
        {
          session_date: DATE,
          client_id_hash: hashId("user_1"),
          utm_source: "yandex",
          utm_medium: "cpc",
          utm_campaign: "spring_sale",
          traffic_source: "advert",
          device_category: "desktop",
          region_id: 213,
          sessions: 220,
        },
      ];

      const result = mergeData(ga4, metrica, DATE);

      expect(result).toHaveLength(1);
      expect(result[0].market).toBe("both");
      expect(result[0].data_sources).toBe("ga4,metrica");
      expect(result[0].sessions_ga4).toBe(200);
      expect(result[0].sessions_metrica).toBe(220);
      // Takes max of the two as unified count
      expect(result[0].sessions_unified).toBe(220);
    });

    it("prefers higher session count for sessions_unified", () => {
      const ga4: GA4Row[] = [
        {
          date: DATE,
          source: "google",
          medium: "organic",
          campaignName: "(not set)",
          sessions: 500,
          activeUsers: 460,
          conversions: 5,
          bounceRate: 0.6,
          averageSessionDuration: 45,
        },
      ];

      const metrica: MetricaRow[] = [
        {
          session_date: DATE,
          client_id_hash: hashId("user_2"),
          utm_source: "google",
          utm_medium: "organic",
          utm_campaign: "(not set)",
          traffic_source: "search",
          device_category: "desktop",
          region_id: 2,
          sessions: 400, // lower than GA4
        },
      ];

      const result = mergeData(ga4, metrica, DATE);

      expect(result[0].sessions_unified).toBe(500); // max(500, 400)
    });
  });

  describe("Dedup: idempotent merge for same data", () => {
    it("produces same results when called twice with same input", () => {
      const ga4: GA4Row[] = [
        {
          date: DATE,
          source: "facebook",
          medium: "paid_social",
          campaignName: "retargeting",
          sessions: 75,
          activeUsers: 70,
          conversions: 3,
          bounceRate: 0.5,
          averageSessionDuration: 60,
        },
      ];

      const result1 = mergeData(ga4, [], DATE);
      const result2 = mergeData(ga4, [], DATE);

      expect(result1).toEqual(result2);
      // client_id_hash is deterministic
      expect(result1[0].client_id_hash).toBe(result2[0].client_id_hash);
    });

    it("same join key produces a single merged row (no duplicates)", () => {
      // Multiple metrica rows with same utm key should aggregate
      const ga4: GA4Row[] = [
        {
          date: DATE,
          source: "email",
          medium: "newsletter",
          campaignName: "april_digest",
          sessions: 150,
          activeUsers: 130,
          conversions: 15,
          bounceRate: 0.2,
          averageSessionDuration: 200,
        },
      ];

      const metrica: MetricaRow[] = [
        {
          session_date: DATE,
          client_id_hash: hashId("user_a"),
          utm_source: "email",
          utm_medium: "newsletter",
          utm_campaign: "april_digest",
          traffic_source: "email",
          device_category: "desktop",
          region_id: 1,
          sessions: 80,
        },
        {
          session_date: DATE,
          client_id_hash: hashId("user_b"),
          utm_source: "email",
          utm_medium: "newsletter",
          utm_campaign: "april_digest",
          traffic_source: "email",
          device_category: "mobile",
          region_id: 1,
          sessions: 70,
        },
      ];

      const result = mergeData(ga4, metrica, DATE);

      // Should produce exactly 1 unified row (both metrica rows aggregated)
      expect(result).toHaveLength(1);
      expect(result[0].sessions_metrica).toBe(150); // 80 + 70
      expect(result[0].sessions_unified).toBe(150); // max(150, 150)
    });
  });

  describe("Mixed: some matched, some unmatched", () => {
    it("handles mixed matching correctly", () => {
      const ga4: GA4Row[] = [
        {
          date: DATE,
          source: "google",
          medium: "cpc",
          campaignName: "global",
          sessions: 300,
          activeUsers: 280,
          conversions: 30,
          bounceRate: 0.3,
          averageSessionDuration: 100,
        },
      ];

      const metrica: MetricaRow[] = [
        // Matches GA4
        {
          session_date: DATE,
          client_id_hash: hashId("ru_user"),
          utm_source: "google",
          utm_medium: "cpc",
          utm_campaign: "global",
          traffic_source: "search",
          device_category: "desktop",
          region_id: 1,
          sessions: 50,
        },
        // Does NOT match GA4 — RU-only traffic from Yandex
        {
          session_date: DATE,
          client_id_hash: hashId("ru_user_2"),
          utm_source: "ya_direct",
          utm_medium: "cpc",
          utm_campaign: "ru_only",
          traffic_source: "advert",
          device_category: "mobile",
          region_id: 213,
          sessions: 120,
        },
      ];

      const result = mergeData(ga4, metrica, DATE);

      expect(result).toHaveLength(2);

      const bothRow = result.find((r) => r.market === "both");
      const ruRow = result.find((r) => r.market === "ru");

      expect(bothRow).toBeDefined();
      expect(bothRow!.source).toBe("google");
      expect(bothRow!.sessions_ga4).toBe(300);

      expect(ruRow).toBeDefined();
      expect(ruRow!.source).toBe("ya_direct");
      expect(ruRow!.sessions_metrica).toBe(120);
      expect(ruRow!.sessions_ga4).toBe(0);
    });
  });
});
