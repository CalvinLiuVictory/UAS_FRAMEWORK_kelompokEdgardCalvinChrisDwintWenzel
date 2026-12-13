package api

import (
    "encoding/json"
    "net/http"
    "strings"

    "github.com/go-chi/chi/v5"
    "github.com/google/uuid"
    "github.com/jackc/pgx/v5/pgtype"
    "github.com/org-tim/belio/backend/internal/auth"
    "github.com/org-tim/belio/backend/internal/concepts/cart"
    "github.com/org-tim/belio/backend/internal/concepts/order"
    "github.com/org-tim/belio/backend/internal/concepts/product"
    "github.com/org-tim/belio/backend/internal/db"
    "github.com/org-tim/belio/backend/internal/syncs"
)

type CommerceHandler struct {
    Queries      *db.Queries
    Product      *product.Service
    Cart         *cart.Service
    Order        *order.Service
    CheckoutSync *syncs.CheckoutSync
}

func (h *CommerceHandler) GetProductDetail(w http.ResponseWriter, r *http.Request) {
    id, err := uuid.Parse(chi.URLParam(r, "id"))
    if err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "ID produk tidak valid"})
        return
    }

    p, err := h.Product.Get(r.Context(), id)
    if err != nil || p.Status != "active" {
        writeJSON(w, http.StatusNotFound, map[string]string{"error": "produk tidak ditemukan"})
        return
    }

    sellerName := "Penjual kampus"
    sellerEmail := ""
    if u, err := h.Queries.GetUserByID(r.Context(), p.SellerID); err == nil {
        sellerName = u.Name
        sellerEmail = u.Email
    } else if n, err := h.Queries.GetSellerName(r.Context(), p.SellerID); err == nil {
        sellerName = n
    }

    isVerified := false
    if status, err := h.Queries.GetSellerVerificationStatus(r.Context(), p.SellerID); err == nil && status == "Disetujui" {
        isVerified = true
    }

    isPromoted, _ := h.Queries.IsProductPromoted(r.Context(), p.ID)

    reviews, err := h.Queries.ListReviewsByProductID(r.Context(), p.ID)
    if err != nil || reviews == nil {
        reviews = []db.ListReviewsByProductIDRow{}
    }

    var sumRating int32
    for _, rev := range reviews {
        sumRating += rev.Rating
    }
    var avgRating float64
    if len(reviews) > 0 {
        avgRating = float64(sumRating) / float64(len(reviews))
    }

    writeJSON(w, http.StatusOK, map[string]any{
        "product":      p,
        "seller_name":  sellerName,
        "seller_email": sellerEmail,
        "is_verified":  isVerified,
        "is_promoted":  isPromoted,
        "reviews":      reviews,
        "review_count": len(reviews),
        "avg_rating":   avgRating,
    })
}

func (h *CommerceHandler) ListHandoverPoints(w http.ResponseWriter, r *http.Request) {
    points, err := h.Queries.ListHandoverPoints(r.Context())
    if err != nil {
        writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal memuat titik temu COD"})
        return
    }
    writeJSON(w, http.StatusOK, map[string]any{"items": points})
}

func (h *CommerceHandler) GetCart(w http.ResponseWriter, r *http.Request) {
    claims := r.Context().Value(auth.UserContextKey).(*auth.Claims)
    items, err := h.Cart.List(r.Context(), claims.UserID)
    if err != nil {
        writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal memuat keranjang"})
        return
    }
    writeJSON(w, http.StatusOK, map[string]any{
        "items":        items,
        "subtotal_idr": cart.CalculateSubtotal(items),
    })
}

func (h *CommerceHandler) AddToCart(w http.ResponseWriter, r *http.Request) {
    claims := r.Context().Value(auth.UserContextKey).(*auth.Claims)
    var req struct {
        ProductID string `json:"product_id"`
        Quantity  int32  `json:"quantity"`
    }
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "format data tidak valid"})
        return
    }
    prodID, err := uuid.Parse(req.ProductID)
    if err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "ID produk tidak valid"})
        return
    }
    p, err := h.Product.Get(r.Context(), prodID)
    if err != nil || p.Status != "active" {
        writeJSON(w, http.StatusNotFound, map[string]string{"error": "produk tidak tersedia"})
        return
    }
    if p.SellerID == claims.UserID {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "tidak dapat membeli produk milik sendiri"})
        return
    }
    if err := h.Cart.Add(r.Context(), claims.UserID, prodID, req.Quantity, p.Stock); err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
        return
    }
    writeJSON(w, http.StatusCreated, map[string]string{"message": "produk ditambahkan ke keranjang"})
}

func (h *CommerceHandler) UpdateCartItem(w http.ResponseWriter, r *http.Request) {
    claims := r.Context().Value(auth.UserContextKey).(*auth.Claims)
    prodID, err := uuid.Parse(chi.URLParam(r, "product_id"))
    if err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "ID produk tidak valid"})
        return
    }
    var req struct {
        Quantity int32 `json:"quantity"`
    }
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "format data tidak valid"})
        return
    }
    p, err := h.Product.Get(r.Context(), prodID)
    if err != nil {
        writeJSON(w, http.StatusNotFound, map[string]string{"error": "produk tidak ditemukan"})
        return
    }
    if err := h.Cart.SetQuantity(r.Context(), claims.UserID, prodID, req.Quantity, p.Stock); err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
        return
    }
    writeJSON(w, http.StatusOK, map[string]string{"message": "jumlah diperbarui"})
}

func (h *CommerceHandler) RemoveCartItem(w http.ResponseWriter, r *http.Request) {
    claims := r.Context().Value(auth.UserContextKey).(*auth.Claims)
    prodID, err := uuid.Parse(chi.URLParam(r, "product_id"))
    if err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "ID produk tidak valid"})
        return
    }
    if err := h.Cart.Remove(r.Context(), claims.UserID, prodID); err != nil {
        writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal menghapus item"})
        return
    }
    writeJSON(w, http.StatusOK, map[string]string{"message": "item dihapus dari keranjang"})
}

func (h *CommerceHandler) Checkout(w http.ResponseWriter, r *http.Request) {
    claims := r.Context().Value(auth.UserContextKey).(*auth.Claims)
    var req struct {
        HandoverPointID string `json:"handover_point_id"`
        PaymentMethod   string `json:"payment_method"`
        Notes           string `json:"notes"`
    }
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "pilih titik temu COD terlebih dahulu"})
        return
    }
    hpID, err := uuid.Parse(req.HandoverPointID)
    if err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "titik temu COD tidak valid"})
        return
    }

    orders, err := h.CheckoutSync.CheckoutCOD(r.Context(), claims.UserID, hpID, req.PaymentMethod, req.Notes)
    if err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
        return
    }
    msg := "Pesanan COD berhasil dibuat dan langsung menunggu penerimaan penjual!"
    if req.PaymentMethod == "transfer_sim" {
        msg = "Pesanan dibuat! Silakan lakukan konfirmasi pembayaran agar pesanan dapat diterima penjual."
    }
    writeJSON(w, http.StatusCreated, map[string]any{
        "message": msg,
        "orders":  orders,
    })
}

func (h *CommerceHandler) ConfirmPayment(w http.ResponseWriter, r *http.Request) {
    claims := r.Context().Value(auth.UserContextKey).(*auth.Claims)
    orderID, err := uuid.Parse(chi.URLParam(r, "id"))
    if err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "ID pesanan tidak valid"})
        return
    }

    ord, err := h.Queries.GetOrderForBuyerReview(r.Context(), db.GetOrderForBuyerReviewParams{
        ID:      orderID,
        BuyerID: claims.UserID,
    })
    if err != nil {
        writeJSON(w, http.StatusNotFound, map[string]string{"error": "pesanan tidak ditemukan"})
        return
    }
    if ord.PaymentMethod == "cod" {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "pesanan COD tidak memerlukan konfirmasi pembayaran"})
        return
    }
    if ord.Status != "Menunggu Pembayaran" {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "pembayaran pesanan ini sudah dikonfirmasi atau tidak dalam status menunggu pembayaran"})
        return
    }

    updated, err := h.Queries.UpdateOrderStatus(r.Context(), db.UpdateOrderStatusParams{
        ID:     orderID,
        Status: "Menunggu",
    })
    if err != nil {
        writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal mengonfirmasi pembayaran"})
        return
    }
    writeJSON(w, http.StatusOK, map[string]any{
        "message": "Pembayaran berhasil dikonfirmasi. Menunggu penjual menerima pesanan.",
        "order":   updated,
    })
}

func (h *CommerceHandler) ListBuyerOrders(w http.ResponseWriter, r *http.Request) {
    claims := r.Context().Value(auth.UserContextKey).(*auth.Claims)
    orders, err := h.Order.ListByBuyer(r.Context(), claims.UserID)
    if err != nil {
        writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal memuat pesanan"})
        return
    }

    type orderWithItems struct {
        db.ListOrdersByBuyerRow
        Items  []db.OrderItem `json:"items"`
        Review *db.Review     `json:"review"`
    }

    result := make([]orderWithItems, 0, len(orders))
    for _, o := range orders {
        items, _ := h.Queries.ListOrderItemsByOrderID(r.Context(), o.ID)
        if items == nil {
            items = []db.OrderItem{}
        }
        var revPtr *db.Review
        if rev, err := h.Queries.GetReviewByOrderID(r.Context(), o.ID); err == nil {
            revCopy := rev
            revPtr = &revCopy
        }
        result = append(result, orderWithItems{
            ListOrdersByBuyerRow: o,
            Items:                items,
            Review:               revPtr,
        })
    }

    writeJSON(w, http.StatusOK, map[string]any{"orders": result})
}

func (h *CommerceHandler) CreateOrderReview(w http.ResponseWriter, r *http.Request) {
    claims := r.Context().Value(auth.UserContextKey).(*auth.Claims)
    orderID, err := uuid.Parse(chi.URLParam(r, "id"))
    if err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "ID pesanan tidak valid"})
        return
    }

    var req struct {
        ProductID string `json:"product_id"`
        Rating    int32  `json:"rating"`
        Comment   string `json:"comment"`
    }
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "format data tidak valid"})
        return
    }

    req.Comment = strings.TrimSpace(req.Comment)
    if req.Rating < 1 || req.Rating > 5 {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "rating harus antara 1 sampai 5"})
        return
    }
    if req.Comment == "" {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "komentar ulasan wajib diisi"})
        return
    }

    ord, err := h.Queries.GetOrderForBuyerReview(r.Context(), db.GetOrderForBuyerReviewParams{
        ID:      orderID,
        BuyerID: claims.UserID,
    })
    if err != nil {
        writeJSON(w, http.StatusNotFound, map[string]string{"error": "pesanan tidak ditemukan"})
        return
    }
    if ord.Status != "Diterima" {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "ulasan hanya dapat dikirim setelah pesanan berstatus Diterima"})
        return
    }

    if _, err := h.Queries.GetReviewByOrderID(r.Context(), orderID); err == nil {
        writeJSON(w, http.StatusConflict, map[string]string{"error": "pesanan ini sudah pernah diulas"})
        return
    }

    items, err := h.Queries.ListItemsForOrderReview(r.Context(), orderID)
    if err != nil || len(items) == 0 {
        writeJSON(w, http.StatusBadRequest, map[string]string{"error": "item pesanan tidak ditemukan"})
        return
    }

    targetProductID := items[0].ProductID
    if req.ProductID != "" {
        parsedProdID, err := uuid.Parse(req.ProductID)
        if err != nil {
            writeJSON(w, http.StatusBadRequest, map[string]string{"error": "ID produk tidak valid"})
            return
        }
        found := false
        for _, it := range items {
            if it.ProductID == parsedProdID {
                found = true
                targetProductID = parsedProdID
                break
            }
        }
        if !found {
            writeJSON(w, http.StatusBadRequest, map[string]string{"error": "produk tidak termasuk dalam pesanan ini"})
            return
        }
    }

    rev, err := h.Queries.CreateReview(r.Context(), db.CreateReviewParams{
        OrderID:   orderID,
        ProductID: targetProductID,
        BuyerID:   pgtype.UUID{Bytes: claims.UserID, Valid: true},
        Rating:    req.Rating,
        Comment:   req.Comment,
    })
    if err != nil {
        writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal menyimpan ulasan"})
        return
    }

    writeJSON(w, http.StatusCreated, map[string]any{"review": rev})
}