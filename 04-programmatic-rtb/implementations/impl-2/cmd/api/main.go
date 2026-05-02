package main

import (
	"context"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/auto-marketing-tactics/programmatic-rtb/internal/clients/dv360"
	"github.com/auto-marketing-tactics/programmatic-rtb/internal/clients/mytarget"
	"github.com/auto-marketing-tactics/programmatic-rtb/internal/config"
	"github.com/auto-marketing-tactics/programmatic-rtb/internal/db"
	apphttp "github.com/auto-marketing-tactics/programmatic-rtb/internal/http"
	"github.com/auto-marketing-tactics/programmatic-rtb/internal/http/handlers"
	"github.com/joho/godotenv"
	"github.com/rs/zerolog"
	"github.com/rs/zerolog/log"
)

var version = "dev"

func main() {
	// Load .env if present (non-fatal)
	_ = godotenv.Load()

	// Config
	cfg, err := config.Load()
	if err != nil {
		log.Fatal().Err(err).Msg("[API_BOOT] failed to load config")
	}

	// Logger
	level, err := zerolog.ParseLevel(cfg.LogLevel)
	if err != nil {
		level = zerolog.InfoLevel
	}
	zerolog.SetGlobalLevel(level)
	log.Logger = log.Output(zerolog.ConsoleWriter{Out: os.Stderr, TimeFormat: time.RFC3339})

	log.Info().Str("version", version).Str("addr", cfg.HTTPAddr).Msg("[API_BOOT] starting RTB API")

	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	// Database
	pool, err := db.New(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatal().Err(err).Msg("[API_BOOT] database connection failed")
	}
	defer pool.Close()

	// Migrations
	if err := db.RunMigrations(cfg.DatabaseURL); err != nil {
		log.Fatal().Err(err).Msg("[API_BOOT] migration failed")
	}

	// DSP clients
	dv360Client, err := dv360.New(ctx,
		cfg.DV360OAuthClientID,
		cfg.DV360OAuthClientSecret,
		cfg.DV360OAuthRefreshToken,
		cfg.DV360AdvertiserID,
	)
	if err != nil {
		log.Warn().Err(err).Msg("[API_BOOT] DV360 client init failed — continuing without DV360")
		dv360Client = nil
	}

	var mtClient *mytarget.Client
	if cfg.MyTargetToken != "" {
		mtClient = mytarget.New(cfg.MyTargetAgencyID, cfg.MyTargetToken)
	}

	// Handlers
	healthHandler := handlers.NewHealthHandler(version)
	lineItemsHandler := handlers.NewLineItemsHandler(pool, dv360Client)
	pacingHandler := handlers.NewPacingHandler(pool)
	creativesHandler := handlers.NewCreativesHandler(pool, mtClient)

	// Router
	router := apphttp.NewRouter(healthHandler, lineItemsHandler, pacingHandler, creativesHandler)

	// HTTP server
	srv := &http.Server{
		Addr:         cfg.HTTPAddr,
		Handler:      router,
		ReadTimeout:  cfg.ReadTimeout,
		WriteTimeout: cfg.WriteTimeout,
	}

	// Start server
	go func() {
		log.Info().Str("addr", cfg.HTTPAddr).Msg("[API_BOOT] HTTP server listening")
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatal().Err(err).Msg("[API_BOOT] HTTP server error")
		}
	}()

	// Graceful shutdown
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	log.Info().Msg("[API_SHUTDOWN] signal received, shutting down gracefully")
	shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), cfg.GracefulShutdownTimeout)
	defer shutdownCancel()

	if err := srv.Shutdown(shutdownCtx); err != nil {
		log.Error().Err(err).Msg("[API_SHUTDOWN] graceful shutdown error")
	}

	log.Info().Msg("[API_SHUTDOWN] server stopped")
}
