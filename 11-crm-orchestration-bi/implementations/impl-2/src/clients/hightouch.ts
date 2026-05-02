import axios, { type AxiosInstance } from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

let _http: AxiosInstance | null = null;

function getHttp(): AxiosInstance {
  if (!_http) {
    _http = axios.create({
      baseURL: "https://api.hightouch.com/api/v1",
      headers: {
        Authorization: `Bearer ${config.HIGHTOUCH_API_KEY}`,
        "Content-Type": "application/json",
      },
      timeout: 30_000,
    });
  }
  return _http;
}

export interface HightouchSyncRun {
  id: string;
  syncId: string;
  status: "queued" | "running" | "success" | "failed" | "interrupted";
  createdAt: string;
  finishedAt?: string;
  rowsAdded?: number;
  rowsUpdated?: number;
  rowsDeleted?: number;
  rowsFailed?: number;
}

/** Trigger a Hightouch sync by sync ID. Returns the sync run. */
export async function triggerSync(syncId: string): Promise<HightouchSyncRun> {
  const http = getHttp();
  const res = await http.post<{ syncRequest: HightouchSyncRun }>(
    `/syncs/${syncId}/trigger`,
    { fullResync: false }
  );
  logger.info({ syncId, runId: res.data.syncRequest.id }, "Hightouch sync triggered");
  return res.data.syncRequest;
}

/** Get the latest run for a sync. */
export async function getSyncStatus(syncId: string): Promise<HightouchSyncRun | null> {
  const http = getHttp();
  try {
    const res = await http.get<{
      data: HightouchSyncRun[];
    }>(`/syncs/${syncId}/sync-requests`, { params: { limit: 1 } });
    return res.data.data[0] ?? null;
  } catch {
    return null;
  }
}

/** List all configured syncs for this workspace. */
export async function listSyncs(): Promise<Array<{ id: string; name: string; status: string }>> {
  const http = getHttp();
  const res = await http.get<{ data: Array<{ id: string; name: string; status: string }> }>(
    "/syncs"
  );
  return res.data.data;
}
