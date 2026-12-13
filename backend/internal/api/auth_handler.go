package api

import (
    "encoding/json"
    "net/http"
    "strings"

    "github.com/go-playground/validator/v10"
    "github.com/google/uuid"
    "github.com/org-tim/belio/backend/internal/auth"
    "github.com/org-tim/belio/backend/internal/db"
)

type AuthHandler struct {
    Queries   *db.Queries
    JWTSecret string
    Validate  *validator.Validate
    IsProd    bool
}

type registerReq struct {
    Name         string `json:"name" validate:"required,min=2,max=100"`
    Email        string `json:"email" validate:"required,email"`
    Password     string `json:"password" validate:"required,min=8,max=72"`
    Role         string `json:"role" validate:"required,oneof=buyer seller"`
    AgreePrivacy bool   `json:"agree_privacy" validate:"eq=true"`
}

type loginReq struct {
    Email    string `json:"email" validate:"required,email"`
    Password string `json:"password" validate:"required"`
}

func writeJSON(w http.ResponseWriter, status int, data any) {
    w.Header().Set("Content-Type", "application/json")
    w.WriteHeader(status)
    _ = json.NewEncoder(w).Encode(data)
}

func (h *AuthHandler) Register(w http.ResponseWriter, r *http.Request) {
    r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
    var req registerReq
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "format data tidak valid"})
        return
    }
    req.Email = strings.ToLower(strings.TrimSpace(req.Email))
    if err := h.Validate.Struct(req); err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "periksa kembali isian nama, email, kata sandi (min 8 karakter), dan persetujuan privasi"})
        return
    }

    if req.Role == "seller" && !strings.HasSuffix(req.Email, "@kampus.ac.id") {
        writeJSON(w, http.StatusBadRequest, map[string]string{
            "error": "Pendaftaran penjual khusus menggunakan email kampus (@kampus.ac.id).",
        })
        return
    }

    hash, err := auth.HashPassword(req.Password)
    if err != nil {
        writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal memproses kata sandi"})
        return
    }

    verifyToken := uuid.NewString()
    user, err := h.Queries.CreateUser(r.Context(), db.CreateUserParams{
        Name:         strings.TrimSpace(req.Name),
        Email:        req.Email,
        PasswordHash: hash,
        Role:         req.Role,
        VerifyToken:  &verifyToken,
    })
    if err != nil {
        writeJSON(w, http.StatusConflict, map[string]string{"error": "email sudah terdaftar"})
        return
    }

    _ = h.Queries.InitUserPreference(r.Context(), user.ID)

    writeJSON(w, http.StatusCreated, map[string]any{
        "message":      "Akun dibuat. Silakan cek email untuk verifikasi.",
        "email":        user.Email,
        "verify_token": verifyToken,
    })
}

func (h *AuthHandler) VerifyEmail(w http.ResponseWriter, r *http.Request) {
    token := r.URL.Query().Get("token")
    if token == "" {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "token verifikasi tidak ditemukan"})
        return
    }

    user, err := h.Queries.VerifyUserEmail(r.Context(), &token)
    if err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "tautan verifikasi tidak valid atau sudah digunakan"})
        return
    }

    var joinedCommunity any = nil
    parts := strings.Split(user.Email, "@")
    if len(parts) == 2 {
        if comm, err := h.Queries.GetCommunityByDomain(r.Context(), parts[1]); err == nil {
            _ = h.Queries.JoinCommunity(r.Context(), db.JoinCommunityParams{
                UserID:      user.ID,
                CommunityID: comm.ID,
            })
            joinedCommunity = comm
        }
    }

    writeJSON(w, http.StatusOK, map[string]any{
        "message":   "Email terverifikasi, silakan masuk.",
        "community": joinedCommunity,
    })
}

func (h *AuthHandler) Login(w http.ResponseWriter, r *http.Request) {
    r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
    var req loginReq
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "format data tidak valid"})
        return
    }
    req.Email = strings.ToLower(strings.TrimSpace(req.Email))

    user, err := h.Queries.GetUserByEmail(r.Context(), req.Email)
    if err != nil || !auth.CheckPassword(user.PasswordHash, req.Password) {
        writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "Email atau kata sandi salah."})
        return
    }
    if !user.EmailVerified {
        writeJSON(w, http.StatusForbidden, map[string]string{"error": "Email belum diverifikasi. Silakan klik tautan verifikasi terlebih dahulu."})
        return
    }

    signedJWT, err := auth.GenerateToken(h.JWTSecret, user.ID, user.Role)
    if err != nil {
        writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal membuat sesi"})
        return
    }

    http.SetCookie(w, &http.Cookie{
        Name:     "belio_session",
        Value:    signedJWT,
        Path:     "/",
        HttpOnly: true,
        Secure:   h.IsProd,
        SameSite: http.SameSiteLaxMode,
        MaxAge:   86400 * 7,
    })

    writeJSON(w, http.StatusOK, map[string]any{
        "user": map[string]any{
            "id":    user.ID,
            "name":  user.Name,
            "email": user.Email,
            "role":  user.Role,
        },
    })
}

func (h *AuthHandler) Logout(w http.ResponseWriter, r *http.Request) {
    http.SetCookie(w, &http.Cookie{
        Name:     "belio_session",
        Value:    "",
        Path:     "/",
        HttpOnly: true,
        Secure:   h.IsProd,
        SameSite: http.SameSiteLaxMode,
        MaxAge:   -1,
    })
    writeJSON(w, http.StatusOK, map[string]string{"message": "berhasil keluar"})
}

func (h *AuthHandler) Me(w http.ResponseWriter, r *http.Request) {
    claims := r.Context().Value(auth.UserContextKey).(*auth.Claims)
    user, err := h.Queries.GetUserByID(r.Context(), claims.UserID)
    if err != nil {
        writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "pengguna tidak ditemukan"})
        return
    }

    var community any = nil
    if comm, err := h.Queries.GetUserCommunity(r.Context(), user.ID); err == nil {
        community = comm
    }

    writeJSON(w, http.StatusOK, map[string]any{
        "user":      user,
        "community": community,
    })
}