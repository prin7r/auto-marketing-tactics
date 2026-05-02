package main

import (
	"context"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/auto-marketing-tactics/programmatic-rtb/internal/clients/dv360"
	"github.com/auto-marketing-tactics/programmatic-rtb/internal/clients/mytarget"
	"github.com/auto-marketing-tactics/programmatic-rtb/internal/clients/ttd"
	"github.com/auto-marketing-tactics/programmatic-rtb/internal/config"
	"github.com/auto-marketing-tactics/programmatic-rtb/internal/db"
	"github.com/auto-marketing-tactics/programmatic-rtb/internal/workers"
	"github.com/hibiken/asynq"
	"github.com/joho/godotenv"
	"github.com/redis/go-redis/v9"
	"github.com/rs/zerolog"
	"github.com/rs/zerolog/log"
)

func main() {
	_ = godotenv.Load()

	cfg, err := config.Load()
	if err != nil {
		log.Fatal().Err(err).Msg("[WORKER_BOOT] failed to load config")
	}

	level, _ := zerolog.ParseLevel(cfg.LogLevel)
	zerolog.SetGlobalLevel(level)
	log.Logger = log.Output(zerolog.ConsoleWriter{Out: os.Stderr, TimeFormat: time.RFC3339})

	log.Info().Msg("[WORKER_BOOT] starting RTB worker")

	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	// Database
	pool, err := db.New(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatal().Err(err).Msg("[WORKER_BOOT] database connection failed")
	}
	defer pool.Close()

	// Redis (asynq uses redis-go options)
	redisOpt, err := redis.ParseURL(cfg.RedisURL)
	if err != nil {
		log.Fatal().Err(err).Msg("[WORKER_BOOT] redis URL parse failed")
	}
	asynqRedisOpt := asynq.RedisClientOpt{
		Addr:     redisOpt.Addr,
		Password: redisOpt.Password,
		DB:       redisOpt.DB,
	}

	// DSP clients
	dv360Client, err := dv360.New(ctx,
		cfg.DV360OAuthClientID,
		cfg.DV360OAuthClientSecret,
		cfg.DV360OAuthRefreshToken,
		cfg.DV360AdvertiserID,
	)
	if err != nil {
		log.Warn().Err(err).Msg("[WORKER_BOOT] DV360 client unavailable")
	}

	var mtClient *mytarget.Client
	if cfg.MyTargetToken != "" {
		mtClient = mytarget.New(cfg.MyTargetAgencyID, cfg.MyTargetToken)
	}

	var ttdClient *ttd.Client
	if cfg.TTDAppToken != "" {
		ttdClient = ttd.New(cfg.TTDPartnerID, cfg.TTDAppToken)
	}

	// Asynq server
	srv := asynq.NewServer(asynqRedisOpt, asynq.Config{
		Concurrency: cfg.WorkerConcurrency,
		Queues: map[string]int{
			"critical": 6,
			"default":  3,
			"low":      1,
		},
		ErrorHandler: asynq.ErrorHandlerFunc(func(ctx context.Context, task *asynq.Task, err error) {
			log.Error().Err(err).Str("type", task.Type()).Msg("[WORKER] task failed")
		}),
	})

	// Register handlers
	mux := asynq.NewServeMux()

	mux.Handle(workers.TypeDV360Sync,
		workers.NewDV360SyncHandler(pool, dv360Client))

	mux.Handle(workers.TypeMyTargetSync,
		workers.NewMyTargetSyncHandler(pool, mtClient))

	mux.Handle(workers.TypeTTDSync,
		workers.NewTTDSyncHandler(pool, ttdClient))

	mux.Handle(workers.TypePacingMonitor,
		workers.NewPacingMonitorHandler(pool, dv360Client, mtClient, ttdClient))

	mux.Handle(workers.TypeFraudGuard,
		workers.NewFraudGuardHandler(pool, cfg.IASAPIKey, cfg.DVVerificationToken))

	// Periodic scheduler (asynq scheduler)
	scheduler := asynq.NewScheduler(asynqRedisOpt, nil)

	// DV360 sync: daily at 06:00 UTC
	scheduler.Register("0 6 * * *",
		asynq.NewTask(workers.TypeDV360Sync, nil, asynq.Queue("default")))

	// MyTarget sync: every 4 hours
	scheduler.Register("0 */4 * * *",
		asynq.NewTask(workers.TypeMyTargetSync, nil, asynq.Queue("default")))

	// TTD sync: daily at 07:00 UTC
	scheduler.Register("0 7 * * *",
		asynq.NewTask(workers.TypeTTDSync, nil, asynq.Queue("default")))

	// Pacing monitor: every 15 minutes
	scheduler.Register("*/15 * * * *",
		asynq.NewTask(workers.TypePacingMonitor, nil, asynq.Queue("critical")))

	// Fraud guard: every 2 hours
	scheduler.Register("0 */2 * * *",
		asynq.NewTask(workers.TypeFraudGuard, nil, asynq.Queue("low")))

	if err := scheduler.Start(); err != nil {
		log.Fatal().Err(err).Msg("[WORKER_BOOT] scheduler start failed")
	}
	defer scheduler.Shutdown()

	if err := srv.Start(mux); err != nil {
		log.Fatal().Err(err).Msg("[WORKER_BOOT] asynq server start failed")
	}

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	log.Info().Msg("[WORKER_SHUTDOWN] signal received, stopping worker")
	srv.Shutdown()
	log.Info().Msg("[WORKER_SHUTDOWN] worker stopped")
}
