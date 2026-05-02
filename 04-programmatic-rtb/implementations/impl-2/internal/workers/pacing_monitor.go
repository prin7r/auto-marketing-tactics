package workers

import (
	"context"
	"fmt"
	"time"

	"github.com/auto-marketing-tactics/programmatic-rtb/internal/clients/dv360"
	"github.com/auto-marketing-tactics/programmatic-rtb/internal/clients/mytarget"
	"github.com/auto-marketing-tactics/programmatic-rtb/internal/clients/ttd"
	"github.com/auto-marketing-tactics/programmatic-rtb/internal/metrics"
	"github.com/hibiken/asynq"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/rs/zerolog/log"
)

const TypePacingMonitor = "pacing:monitor"

// PacingMonitorHandler checks every 15 min whether line items are over-delivering
// and pauses those that exceed the configured threshold.
type PacingMonitorHandler struct {
	db          *pgxpool.Pool
	dv360Client *dv360.Client
	mtClient    *mytarget.Client
	ttdClient   *ttd.Client

	// overDeliveryThreshold: pause when actual_spend > expected_spend * threshold
	overDeliveryThreshold float64
}

// NewPacingMonitorHandler creates a new pacing monitor.
func NewPacingMonitorHandler(
	db *pgxpool.Pool,
	dv360Client *dv360.Client,
	mtClient *mytarget.Client,
	ttdClient *ttd.Client,
) *PacingMonitorHandler {
	return &PacingMonitorHandler{
		db:                    db,
		dv360Client:           dv360Client,
		mtClient:              mtClient,
		ttdClient:             ttdClient,
		overDeliveryThreshold: 1.15, // pause at 115% of expected daily spend
	}
}

// PacingRecord holds per-line-item pacing data from the DB view.
type PacingRecord struct {
	LineItemID      string
	ExternalID      string
	DSP             string
	BudgetDailyUSD  float64
	ActualSpendUSD  float64
	ExpectedSpendUSD float64
	PacingRatio     float64
}

// ProcessTask implements asynq.Handler.
func (h *PacingMonitorHandler) ProcessTask(ctx context.Context, task *asynq.Task) error {
	start := time.Now()
	defer func() {
		metrics.WorkerJobDuration.WithLabelValues(TypePacingMonitor).Observe(time.Since(start).Seconds())
	}()

	log.Info().Msg("[PACING_MONITOR] checking pacing for all active line items")

	// Query over-delivering line items from the pacing health view
	const query = `
		SELECT li.id, li.external_id, li.dsp,
		       ph.budget_daily_usd, ph.actual_spend_usd, ph.expected_spend_usd,
		       ph.pacing_ratio
		FROM v_pacing_health ph
		JOIN line_items li ON li.id = ph.line_item_id
		WHERE ph.date = CURRENT_DATE
		  AND ph.pacing_ratio > $1
		  AND li.status = 'active'`

	rows, err := h.db.Query(ctx, query, h.overDeliveryThreshold)
	if err != nil {
		metrics.WorkerJobsProcessed.WithLabelValues(TypePacingMonitor, "error").Inc()
		return fmt.Errorf("[PACING_MONITOR] query over-delivering items: %w", err)
	}
	defer rows.Close()

	var records []PacingRecord
	for rows.Next() {
		var r PacingRecord
		if err := rows.Scan(
			&r.LineItemID, &r.ExternalID, &r.DSP,
			&r.BudgetDailyUSD, &r.ActualSpendUSD, &r.ExpectedSpendUSD, &r.PacingRatio,
		); err != nil {
			log.Warn().Err(err).Msg("[PACING_MONITOR] scan row")
			continue
		}
		records = append(records, r)
		metrics.PacingDeviationRatio.WithLabelValues(r.LineItemID, r.DSP).Set(r.PacingRatio)
	}

	log.Info().Int("over_delivering", len(records)).Float64("threshold", h.overDeliveryThreshold).Msg("[PACING_MONITOR] found over-delivering line items")

	paused := 0
	for _, r := range records {
		if err := h.pauseLineItem(ctx, r); err != nil {
			log.Error().Err(err).Str("line_item_id", r.LineItemID).Str("dsp", r.DSP).Msg("[PACING_MONITOR] pause failed")
			continue
		}

		// Record pacing event
		const eventSQL = `
			INSERT INTO pacing_events (line_item_id, event_type, payload, created_at)
			VALUES ($1, 'paused_over_delivery', $2, NOW())`
		payload := fmt.Sprintf(`{"pacing_ratio":%.3f,"threshold":%.3f,"dsp":%q}`, r.PacingRatio, h.overDeliveryThreshold, r.DSP)
		h.db.Exec(ctx, eventSQL, r.LineItemID, payload)

		paused++
	}

	metrics.WorkerJobsProcessed.WithLabelValues(TypePacingMonitor, "ok").Inc()
	log.Info().Int("paused", paused).Int("checked", len(records)).Msg("[PACING_MONITOR] pacing check complete")
	return nil
}

// pauseLineItem dispatches to the appropriate DSP client.
func (h *PacingMonitorHandler) pauseLineItem(ctx context.Context, r PacingRecord) error {
	switch r.DSP {
	case "dv360":
		if h.dv360Client == nil {
			return fmt.Errorf("DV360 client not configured")
		}
		// Convert string external_id back to int64
		var id int64
		fmt.Sscanf(r.ExternalID, "%d", &id)
		if err := h.dv360Client.PatchLineItemStatus(ctx, id, dv360.StatusPaused); err != nil {
			return err
		}

	case "mytarget":
		if h.mtClient == nil {
			return fmt.Errorf("MyTarget client not configured")
		}
		if err := h.mtClient.PauseCampaign(ctx, r.ExternalID); err != nil {
			return err
		}

	case "ttd":
		if h.ttdClient == nil {
			return fmt.Errorf("TTD client not configured")
		}
		if err := h.ttdClient.PauseAdGroup(ctx, r.ExternalID); err != nil {
			return err
		}

	default:
		return fmt.Errorf("unknown DSP: %s", r.DSP)
	}

	// Update local status
	const updateSQL = `UPDATE line_items SET status = 'paused', updated_at = NOW() WHERE id = $1`
	_, err := h.db.Exec(ctx, updateSQL, r.LineItemID)
	return err
}
