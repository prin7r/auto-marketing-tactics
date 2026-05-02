/**
 * GrowthBook SDK + Management API wrapper.
 * GrowthBook OSS: free self-hosted. Pro: $20/user/month (2026).
 * Self-hosted GrowthBook server runs in docker-compose as 'growthbook' service.
 */

import { GrowthBook, type Context as GBContext } from "@growthbook/growthbook";
import axios, { type AxiosInstance } from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

let gbInstance: GrowthBook | null = null;
let apiClient: AxiosInstance | null = null;

export function getGrowthBookClient(
  attributes: Record<string, unknown>
): GrowthBook {
  const ctx: GBContext = {
    apiHost: config.GROWTHBOOK_HOST,
    clientKey: config.GROWTHBOOK_CLIENT_KEY,
    attributes,
    trackingCallback(experiment, result) {
      logger.info(
        { experimentId: experiment.key, variationId: result.variationId },
        "[GROWTHBOOK] experiment exposure tracked"
      );
    },
  };
  return new GrowthBook(ctx);
}

export async function loadGrowthBookFeatures(gb: GrowthBook): Promise<void> {
  try {
    await gb.loadFeatures({ autoRefresh: false });
  } catch (err) {
    logger.warn(err, "[GROWTHBOOK] failed to load features — using cached/default values");
  }
}

function getApiClient(): AxiosInstance {
  if (!apiClient) {
    apiClient = axios.create({
      baseURL: `${config.GROWTHBOOK_HOST}/api/v1`,
      headers: {
        Authorization: `Bearer ${config.GROWTHBOOK_API_SECRET}`,
        "Content-Type": "application/json",
      },
      timeout: 10_000,
    });
  }
  return apiClient;
}

export interface GBExperimentPayload {
  name: string;
  hypothesis: string;
  description?: string;
  metrics: string[];
  variations: Array<{ name: string; description?: string }>;
  project?: string;
  tags?: string[];
}

export interface GBFeatureFlagPayload {
  id: string;
  description?: string;
  defaultValue: unknown;
  valueType: "boolean" | "string" | "number" | "json";
  environments: Record<string, { enabled: boolean; rules?: unknown[] }>;
  tags?: string[];
  project?: string;
}

/**
 * Create an experiment in GrowthBook via Management API.
 */
export async function createGBExperiment(
  payload: GBExperimentPayload
): Promise<{ id: string }> {
  const client = getApiClient();
  const res = await client.post<{ experiment: { id: string } }>(
    "/experiments",
    payload
  );
  logger.info({ id: res.data.experiment.id }, "[GROWTHBOOK] experiment created");
  return { id: res.data.experiment.id };
}

/**
 * Fetch experiment results from GrowthBook.
 */
export async function getGBExperimentResults(
  experimentId: string
): Promise<unknown> {
  const client = getApiClient();
  const res = await client.get(`/experiments/${experimentId}/results`);
  return res.data;
}

/**
 * Create a feature flag in GrowthBook.
 */
export async function createGBFeatureFlag(
  payload: GBFeatureFlagPayload
): Promise<void> {
  const client = getApiClient();
  await client.post("/features", payload);
  logger.info({ id: payload.id }, "[GROWTHBOOK] feature flag created");
}

/**
 * List all feature flags.
 */
export async function listGBFeatureFlags(): Promise<unknown[]> {
  const client = getApiClient();
  const res = await client.get<{ features: unknown[] }>("/features");
  return res.data.features ?? [];
}
