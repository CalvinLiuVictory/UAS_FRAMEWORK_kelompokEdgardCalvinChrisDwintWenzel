package cart

import (
	"context"
	"errors"

	"github.com/google/uuid"
	"github.com/org-tim/belio/backend/internal/db"
)

var (
	ErrInvalidQuantity = errors.New("jumlah barang minimal 1")
	ErrExceedsStock    = errors.New("jumlah melebihi stok tersedia")
	ErrEmptyCart       = errors.New("keranjang belanja masih kosong")
)

type Service struct {
	q *db.Queries
}

func NewService(q *db.Queries) *Service {
	return &Service{q: q}
}

func ValidateAddItem(qty, availableStock int32) error {
	if qty <= 0 {
		return ErrInvalidQuantity
	}
	if qty > availableStock {
		return ErrExceedsStock
	}
	return nil
}

func ValidateSetQuantity(qty, availableStock int32) error {
	if qty <= 0 {
		return ErrInvalidQuantity
	}
	if qty > availableStock {
		return ErrExceedsStock
	}
	return nil
}

func CalculateSubtotal(items []db.GetCartItemsByUserRow) int32 {
	var total int32
	for _, item := range items {
		total += item.PriceIdr * item.Qty
	}
	return total
}

func (s *Service) List(ctx context.Context, userID uuid.UUID) ([]db.GetCartItemsByUserRow, error) {
	items, err := s.q.GetCartItemsByUser(ctx, userID)
	if err != nil {
		return nil, err
	}
	if items == nil {
		return []db.GetCartItemsByUserRow{}, nil
	}
	return items, nil
}

func (s *Service) Add(ctx context.Context, userID, productID uuid.UUID, qty, availableStock int32) error {
	if err := ValidateAddItem(qty, availableStock); err != nil {
		return err
	}
	_, err := s.q.UpsertCartItem(ctx, db.UpsertCartItemParams{
		UserID:    userID,
		ProductID: productID,
		Qty:       qty,
	})
	return err
}

func (s *Service) SetQuantity(ctx context.Context, userID, productID uuid.UUID, qty, availableStock int32) error {
	if err := ValidateSetQuantity(qty, availableStock); err != nil {
		return err
	}
	_, err := s.q.SetCartItemQuantity(ctx, db.SetCartItemQuantityParams{
		UserID:    userID,
		ProductID: productID,
		Qty:       qty,
	})
	return err
}

func (s *Service) Remove(ctx context.Context, userID, productID uuid.UUID) error {
	return s.q.DeleteCartItem(ctx, db.DeleteCartItemParams{
		UserID:    userID,
		ProductID: productID,
	})
}
