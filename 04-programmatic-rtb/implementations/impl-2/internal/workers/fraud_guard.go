package workers

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/auto-marketing-tactics/programmatic-rtb/internal/metrics"
	"github.com/hibiken/asynq"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/rs/zerolog/log"
)

const TypeFraudGuard = "fraud:guard"

// FraudThreshold at which a line item is flagged (IVT rate >= 8% = flag).
const FraudThreshold = 0.08

// FraudGuardHandler integrates with IAS and DoubleVerify APIs to check fraud rates.
type FraudGuardHandler struct {
	db         *pgxpool.Pool
	iasAPIKey  string
	dvToken    string
	httpClient *http.Client
}

// NewFraudGuardHandler creates a new fraud guard worker.
func NewFraudGuardHandler(db *pgxpool.Pool, iasAPIKey, dvToken string) *FraudGuardHandler {
	return &FraudGuardHandler{
		db:        db,
		iasAPIKey: iasAPIKey,
		dvToken:   dvToken,
		httpClient: &http.Client{
			Timeout: 30 * time.Second,
		},
	}
}

// CampaignFraudSummary holds aggregated fraud data for a campaign.
type CampaignFraudSummary struct {
	CampaignID  string
	DSP         string
	FraudRate   float64
	Provider    string
	CheckedAt   time.Time
}

// ProcessTask implements asynq.Handler.
func (h *FraudGuardHandler) ProcessTask(ctx context.Context, task *asynq.Task) error {
	start := time.Now()
	defer func() {
		metrics.WorkerJobDuration.WithLabelValues(TypeFraudGuard).Observe(time.Since(start).Seconds())
	}()

	log.Info().Msg("[FRAUD_GUARD] starting fraud check")

	// Get active campaigns from DB
	const campaignSQL = `
		SELECT DISTINCT campaign_id, dsp
		FROM bids_daily
		WHERE bid_date >= CURRENT_DATE - INTERVAL '7 days'
		  AND impressions > 1000`

	rows, err := h.db.Query(ctx, campaignSQL)
	if err != nil {
		metrics.WorkerJobsProcessed.WithLabelValues(TypeFraudGuard, "error").Inc()
		return fmt.Errorf("[FRAUD_GUARD] query campaigns: %w", err)
	}
	defer rows.Close()

	type campaign struct {
		ID  string
		DSP string
	}
	var campaigns []campaign
	for rows.Next() {
		var c campaign
		if err := rows.Scan(&c.ID, &c.DSP); err != nil {
			continue
		}
		campaigns = append(campaigns, c)
	}

	log.Info().Int("campaigns", len(campaigns)).Msg("[FRAUD_GUARD] checking campaigns")

	flagged := 0
	for _, c := range campaigns {
		fraudRate, provider, err := h.checkFraudRate(ctx, c.ID, c.DSP)
		if err != nil {
			log.Warn().Err(err).Str("campaign_id", c.ID).Msg("[FRAUD_GUARD] check error, skipping")
			continue
		}

		metrics.FraudRateGauge.WithLabelValues(c.ID).Set(fraudRate)

		if fraudRate >= FraudThreshold {
			metrics.FraudFlagsTotal.WithLabelValues(c.ID, provider).Inc()
			flagged++

			const insertFlagSQL = `
				INSERT INTO fraud_flags (campaign_id, dsp, fraud_rate, provider, flagged_at)
				VALUES ($1, $2, $3, $4, NOW())
				ON CONFLICT (campaign_id, dsp, provider) DO UPDATE SET
					fraud_rate = EXCLUDED.fraud_rate,
					flagged_at = EXCLUDED.flagged_at`

			if _, err := h.db.Exec(ctx, insertFlagSQL, c.ID, c.DSP, fraudRate, provider); err != nil {
				log.Error().Err(err).Str("campaign_id", c.ID).Msg("[FRAUD_GUARD] DB insert failed")
			}

			log.Warn().
				Str("campaign_id", c.ID).
				Str("dsp", c.DSP).
				Float64("fraud_rate", fraudRate).
				Str("provider", provider).
				Msg("[FRAUD_GUARD] high IVT rate detected — campaign flagged")
		}
	}

	metrics.WorkerJobsProcessed.WithLabelValues(TypeFraudGuard, "ok").Inc()
	log.Info().Int("checked", len(campaigns)).Int("flagged", flagged).Msg("[FRAUD_GUARD] check complete")
	return nil
}

// checkFraudRate queries IAS API (primary) or DoubleVerify (fallback) for campaign IVT rate.
func (h *FraudGuardHandler) checkFraudRate(ctx context.Context, campaignID, dsp string) (float64, string, error) {
	// IAS primary
	if h.iasAPIKey != "" {
		rate, err := h.queryIAS(ctx, campaignID)
		if err == nil {
			return rate, "ias", nil
		}
		log.Warn().Err(err).Msg("[FRAUD_GUARD] IAS query failed, trying DoubleVerify")
	}

	// DoubleVerify fallback
	if h.dvToken != "" {
		rate, err := h.queryDoubleVerify(ctx, campaignID)
		if err == nil {
			return rate, "doubleverify", nil
		}
		return 0, "", fmt.Errorf("[FRAUD_GUARD] both IAS and DV failed for campaign %s", campaignID)
	}

	// No verification configured — return 0 (no data)
	return 0, "none", nil
}

// queryIAS calls the Integral Ad Science Quality Sync API.
func (h *FraudGuardHandler) queryIAS(ctx context.Context, campaignID string) (float64, error) {
	url := fmt.Sprintf("https://api.integralads.com/v1/campaigns/%s/quality", campaignID)
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return 0, err
	}
	req.Header.Set("X-IAS-API-Key", h.iasAPIKey)

	resp, err := h.httpClient.Do(req)
	if err != nil {
		return 0, fmt.Errorf("[FRAUD_GUARD][IAS] HTTP error: %w", err)
	}
	defer resp.Body.Close()

	body, _ := io.ReadAll(resp.Body)
	if resp.StatusCode != http.StatusOK {
		return 0, fmt.Errorf("[FRAUD_GUARD][IAS] HTTP %d: %s", resp.StatusCode, string(body))
	}

	var result struct {
		IVTRate float64 `json:"ivt_rate"`
	}
	if err := json.Unmarshal(body, &result); err != nil {
		return 0, fmt.Errorf("[FRAUD_GUARD][IAS] parse response: %w", err)
	}

	return result.IVTRate, nil
}

// queryDoubleVerify calls the DoubleVerify Authentic Measurement API.
func (h *FraudGuardHandler) queryDoubleVerify(ctx context.Context, campaignID string) (float64, error) {
	url := "https://data.doubleverify.com/measurement/v1/campaign_quality"
	body := strings.NewReader(fmt.Sprintf(`{"campaign_id":"%s","metric":"ivt_rate"}`, campaignID))

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, url, body)
	if err != nil {
		return 0, err
	}
	req.Header.Set("Authorization", "Bearer "+h.dvToken)
	req.Header.Set("Content-Type", "application/json")

	resp, err := h.httpClient.Do(req)
	if err != nil {
		return 0, fmt.Errorf("[FRAUD_GUARD][DV] HTTP error: %w", err)
	}
	defer resp.Body.Close()

	respBody, _ := io.ReadAll(resp.Body)
	if resp.StatusCode != http.StatusOK {
		return 0, fmt.Errorf("[FRAUD_GUARD][DV] HTTP %d: %s", resp.StatusCode, string(respBody))
	}

	var result struct {
		IVTRate float64 `json:"ivt_rate"`
	}
	if err := json.Unmarshal(respBody, &result); err != nil {
		return 0, fmt.Errorf("[FRAUD_GUARD][DV] parse response: %w", err)
	}

	return result.IVTRate, nil
}
