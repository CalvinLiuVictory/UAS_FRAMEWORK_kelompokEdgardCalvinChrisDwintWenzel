package order

import (
    "context"
    "errors"

    "github.com/google/uuid"
    "github.com/org-tim/belio/backend/internal/db"
)

var (
    ErrNoItems           = errors.New("pesanan minimal memiliki 1 item")
    ErrNegativeFee       = errors.New("biaya titik temu tidak boleh negatif")
    ErrSelfPurchase      = errors.New("penjual tidak dapat membeli produknya sendiri")
    ErrInvalidTransition = errors.New("perubahan status pesanan tidak valid")
)

type Service struct {
    q *db.Queries
}

func NewService(q *db.Queries) *Service {
    return &Service{q: q}
}

func ValidateCheckout(buyerID, sellerID uuid.UUID, itemCount int, feeIDR int32) error {
    if itemCount <= 0 {
        return ErrNoItems
    }
    if feeIDR < 0 {
        return ErrNegativeFee
    }
    if buyerID == sellerID {
        return ErrSelfPurchase
    }
    return nil
}

func ValidateStatusTransition(from, to string) error {
    allowed := map[string]map[string]bool{
        "Menunggu Pembayaran": {"Menunggu": true, "Dibatalkan": true},
        "Menunggu":            {"Diproses": true, "Dibatalkan": true},
        "Diproses":            {"Siap": true, "Dibatalkan": true},
        "Siap":                {"Diterima": true},
    }
    if next, ok := allowed[from]; ok && next[to] {
        return nil
    }
    return ErrInvalidTransition
}

func (s *Service) ListByBuyer(ctx context.Context, buyerID uuid.UUID) ([]db.ListOrdersByBuyerRow, error) {
    rows, err := s.q.ListOrdersByBuyer(ctx, buyerID)
    if err != nil {
        return nil, err
    }
    if rows == nil {
        return []db.ListOrdersByBuyerRow{}, nil
    }
    return rows, nil
}