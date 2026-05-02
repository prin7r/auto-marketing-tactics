import { Worker, Job } from "bullmq";
import { getRedis, QUEUES } from "../lib/queue.js";
import { logger } from "../lib/logger.js";
import { dispatchCAPIEvents, CAPIEvent } from "../clients/capi.js";

interface DispatchJobData {
  events: CAPIEvent[];
}

/**
 * CAPI dispatcher worker — forwards server-side events to
 * Meta CAPI, Google Enhanced Conversions, and Яндекс.Метрика CAPI.
 * Hashes PII per-platform spec; raw PII only lives in memory during processing.
 */
export function startCAPIDispatcherWorker(): Worker {
  return new Worker<DispatchJobData>(
    QUEUES.CAPI_DISPATCH,
    async (job: Job<DispatchJobData>) => {
      const { events } = job.data;
      logger.info({ count: events.length, jobId: job.id }, "[CAPI_DISPATCHER_WORKER] processing");

      try {
        await dispatchCAPIEvents(events);
        logger.info({ count: events.length, jobId: job.id }, "[CAPI_DISPATCHER_WORKER] dispatched to all platforms");
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        logger.error({ err: msg, jobId: job.id }, "[CAPI_DISPATCHER_WORKER] dispatch error");
        throw err; // BullMQ will retry based on queue config
      }
    },
    {
      connection: getRedis(),
      concurrency: 5,
    }
  );
}
