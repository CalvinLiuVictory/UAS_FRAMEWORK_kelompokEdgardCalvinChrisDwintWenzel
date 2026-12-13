package product_test

import (
	"testing"

	"github.com/org-tim/belio/backend/internal/concepts/product"
)

func TestProductClauses(t *testing.T) {
	tests := []struct {
		name    string
		run     func() error
		wantErr error
	}{
		{
			name: "Create/requires_title_not_empty",
			run: func() error {
				return product.ValidateProductInput("   ", 15000, 5)
			},
			wantErr: product.ErrInvalidTitle,
		},
		{
			name: "Create/requires_price_positive",
			run: func() error {
				return product.ValidateProductInput("Buku Kalkulus", 0, 5)
			},
			wantErr: product.ErrInvalidPrice,
		},
		{
			name: "Create/requires_stock_non_negative",
			run: func() error {
				return product.ValidateProductInput("Buku Kalkulus", 25000, -1)
			},
			wantErr: product.ErrInvalidStock,
		},
		{
			name: "Create/valid_input_succeeds",
			run: func() error {
				return product.ValidateProductInput("Buku Kalkulus", 25000, 3)
			},
			wantErr: nil,
		},
		{
			name: "ReduceStock/requires_sufficient_stock",
			run: func() error {
				return product.ValidateReduceStock(2, 5)
			},
			wantErr: product.ErrInsufficientQty,
		},
		{
			name: "Takedown/requires_non_empty_reason",
			run: func() error {
				return product.ValidateTakedown("")
			},
			wantErr: product.ErrReasonRequired,
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			err := tc.run()
			if err != tc.wantErr {
				t.Fatalf("got error %v, want %v", err, tc.wantErr)
			}
		})
	}
}
