package api

import (
    "encoding/json"
    "net/http"

    "github.com/jackc/pgx/v5/pgtype"
    "github.com/jackc/pgx/v5/pgxpool"
    "github.com/org-tim/belio/backend/internal/auth"
    "github.com/org-tim/belio/backend/internal/db"
)

type ProfileHandler struct {
    Pool    *pgxpool.Pool
    Queries *db.Queries
}

func (h *ProfileHandler) GetProfile(w http.ResponseWriter, r *http.Request) {
    claims := r.Context().Value(auth.UserContextKey).(*auth.Claims)

    user, err := h.Queries.GetActiveUserByID(r.Context(), claims.UserID)
    if err != nil {
        writeJSON(w, http.StatusNotFound, map[string]string{"error": "pengguna tidak ditemukan"})
        return
    }

    pref, err := h.Queries.GetUserPreference(r.Context(), claims.UserID)
    if err != nil {
        writeJSON(w, http.StatusOK, map[string]any{
            "user": user,
            "preference": map[string]any{
                "user_id":                 claims.UserID,
                "personalization_enabled": false,
                "promo_notifications":     "off",
            },
        })
        return
    }

    writeJSON(w, http.StatusOK, map[string]any{
        "user":       user,
        "preference": pref,
    })
}

func (h *ProfileHandler) UpdatePreferences(w http.ResponseWriter, r *http.Request) {
    claims := r.Context().Value(auth.UserContextKey).(*auth.Claims)

    var req struct {
        PersonalizationEnabled bool   `json:"personalization_enabled"`
        PromoNotifications     string `json:"promo_notifications"`
    }
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "format data tidak valid"})
        return
    }

    if req.PromoNotifications != "off" && req.PromoNotifications != "weekly" && req.PromoNotifications != "every_promo" {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "pilihan notifikasi promo tidak valid"})
        return
    }

    pref, err := h.Queries.UpsertUserPreference(r.Context(), db.UpsertUserPreferenceParams{
        UserID:                 claims.UserID,
        PersonalizationEnabled: req.PersonalizationEnabled,
        PromoNotifications:     req.PromoNotifications,
    })
    if err != nil {
        writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal menyimpan preferensi privasi"})
        return
    }

    writeJSON(w, http.StatusOK, map[string]any{
        "message":    "Preferensi privasi berhasil diperbarui",
        "preference": pref,
    })
}

func (h *ProfileHandler) DeleteAccount(w http.ResponseWriter, r *http.Request) {
    claims := r.Context().Value(auth.UserContextKey).(*auth.Claims)

    tx, err := h.Pool.Begin(r.Context())
    if err != nil {
        writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal memulai transaksi"})
        return
    }
    defer tx.Rollback(r.Context())

    qtx := h.Queries.WithTx(tx)
    if err := qtx.AnonymizeUserReviews(r.Context(), pgtype.UUID{Bytes: claims.UserID, Valid: true}); err != nil {
        writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal menganonimkan ulasan"})
        return
    }
    if err := qtx.SoftDeleteUser(r.Context(), claims.UserID); err != nil {
        writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal menonaktifkan akun"})
        return
    }

    if err := tx.Commit(r.Context()); err != nil {
        writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal menyelesaikan penghapusan akun"})
        return
    }

    http.SetCookie(w, &http.Cookie{
        Name:     "belio_session",
        Value:    "",
        Path:     "/",
        MaxAge:   -1,
        HttpOnly: true,
        SameSite: http.SameSiteLaxMode,
    })

    writeJSON(w, http.StatusOK, map[string]string{
        "message": "Akun Anda telah dinonaktifkan dan riwayat ulasan telah dianonimkan.",
    })
}