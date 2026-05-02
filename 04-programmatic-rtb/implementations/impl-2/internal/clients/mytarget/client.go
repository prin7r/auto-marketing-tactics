package mytarget

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/auto-marketing-tactics/programmatic-rtb/internal/metrics"
	"github.com/rs/zerolog/log"
)

const (
	baseURL = "https://target.my.com/api/v2"
)

// Client wraps the MyTarget (VK Ads) REST API v2 with bearer token auth.
type Client struct {
	http     *http.Client
	token    string
	agencyID string
}

// CampaignStats holds daily statistics for a MyTarget campaign.
type CampaignStats struct {
	CampaignID  string
	Date        string
	Impressions int64
	Clicks      int64
	SpendRUB    float64
	CPM         float64
}

// New creates a new MyTarget API client.
func New(agencyID, token string) *Client {
	return &Client{
		http: &http.Client{
			Timeout: 30 * time.Second,
		},
		token:    token,
		agencyID: agencyID,
	}
}

// GetDailyStats fetches campaign statistics for a specific date (YYYY-MM-DD).
func (c *Client) GetDailyStats(ctx context.Context, date string) ([]CampaignStats, error) {
	start := time.Now()
	defer func() {
		metrics.DSPAPICallDuration.WithLabelValues("mytarget", "stats_day").Observe(time.Since(start).Seconds())
	}()

	params := url.Values{}
	params.Set("date_from", date)
	params.Set("date_to", date)
	params.Set("fields", "id,name,date,base_cpm,total_cost,total_shows,total_clicks")

	endpoint := fmt.Sprintf("%s/statistics/campaigns/day.json?%s", baseURL, params.Encode())
	resp, err := c.doGET(ctx, endpoint)
	if err != nil {
		metrics.DSPAPICallsTotal.WithLabelValues("mytarget", "stats_day", "error").Inc()
		return nil, err
	}

	var result struct {
		Items []struct {
			ID    string `json:"id"`
			Name  string `json:"name"`
			Rows  []struct {
				Date        string  `json:"date"`
				TotalCost   float64 `json:"total_cost"`
				TotalShows  int64   `json:"total_shows"`
				TotalClicks int64   `json:"total_clicks"`
				BaseCPM     float64 `json:"base_cpm"`
			} `json:"rows"`
		} `json:"items"`
	}

	if err := json.Unmarshal(resp, &result); err != nil {
		metrics.DSPAPICallsTotal.WithLabelValues("mytarget", "stats_day", "error").Inc()
		return nil, fmt.Errorf("[MYTARGET_CLIENT] parse stats: %w", err)
	}

	var stats []CampaignStats
	for _, item := range result.Items {
		for _, row := range item.Rows {
			stats = append(stats, CampaignStats{
				CampaignID:  item.ID,
				Date:        row.Date,
				Impressions: row.TotalShows,
				Clicks:      row.TotalClicks,
				SpendRUB:    row.TotalCost,
				CPM:         row.BaseCPM,
			})
		}
	}

	metrics.DSPAPICallsTotal.WithLabelValues("mytarget", "stats_day", "ok").Inc()
	log.Debug().Int("campaigns", len(stats)).Str("date", date).Msg("[MYTARGET_CLIENT] fetched stats")
	return stats, nil
}

// PauseCampaign sets a campaign to inactive status.
func (c *Client) PauseCampaign(ctx context.Context, campaignID string) error {
	start := time.Now()
	defer func() {
		metrics.DSPAPICallDuration.WithLabelValues("mytarget", "pause_campaign").Observe(time.Since(start).Seconds())
	}()

	endpoint := fmt.Sprintf("%s/campaigns/%s.json", baseURL, campaignID)
	payload := strings.NewReader(`{"status":"blocked"}`)

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, payload)
	if err != nil {
		return fmt.Errorf("[MYTARGET_CLIENT] build pause request: %w", err)
	}
	req.Header.Set("Authorization", "Bearer "+c.token)
	req.Header.Set("Content-Type", "application/json")

	resp, err := c.http.Do(req)
	if err != nil {
		metrics.DSPAPICallsTotal.WithLabelValues("mytarget", "pause_campaign", "error").Inc()
		return fmt.Errorf("[MYTARGET_CLIENT] pause campaign %s: %w", campaignID, err)
	}
	defer resp.Body.Close()

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		body, _ := io.ReadAll(resp.Body)
		metrics.DSPAPICallsTotal.WithLabelValues("mytarget", "pause_campaign", "error").Inc()
		return fmt.Errorf("[MYTARGET_CLIENT] pause campaign %s: HTTP %d: %s", campaignID, resp.StatusCode, string(body))
	}

	metrics.DSPAPICallsTotal.WithLabelValues("mytarget", "pause_campaign", "ok").Inc()
	metrics.LineItemsPausedTotal.WithLabelValues("mytarget", "pacing").Inc()
	log.Info().Str("campaign_id", campaignID).Msg("[MYTARGET_CLIENT] campaign paused")
	return nil
}

// RegisterCreativeERID sends creative metadata to the ОРД registry for ERID assignment.
func (c *Client) RegisterCreativeERID(ctx context.Context, creativeID, advertiserName, creativeURL string) (string, error) {
	start := time.Now()
	defer func() {
		metrics.DSPAPICallDuration.WithLabelValues("mytarget", "register_erid").Observe(time.Since(start).Seconds())
	}()

	// ОРД endpoint is at the agency level
	ordEndpoint := fmt.Sprintf("%s/agency/creatives/%s/erid.json", baseURL, creativeID)
	body := fmt.Sprintf(`{"advertiser_name":%q,"creative_url":%q}`, advertiserName, creativeURL)

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, ordEndpoint, strings.NewReader(body))
	if err != nil {
		return "", fmt.Errorf("[MYTARGET_CLIENT] build ERID request: %w", err)
	}
	req.Header.Set("Authorization", "Bearer "+c.token)
	req.Header.Set("Content-Type", "application/json")

	resp, err := c.http.Do(req)
	if err != nil {
		metrics.ERIDRegistrationsTotal.WithLabelValues("error").Inc()
		return "", fmt.Errorf("[MYTARGET_CLIENT] register ERID for creative %s: %w", creativeID, err)
	}
	defer resp.Body.Close()

	respBody, _ := io.ReadAll(resp.Body)
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		metrics.ERIDRegistrationsTotal.WithLabelValues("error").Inc()
		return "", fmt.Errorf("[MYTARGET_CLIENT] register ERID HTTP %d: %s", resp.StatusCode, string(respBody))
	}

	var result struct {
		ERID string `json:"erid"`
	}
	if err := json.Unmarshal(respBody, &result); err != nil {
		metrics.ERIDRegistrationsTotal.WithLabelValues("error").Inc()
		return "", fmt.Errorf("[MYTARGET_CLIENT] parse ERID response: %w", err)
	}

	metrics.ERIDRegistrationsTotal.WithLabelValues("ok").Inc()
	log.Info().Str("creative_id", creativeID).Str("erid", result.ERID).Msg("[MYTARGET_CLIENT] ERID registered (ФЗ-38)")
	return result.ERID, nil
}

func (c *Client) doGET(ctx context.Context, endpoint string) ([]byte, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return nil, fmt.Errorf("[MYTARGET_CLIENT] build request: %w", err)
	}
	req.Header.Set("Authorization", "Bearer "+c.token)

	resp, err := c.http.Do(req)
	if err != nil {
		return nil, fmt.Errorf("[MYTARGET_CLIENT] GET %s: %w", endpoint, err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("[MYTARGET_CLIENT] read response: %w", err)
	}

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return nil, fmt.Errorf("[MYTARGET_CLIENT] HTTP %d: %s", resp.StatusCode, string(body))
	}

	return body, nil
}
