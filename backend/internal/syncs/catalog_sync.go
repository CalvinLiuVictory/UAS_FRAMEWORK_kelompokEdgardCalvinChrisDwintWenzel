package syncs

import (
    "context"
    "strings"

    "github.com/google/uuid"
    "github.com/jackc/pgx/v5/pgxpool"
    "github.com/org-tim/belio/backend/internal/concepts/community"
    "github.com/org-tim/belio/backend/internal/concepts/product"
    "github.com/org-tim/belio/backend/internal/db"
)

type CatalogItem struct {
    db.Product
    SellerName  string `json:"seller_name"`
    SellerEmail string `json:"seller_email"`
    IsVerified  bool   `json:"is_verified"`
    IsPromoted  bool   `json:"is_promoted"`
}

type CatalogResponse struct {
    Items        []CatalogItem `json:"items"`
    Total        int64         `json:"total"`
    Page         int           `json:"page"`
    TotalPages   int           `json:"total_pages"`
    HasCommunity bool          `json:"has_community"`
}

type CatalogSync struct {
    Pool      *pgxpool.Pool
    Product   *product.Service
    Community *community.Service
    Queries   *db.Queries
}

func intersectUUIDs(a, b []uuid.UUID) []uuid.UUID {
    set := make(map[uuid.UUID]bool, len(b))
    for _, id := range b {
        set[id] = true
    }
    res := make([]uuid.UUID, 0)
    for _, id := range a {
        if set[id] {
            res = append(res, id)
        }
    }
    return res
}

func (s *CatalogSync) Browse(ctx context.Context, userID *uuid.UUID, filter product.FilterParams, verifiedOnly, myCommunityOnly bool, sellerEmail string) (CatalogResponse, error) {
    var userCommID *uuid.UUID
    if userID != nil {
        if comm, err := s.Community.GetUserCommunity(ctx, *userID); err == nil {
            userCommID = &comm.ID
        }
    }

    verifiedIDs, _ := s.Queries.ListVerifiedSellerIDs(ctx)
    verifiedSet := make(map[uuid.UUID]bool, len(verifiedIDs))
    for _, id := range verifiedIDs {
        verifiedSet[id] = true
    }

    promotedIDs, _ := s.Queries.ListActivePromotedProductIDs(ctx)
    promotedSet := make(map[uuid.UUID]bool, len(promotedIDs))
    for _, id := range promotedIDs {
        promotedSet[id] = true
    }

    var allowedSellers []uuid.UUID
    filterBySeller := false

    if verifiedOnly {
        filterBySeller = true
        allowedSellers = append(allowedSellers, verifiedIDs...)
    }

    if myCommunityOnly && userCommID != nil {
        commMembers, _ := s.Community.MemberIDs(ctx, *userCommID)
        if !filterBySeller {
            filterBySeller = true
            allowedSellers = commMembers
        } else {
            allowedSellers = intersectUUIDs(allowedSellers, commMembers)
        }
    }

    trimmedEmail := strings.TrimSpace(sellerEmail)
    if trimmedEmail != "" && s.Pool != nil {
        emailMatched := make([]uuid.UUID, 0)
        rows, err := s.Pool.Query(ctx, `SELECT id FROM users WHERE deleted_at IS NULL AND email ILIKE '%' || $1 || '%'`, trimmedEmail)
        if err == nil {
            defer rows.Close()
            for rows.Next() {
                var uid uuid.UUID
                if scanErr := rows.Scan(&uid); scanErr == nil {
                    emailMatched = append(emailMatched, uid)
                }
            }
        }
        if !filterBySeller {
            filterBySeller = true
            allowedSellers = emailMatched
        } else {
            allowedSellers = intersectUUIDs(allowedSellers, emailMatched)
        }
    }

    if filterBySeller {
        if allowedSellers == nil {
            allowedSellers = []uuid.UUID{}
        }
        filter.SellerIDs = allowedSellers
    }

    res, err := s.Product.Search(ctx, filter)
    if err != nil {
        return CatalogResponse{}, err
    }

    type sellerMeta struct {
        name  string
        email string
    }
    sellerCache := map[uuid.UUID]sellerMeta{}
    items := make([]CatalogItem, 0, len(res.Items))
    for _, p := range res.Items {
        meta, ok := sellerCache[p.SellerID]
        if !ok {
            name := "Penjual kampus"
            email := ""
            if u, err := s.Queries.GetUserByID(ctx, p.SellerID); err == nil {
                name = u.Name
                email = u.Email
            } else if n, err := s.Queries.GetSellerName(ctx, p.SellerID); err == nil {
                name = n
            }
            meta = sellerMeta{name: name, email: email}
            sellerCache[p.SellerID] = meta
        }
        items = append(items, CatalogItem{
            Product:     p,
            SellerName:  meta.name,
            SellerEmail: meta.email,
            IsVerified:  verifiedSet[p.SellerID],
            IsPromoted:  promotedSet[p.ID],
        })
    }

    return CatalogResponse{
        Items:        items,
        Total:        res.Total,
        Page:         res.Page,
        TotalPages:   res.TotalPages,
        HasCommunity: userCommID != nil,
    }, nil
}