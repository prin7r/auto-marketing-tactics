package handlers

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"path/filepath"
	"strings"
	"time"

	"github.com/auto-marketing-tactics/programmatic-rtb/internal/clients/mytarget"
	"github.com/auto-marketing-tactics/programmatic-rtb/internal/metrics"
	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/rs/zerolog/log"
)

const maxUploadBytes = 50 * 1024 * 1024 // 50 MB

// CreativesHandler handles creative upload, approval, and ERID registration.
type CreativesHandler struct {
	db              *pgxpool.Pool
	mytargetClient  *mytarget.Client
}

// NewCreativesHandler creates a new creatives handler.
func NewCreativesHandler(db *pgxpool.Pool, mt *mytarget.Client) *CreativesHandler {
	return &CreativesHandler{db: db, mytargetClient: mt}
}

// Upload handles POST /creatives/upload — stores creative metadata and file reference.
func (h *CreativesHandler) Upload(w http.ResponseWriter, r *http.Request) {
	start := time.Now()
	defer func() {
		metrics.HTTPRequestDuration.WithLabelValues("POST", "/creatives/upload").Observe(time.Since(start).Seconds())
	}()

	r.Body = http.MaxBytesReader(w, r.Body, maxUploadBytes)
	if err := r.ParseMultipartForm(maxUploadBytes); err != nil {
		http.Error(w, `{"error":"file too large or invalid multipart form"}`, http.StatusBadRequest)
		metrics.HTTPRequestsTotal.WithLabelValues("POST", "/creatives/upload", "400").Inc()
		return
	}

	name := r.FormValue("name")
	advertiserName := r.FormValue("advertiser_name")
	market := r.FormValue("market") // "ru" or "global"

	file, header, err := r.FormFile("file")
	if err != nil {
		http.Error(w, `{"error":"file field required"}`, http.StatusBadRequest)
		metrics.HTTPRequestsTotal.WithLabelValues("POST", "/creatives/upload", "400").Inc()
		return
	}
	defer file.Close()

	ext := strings.ToLower(filepath.Ext(header.Filename))
	allowed := map[string]bool{".jpg": true, ".jpeg": true, ".png": true, ".gif": true, ".mp4": true, ".html": true}
	if !allowed[ext] {
		http.Error(w, `{"error":"unsupported file type"}`, http.StatusUnprocessableEntity)
		metrics.HTTPRequestsTotal.WithLabelValues("POST", "/creatives/upload", "422").Inc()
		return
	}

	// Read file bytes (in production, upload to S3/GCS instead)
	data, err := io.ReadAll(file)
	if err != nil {
		http.Error(w, `{"error":"failed to read file"}`, http.StatusInternalServerError)
		metrics.HTTPRequestsTotal.WithLabelValues("POST", "/creatives/upload", "500").Inc()
		return
	}

	// Store metadata in DB
	const insertSQL = `
		INSERT INTO creatives (name, advertiser_name, market, file_name, file_size_bytes, status, created_at)
		VALUES ($1, $2, $3, $4, $5, 'pending', NOW())
		RETURNING id`

	var id string
	err = h.db.QueryRow(r.Context(), insertSQL,
		name, advertiserName, market, header.Filename, len(data),
	).Scan(&id)
	if err != nil {
		log.Error().Err(err).Msg("[CREATIVES_HANDLER] DB insert failed")
		http.Error(w, `{"error":"database error"}`, http.StatusInternalServerError)
		metrics.HTTPRequestsTotal.WithLabelValues("POST", "/creatives/upload", "500").Inc()
		return
	}

	log.Info().Str("id", id).Str("name", name).Str("market", market).Int("bytes", len(data)).Msg("[CREATIVES_HANDLER] creative uploaded")

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(map[string]string{
		"id":     id,
		"status": "pending",
		"note":   "Call POST /creatives/erid before approving RU-market creatives (ФЗ-38 required)",
	})
	metrics.HTTPRequestsTotal.WithLabelValues("POST", "/creatives/upload", "201").Inc()
}

// Approve handles POST /creatives/approve — validates ERID for RU creatives and marks approved.
func (h *CreativesHandler) Approve(w http.ResponseWriter, r *http.Request) {
	start := time.Now()
	defer func() {
		metrics.HTTPRequestDuration.WithLabelValues("POST", "/creatives/approve").Observe(time.Since(start).Seconds())
	}()

	var req struct {
		ID string `json:"id"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.ID == "" {
		http.Error(w, `{"error":"id required"}`, http.StatusBadRequest)
		metrics.HTTPRequestsTotal.WithLabelValues("POST", "/creatives/approve", "400").Inc()
		return
	}

	// Check if RU creative has ERID
	const checkSQL = `SELECT market, erid_token FROM creatives WHERE id = $1`
	var market, eridToken string
	err := h.db.QueryRow(r.Context(), checkSQL, req.ID).Scan(&market, &eridToken)
	if err != nil {
		http.Error(w, `{"error":"creative not found"}`, http.StatusNotFound)
		metrics.HTTPRequestsTotal.WithLabelValues("POST", "/creatives/approve", "404").Inc()
		return
	}

	if strings.ToLower(market) == "ru" && eridToken == "" {
		// ФЗ-38 enforcement: RF creatives must have ERID before approval
		http.Error(w, `{"error":"RU market creative requires ERID registration (ФЗ-38). Call POST /creatives/erid first."}`, http.StatusUnprocessableEntity)
		metrics.HTTPRequestsTotal.WithLabelValues("POST", "/creatives/approve", "422").Inc()
		return
	}

	const updateSQL = `UPDATE creatives SET status = 'approved', approved_at = NOW() WHERE id = $1`
	if _, err := h.db.Exec(r.Context(), updateSQL, req.ID); err != nil {
		http.Error(w, `{"error":"database error"}`, http.StatusInternalServerError)
		metrics.HTTPRequestsTotal.WithLabelValues("POST", "/creatives/approve", "500").Inc()
		return
	}

	log.Info().Str("id", req.ID).Str("market", market).Msg("[CREATIVES_HANDLER] creative approved")

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{"id": req.ID, "status": "approved"})
	metrics.HTTPRequestsTotal.WithLabelValues("POST", "/creatives/approve", "200").Inc()
}

// RegisterERID handles POST /creatives/erid — registers RF creative with ОРД and stores ERID token.
// Required by ФЗ-38 for all advertising creatives distributed in Russia.
func (h *CreativesHandler) RegisterERID(w http.ResponseWriter, r *http.Request) {
	start := time.Now()
	defer func() {
		metrics.HTTPRequestDuration.WithLabelValues("POST", "/creatives/erid").Observe(time.Since(start).Seconds())
	}()

	var req struct {
		ID             string `json:"id"`
		AdvertiserName string `json:"advertiser_name"`
		CreativeURL    string `json:"creative_url"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, `{"error":"invalid JSON"}`, http.StatusBadRequest)
		metrics.HTTPRequestsTotal.WithLabelValues("POST", "/creatives/erid", "400").Inc()
		return
	}

	if req.ID == "" || req.AdvertiserName == "" || req.CreativeURL == "" {
		http.Error(w, `{"error":"id, advertiser_name, and creative_url are required"}`, http.StatusUnprocessableEntity)
		metrics.HTTPRequestsTotal.WithLabelValues("POST", "/creatives/erid", "422").Inc()
		return
	}

	if h.mytargetClient == nil {
		http.Error(w, `{"error":"MyTarget client not configured"}`, http.StatusServiceUnavailable)
		metrics.HTTPRequestsTotal.WithLabelValues("POST", "/creatives/erid", "503").Inc()
		return
	}

	erid, err := h.mytargetClient.RegisterCreativeERID(r.Context(), req.ID, req.AdvertiserName, req.CreativeURL)
	if err != nil {
		log.Error().Err(err).Str("creative_id", req.ID).Msg("[CREATIVES_HANDLER] ERID registration failed")
		http.Error(w, fmt.Sprintf(`{"error":"ERID registration failed: %s"}`, err.Error()), http.StatusBadGateway)
		metrics.HTTPRequestsTotal.WithLabelValues("POST", "/creatives/erid", "502").Inc()
		return
	}

	// Store ERID and log pacing event for audit trail
	const updateSQL = `UPDATE creatives SET erid_token = $2 WHERE id = $1`
	if _, err := h.db.Exec(r.Context(), updateSQL, req.ID, erid); err != nil {
		log.Error().Err(err).Msg("[CREATIVES_HANDLER] failed to store ERID in DB")
	}

	const eventSQL = `
		INSERT INTO pacing_events (line_item_id, event_type, payload, created_at)
		VALUES (NULL, 'erid_registered', $1, NOW())`
	payload := fmt.Sprintf(`{"creative_id":%q,"erid":%q}`, req.ID, erid)
	h.db.Exec(r.Context(), eventSQL, payload)

	log.Info().Str("creative_id", req.ID).Str("erid", erid).Msg("[CREATIVES_HANDLER] ERID stored (ФЗ-38 compliant)")

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{
		"id":   req.ID,
		"erid": erid,
		"note": "Creative is now eligible for approval. ERID must be displayed in the ad (ФЗ-38).",
	})
	metrics.HTTPRequestsTotal.WithLabelValues("POST", "/creatives/erid", "200").Inc()
}

// GetByIDCreative handles GET /creatives/{id}.
func (h *CreativesHandler) GetByIDCreative(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	const q = `SELECT id, name, advertiser_name, market, file_name, status, erid_token, created_at FROM creatives WHERE id = $1`

	var c struct {
		ID             string    `json:"id"`
		Name           string    `json:"name"`
		AdvertiserName string    `json:"advertiser_name"`
		Market         string    `json:"market"`
		FileName       string    `json:"file_name"`
		Status         string    `json:"status"`
		ERIDToken      string    `json:"erid_token,omitempty"`
		CreatedAt      time.Time `json:"created_at"`
	}

	err := h.db.QueryRow(r.Context(), q, id).Scan(
		&c.ID, &c.Name, &c.AdvertiserName, &c.Market, &c.FileName, &c.Status, &c.ERIDToken, &c.CreatedAt,
	)
	if err != nil {
		http.Error(w, `{"error":"not found"}`, http.StatusNotFound)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(c)
}
