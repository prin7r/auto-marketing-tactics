package metrics

import (
	"github.com/prometheus/client_golang/prometheus"
	"github.com/prometheus/client_golang/prometheus/promauto"
)

var (
	// HTTP handlers
	HTTPRequestsTotal = promauto.NewCounterVec(prometheus.CounterOpts{
		Name: "rtb_http_requests_total",
		Help: "Total number of HTTP requests by method, path, and status code.",
	}, []string{"method", "path", "status"})

	HTTPRequestDuration = promauto.NewHistogramVec(prometheus.HistogramOpts{
		Name:    "rtb_http_request_duration_seconds",
		Help:    "HTTP request duration in seconds.",
		Buckets: prometheus.DefBuckets,
	}, []string{"method", "path"})

	// DSP API calls
	DSPAPICallsTotal = promauto.NewCounterVec(prometheus.CounterOpts{
		Name: "rtb_dsp_api_calls_total",
		Help: "Total DSP API calls by platform and status.",
	}, []string{"platform", "endpoint", "status"})

	DSPAPICallDuration = promauto.NewHistogramVec(prometheus.HistogramOpts{
		Name:    "rtb_dsp_api_call_duration_seconds",
		Help:    "DSP API call duration in seconds.",
		Buckets: []float64{0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10},
	}, []string{"platform", "endpoint"})

	// Line items
	LineItemsCreatedTotal = promauto.NewCounterVec(prometheus.CounterOpts{
		Name: "rtb_lineitems_created_total",
		Help: "Line items created per DSP.",
	}, []string{"dsp"})

	LineItemsPausedTotal = promauto.NewCounterVec(prometheus.CounterOpts{
		Name: "rtb_lineitems_paused_total",
		Help: "Line items paused by pacing monitor per DSP.",
	}, []string{"dsp", "reason"})

	// Pacing
	PacingDeviationRatio = promauto.NewGaugeVec(prometheus.GaugeOpts{
		Name: "rtb_pacing_deviation_ratio",
		Help: "Pacing deviation: actual_spend / expected_spend. 1.0 = on pace.",
	}, []string{"line_item_id", "dsp"})

	// Worker jobs
	WorkerJobsEnqueued = promauto.NewCounterVec(prometheus.CounterOpts{
		Name: "rtb_worker_jobs_enqueued_total",
		Help: "Worker jobs enqueued by type.",
	}, []string{"job_type"})

	WorkerJobsProcessed = promauto.NewCounterVec(prometheus.CounterOpts{
		Name: "rtb_worker_jobs_processed_total",
		Help: "Worker jobs processed by type and result.",
	}, []string{"job_type", "result"})

	WorkerJobDuration = promauto.NewHistogramVec(prometheus.HistogramOpts{
		Name:    "rtb_worker_job_duration_seconds",
		Help:    "Worker job duration in seconds.",
		Buckets: []float64{1, 5, 15, 30, 60, 120, 300, 600},
	}, []string{"job_type"})

	// Fraud
	FraudFlagsTotal = promauto.NewCounterVec(prometheus.CounterOpts{
		Name: "rtb_fraud_flags_total",
		Help: "Fraud flags raised by campaign and provider.",
	}, []string{"campaign_id", "provider"})

	FraudRateGauge = promauto.NewGaugeVec(prometheus.GaugeOpts{
		Name: "rtb_fraud_rate",
		Help: "Current fraud rate (0–1) per campaign.",
	}, []string{"campaign_id"})

	// ERID
	ERIDRegistrationsTotal = promauto.NewCounterVec(prometheus.CounterOpts{
		Name: "rtb_erid_registrations_total",
		Help: "ERID registrations per status.",
	}, []string{"status"})

	// DB
	DBQueryDuration = promauto.NewHistogramVec(prometheus.HistogramOpts{
		Name:    "rtb_db_query_duration_seconds",
		Help:    "Database query duration in seconds.",
		Buckets: []float64{0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1},
	}, []string{"query"})
)
