package http

import (
	"net/http"

	"github.com/auto-marketing-tactics/programmatic-rtb/internal/http/handlers"
	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/prometheus/client_golang/prometheus/promhttp"
)

// NewRouter registers all application routes on a chi router.
func NewRouter(
	health *handlers.HealthHandler,
	lineItems *handlers.LineItemsHandler,
	pacing *handlers.PacingHandler,
	creatives *handlers.CreativesHandler,
) http.Handler {
	r := chi.NewRouter()

	// Middleware
	r.Use(middleware.RequestID)
	r.Use(middleware.RealIP)
	r.Use(middleware.Logger)
	r.Use(middleware.Recoverer)
	r.Use(middleware.StripSlashes)

	// Health
	r.Get("/health", health.ServeHTTP)

	// Prometheus metrics
	r.Handle("/metrics", promhttp.Handler())

	// API v1
	r.Route("/lineitems", func(r chi.Router) {
		r.Post("/", lineItems.Create)
		r.Get("/{id}", lineItems.GetByID)
	})

	r.Route("/pacing", func(r chi.Router) {
		r.Get("/daily", pacing.GetDaily)
	})

	r.Route("/creatives", func(r chi.Router) {
		r.Post("/upload", creatives.Upload)
		r.Post("/approve", creatives.Approve)
		r.Post("/erid", creatives.RegisterERID)
		r.Get("/{id}", creatives.GetByIDCreative)
	})

	return r
}
