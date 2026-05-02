/**
 * Telegram Ads Budget Monitor + Tgstat Channel Selector
 *
 * Features:
 * 1. Monitors Telegram Ads account balance — alerts when below threshold
 * 2. Tgstat API channel discovery: rank channels by ER/CPP for placements
 * 3. Budget pacing across Telegram campaigns
 *
 * Note: Telegram Ads Manager API (promote.telegram.org) has limited coverage.
 * Balance checks and some campaign ops use the Playwright container for UI automation.
 *
 * Tgstat API: https://api.tgstat.ru
 * Telemetr API: https://telemetr.io/api/v1/ (TODO: verify domain)
 */

// ── Types ─────────────────────────────────────────────────────────────────────

export interface TelegramAdsConfig {
  tgAdsToken?: string; // Telegram Ads API token (if available)
  tgstatToken: string;
  telemetrToken?: string;
  minBalanceEur?: number; // alert threshold (default: 100 EUR)
  slackWebhookUrl?: string;
  telegramBotToken?: string;
  telegramChatId?: string;
}

export interface TelegramChannel {
  username: string;
  title: string;
  subscriberCount: number;
  avgViewsPerPost: number;
  engagementRate: number;
  /** Cost per post (native placement price if available) */
  costPerPost?: number;
  /** Cost per 1000 views (calculated) */
  cpm?: number;
  /** Cost per subscriber from Telegram Ads spend */
  costPerSubscriber?: number;
  topics: string[];
  language: string;
  isVerified: boolean;
}

export interface ChannelSelectionCriteria {
  /** Minimum subscribers */
  minSubscribers?: number;
  /** Minimum engagement rate % */
  minErPercent?: number;
  /** Maximum CPM in EUR */
  maxCpmEur?: number;
  /** Topic keywords to filter */
  topics?: string[];
  /** Language filter */
  language?: string;
  /** Minimum average views per post */
  minAvgViews?: number;
}

export interface BudgetStatus {
  balanceEur: number;
  isLow: boolean;
  threshold: number;
  lastChecked: string;
}

export interface ChannelRanking {
  rank: number;
  channel: TelegramChannel;
  score: number;
  recommendation: string;
}

// ── Tgstat Client ─────────────────────────────────────────────────────────────

class TgstatClient {
  private baseUrl = "https://api.tgstat.ru";

  constructor(private token: string) {}

  async searchChannels(params: {
    q?: string;
    category?: string;
    country?: string;
    language?: string;
    minSubscribers?: number;
    minAvgViews?: number;
    limit?: number;
    offset?: number;
  }): Promise<TelegramChannel[]> {
    const url = new URL(`${this.baseUrl}/channels/search`);
    url.searchParams.set("token", this.token);

    if (params.q) url.searchParams.set("q", params.q);
    if (params.category) url.searchParams.set("category", params.category);
    if (params.country) url.searchParams.set("country", params.country);
    if (params.language) url.searchParams.set("language", params.language);
    if (params.minSubscribers) url.searchParams.set("limit_subscribers_from", params.minSubscribers.toString());
    if (params.minAvgViews) url.searchParams.set("limit_avg_post_reach_from", params.minAvgViews.toString());
    url.searchParams.set("limit", (params.limit ?? 20).toString());
    url.searchParams.set("offset", (params.offset ?? 0).toString());

    const response = await fetch(url.toString());
    const data = await response.json() as Record<string, unknown>;

    if (!response.ok || data.status === "error") {
      throw new Error(`[TG_ADS_DEBUG] Tgstat API error: ${JSON.stringify(data.error || data)}`);
    }

    const items = (data.response as Record<string, unknown>)?.items as Array<Record<string, unknown>>;
    if (!items) return [];

    return items.map((item) => this.parseChannelItem(item));
  }

  async getChannelStats(username: string): Promise<Record<string, unknown>> {
    const url = new URL(`${this.baseUrl}/channels/stat`);
    url.searchParams.set("token", this.token);
    url.searchParams.set("channelId", username);

    const response = await fetch(url.toString());
    const data = await response.json() as Record<string, unknown>;

    if (!response.ok || data.status === "error") {
      throw new Error(`[TG_ADS_DEBUG] Tgstat getChannelStats error: ${JSON.stringify(data.error || data)}`);
    }

    return (data.response as Record<string, unknown>) ?? {};
  }

  private parseChannelItem(item: Record<string, unknown>): TelegramChannel {
    const subscribers = (item.members_count as number) ?? 0;
    const avgViews = (item.avg_post_reach as number) ?? 0;
    const er = avgViews > 0 && subscribers > 0 ? (avgViews / subscribers) * 100 : 0;

    return {
      username: (item.username as string) ?? "",
      title: (item.title as string) ?? "",
      subscriberCount: subscribers,
      avgViewsPerPost: avgViews,
      engagementRate: parseFloat(er.toFixed(2)),
      topics: (item.categories as string[]) ?? [],
      language: (item.language as string) ?? "ru",
      isVerified: (item.verified as boolean) ?? false,
    };
  }
}

// ── Main Monitor ──────────────────────────────────────────────────────────────

export class TelegramAdsBudgetMonitor {
  private tgstat: TgstatClient;
  private config: TelegramAdsConfig;

  constructor(config: TelegramAdsConfig) {
    this.config = config;
    this.tgstat = new TgstatClient(config.tgstatToken);
  }

  /**
   * Check Telegram Ads account balance via API
   * Note: Full Telegram Ads API is limited. This method uses the token-based stats endpoint.
   * For balance top-up alerts, the Playwright container is more reliable for UI-based checks.
   */
  async checkBalance(): Promise<BudgetStatus> {
    const threshold = this.config.minBalanceEur ?? 100;

    // TODO: verify Telegram Ads promote.telegram.org API balance endpoint
    // Current known endpoints are limited in scope
    if (!this.config.tgAdsToken) {
      console.warn("[TG_ADS_DEBUG] Telegram Ads token not configured — balance check via Playwright recommended");
      return {
        balanceEur: -1,
        isLow: false,
        threshold,
        lastChecked: new Date().toISOString(),
      };
    }

    const url = new URL("https://promote.telegram.org/api/account/info");
    url.searchParams.set("token", this.config.tgAdsToken);

    const response = await fetch(url.toString(), {
      headers: { "Authorization": `Bearer ${this.config.tgAdsToken}` },
    });

    if (!response.ok) {
      console.error(`[TG_ADS_DEBUG] Telegram Ads API error: ${response.status} ${response.statusText}`);
      return { balanceEur: -1, isLow: false, threshold, lastChecked: new Date().toISOString() };
    }

    const data = await response.json() as Record<string, unknown>;
    const balanceEur = ((data.balance as number) ?? 0) / 100; // API returns cents

    const status: BudgetStatus = {
      balanceEur,
      isLow: balanceEur < threshold,
      threshold,
      lastChecked: new Date().toISOString(),
    };

    if (status.isLow) {
      await this.sendAlert(
        `:rotating_light: *[TG_ADS_DEBUG] Telegram Ads balance low!*\n\nBalance: €${balanceEur.toFixed(2)}\nThreshold: €${threshold}\n\nAction required: Top up at https://promote.telegram.org`,
      );
    }

    return status;
  }

  /**
   * Discover and rank Telegram channels for placements
   * Scores by engagement rate, reach, and estimated CPM
   */
  async selectChannels(
    criteria: ChannelSelectionCriteria,
    searchQuery: string,
  ): Promise<ChannelRanking[]> {
    console.log(`[TG_ADS_DEBUG] Searching Tgstat channels: query="${searchQuery}", criteria=${JSON.stringify(criteria)}`);

    const channels = await this.tgstat.searchChannels({
      q: searchQuery,
      language: criteria.language ?? "ru",
      minSubscribers: criteria.minSubscribers ?? 1000,
      minAvgViews: criteria.minAvgViews ?? 500,
      limit: 50,
    });

    // Filter by criteria
    const filtered = channels.filter((ch) => {
      if (criteria.minErPercent && ch.engagementRate < criteria.minErPercent) return false;
      if (criteria.minSubscribers && ch.subscriberCount < criteria.minSubscribers) return false;
      if (criteria.minAvgViews && ch.avgViewsPerPost < criteria.minAvgViews) return false;
      return true;
    });

    // Score channels
    const scored = filtered.map((channel) => {
      const score = this.scoreChannel(channel, criteria);
      return {
        rank: 0, // will be set after sort
        channel,
        score,
        recommendation: this.generateRecommendation(channel, score),
      };
    });

    // Sort by score descending
    scored.sort((a, b) => b.score - a.score);

    // Assign ranks
    return scored.map((item, index) => ({ ...item, rank: index + 1 }));
  }

  /**
   * Score channel 0-100 based on quality signals
   */
  private scoreChannel(channel: TelegramChannel, criteria: ChannelSelectionCriteria): number {
    let score = 0;

    // Engagement rate (0-40 points) — most important signal
    const erScore = Math.min(channel.engagementRate * 4, 40);
    score += erScore;

    // Reach quality (0-30 points) — avg views / subscriber ratio
    const reachRatio = channel.subscriberCount > 0
      ? channel.avgViewsPerPost / channel.subscriberCount
      : 0;
    score += Math.min(reachRatio * 100, 30);

    // Subscriber count (0-20 points) — log scale
    if (channel.subscriberCount > 0) {
      score += Math.min(Math.log10(channel.subscriberCount) * 5, 20);
    }

    // Verification bonus (5 points)
    if (channel.isVerified) score += 5;

    // CPM filter (penalty if exceeds max)
    if (criteria.maxCpmEur && channel.cpm && channel.cpm > criteria.maxCpmEur) {
      score *= 0.5;
    }

    return parseFloat(Math.min(score, 100).toFixed(1));
  }

  private generateRecommendation(channel: TelegramChannel, score: number): string {
    if (score >= 70) {
      return `Priority placement — high ER (${channel.engagementRate}%) and ${channel.subscriberCount.toLocaleString()} subscribers`;
    }
    if (score >= 50) {
      return `Consider — moderate engagement, good reach at ${channel.avgViewsPerPost.toLocaleString()} avg views`;
    }
    return `Low priority — ER ${channel.engagementRate}% below benchmark`;
  }

  /**
   * Get daily stats for active Telegram campaigns
   */
  async getDailyCampaignStats(): Promise<Record<string, unknown>[]> {
    if (!this.config.tgAdsToken) {
      console.warn("[TG_ADS_DEBUG] Telegram Ads token not configured — cannot fetch campaign stats");
      return [];
    }

    // TODO: verify promote.telegram.org campaigns endpoint
    const url = new URL("https://promote.telegram.org/api/campaigns");
    url.searchParams.set("token", this.config.tgAdsToken);

    const response = await fetch(url.toString(), {
      headers: { "Authorization": `Bearer ${this.config.tgAdsToken}` },
    });

    if (!response.ok) {
      console.error(`[TG_ADS_DEBUG] Campaign stats fetch failed: ${response.status}`);
      return [];
    }

    const data = await response.json() as Record<string, unknown>;
    return (data.campaigns as Record<string, unknown>[]) ?? [];
  }

  /**
   * Generate a channel placement shortlist report
   */
  async generatePlacementReport(
    topic: string,
    budget: number,
    criteria: ChannelSelectionCriteria,
  ): Promise<string> {
    const rankings = await this.selectChannels(criteria, topic);
    const top10 = rankings.slice(0, 10);

    const lines = [
      `*Telegram Channel Placement Report — ${topic}*`,
      `Budget: €${budget} | Criteria: ER>${criteria.minErPercent}%, ${criteria.minSubscribers?.toLocaleString()}+ subs`,
      `Generated: ${new Date().toISOString()}`,
      "",
      ...top10.map((r) =>
        `${r.rank}. @${r.channel.username} — ${r.channel.subscriberCount.toLocaleString()} subs, ER ${r.channel.engagementRate}%, ${r.channel.avgViewsPerPost.toLocaleString()} avg views (score: ${r.score})`
      ),
    ];

    const report = lines.join("\n");

    if (this.config.slackWebhookUrl) {
      await this.sendAlert(report);
    }

    return report;
  }

  private async sendAlert(message: string): Promise<void> {
    const tasks: Promise<void>[] = [];

    if (this.config.slackWebhookUrl) {
      tasks.push(
        fetch(this.config.slackWebhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: message }),
        }).then(() => undefined),
      );
    }

    if (this.config.telegramBotToken && this.config.telegramChatId) {
      tasks.push(
        fetch(`https://api.telegram.org/bot${this.config.telegramBotToken}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: this.config.telegramChatId,
            text: message,
            parse_mode: "Markdown",
          }),
        }).then(() => undefined),
      );
    }

    await Promise.allSettled(tasks);
  }
}

// ── CLI entry point ───────────────────────────────────────────────────────────

if (import.meta.main) {
  const monitor = new TelegramAdsBudgetMonitor({
    tgAdsToken: Deno.env.get("TELEGRAM_ADS_TOKEN"),
    tgstatToken: Deno.env.get("TGSTAT_TOKEN") ?? "",
    telemetrToken: Deno.env.get("TELEMETR_TOKEN"),
    minBalanceEur: Number(Deno.env.get("TELEGRAM_ADS_MIN_BALANCE_EUR") ?? "100"),
    slackWebhookUrl: Deno.env.get("SLACK_WEBHOOK_URL"),
    telegramBotToken: Deno.env.get("TELEGRAM_BOT_TOKEN"),
    telegramChatId: Deno.env.get("TELEGRAM_CHAT_ID"),
  });

  // Check balance
  const balance = await monitor.checkBalance();
  console.log("[TG_ADS_DEBUG] Balance status:", JSON.stringify(balance, null, 2));

  // Find channels for D2C e-commerce topic
  const report = await monitor.generatePlacementReport(
    "интернет-магазин",
    500,
    {
      minSubscribers: 5000,
      minErPercent: 5,
      minAvgViews: 1000,
      language: "ru",
    },
  );

  console.log("[TG_ADS_DEBUG] Channel report:\n", report);
}
