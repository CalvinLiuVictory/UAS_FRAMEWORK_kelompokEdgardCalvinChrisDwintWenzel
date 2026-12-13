package api

import (
    "net/http"
    "strconv"

    "github.com/google/uuid"
    "github.com/org-tim/belio/backend/internal/auth"
    "github.com/org-tim/belio/backend/internal/concepts/product"
    "github.com/org-tim/belio/backend/internal/syncs"
)

type CatalogHandler struct {
    Sync *syncs.CatalogSync
}

func (h *CatalogHandler) ListProducts(w http.ResponseWriter, r *http.Request) {
    q := r.URL.Query()
    page, _ := strconv.Atoi(q.Get("page"))
    limit, _ := strconv.Atoi(q.Get("limit"))

    var minPrice, maxPrice *int32
    if v, err := strconv.Atoi(q.Get("min_price")); err == nil && v > 0 {
        val := int32(v)
        minPrice = &val
    }
    if v, err := strconv.Atoi(q.Get("max_price")); err == nil && v > 0 {
        val := int32(v)
        maxPrice = &val
    }

    var userID *uuid.UUID
    if claims, ok := r.Context().Value(auth.UserContextKey).(*auth.Claims); ok {
        userID = &claims.UserID
    }

    resp, err := h.Sync.Browse(
        r.Context(),
        userID,
        product.FilterParams{
            Query:    q.Get("q"),
            Category: q.Get("category"),
            MinPrice: minPrice,
            MaxPrice: maxPrice,
            Page:     page,
            Limit:    limit,
        },
        q.Get("verified") == "true",
        q.Get("my_community") == "true",
        q.Get("seller_email"),
    )
    if err != nil {
        writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "gagal memuat katalog produk"})
        return
    }

    writeJSON(w, http.StatusOK, resp)
}