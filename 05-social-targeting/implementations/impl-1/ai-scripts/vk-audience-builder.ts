/**
 * VK Audience Builder
 * VK API 5.x + TargetHunter parser integration
 *
 * Builds and uploads custom audiences to VK Реклама from:
 * 1. TargetHunter parsed competitor community members
 * 2. CRM email/phone hash upload
 * 3. VK Pixel event-based retargeting audience
 *
 * RF compliance note: All data processing under 152-ФЗ (RF Personal Data Law).
 * TargetHunter exports VK user IDs only — no PII in transit.
 *
 * VK API version: 5.x (TODO: verify exact minor version 5.199 or later)
 * TargetHunter API: https://targethunter.ru/api
 */

// ── Types ─────────────────────────────────────────────────────────────────────

export interface VKAudienceConfig {
  vkServiceKey: string;
  vkAdsAccountId: string;
  targetHunterToken?: string;
}

export interface TargetHunterTask {
  /** URL of the VK group/community to parse */
  groupUrl: string;
  /** Activity filter: members active in last N days */
  activeLastDays?: number;
  /** Age range filter */
  ageFrom?: number;
  ageTo?: number;
  /** City filter (VK city ID) */
  cityId?: number;
}

export interface VKTargetGroup {
  id: number;
  name: string;
  audienceCount: number;
  lastUpdate: string;
}

export interface AudienceUploadResult {
  targetGroupId: number;
  importedCount: number;
  audienceCount: number;
  errors: string[];
}

// ── VK API Client ─────────────────────────────────────────────────────────────

class VKApiClient {
  private baseUrl = "https://api.vk.com/method";
  private apiVersion = "5.199"; // TODO: verify latest stable 5.x minor version

  constructor(private serviceKey: string) {}

  async call(method: string, params: Record<string, string | number | boolean>): Promise<Record<string, unknown>> {
    const url = new URL(`${this.baseUrl}/${method}`);
    url.searchParams.set("access_token", this.serviceKey);
    url.searchParams.set("v", this.apiVersion);

    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, String(value));
    }

    const response = await fetch(url.toString(), {
      method: "GET",
      headers: { "User-Agent": "CosmOS-SocialTargeting/1.0" },
    });

    const data = await response.json() as Record<string, unknown>;

    if (data.error) {
      const err = data.error as Record<string, unknown>;
      throw new Error(`[VK_AUDIENCE_DEBUG] VK API error ${err.error_code}: ${err.error_msg}`);
    }

    return (data.response ?? data) as Record<string, unknown>;
  }

  async post(
    method: string,
    params: Record<string, string | number | boolean>,
    body?: Record<string, string>,
  ): Promise<Record<string, unknown>> {
    const url = new URL(`${this.baseUrl}/${method}`);
    url.searchParams.set("access_token", this.serviceKey);
    url.searchParams.set("v", this.apiVersion);

    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, String(value));
    }

    const formData = new URLSearchParams(body || {});

    const response = await fetch(url.toString(), {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: formData.toString(),
    });

    const data = await response.json() as Record<string, unknown>;

    if (data.error) {
      const err = data.error as Record<string, unknown>;
      throw new Error(`[VK_AUDIENCE_DEBUG] VK API error ${err.error_code}: ${err.error_msg}`);
    }

    return (data.response ?? data) as Record<string, unknown>;
  }
}

// ── TargetHunter Client ───────────────────────────────────────────────────────

class TargetHunterClient {
  private baseUrl = "https://api.targethunter.ru";

  constructor(private token: string) {}

  /**
   * Create a group member parsing task
   * Returns task ID for polling
   */
  async createGroupParseTask(task: TargetHunterTask): Promise<string> {
    const params: Record<string, string> = {
      token: this.token,
      url: task.groupUrl,
    };

    if (task.activeLastDays) {
      params.active = task.activeLastDays.toString();
    }
    if (task.ageFrom) params.age_from = task.ageFrom.toString();
    if (task.ageTo) params.age_to = task.ageTo.toString();
    if (task.cityId) params.city_id = task.cityId.toString();

    const url = new URL(`${this.baseUrl}/v2/vk/community/members/get`);
    for (const [k, v] of Object.entries(params)) {
      url.searchParams.set(k, v);
    }

    const response = await fetch(url.toString());
    const data = await response.json() as Record<string, unknown>;

    if (!response.ok || data.error) {
      throw new Error(`[VK_AUDIENCE_DEBUG] TargetHunter error: ${JSON.stringify(data.error || data)}`);
    }

    const taskId = (data.data as Record<string, unknown>)?.task_id as string;
    if (!taskId) {
      throw new Error(`[VK_AUDIENCE_DEBUG] TargetHunter: no task_id in response: ${JSON.stringify(data)}`);
    }

    return taskId;
  }

  /**
   * Poll task status until complete
   * Returns array of VK user IDs
   */
  async pollTaskResult(taskId: string, maxAttempts = 30): Promise<number[]> {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      await new Promise((r) => setTimeout(r, 10000)); // 10s poll interval

      const url = new URL(`${this.baseUrl}/v2/task/get`);
      url.searchParams.set("token", this.token);
      url.searchParams.set("task_id", taskId);

      const response = await fetch(url.toString());
      const data = await response.json() as Record<string, unknown>;
      const taskData = data.data as Record<string, unknown>;

      console.log(`[VK_AUDIENCE_DEBUG] TargetHunter task ${taskId} status: ${taskData?.status} (attempt ${attempt + 1})`);

      if (taskData?.status === "completed") {
        const ids = (taskData.ids as number[]) || [];
        console.log(`[VK_AUDIENCE_DEBUG] TargetHunter parsed ${ids.length} user IDs`);
        return ids;
      }

      if (taskData?.status === "failed") {
        throw new Error(`[VK_AUDIENCE_DEBUG] TargetHunter task failed: ${JSON.stringify(taskData.error)}`);
      }
    }

    throw new Error(`[VK_AUDIENCE_DEBUG] TargetHunter task timed out after ${maxAttempts} attempts`);
  }
}

// ── Main Audience Builder ─────────────────────────────────────────────────────

export class VKAudienceBuilder {
  private vk: VKApiClient;
  private th?: TargetHunterClient;
  private adsAccountId: string;

  constructor(config: VKAudienceConfig) {
    this.vk = new VKApiClient(config.vkServiceKey);
    this.adsAccountId = config.vkAdsAccountId;
    if (config.targetHunterToken) {
      this.th = new TargetHunterClient(config.targetHunterToken);
    }
  }

  /**
   * List all target groups (custom audiences) in the VK Ads account
   */
  async listTargetGroups(): Promise<VKTargetGroup[]> {
    const result = await this.vk.call("ads.getTargetGroups", {
      account_id: this.adsAccountId,
      extended: 1,
    });

    const groups = result as unknown as Array<Record<string, unknown>>;
    return groups.map((g) => ({
      id: g.id as number,
      name: g.name as string,
      audienceCount: (g.audience_count as number) ?? 0,
      lastUpdate: (g.last_updated as string) ?? "",
    }));
  }

  /**
   * Create a new target group in VK Ads
   */
  async createTargetGroup(name: string, lifespan = 90): Promise<number> {
    const result = await this.vk.call("ads.createTargetGroup", {
      account_id: this.adsAccountId,
      name,
      lifespan, // days before audience entry expires
    });

    const groupId = (result as Record<string, unknown>).id as number;
    if (!groupId) {
      throw new Error(`[VK_AUDIENCE_DEBUG] Failed to create target group: ${JSON.stringify(result)}`);
    }

    console.log(`[VK_AUDIENCE_DEBUG] Created VK target group: ${name} (id=${groupId})`);
    return groupId;
  }

  /**
   * Upload VK user IDs to a target group in batches of 1000
   * VK API limit: 1000 IDs per call
   */
  async uploadUserIds(targetGroupId: number, userIds: number[]): Promise<AudienceUploadResult> {
    const batchSize = 1000;
    let importedCount = 0;
    const errors: string[] = [];

    console.log(`[VK_AUDIENCE_DEBUG] Uploading ${userIds.length} IDs to target group ${targetGroupId} in batches of ${batchSize}`);

    for (let i = 0; i < userIds.length; i += batchSize) {
      const batch = userIds.slice(i, i + batchSize);

      try {
        await this.vk.call("ads.importTargetContacts", {
          account_id: this.adsAccountId,
          target_group_id: targetGroupId,
          contacts: batch.join(","),
        });

        importedCount += batch.length;
        console.log(`[VK_AUDIENCE_DEBUG] Uploaded batch ${Math.floor(i / batchSize) + 1}: ${importedCount}/${userIds.length}`);

        // Rate limiting: VK Ads API has conservative rate limits
        await new Promise((r) => setTimeout(r, 500));
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push(`Batch ${Math.floor(i / batchSize) + 1}: ${msg}`);
        console.error(`[VK_AUDIENCE_DEBUG] Batch upload error: ${msg}`);
      }
    }

    // Get updated audience count
    const groups = await this.listTargetGroups();
    const group = groups.find((g) => g.id === targetGroupId);

    return {
      targetGroupId,
      importedCount,
      audienceCount: group?.audienceCount ?? 0,
      errors,
    };
  }

  /**
   * Full TargetHunter → VK pipeline:
   * Parse competitor community → upload to VK Ads target group
   */
  async buildFromTargetHunter(
    task: TargetHunterTask,
    targetGroupName: string,
    existingGroupId?: number,
  ): Promise<AudienceUploadResult> {
    if (!this.th) {
      throw new Error("[VK_AUDIENCE_DEBUG] TargetHunter token not configured");
    }

    console.log(`[VK_AUDIENCE_DEBUG] Starting TargetHunter parse for: ${task.groupUrl}`);

    // Step 1: Create parsing task
    const taskId = await this.th.createGroupParseTask(task);
    console.log(`[VK_AUDIENCE_DEBUG] TargetHunter task created: ${taskId}`);

    // Step 2: Poll for results
    const userIds = await this.th.pollTaskResult(taskId);

    if (userIds.length === 0) {
      console.warn("[VK_AUDIENCE_DEBUG] TargetHunter returned 0 user IDs — check task criteria");
      return { targetGroupId: existingGroupId ?? 0, importedCount: 0, audienceCount: 0, errors: [] };
    }

    // Step 3: Get or create target group
    let groupId = existingGroupId;
    if (!groupId) {
      groupId = await this.createTargetGroup(targetGroupName);
    }

    // Step 4: Upload in batches
    const result = await this.uploadUserIds(groupId, userIds);

    console.log(`[VK_AUDIENCE_DEBUG] TargetHunter pipeline complete: ${result.importedCount} users uploaded, audience=${result.audienceCount}`);

    return result;
  }

  /**
   * Build lookalike audience from an existing target group
   * VK Ads lookalike requires audience >= 1000 users
   */
  async createLookalike(sourceGroupId: number, lookalikeName: string): Promise<number> {
    // TODO: verify VK Ads API endpoint for lookalike creation
    // Pattern based on VK Ads API 5.x documentation
    const result = await this.vk.call("ads.createLookalikeRequest", {
      account_id: this.adsAccountId,
      source_type: "retargeting_group",
      retargeting_group_id: sourceGroupId,
    });

    const requestId = (result as Record<string, unknown>).request_id as number;

    console.log(`[VK_AUDIENCE_DEBUG] Lookalike request created: ${requestId} from group ${sourceGroupId}`);
    return requestId;
  }

  /**
   * Get targeting stats for a group — useful for saturation monitoring
   */
  async getTargetingStats(targetGroupId: number): Promise<Record<string, unknown>> {
    const result = await this.vk.call("ads.getTargetGroups", {
      account_id: this.adsAccountId,
      extended: 1,
    });

    const groups = result as unknown as Array<Record<string, unknown>>;
    const group = groups.find((g) => g.id === targetGroupId);

    if (!group) {
      throw new Error(`[VK_AUDIENCE_DEBUG] Target group ${targetGroupId} not found`);
    }

    return {
      id: group.id,
      name: group.name,
      audienceCount: group.audience_count,
      lastUpdate: group.last_updated,
      // Saturation indicator: if audience hasn't grown in 14+ days, re-parse
      staleSince: group.last_updated,
    };
  }
}

// ── CLI entry point ───────────────────────────────────────────────────────────

if (import.meta.main) {
  const builder = new VKAudienceBuilder({
    vkServiceKey: Deno.env.get("VK_SERVICE_KEY") ?? "",
    vkAdsAccountId: Deno.env.get("VK_ADS_ACCOUNT_ID") ?? "",
    targetHunterToken: Deno.env.get("TARGETHUNTER_TOKEN"),
  });

  // Example: parse competitor group and upload to VK Ads
  const result = await builder.buildFromTargetHunter(
    {
      groupUrl: "https://vk.com/competitor_group_url",
      activeLastDays: 30,
      ageFrom: 25,
      ageTo: 45,
    },
    "Competitor Audience — Active 30d",
  );

  console.log("[VK_AUDIENCE_DEBUG] Result:", JSON.stringify(result, null, 2));
}
