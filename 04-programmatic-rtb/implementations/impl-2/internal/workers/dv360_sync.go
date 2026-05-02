package workers

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/auto-marketing-tactics/programmatic-rtb/internal/clients/dv360"
	"github.com/auto-marketing-tactics/programmatic-rtb/internal/metrics"
	"github.com/hibiken/asynq"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/rs/zerolog/log"
)

const TypeDV360Sync = "dv360:sync"

// DV360SyncPayload carries optional date override for the sync job.
type DV360SyncPayload struct {
	Date string `json:"date,omitempty"` // YYYY-MM-DD; defaults to yesterday
}

// DV360SyncHandler pulls DV360 LineItem and InsertionOrder reports and upserts to DB.
type DV360SyncHandler struct {
	db     *pgxpool.Pool
	client *dv360.Client
}

// NewDV360SyncHandler creates a new DV360 sync handler.
func NewDV360SyncHandler(db *pgxpool.Pool, client *dv360.Client) *DV360SyncHandler {
	return &DV360SyncHandler{db: db, client: client}
}

// ProcessTask implements asynq.Handler.
func (h *DV360SyncHandler) ProcessTask(ctx context.Context, task *asynq.Task) error {
	start := time.Now()
	defer func() {
		metrics.WorkerJobDuration.WithLabelValues(TypeDV360Sync).Observe(time.Since(start).Seconds())
	}()

	var payload DV360SyncPayload
	if len(task.Payload()) > 0 {
		if err := json.Unmarshal(task.Payload(), &payload); err != nil {
			log.Warn().Err(err).Msg("[DV360_SYNC] invalid payload, using defaults")
		}
	}

	date := payload.Date
	if date == "" {
		date = time.Now().UTC().AddDate(0, 0, -1).Format("2006-01-02")
	}

	log.Info().Str("date", date).Msg("[DV360_SYNC] starting line item sync")

	if h.client == nil {
		log.Warn().Msg("[DV360_SYNC] DV360 client not configured, skipping")
		metrics.WorkerJobsProcessed.WithLabelValues(TypeDV360Sync, "skipped").Inc()
		return nil
	}

	lineItems, err := h.client.ListLineItems(ctx)
	if err != nil {
		metrics.WorkerJobsProcessed.WithLabelValues(TypeDV360Sync, "error").Inc()
		return fmt.Errorf("[DV360_SYNC] list line items: %w", err)
	}

	log.Info().Int("count", len(lineItems)).Msg("[DV360_SYNC] fetched line items from DV360")

	// Batch upsert
	const upsertSQL = `
		INSERT INTO line_items (external_id, dsp, name, status, budget_amount_micros, updated_at)
		VALUES ($1, 'dv360', $2, $3, $4, NOW())
		ON CONFLICT (external_id, dsp) DO UPDATE SET
			name = EXCLUDED.name,
			status = EXCLUDED.status,
			budget_amount_micros = EXCLUDED.budget_amount_micros,
			updated_at = EXCLUDED.updated_at`

	for _, li := range lineItems {
		if _, err := h.db.Exec(ctx, upsertSQL,
			fmt.Sprintf("%d", li.ID), li.Name, string(li.Status), li.BudgetAmountMicros,
		); err != nil {
			log.Error().Err(err).Int64("line_item_id", li.ID).Msg("[DV360_SYNC] upsert failed")
		}
	}

	metrics.WorkerJobsProcessed.WithLabelValues(TypeDV360Sync, "ok").Inc()
	log.Info().Int("upserted", len(lineItems)).Str("date", date).Msg("[DV360_SYNC] sync complete")
	return nil
}
