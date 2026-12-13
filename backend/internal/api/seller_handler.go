package api

import (
    "encoding/json"
    "fmt"
    "io"
    "net/http"
    "os"
    "path/filepath"
    "strings"
    "time"

    "github.com/go-chi/chi/v5"
    "github.com/google/uuid"
    "github.com/org-tim/belio/backend/internal/auth"
    "github.com/org-tim/belio/backend/internal/concepts/order"
    "github.com/org-tim/belio/backend/internal/concepts/product"
    "github.com/org-tim/belio/backend/internal/db"
)

type SellerHandler struct {
    Queries *db.Queries
    Product *product.Service
}

func saveUploadedImage(r *http.Request, formField, subDir string) (string, error) {
    if err := r.ParseMultipartForm(8 << 20); err != nil {
        return "", fmt.Errorf("ukuran file maksimal 8MB atau format multipart tidak valid")
    }
    file, header, err := r.FormFile(formField)
    if err != nil {
        return "", fmt.Errorf("file gambar wajib dipilih")
    }
    defer file.Close()

    ext := strings.ToLower(filepath.Ext(header.Filename))
    switch ext {
    case ".jpg", ".jpeg", ".png", ".webp":
    default:
        return "", fmt.Errorf("format gambar harus JPG, PNG, atau WebP")
    }

    dir := filepath.Join("uploads", subDir)
    if err := os.MkdirAll(dir, 0755); err != nil {
        return "", fmt.Errorf("gagal menyiapkan direktori unggahan")
    }

    filename := fmt.Sprintf("%s%s", uuid.New().String(), ext)
    dstPath := filepath.Join(dir, filename)
    dst, err := os.Create(dstPath)
    if err != nil {
        return "", fmt.Errorf("gagal menyimpan file gambar")
    }
    defer dst.Close()

    if _, err := io.Copy(dst, file); err != nil {
        return "", fmt.Errorf("gagal menulis isi file gambar")
    }

    return fmt.Sprintf("/uploads/%s/%s", subDir, filename), nil
}

func (h *SellerHandler) ListMyProducts(w http.ResponseWriter, r *http.Request) {
    claims := r.Context().Value(auth.UserContextKey).(*auth.Claims)
    items, err := h.Queries.ListProductsBySeller(r.Context(), claims.UserID)
    if err != nil {
        writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal memuat daftar produk"})
        return
    }
    if items == nil {
        items = []db.Product{}
    }
    writeJSON(w, http.StatusOK, map[string]any{"items": items})
}

func (h *SellerHandler) UploadProductImage(w http.ResponseWriter, r *http.Request) {
    publicURL, err := saveUploadedImage(r, "image_file", "products")
    if err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
        return
    }
    writeJSON(w, http.StatusCreated, map[string]string{"image_url": publicURL})
}

func (h *SellerHandler) CreateProduct(w http.ResponseWriter, r *http.Request) {
    claims := r.Context().Value(auth.UserContextKey).(*auth.Claims)
    var req struct {
        Title       string `json:"title"`
        Description string `json:"description"`
        Category    string `json:"category"`
        PriceIDR    int32  `json:"price_idr"`
        Stock       int32  `json:"stock"`
        ImageURL    string `json:"image_url"`
    }
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "format data tidak valid"})
        return
    }

    req.Title = strings.TrimSpace(req.Title)
    req.Description = strings.TrimSpace(req.Description)
    req.Category = strings.TrimSpace(req.Category)
    if req.Title == "" || req.Category == "" || req.PriceIDR <= 0 || req.Stock < 0 {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "judul, kategori, harga (> 0), dan stok (>= 0) wajib valid"})
        return
    }

    created, err := h.Queries.CreateSellerProduct(r.Context(), db.CreateSellerProductParams{
        SellerID:    claims.UserID,
        Title:       req.Title,
        Description: req.Description,
        Category:    req.Category,
        PriceIdr:    req.PriceIDR,
        Stock:       req.Stock,
        ImageUrl:    strings.TrimSpace(req.ImageURL),
    })
    if err != nil {
        writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal menyimpan produk"})
        return
    }
    writeJSON(w, http.StatusCreated, map[string]any{"product": created})
}

func (h *SellerHandler) UpdateProduct(w http.ResponseWriter, r *http.Request) {
    claims := r.Context().Value(auth.UserContextKey).(*auth.Claims)
    prodID, err := uuid.Parse(chi.URLParam(r, "id"))
    if err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "ID produk tidak valid"})
        return
    }

    var req struct {
        Title       string `json:"title"`
        Description string `json:"description"`
        Category    string `json:"category"`
        PriceIDR    int32  `json:"price_idr"`
        Stock       int32  `json:"stock"`
        ImageURL    string `json:"image_url"`
    }
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "format data tidak valid"})
        return
    }

    req.Title = strings.TrimSpace(req.Title)
    req.Category = strings.TrimSpace(req.Category)
    if req.Title == "" || req.Category == "" || req.PriceIDR <= 0 || req.Stock < 0 {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "judul, kategori, harga (> 0), dan stok (>= 0) wajib valid"})
        return
    }

    updated, err := h.Queries.UpdateSellerProduct(r.Context(), db.UpdateSellerProductParams{
        ID:          prodID,
        SellerID:    claims.UserID,
        Title:       req.Title,
        Description: strings.TrimSpace(req.Description),
        Category:    req.Category,
        PriceIdr:    req.PriceIDR,
        Stock:       req.Stock,
        ImageUrl:    strings.TrimSpace(req.ImageURL),
    })
    if err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "produk tidak ditemukan atau sedang diturunkan admin"})
        return
    }
    writeJSON(w, http.StatusOK, map[string]any{"product": updated})
}

func (h *SellerHandler) DeleteProduct(w http.ResponseWriter, r *http.Request) {
    claims := r.Context().Value(auth.UserContextKey).(*auth.Claims)
    prodID, err := uuid.Parse(chi.URLParam(r, "id"))
    if err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "ID produk tidak valid"})
        return
    }
    if err := h.Queries.SoftDeleteSellerProduct(r.Context(), db.SoftDeleteSellerProductParams{
        ID:       prodID,
        SellerID: claims.UserID,
    }); err != nil {
        writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal menghapus produk"})
        return
    }
    writeJSON(w, http.StatusOK, map[string]string{"message": "produk dihapus"})
}

func (h *SellerHandler) ListMyOrders(w http.ResponseWriter, r *http.Request) {
    claims := r.Context().Value(auth.UserContextKey).(*auth.Claims)
    orders, err := h.Queries.ListOrdersBySeller(r.Context(), claims.UserID)
    if err != nil {
        writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal memuat pesanan masuk"})
        return
    }

    type sellerOrderWithItems struct {
        db.ListOrdersBySellerRow
        Items []db.OrderItem `json:"items"`
    }

    result := make([]sellerOrderWithItems, 0, len(orders))
    for _, o := range orders {
        items, _ := h.Queries.ListOrderItemsByOrderID(r.Context(), o.ID)
        if items == nil {
            items = []db.OrderItem{}
        }
        result = append(result, sellerOrderWithItems{
            ListOrdersBySellerRow: o,
            Items:                 items,
        })
    }
    writeJSON(w, http.StatusOK, map[string]any{"orders": result})
}

func (h *SellerHandler) UpdateOrderStatus(w http.ResponseWriter, r *http.Request) {
    claims := r.Context().Value(auth.UserContextKey).(*auth.Claims)
    orderID, err := uuid.Parse(chi.URLParam(r, "id"))
    if err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "ID pesanan tidak valid"})
        return
    }

    var req struct {
        Status string `json:"status"`
    }
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "format data tidak valid"})
        return
    }

    existing, err := h.Queries.GetOrderByIDForSeller(r.Context(), db.GetOrderByIDForSellerParams{
        ID:       orderID,
        SellerID: claims.UserID,
    })
    if err != nil {
        writeJSON(w, http.StatusNotFound, map[string]string{"error": "pesanan tidak ditemukan"})
        return
    }

    if existing.Status == "Menunggu Pembayaran" && req.Status == "Diproses" {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "konfirmasi pembayaran wajib dilakukan terlebih dahulu sebelum menerima pesanan"})
        return
    }

    if err := order.ValidateStatusTransition(existing.Status, req.Status); err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
        return
    }

    updated, err := h.Queries.UpdateOrderStatus(r.Context(), db.UpdateOrderStatusParams{
        ID:     orderID,
        Status: req.Status,
    })
    if err != nil {
        writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal memperbarui status pesanan"})
        return
    }
    writeJSON(w, http.StatusOK, map[string]any{"order": updated})
}

func (h *SellerHandler) GetVerification(w http.ResponseWriter, r *http.Request) {
    claims := r.Context().Value(auth.UserContextKey).(*auth.Claims)
    v, err := h.Queries.GetSellerVerificationBySellerID(r.Context(), claims.UserID)
    if err != nil {
        writeJSON(w, http.StatusOK, map[string]any{"verification": nil})
        return
    }
    writeJSON(w, http.StatusOK, map[string]any{"verification": v})
}

func (h *SellerHandler) saveVerificationEvidence(w http.ResponseWriter, r *http.Request, sellerID uuid.UUID, evidenceURL string) {
    existing, err := h.Queries.GetSellerVerificationBySellerID(r.Context(), sellerID)
    if err == nil {
        if existing.Status == "Disetujui" {
            writeJSON(w, http.StatusBadRequest, map[string]string{"error": "akun penjual sudah terverifikasi"})
            return
        }
        updated, err := h.Queries.ResubmitSellerVerification(r.Context(), db.ResubmitSellerVerificationParams{
            ID:          existing.ID,
            EvidenceUrl: evidenceURL,
        })
        if err != nil {
            writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal mengirim ulang verifikasi"})
            return
        }
        writeJSON(w, http.StatusOK, map[string]any{"verification": updated})
        return
    }

    created, err := h.Queries.InsertSellerVerification(r.Context(), db.InsertSellerVerificationParams{
        SellerID:    sellerID,
        EvidenceUrl: evidenceURL,
    })
    if err != nil {
        writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal mengajukan verifikasi"})
        return
    }
    writeJSON(w, http.StatusCreated, map[string]any{"verification": created})
}

func (h *SellerHandler) UploadVerificationKTP(w http.ResponseWriter, r *http.Request) {
    claims := r.Context().Value(auth.UserContextKey).(*auth.Claims)
    publicURL, err := saveUploadedImage(r, "ktp_file", "ktp")
    if err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
        return
    }
    h.saveVerificationEvidence(w, r, claims.UserID, publicURL)
}

func (h *SellerHandler) SubmitVerification(w http.ResponseWriter, r *http.Request) {
    claims := r.Context().Value(auth.UserContextKey).(*auth.Claims)
    var req struct {
        EvidenceURL string `json:"evidence_url"`
    }
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "format data tidak valid"})
        return
    }
    req.EvidenceURL = strings.TrimSpace(req.EvidenceURL)
    if req.EvidenceURL == "" {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "foto KTP penjual wajib diunggah"})
        return
    }
    h.saveVerificationEvidence(w, r, claims.UserID, req.EvidenceURL)
}

func (h *SellerHandler) ListPromotions(w http.ResponseWriter, r *http.Request) {
    claims := r.Context().Value(auth.UserContextKey).(*auth.Claims)
    promos, err := h.Queries.ListPromotionsBySeller(r.Context(), claims.UserID)
    if err != nil {
        writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal memuat daftar promosi"})
        return
    }
    if promos == nil {
        promos = []db.ListPromotionsBySellerRow{}
    }
    writeJSON(w, http.StatusOK, map[string]any{"items": promos})
}

func (h *SellerHandler) CreatePromotion(w http.ResponseWriter, r *http.Request) {
    claims := r.Context().Value(auth.UserContextKey).(*auth.Claims)
    var req struct {
        ProductID    string `json:"product_id"`
        DurationDays int    `json:"duration_days"`
    }
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "format data tidak valid"})
        return
    }
    prodID, err := uuid.Parse(req.ProductID)
    if err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "pilih produk yang valid"})
        return
    }
    if req.DurationDays < 1 || req.DurationDays > 30 {
        req.DurationDays = 7
    }

    p, err := h.Product.Get(r.Context(), prodID)
    if err != nil || p.SellerID != claims.UserID || p.Status != "active" {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "produk tidak valid atau tidak aktif"})
        return
    }

    now := time.Now().UTC()
    promo, err := h.Queries.CreateSellerPromotion(r.Context(), db.CreateSellerPromotionParams{
        SellerID:  claims.UserID,
        ProductID: prodID,
        StartsAt:  now,
        EndsAt:    now.Add(time.Duration(req.DurationDays) * 24 * time.Hour),
    })
    if err != nil {
        writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal mengaktifkan promosi"})
        return
    }
    writeJSON(w, http.StatusCreated, map[string]any{"promotion": promo})
}