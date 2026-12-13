package product

import (
	"context"
	"errors"
	"strings"

	"github.com/google/uuid"
	"github.com/org-tim/belio/backend/internal/db"
)

var (
	ErrInvalidTitle    = errors.New("judul produk wajib diisi")
	ErrInvalidPrice    = errors.New("harga produk harus lebih dari 0")
	ErrInvalidStock    = errors.New("stok tidak boleh negatif")
	ErrInsufficientQty = errors.New("stok produk tidak mencukupi")
	ErrReasonRequired  = errors.New("alasan penurunan produk wajib diisi")
)

type FilterParams struct {
	Query     string
	Category  string
	MinPrice  *int32
	MaxPrice  *int32
	SellerIDs []uuid.UUID // nil = tidak difilter; empty slice = 0 hasil
	Page      int
	Limit     int
}

type SearchResult struct {
	Items      []db.Product `json:"items"`
	Total      int64        `json:"total"`
	Page       int          `json:"page"`
	TotalPages int          `json:"total_pages"`
}

type Service struct {
	q *db.Queries
}

func NewService(q *db.Queries) *Service {
	return &Service{q: q}
}

// ValidateProductInput memeriksa klausa requires untuk Product.create / Product.update
func ValidateProductInput(title string, priceIDR, stock int32) error {
	if strings.TrimSpace(title) == "" {
		return ErrInvalidTitle
	}
	if priceIDR <= 0 {
		return ErrInvalidPrice
	}
	if stock < 0 {
		return ErrInvalidStock
	}
	return nil
}

// ValidateReduceStock memeriksa klausa requires sebelum pengurangan stok
func ValidateReduceStock(currentStock, qty int32) error {
	if qty <= 0 || currentStock < qty {
		return ErrInsufficientQty
	}
	return nil
}

// ValidateTakedown memeriksa klausa requires untuk Product.takedown
func ValidateTakedown(reason string) error {
	if strings.TrimSpace(reason) == "" {
		return ErrReasonRequired
	}
	return nil
}

func (s *Service) Search(ctx context.Context, p FilterParams) (SearchResult, error) {
	if p.Page < 1 {
		p.Page = 1
	}
	if p.Limit < 1 || p.Limit > 50 {
		p.Limit = 12
	}
	offset := int32((p.Page - 1) * p.Limit)

	var qPtr, catPtr *string
	if strings.TrimSpace(p.Query) != "" {
		q := strings.TrimSpace(p.Query)
		qPtr = &q
	}
	if strings.TrimSpace(p.Category) != "" {
		c := strings.TrimSpace(p.Category)
		catPtr = &c
	}

	items, err := s.q.SearchProducts(ctx, db.SearchProductsParams{
		Limit:     int32(p.Limit),
		Offset:    offset,
		Query:     qPtr,
		Category:  catPtr,
		MinPrice:  p.MinPrice,
		MaxPrice:  p.MaxPrice,
		SellerIds: p.SellerIDs,
	})
	if err != nil {
		return SearchResult{}, err
	}
	if items == nil {
		items = []db.Product{}
	}

	total, err := s.q.CountSearchProducts(ctx, db.CountSearchProductsParams{
		Query:     qPtr,
		Category:  catPtr,
		MinPrice:  p.MinPrice,
		MaxPrice:  p.MaxPrice,
		SellerIds: p.SellerIDs,
	})
	if err != nil {
		return SearchResult{}, err
	}

	totalPages := int((total + int64(p.Limit) - 1) / int64(p.Limit))
	if totalPages < 1 {
		totalPages = 1
	}

	return SearchResult{
		Items:      items,
		Total:      total,
		Page:       p.Page,
		TotalPages: totalPages,
	}, nil
}

func (s *Service) Get(ctx context.Context, id uuid.UUID) (db.Product, error) {
	return s.q.GetProductByID(ctx, id)
}
