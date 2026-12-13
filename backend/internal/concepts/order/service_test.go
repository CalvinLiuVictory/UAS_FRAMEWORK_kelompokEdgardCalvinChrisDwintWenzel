package order_test

import (
	"testing"

	"github.com/google/uuid"
	"github.com/org-tim/belio/backend/internal/concepts/order"
)

func TestOrderClauses(t *testing.T) {
	buyer := uuid.New()
	seller := uuid.New()

	tests := []struct {
		name    string
		run     func() error
		wantErr error
	}{
		{
			name:    "Checkout/requires_at_least_one_item",
			run:     func() error { return order.ValidateCheckout(buyer, seller, 0, 0) },
			wantErr: order.ErrNoItems,
		},
		{
			name:    "Checkout/requires_non_negative_fee",
			run:     func() error { return order.ValidateCheckout(buyer, seller, 1, -5000) },
			wantErr: order.ErrNegativeFee,
		},
		{
			name:    "Checkout/forbids_self_purchase",
			run:     func() error { return order.ValidateCheckout(buyer, buyer, 1, 0) },
			wantErr: order.ErrSelfPurchase,
		},
		{
			name:    "Transition/allows_menunggu_to_diproses",
			run:     func() error { return order.ValidateStatusTransition("Menunggu", "Diproses") },
			wantErr: nil,
		},
		{
			name:    "Transition/rejects_skipping_to_diterima",
			run:     func() error { return order.ValidateStatusTransition("Menunggu", "Diterima") },
			wantErr: order.ErrInvalidTransition,
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			if err := tc.run(); err != tc.wantErr {
				t.Fatalf("got %v, want %v", err, tc.wantErr)
			}
		})
	}
}
