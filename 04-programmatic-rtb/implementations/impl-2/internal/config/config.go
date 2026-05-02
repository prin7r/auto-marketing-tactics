package config

import (
	"time"

	"github.com/kelseyhightower/envconfig"
)

// Config holds all application configuration parsed from environment variables.
type Config struct {
	// HTTP server
	HTTPAddr                     string        `envconfig:"HTTP_ADDR" default:":8080"`
	ReadTimeout                  time.Duration `envconfig:"READ_TIMEOUT_SECONDS" default:"30s"`
	WriteTimeout                 time.Duration `envconfig:"WRITE_TIMEOUT_SECONDS" default:"30s"`
	GracefulShutdownTimeout      time.Duration `envconfig:"GRACEFUL_SHUTDOWN_TIMEOUT_SECONDS" default:"15s"`

	// Prometheus
	PrometheusAddr string `envconfig:"PROMETHEUS_ADDR" default:":9090"`

	// Database
	DatabaseURL string `envconfig:"DATABASE_URL" required:"true"`

	// Redis
	RedisURL string `envconfig:"REDIS_URL" default:"redis://localhost:6379/0"`

	// Logging
	LogLevel string `envconfig:"LOG_LEVEL" default:"info"`

	// DV360
	DV360OAuthClientID     string `envconfig:"DV360_OAUTH_CLIENT_ID" required:"true"`
	DV360OAuthClientSecret string `envconfig:"DV360_OAUTH_CLIENT_SECRET" required:"true"`
	DV360OAuthRefreshToken string `envconfig:"DV360_OAUTH_REFRESH_TOKEN" required:"true"`
	DV360AdvertiserID      int64  `envconfig:"DV360_ADVERTISER_ID" required:"true"`
	DV360PartnerID         int64  `envconfig:"DV360_PARTNER_ID" required:"true"`

	// MyTarget
	MyTargetAgencyID     string `envconfig:"MYTARGET_AGENCY_ID" required:"true"`
	MyTargetToken        string `envconfig:"MYTARGET_TOKEN" required:"true"`
	MyTargetClientID     string `envconfig:"MYTARGET_CLIENT_ID"`
	MyTargetClientSecret string `envconfig:"MYTARGET_CLIENT_SECRET"`

	// TheTradeDesk
	TTDPartnerID string `envconfig:"TTD_PARTNER_ID" required:"true"`
	TTDAppToken  string `envconfig:"TTD_APP_TOKEN" required:"true"`

	// ОРД (ERID, ФЗ-38)
	ORDAPIURL   string `envconfig:"ORD_API_URL" default:"https://api.ord.vk.com/v1"`
	ORDAPIToken string `envconfig:"ORD_API_TOKEN"`

	// Fraud verification
	IASAPIKey           string `envconfig:"IAS_API_KEY"`
	DVVerificationToken string `envconfig:"DV_VERIFICATION_TOKEN"`

	// Worker
	WorkerConcurrency          int `envconfig:"WORKER_CONCURRENCY" default:"10"`
	PacingCheckIntervalMinutes int `envconfig:"PACING_CHECK_INTERVAL_MINUTES" default:"15"`
}

// Load reads configuration from environment variables.
func Load() (*Config, error) {
	cfg := &Config{}
	if err := envconfig.Process("", cfg); err != nil {
		return nil, err
	}
	return cfg, nil
}
