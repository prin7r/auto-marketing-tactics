package workers

import (
	"context"
	"encoding/csv"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/auto-marketing-tactics/programmatic-rtb/internal/clients/ttd"
	"github.com/auto-marketing-tactics/programmatic-rtb/internal/metrics"
	"github.com/hibiken/asynq"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/rs/zerolog/log"
)

const TypeTTDSync = "ttd:sync"

// TTDSyncPayload carries optional report template and date override.
type TTDSyncPayload struct {
	ReportTemplateID string `json:"report_template_id,omitempty"`
	Date             string `json:"date,omitempty"` // YYYY-MM-DD; defaults to yesterday
}

// TTDSyncHandler generates and downloads TTD ReportTemplate CSV, upserts to bids_daily.
type TTDSyncHandler struct {
	db     *pgxpool.Pool
	client *ttd.Client
}

// NewTTDSyncHandler creates a new TTD sync handler.
func NewTTDSyncHandler(db *pgxpool.Pool, client *ttd.Client) *TTDSyncHandler {
	return &TTDSyncHandler{db: db, client: client}
}

// ProcessTask implements asynq.Handler.
func (h *TTDSyncHandler) ProcessTask(ctx context.Context, task *asynq.Task) error {
	start := time.Now()
	defer func() {
		metrics.WorkerJobDuration.WithLabelValues(TypeTTDSync).Observe(time.Since(start).Seconds())
	}()

	var payload TTDSyncPayload
	if len(task.Payload()) > 0 {
		json.Unmarshal(task.Payload(), &payload)
	}

	date := payload.Date
	if date == "" {
		date = time.Now().UTC().AddDate(0, 0, -1).Format("2006-01-02")
	}
	templateID := payload.ReportTemplateID
	if templateID == "" {
		// Fetch the default template from DB
		err := h.db.QueryRow(ctx, `SELECT value FROM app_config WHERE key = 'ttd_default_report_template'`).Scan(&templateID)
		if err != nil {
			log.Warn().Msg("[TTD_SYNC] no default report template configured, skipping")
			metrics.WorkerJobsProcessed.WithLabelValues(TypeTTDSync, "skipped").Inc()
			return nil
		}
	}

	log.Info().Str("date", date).Str("template", templateID).Msg("[TTD_SYNC] starting report sync")

	if h.client == nil {
		log.Warn().Msg("[TTD_SYNC] TTD client not configured, skipping")
		metrics.WorkerJobsProcessed.WithLabelValues(TypeTTDSync, "skipped").Inc()
		return nil
	}

	// Step 1: generate report
	nextDay := time.Now().UTC().AddDate(0, 0, -1).AddDate(0, 0, 1).Format("2006-01-02")
	executionID, err := h.client.GenerateReport(ctx, templateID, date, nextDay)
	if err != nil {
		metrics.WorkerJobsProcessed.WithLabelValues(TypeTTDSync, "error").Inc()
		return fmt.Errorf("[TTD_SYNC] generate report: %w", err)
	}

	// Step 2: poll until ready (max 20 min)
	downloadURL, err := h.client.PollReportExecution(ctx, executionID, 20*time.Minute)
	if err != nil {
		metrics.WorkerJobsProcessed.WithLabelValues(TypeTTDSync, "error").Inc()
		return fmt.Errorf("[TTD_SYNC] poll report: %w", err)
	}

	// Step 3: download CSV
	records, err := downloadCSV(ctx, downloadURL)
	if err != nil {
		metrics.WorkerJobsProcessed.WithLabelValues(TypeTTDSync, "error").Inc()
		return fmt.Errorf("[TTD_SYNC] download CSV: %w", err)
	}

	log.Info().Int("rows", len(records)).Msg("[TTD_SYNC] CSV downloaded")

	// Step 4: upsert to bids_daily
	// Expected CSV columns: AdGroupId, Date, Impressions, Clicks, SpendUSD, CPM
	const upsertSQL = `
		INSERT INTO bids_daily (campaign_id, dsp, bid_date, impressions, clicks, spend_usd, cpm, updated_at)
		VALUES ($1, 'ttd', $2, $3, $4, $5, $6, NOW())
		ON CONFLICT (campaign_id, dsp, bid_date) DO UPDATE SET
			impressions = EXCLUDED.impressions,
			clicks = EXCLUDED.clicks,
			spend_usd = EXCLUDED.spend_usd,
			cpm = EXCLUDED.cpm,
			updated_at = EXCLUDED.updated_at`

	upserted := 0
	for _, row := range records {
		if len(row) < 6 {
			continue
		}
		imps, _ := strconv.ParseInt(strings.TrimSpace(row[2]), 10, 64)
		clicks, _ := strconv.ParseInt(strings.TrimSpace(row[3]), 10, 64)
		spend, _ := strconv.ParseFloat(strings.TrimSpace(row[4]), 64)
		cpm, _ := strconv.ParseFloat(strings.TrimSpace(row[5]), 64)

		if _, err := h.db.Exec(ctx, upsertSQL,
			strings.TrimSpace(row[0]), strings.TrimSpace(row[1]),
			imps, clicks, spend, cpm,
		); err != nil {
			log.Error().Err(err).Str("ad_group_id", row[0]).Msg("[TTD_SYNC] upsert failed")
			continue
		}
		upserted++
	}

	metrics.WorkerJobsProcessed.WithLabelValues(TypeTTDSync, "ok").Inc()
	log.Info().Int("upserted", upserted).Str("date", date).Msg("[TTD_SYNC] sync complete")
	return nil
}

// downloadCSV fetches and parses a CSV from the given URL (skip header row).
func downloadCSV(ctx context.Context, url string) ([][]string, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return nil, fmt.Errorf("build download request: %w", err)
	}

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("download CSV: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("download CSV HTTP %d: %s", resp.StatusCode, string(body))
	}

	reader := csv.NewReader(resp.Body)
	reader.TrimLeadingSpace = true

	// Skip header
	if _, err := reader.Read(); err != nil {
		return nil, fmt.Errorf("read CSV header: %w", err)
	}

	records, err := reader.ReadAll()
	if err != nil {
		return nil, fmt.Errorf("parse CSV: %w", err)
	}

	return records, nil
}
