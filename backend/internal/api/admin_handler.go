package api

import (
	"encoding/json"
	"errors"
	"net/http"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/org-tim/belio/backend/internal/auth"
	"github.com/org-tim/belio/backend/internal/db"
)

type AdminHandler struct {
	Queries *db.Queries
}

func (h *AdminHandler) ListProducts(w http.ResponseWriter, r *http.Request) {
	items, err := h.Queries.ListAllProductsForAdmin(r.Context())
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal memuat daftar produk"})
		return
	}
	if items == nil {
		items = []db.ListAllProductsForAdminRow{}
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items})
}

func (h *AdminHandler) TakedownProduct(w http.ResponseWriter, r *http.Request) {
	prodID, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "ID produk tidak valid"})
		return
	}
	var req struct {
		Reason string `json:"reason"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "format data tidak valid"})
		return
	}
	req.Reason = strings.TrimSpace(req.Reason)
	if req.Reason == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "alasan takedown wajib diisi"})
		return
	}

	updated, err := h.Queries.AdminSetProductTakedown(r.Context(), db.AdminSetProductTakedownParams{
		ID:             prodID,
		TakedownReason: &req.Reason,
	})
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "produk tidak ditemukan"})
			return
		}
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "DB error: " + err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"product": updated})
}

func (h *AdminHandler) RestoreProduct(w http.ResponseWriter, r *http.Request) {
	prodID, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "ID produk tidak valid"})
		return
	}
	updated, err := h.Queries.AdminRestoreProduct(r.Context(), prodID)
	if err != nil {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "produk tidak ditemukan"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"product": updated})
}

func (h *AdminHandler) ListVerifications(w http.ResponseWriter, r *http.Request) {
	items, err := h.Queries.ListSellerVerificationsForAdmin(r.Context())
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal memuat pengajuan verifikasi"})
		return
	}
	if items == nil {
		items = []db.ListSellerVerificationsForAdminRow{}
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items})
}

func (h *AdminHandler) ReviewVerification(w http.ResponseWriter, r *http.Request) {
	claims := r.Context().Value(auth.UserContextKey).(*auth.Claims)
	verID, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "ID verifikasi tidak valid"})
		return
	}
	var req struct {
		Status       string `json:"status"`
		RejectReason string `json:"reject_reason"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "format data tidak valid"})
		return
	}
	if req.Status != "Disetujui" && req.Status != "Ditolak" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "status harus Disetujui atau Ditolak"})
		return
	}
	var rejectPtr *string
	if req.Status == "Ditolak" {
		trimmed := strings.TrimSpace(req.RejectReason)
		if trimmed == "" {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "alasan penolakan wajib diisi"})
			return
		}
		rejectPtr = &trimmed
	}

	updated, err := h.Queries.AdminReviewSellerVerification(r.Context(), db.AdminReviewSellerVerificationParams{
		ID:           verID,
		Status:       req.Status,
		RejectReason: rejectPtr,
		ReviewedBy:   pgtype.UUID{Bytes: claims.UserID, Valid: true},
	})
	if err != nil {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "data verifikasi tidak ditemukan"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"verification": updated})
}

func (h *AdminHandler) GetPromotionSetting(w http.ResponseWriter, r *http.Request) {
	setting, err := h.Queries.GetPromotionSetting(r.Context())
	if err != nil {
		writeJSON(w, http.StatusOK, map[string]any{"setting": map[string]any{"id": 1, "small_seller_share_pct": 40}})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"setting": setting})
}

func (h *AdminHandler) UpdatePromotionSetting(w http.ResponseWriter, r *http.Request) {
	var req struct {
		ID                  int32 `json:"id"`
		SmallSellerSharePct int32 `json:"small_seller_share_pct"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "format data tidak valid"})
		return
	}
	if req.ID == 0 {
		req.ID = 1
	}
	if req.SmallSellerSharePct < 0 || req.SmallSellerSharePct > 100 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "persentase kuota harus antara 0 - 100"})
		return
	}
	updated, err := h.Queries.UpdatePromotionSetting(r.Context(), db.UpdatePromotionSettingParams{
		ID:                  req.ID,
		SmallSellerSharePct: req.SmallSellerSharePct,
	})
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal memperbarui pengaturan promosi"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"setting": updated})
}
