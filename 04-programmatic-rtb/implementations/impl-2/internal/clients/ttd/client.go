package ttd

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"

	"github.com/auto-marketing-tactics/programmatic-rtb/internal/metrics"
	"github.com/rs/zerolog/log"
)

const (
	baseURL = "https://api.thetradedesk.com/v3"
)

// Client wraps The Trade Desk API v3 with partner_id / app_token auth.
type Client struct {
	http      *http.Client
	partnerID string
	appToken  string
}

// ReportSchedule represents a TTD ReportTemplate job.
type ReportSchedule struct {
	ReportTemplateID string
	PartnerID        string
	StartDate        string
	EndDate          string
}

// ReportExecution represents a queued TTD report execution.
type ReportExecution struct {
	ReportExecutionID string `json:"ReportExecutionId"`
	Status            string `json:"ReportExecutionState"`
	DownloadURL       string `json:"ReportDeliveries"`
}

// AdGroupStats holds daily statistics per ad group.
type AdGroupStats struct {
	AdGroupID   string
	Date        string
	Impressions int64
	Clicks      int64
	SpendUSD    float64
	CPM         float64
}

// New creates a new TTD API client.
func New(partnerID, appToken string) *Client {
	return &Client{
		http: &http.Client{
			Timeout: 60 * time.Second,
		},
		partnerID: partnerID,
		appToken:  appToken,
	}
}

// GenerateReport submits a report generation request from an existing ReportTemplate.
func (c *Client) GenerateReport(ctx context.Context, reportTemplateID string, startDate, endDate string) (string, error) {
	start := time.Now()
	defer func() {
		metrics.DSPAPICallDuration.WithLabelValues("ttd", "generate_report").Observe(time.Since(start).Seconds())
	}()

	payload := map[string]interface{}{
		"ReportTemplateId": reportTemplateID,
		"ReportSchedule": map[string]string{
			"ReportStartDateInclusive": startDate,
			"ReportEndDateExclusive":   endDate,
		},
	}

	resp, err := c.doPOST(ctx, "/myreports/reportexecution", payload)
	if err != nil {
		metrics.DSPAPICallsTotal.WithLabelValues("ttd", "generate_report", "error").Inc()
		return "", fmt.Errorf("[TTD_CLIENT] generate report: %w", err)
	}

	var result struct {
		ReportExecutionID string `json:"ReportExecutionId"`
	}
	if err := json.Unmarshal(resp, &result); err != nil {
		return "", fmt.Errorf("[TTD_CLIENT] parse generate report response: %w", err)
	}

	metrics.DSPAPICallsTotal.WithLabelValues("ttd", "generate_report", "ok").Inc()
	log.Info().Str("execution_id", result.ReportExecutionID).Msg("[TTD_CLIENT] report generation queued")
	return result.ReportExecutionID, nil
}

// PollReportExecution polls until a report execution completes or times out.
// Returns the download URL of the completed report CSV.
func (c *Client) PollReportExecution(ctx context.Context, executionID string, maxWait time.Duration) (string, error) {
	deadline := time.Now().Add(maxWait)
	backoff := 10 * time.Second

	for time.Now().Before(deadline) {
		select {
		case <-ctx.Done():
			return "", ctx.Err()
		default:
		}

		start := time.Now()
		resp, err := c.doGET(ctx, fmt.Sprintf("/myreports/reportexecution/%s", executionID))
		metrics.DSPAPICallDuration.WithLabelValues("ttd", "poll_report").Observe(time.Since(start).Seconds())

		if err != nil {
			log.Warn().Err(err).Str("execution_id", executionID).Msg("[TTD_CLIENT] poll error, retrying")
			time.Sleep(backoff)
			continue
		}

		var exec struct {
			State     string `json:"ReportExecutionState"`
			Downloads []struct {
				URL string `json:"Url"`
			} `json:"ReportDeliveries"`
		}
		if err := json.Unmarshal(resp, &exec); err != nil {
			return "", fmt.Errorf("[TTD_CLIENT] parse poll response: %w", err)
		}

		switch exec.State {
		case "Complete":
			if len(exec.Downloads) == 0 {
				return "", fmt.Errorf("[TTD_CLIENT] report complete but no download URLs")
			}
			metrics.DSPAPICallsTotal.WithLabelValues("ttd", "poll_report", "ok").Inc()
			log.Info().Str("execution_id", executionID).Str("url", exec.Downloads[0].URL).Msg("[TTD_CLIENT] report ready")
			return exec.Downloads[0].URL, nil

		case "Failed":
			metrics.DSPAPICallsTotal.WithLabelValues("ttd", "poll_report", "error").Inc()
			return "", fmt.Errorf("[TTD_CLIENT] report execution %s failed", executionID)

		default:
			log.Debug().Str("execution_id", executionID).Str("state", exec.State).Msg("[TTD_CLIENT] waiting for report")
			time.Sleep(backoff)
			if backoff < 60*time.Second {
				backoff += 10 * time.Second
			}
		}
	}

	return "", fmt.Errorf("[TTD_CLIENT] report execution %s timed out after %s", executionID, maxWait)
}

// PauseAdGroup sets an ad group to inactive (equivalent to pausing).
func (c *Client) PauseAdGroup(ctx context.Context, adGroupID string) error {
	start := time.Now()
	defer func() {
		metrics.DSPAPICallDuration.WithLabelValues("ttd", "pause_adgroup").Observe(time.Since(start).Seconds())
	}()

	payload := map[string]interface{}{
		"AdGroupId": adGroupID,
		"Availability": "Paused",
	}

	_, err := c.doPUT(ctx, fmt.Sprintf("/adgroup/%s", adGroupID), payload)
	if err != nil {
		metrics.DSPAPICallsTotal.WithLabelValues("ttd", "pause_adgroup", "error").Inc()
		return fmt.Errorf("[TTD_CLIENT] pause ad group %s: %w", adGroupID, err)
	}

	metrics.DSPAPICallsTotal.WithLabelValues("ttd", "pause_adgroup", "ok").Inc()
	metrics.LineItemsPausedTotal.WithLabelValues("ttd", "pacing").Inc()
	log.Info().Str("ad_group_id", adGroupID).Msg("[TTD_CLIENT] ad group paused")
	return nil
}

func (c *Client) doPOST(ctx context.Context, path string, payload interface{}) ([]byte, error) {
	return c.doRequest(ctx, http.MethodPost, path, payload)
}

func (c *Client) doPUT(ctx context.Context, path string, payload interface{}) ([]byte, error) {
	return c.doRequest(ctx, http.MethodPut, path, payload)
}

func (c *Client) doGET(ctx context.Context, path string) ([]byte, error) {
	return c.doRequest(ctx, http.MethodGet, path, nil)
}

func (c *Client) doRequest(ctx context.Context, method, path string, payload interface{}) ([]byte, error) {
	var bodyReader io.Reader
	if payload != nil {
		b, err := json.Marshal(payload)
		if err != nil {
			return nil, fmt.Errorf("[TTD_CLIENT] marshal payload: %w", err)
		}
		bodyReader = bytes.NewReader(b)
	}

	req, err := http.NewRequestWithContext(ctx, method, baseURL+path, bodyReader)
	if err != nil {
		return nil, fmt.Errorf("[TTD_CLIENT] build request: %w", err)
	}

	req.Header.Set("TTD-Auth", c.appToken)
	req.Header.Set("Content-Type", "application/json")

	resp, err := c.http.Do(req)
	if err != nil {
		return nil, fmt.Errorf("[TTD_CLIENT] %s %s: %w", method, path, err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("[TTD_CLIENT] read response: %w", err)
	}

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return nil, fmt.Errorf("[TTD_CLIENT] HTTP %d from %s %s: %s", resp.StatusCode, method, path, string(body))
	}

	return body, nil
}
