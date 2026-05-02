import { Worker, Job } from "bullmq";
import { getRedis, QUEUES } from "../lib/queue.js";
import { query } from "../lib/db.js";
import { fetchActions } from "../clients/admitad.js";
import { logger } from "../lib/logger.js";

interface ReconcileJobData {
  dateFrom: string; // YYYY-MM-DD
  dateTo: string;   // YYYY-MM-DD
}

/**
 * CPA reconciler worker — compares Admitad postback log against internal orders.
 * Flags discrepancies (postbacks for non-existent orders, duplicate click IDs, etc.)
 */
export function startCPAReconcilerWorker(): Worker {
  return new Worker<ReconcileJobData>(
    QUEUES.CPA_RECONCILE,
    async (job: Job<ReconcileJobData>) => {
      const { dateFrom, dateTo } = job.data;
      logger.info({ dateFrom, dateTo, jobId: job.id }, "[CPA_RECONCILER_WORKER] starting");

      // Fetch Admitad actions for the period
      let admitadActions: Array<{
        id: string;
        order_id: string;
        click_id: string;
        payment: number;
        status: string;
        closed_at: string;
      }> = [];
      try {
        const resp = (await fetchActions({ dateFrom, dateTo })) as {
          results?: typeof admitadActions;
        };
        admitadActions = resp.results ?? [];
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        logger.error({ err: msg }, "[CPA_RECONCILER_WORKER] admitad fetch error");
      }

      let matched = 0;
      let missing = 0;
      let duplicates = 0;
      const seenClickIds = new Set<string>();

      for (const action of admitadActions) {
        // Duplicate click_id detection
        if (seenClickIds.has(action.click_id)) {
          duplicates++;
          await query(
            `INSERT INTO cpa_postbacks (click_id, order_id, network, amount, status, flagged, flag_reason, received_at)
             VALUES ($1, $2, 'admitad', $3, $4, true, 'duplicate_click_id', now())
             ON CONFLICT (click_id) DO NOTHING`,
            [action.click_id, action.order_id, action.payment, action.status]
          );
          continue;
        }
        seenClickIds.add(action.click_id);

        // Check against internal orders
        const internal = await query<{ id: string; total: number }>(
          `SELECT id, total FROM orders_internal WHERE external_order_id = $1`,
          [action.order_id]
        );

        if (internal.rows.length === 0) {
          missing++;
          await query(
            `INSERT INTO cpa_postbacks (click_id, order_id, network, amount, status, flagged, flag_reason, received_at)
             VALUES ($1, $2, 'admitad', $3, $4, true, 'order_not_found', now())
             ON CONFLICT (click_id) DO NOTHING`,
            [action.click_id, action.order_id, action.payment, action.status]
          );
        } else {
          matched++;
          await query(
            `INSERT INTO cpa_postbacks (click_id, order_id, network, amount, status, flagged, received_at)
             VALUES ($1, $2, 'admitad', $3, $4, false, now())
             ON CONFLICT (click_id) DO UPDATE SET status=$4, flagged=false`,
            [action.click_id, action.order_id, action.payment, action.status]
          );
        }
      }

      logger.info(
        { dateFrom, dateTo, total: admitadActions.length, matched, missing, duplicates, jobId: job.id },
        "[CPA_RECONCILER_WORKER] reconciliation complete"
      );
    },
    { connection: getRedis(), concurrency: 1 }
  );
}
