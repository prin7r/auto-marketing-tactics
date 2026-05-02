package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
	"time"

	"github.com/auto-marketing-tactics/programmatic-rtb/internal/clients/dv360"
	"github.com/auto-marketing-tactics/programmatic-rtb/internal/metrics"
	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/rs/zerolog/log"
)

// CreateLineItemRequest is the JSON body for POST /lineitems.
type CreateLineItemRequest struct {
	Name       string   `json:"name"`
	DSPs       []string `json:"dsps"` // "dv360", "mytarget", "ttd"
	BudgetUSD  float64  `json:"budget_usd"`
	StartDate  string   `json:"start_date"` // YYYY-MM-DD
	EndDate    string   `json:"end_date"`
}

// LineItemResponse is returned after create/update.
type LineItemResponse struct {
	ID        string            `json:"id"`
	Name      string            `json:"name"`
	Status    string            `json:"status"`
	DSPIDs    map[string]string `json:"dsp_ids"`   // platform -> external ID
	CreatedAt time.Time         `json:"created_at"`
}

// LineItemsHandler handles line item CRUD across DSPs.
type LineItemsHandler struct {
	db       *pgxpool.Pool
	dv360Client *dv360.Client
}

// NewLineItemsHandler creates a new line items handler.
func NewLineItemsHandler(db *pgxpool.Pool, dv360Client *dv360.Client) *LineItemsHandler {
	return &LineItemsHandler{
		db:          db,
		dv360Client: dv360Client,
	}
}

// Create handles POST /lineitems — creates line items across requested DSPs.
func (h *LineItemsHandler) Create(w http.ResponseWriter, r *http.Request) {
	start := time.Now()
	defer func() {
		metrics.HTTPRequestDuration.WithLabelValues("POST", "/lineitems").Observe(time.Since(start).Seconds())
	}()

	var req CreateLineItemRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, `{"error":"invalid JSON body"}`, http.StatusBadRequest)
		metrics.HTTPRequestsTotal.WithLabelValues("POST", "/lineitems", "400").Inc()
		return
	}

	if req.Name == "" || len(req.DSPs) == 0 || req.BudgetUSD <= 0 {
		http.Error(w, `{"error":"name, dsps, and budget_usd are required"}`, http.StatusUnprocessableEntity)
		metrics.HTTPRequestsTotal.WithLabelValues("POST", "/lineitems", "422").Inc()
		return
	}

	dspIDs := make(map[string]string)

	for _, dsp := range req.DSPs {
		switch dsp {
		case "dv360":
			if h.dv360Client == nil {
				log.Warn().Msg("[LINEITEMS_HANDLER] DV360 client not configured, skipping dv360")
				continue
			}
			li, err := h.dv360Client.CreateLineItem(r.Context(), &dv360.LineItem{
				Name:               req.Name,
				BudgetAmountMicros: int64(req.BudgetUSD * 1_000_000),
				StartDate:          req.StartDate,
				EndDate:            req.EndDate,
			})
			if err != nil {
				log.Error().Err(err).Msg("[LINEITEMS_HANDLER] DV360 create failed")
				http.Error(w, `{"error":"dv360 create failed: `+err.Error()+`"}`, http.StatusBadGateway)
				metrics.HTTPRequestsTotal.WithLabelValues("POST", "/lineitems", "502").Inc()
				return
			}
			dspIDs["dv360"] = fmt.Sprintf("%d", li.ID)

		case "mytarget":
			// MyTarget campaign creation would go here via mytarget.Client
			// Stubbed as the API flow requires campaign/group/banner hierarchy
			dspIDs["mytarget"] = "pending_creation"
			log.Info().Str("name", req.Name).Msg("[LINEITEMS_HANDLER] MyTarget line item queued for creation")

		case "ttd":
			// TTD ad group creation via TTD client
			dspIDs["ttd"] = "pending_creation"
			log.Info().Str("name", req.Name).Msg("[LINEITEMS_HANDLER] TTD line item queued for creation")
		}
	}

	// Persist to DB
	const insertSQL = `
		INSERT INTO line_items (name, budget_usd, start_date, end_date, status, dsp_ids, created_at)
		VALUES ($1, $2, $3, $4, 'draft', $5, NOW())
		RETURNING id, created_at`

	dspIDsJSON, _ := json.Marshal(dspIDs)
	var id string
	var createdAt time.Time
	err := h.db.QueryRow(r.Context(), insertSQL,
		req.Name, req.BudgetUSD, req.StartDate, req.EndDate, string(dspIDsJSON),
	).Scan(&id, &createdAt)
	if err != nil {
		log.Error().Err(err).Msg("[LINEITEMS_HANDLER] DB insert failed")
		http.Error(w, `{"error":"database error"}`, http.StatusInternalServerError)
		metrics.HTTPRequestsTotal.WithLabelValues("POST", "/lineitems", "500").Inc()
		return
	}

	resp := LineItemResponse{
		ID:        id,
		Name:      req.Name,
		Status:    "draft",
		DSPIDs:    dspIDs,
		CreatedAt: createdAt,
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(resp)
	metrics.HTTPRequestsTotal.WithLabelValues("POST", "/lineitems", "201").Inc()
}

// GetByID handles GET /lineitems/{id}.
func (h *LineItemsHandler) GetByID(w http.ResponseWriter, r *http.Request) {
	start := time.Now()
	defer func() {
		metrics.HTTPRequestDuration.WithLabelValues("GET", "/lineitems/{id}").Observe(time.Since(start).Seconds())
	}()

	id := chi.URLParam(r, "id")

	const selectSQL = `
		SELECT id, name, budget_usd, start_date, end_date, status, dsp_ids, created_at
		FROM line_items WHERE id = $1`

	var resp LineItemResponse
	var dspIDsJSON string
	var budgetUSD float64
	var startDate, endDate string

	err := h.db.QueryRow(r.Context(), selectSQL, id).Scan(
		&resp.ID, &resp.Name, &budgetUSD, &startDate, &endDate,
		&resp.Status, &dspIDsJSON, &resp.CreatedAt,
	)
	if err != nil {
		http.Error(w, `{"error":"not found"}`, http.StatusNotFound)
		metrics.HTTPRequestsTotal.WithLabelValues("GET", "/lineitems/{id}", "404").Inc()
		return
	}

	json.Unmarshal([]byte(dspIDsJSON), &resp.DSPIDs)

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(resp)
	metrics.HTTPRequestsTotal.WithLabelValues("GET", "/lineitems/{id}", "200").Inc()
}
