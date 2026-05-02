package workers

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/auto-marketing-tactics/programmatic-rtb/internal/clients/mytarget"
	"github.com/auto-marketing-tactics/programmatic-rtb/internal/metrics"
	"github.com/hibiken/asynq"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/rs/zerolog/log"
)

const TypeMyTargetSync = "mytarget:sync"

// MyTargetSyncPayload carries optional date override.
type MyTargetSyncPayload struct {
	Date string `json:"date,omitempty"` // YYYY-MM-DD; defaults to yesterday
}

// MyTargetSyncHandler polls MyTarget statistics/day and upserts to bids_daily.
type MyTargetSyncHandler struct {
	db     *pgxpool.Pool
	client *mytarget.Client
}

// NewMyTargetSyncHandler creates a new MyTarget sync handler.
func NewMyTargetSyncHandler(db *pgxpool.Pool, client *mytarget.Client) *MyTargetSyncHandler {
	return &MyTargetSyncHandler{db: db, client: client}
}

// ProcessTask implements asynq.Handler.
func (h *MyTargetSyncHandler) ProcessTask(ctx context.Context, task *asynq.Task) error {
	start := time.Now()
	defer func() {
		metrics.WorkerJobDuration.WithLabelValues(TypeMyTargetSync).Observe(time.Since(start).Seconds())
	}()

	var payload MyTargetSyncPayload
	if len(task.Payload()) > 0 {
		json.Unmarshal(task.Payload(), &payload)
	}

	date := payload.Date
	if date == "" {
		date = time.Now().UTC().AddDate(0, 0, -1).Format("2006-01-02")
	}

	log.Info().Str("date", date).Msg("[MYTARGET_SYNC] starting stats sync")

	if h.client == nil {
		log.Warn().Msg("[MYTARGET_SYNC] MyTarget client not configured, skipping")
		metrics.WorkerJobsProcessed.WithLabelValues(TypeMyTargetSync, "skipped").Inc()
		return nil
	}

	stats, err := h.client.GetDailyStats(ctx, date)
	if err != nil {
		metrics.WorkerJobsProcessed.WithLabelValues(TypeMyTargetSync, "error").Inc()
		return fmt.Errorf("[MYTARGET_SYNC] fetch stats: %w", err)
	}

	log.Info().Int("records", len(stats)).Str("date", date).Msg("[MYTARGET_SYNC] fetched stats")

	const upsertSQL = `
		INSERT INTO bids_daily (campaign_id, dsp, bid_date, impressions, clicks, spend_local, cpm, updated_at)
		VALUES ($1, 'mytarget', $2, $3, $4, $5, $6, NOW())
		ON CONFLICT (campaign_id, dsp, bid_date) DO UPDATE SET
			impressions = EXCLUDED.impressions,
			clicks = EXCLUDED.clicks,
			spend_local = EXCLUDED.spend_local,
			cpm = EXCLUDED.cpm,
			updated_at = EXCLUDED.updated_at`

	for _, s := range stats {
		if _, err := h.db.Exec(ctx, upsertSQL,
			s.CampaignID, s.Date, s.Impressions, s.Clicks, s.SpendRUB, s.CPM,
		); err != nil {
			log.Error().Err(err).Str("campaign_id", s.CampaignID).Msg("[MYTARGET_SYNC] upsert failed")
		}
	}

	metrics.WorkerJobsProcessed.WithLabelValues(TypeMyTargetSync, "ok").Inc()
	log.Info().Int("upserted", len(stats)).Str("date", date).Msg("[MYTARGET_SYNC] sync complete")
	return nil
}
