package cart_test

import (
	"testing"

	"github.com/org-tim/belio/backend/internal/concepts/cart"
	"github.com/org-tim/belio/backend/internal/db"
)

func TestCartClauses(t *testing.T) {
	tests := []struct {
		name    string
		run     func() error
		wantErr error
	}{
		{
			name:    "AddItem/requires_positive_quantity",
			run:     func() error { return cart.ValidateAddItem(0, 10) },
			wantErr: cart.ErrInvalidQuantity,
		},
		{
			name:    "AddItem/requires_quantity_within_stock",
			run:     func() error { return cart.ValidateAddItem(5, 3) },
			wantErr: cart.ErrExceedsStock,
		},
		{
			name:    "AddItem/valid_input_succeeds",
			run:     func() error { return cart.ValidateAddItem(2, 5) },
			wantErr: nil,
		},
		{
			name:    "SetQuantity/requires_positive_quantity",
			run:     func() error { return cart.ValidateSetQuantity(-1, 5) },
			wantErr: cart.ErrInvalidQuantity,
		},
		{
			name:    "SetQuantity/requires_quantity_within_stock",
			run:     func() error { return cart.ValidateSetQuantity(8, 4) },
			wantErr: cart.ErrExceedsStock,
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			if err := tc.run(); err != tc.wantErr {
				t.Fatalf("got %v, want %v", err, tc.wantErr)
			}
		})
	}

	t.Run("CalculateSubtotal/sums_price_times_qty", func(t *testing.T) {
		got := cart.CalculateSubtotal([]db.GetCartItemsByUserRow{
			{PriceIdr: 20000, Qty: 2},
			{PriceIdr: 15000, Qty: 1},
		})
		if got != 55000 {
			t.Fatalf("got %d, want 55000", got)
		}
	})
}
