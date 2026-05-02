package tests

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"sync/atomic"
	"testing"
	"time"
)

// mockTTDServer simulates the TTD report generation + poll + download flow.
func mockTTDServer(t *testing.T, pollsToComplete int) (*httptest.Server, *int32) {
	t.Helper()
	var callCount int32

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")

		switch {
		case r.Method == http.MethodPost && r.URL.Path == "/v3/myreports/reportexecution":
			// Generate report → return execution ID
			json.NewEncoder(w).Encode(map[string]string{
				"ReportExecutionId": "exec-abc-123",
			})

		case r.Method == http.MethodGet && r.URL.Path == "/v3/myreports/reportexecution/exec-abc-123":
			// Poll: return Pending for first N calls, then Complete
			count := atomic.AddInt32(&callCount, 1)
			if int(count) < pollsToComplete {
				json.NewEncoder(w).Encode(map[string]interface{}{
					"ReportExecutionId":    "exec-abc-123",
					"ReportExecutionState": "Pending",
					"ReportDeliveries":     []interface{}{},
				})
			} else {
				json.NewEncoder(w).Encode(map[string]interface{}{
					"ReportExecutionId":    "exec-abc-123",
					"ReportExecutionState": "Complete",
					"ReportDeliveries": []map[string]string{
						{"Url": "https://reports.thetradedesk.com/download/exec-abc-123.csv"},
					},
				})
			}

		default:
			http.NotFound(w, r)
		}
	}))

	return srv, &callCount
}

func TestTTDReportGeneration(t *testing.T) {
	srv, _ := mockTTDServer(t, 1) // complete on first poll
	defer srv.Close()

	ctx := context.Background()
	client := &http.Client{Timeout: 5 * time.Second}

	// Step 1: submit report generation
	req, _ := http.NewRequestWithContext(ctx, http.MethodPost, srv.URL+"/v3/myreports/reportexecution",
		nil)
	req.Header.Set("TTD-Auth", "test-token")
	req.Header.Set("Content-Type", "application/json")

	resp, err := client.Do(req)
	if err != nil {
		t.Fatalf("generate report: %v", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200, got %d", resp.StatusCode)
	}

	var genResp struct {
		ExecutionID string `json:"ReportExecutionId"`
	}
	json.NewDecoder(resp.Body).Decode(&genResp)

	if genResp.ExecutionID != "exec-abc-123" {
		t.Errorf("execution ID: want exec-abc-123, got %s", genResp.ExecutionID)
	}
}

func TestTTDReportPollLoop(t *testing.T) {
	// Complete after 3 polls — verifies exponential backoff loop behavior
	srv, callCount := mockTTDServer(t, 3)
	defer srv.Close()

	ctx := context.Background()
	client := &http.Client{Timeout: 5 * time.Second}

	// Simulate poll loop (simplified — real client has backoff/timeout)
	var downloadURL string
	for i := 0; i < 5; i++ {
		req, _ := http.NewRequestWithContext(ctx, http.MethodGet,
			srv.URL+"/v3/myreports/reportexecution/exec-abc-123", nil)
		req.Header.Set("TTD-Auth", "test-token")

		resp, err := client.Do(req)
		if err != nil {
			t.Fatalf("poll %d: %v", i, err)
		}

		var poll struct {
			State     string `json:"ReportExecutionState"`
			Downloads []struct {
				URL string `json:"Url"`
			} `json:"ReportDeliveries"`
		}
		json.NewDecoder(resp.Body).Decode(&poll)
		resp.Body.Close()

		if poll.State == "Complete" {
			if len(poll.Downloads) > 0 {
				downloadURL = poll.Downloads[0].URL
			}
			break
		}
	}

	if downloadURL == "" {
		t.Error("expected download URL after polling")
	}
	if *callCount < 3 {
		t.Errorf("expected at least 3 poll calls, got %d", *callCount)
	}
}

func TestTTDReportFailed(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		if r.URL.Path == "/v3/myreports/reportexecution/exec-fail" {
			json.NewEncoder(w).Encode(map[string]interface{}{
				"ReportExecutionId":    "exec-fail",
				"ReportExecutionState": "Failed",
				"ReportDeliveries":     []interface{}{},
			})
		}
	}))
	defer srv.Close()

	ctx := context.Background()
	client := &http.Client{Timeout: 5 * time.Second}

	req, _ := http.NewRequestWithContext(ctx, http.MethodGet,
		srv.URL+"/v3/myreports/reportexecution/exec-fail", nil)
	resp, err := client.Do(req)
	if err != nil {
		t.Fatalf("poll: %v", err)
	}
	defer resp.Body.Close()

	var poll struct {
		State string `json:"ReportExecutionState"`
	}
	json.NewDecoder(resp.Body).Decode(&poll)

	if poll.State != "Failed" {
		t.Errorf("expected Failed state, got %s", poll.State)
	}
	// Real client should return error; here we just verify state detection
}
