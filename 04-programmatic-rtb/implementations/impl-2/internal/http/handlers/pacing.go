package handlers

import (
	"encoding/json"
	"net/http"
	"time"

	"github.com/auto-marketing-tactics/programmatic-rtb/internal/metrics"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/rs/zerolog/log"
)

// PacingRow holds daily pacing data for a single line item.
type PacingRow struct {
	LineItemID      string    `json:"line_item_id"`
	LineItemName    string    `json:"line_item_name"`
	DSP             string    `json:"dsp"`
	Date            string    `json:"date"`
	BudgetDailyUSD  float64   `json:"budget_daily_usd"`
	ActualSpendUSD  float64   `json:"actual_spend_usd"`
	ExpectedSpendUSD float64  `json:"expected_spend_usd"`
	PacingRatio     float64   `json:"pacing_ratio"` // actual / expected; 1.0 = on pace
	Status          string    `json:"status"`       // "on_pace", "under", "over"
	UpdatedAt       time.Time `json:"updated_at"`
}

// PacingHandler handles pacing queries.
type PacingHandler struct {
	db *pgxpool.Pool
}

// NewPacingHandler creates a new pacing handler.
func NewPacingHandler(db *pgxpool.Pool) *PacingHandler {
	return &PacingHandler{db: db}
}

// GetDaily handles GET /pacing/daily — returns pacing status for today across all line items.
func (h *PacingHandler) GetDaily(w http.ResponseWriter, r *http.Request) {
	start := time.Now()
	defer func() {
		metrics.HTTPRequestDuration.WithLabelValues("GET", "/pacing/daily").Observe(time.Since(start).Seconds())
	}()

	date := r.URL.Query().Get("date")
	if date == "" {
		date = time.Now().UTC().Format("2006-01-02")
	}

	const query = `SELECT * FROM v_pacing_health WHERE date = $1 ORDER BY pacing_ratio DESC`

	rows, err := h.db.Query(r.Context(), query, date)
	if err != nil {
		log.Error().Err(err).Str("date", date).Msg("[PACING_HANDLER] query failed")
		http.Error(w, `{"error":"database error"}`, http.StatusInternalServerError)
		metrics.HTTPRequestsTotal.WithLabelValues("GET", "/pacing/daily", "500").Inc()
		return
	}
	defer rows.Close()

	var result []PacingRow
	for rows.Next() {
		var row PacingRow
		if err := rows.Scan(
			&row.LineItemID, &row.LineItemName, &row.DSP,
			&row.Date, &row.BudgetDailyUSD, &row.ActualSpendUSD,
			&row.ExpectedSpendUSD, &row.PacingRatio, &row.Status, &row.UpdatedAt,
		); err != nil {
			log.Warn().Err(err).Msg("[PACING_HANDLER] scan row")
			continue
		}
		// Update Prometheus gauge
		metrics.PacingDeviationRatio.WithLabelValues(row.LineItemID, row.DSP).Set(row.PacingRatio)
		result = append(result, row)
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"date":  date,
		"items": result,
		"count": len(result),
	})
	metrics.HTTPRequestsTotal.WithLabelValues("GET", "/pacing/daily", "200").Inc()
}
