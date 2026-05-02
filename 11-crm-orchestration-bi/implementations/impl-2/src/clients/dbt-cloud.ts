import axios, { type AxiosInstance } from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

let _http: AxiosInstance | null = null;

function getHttp(): AxiosInstance {
  if (!_http) {
    _http = axios.create({
      baseURL: `https://cloud.getdbt.com/api/v2/accounts/${config.DBT_CLOUD_ACCOUNT_ID}`,
      headers: {
        Authorization: `Token ${config.DBT_CLOUD_TOKEN}`,
        "Content-Type": "application/json",
      },
      timeout: 30_000,
    });
  }
  return _http;
}

export type DbtRunStatus =
  | 1   // Queued
  | 2   // Starting
  | 3   // Running
  | 10  // Success
  | 20  // Error
  | 30; // Cancelled

export interface DbtRun {
  id: number;
  status: DbtRunStatus;
  status_humanized: string;
  started_at?: string;
  finished_at?: string;
  job_id: number;
  href?: string;
}

/** Trigger a dbt Cloud job. Returns the run object. */
export async function triggerJob(
  jobId: string = config.DBT_CLOUD_JOB_ID,
  cause = "api-trigger"
): Promise<DbtRun> {
  const http = getHttp();
  const res = await http.post<{ data: DbtRun }>(`/jobs/${jobId}/run/`, {
    cause,
  });
  logger.info({ runId: res.data.data.id, jobId }, "dbt Cloud job triggered");
  return res.data.data;
}

/** Get status of a specific run. */
export async function getRunStatus(runId: number): Promise<DbtRun> {
  const http = getHttp();
  const res = await http.get<{ data: DbtRun }>(`/runs/${runId}/`);
  return res.data.data;
}

/** Poll until run finishes. Returns final DbtRun. Throws if timeout exceeded. */
export async function waitForRun(
  runId: number,
  { pollIntervalMs = 10_000, timeoutMs = 30 * 60_000 } = {}
): Promise<DbtRun> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const run = await getRunStatus(runId);
    logger.debug({ runId, status: run.status_humanized }, "dbt run status");
    if (run.status === 10) return run;
    if (run.status === 20 || run.status === 30) {
      throw new Error(`dbt run ${runId} ended with status ${run.status_humanized}`);
    }
    await new Promise((r) => setTimeout(r, pollIntervalMs));
  }
  throw new Error(`dbt run ${runId} timed out after ${timeoutMs}ms`);
}
