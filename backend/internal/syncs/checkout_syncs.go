package syncs

import (
    "context"
    "errors"
    "fmt"

    "github.com/google/uuid"
    "github.com/jackc/pgx/v5/pgxpool"
    "github.com/org-tim/belio/backend/internal/concepts/cart"
    "github.com/org-tim/belio/backend/internal/concepts/order"
    "github.com/org-tim/belio/backend/internal/db"
)

type CheckoutSync struct {
    Pool    *pgxpool.Pool
    Queries *db.Queries
    Cart    *cart.Service
}

func (s *CheckoutSync) CheckoutCOD(ctx context.Context, buyerID, handoverPointID uuid.UUID, paymentMethod, notes string) ([]db.Order, error) {
    if paymentMethod != "cod" && paymentMethod != "transfer_sim" {
        paymentMethod = "cod"
    }

    items, err := s.Cart.List(ctx, buyerID)
    if err != nil {
        return nil, err
    }
    if len(items) == 0 {
        return nil, cart.ErrEmptyCart
    }

    hp, err := s.Queries.GetHandoverPointByID(ctx, handoverPointID)
    if err != nil {
        return nil, errors.New("titik temu COD tidak ditemukan")
    }

    grouped := make(map[uuid.UUID][]db.GetCartItemsByUserRow)
    for _, item := range items {
        if item.ProductStatus != "active" {
            return nil, fmt.Errorf("produk %q sudah tidak aktif", item.Title)
        }
        grouped[item.SellerID] = append(grouped[item.SellerID], item)
    }

    tx, err := s.Pool.Begin(ctx)
    if err != nil {
        return nil, err
    }
    defer func() { _ = tx.Rollback(ctx) }()

    qtx := s.Queries.WithTx(tx)
    var createdOrders []db.Order

    for sellerID, sellerItems := range grouped {
        if err := order.ValidateCheckout(buyerID, sellerID, len(sellerItems), hp.FeeIdr); err != nil {
            return nil, err
        }

        var subtotal int32
        for _, item := range sellerItems {
            if _, err := qtx.ReduceProductStock(ctx, db.ReduceProductStockParams{
                ID:    item.ProductID,
                Stock: item.Qty,
            }); err != nil {
                return nil, fmt.Errorf("stok %q tidak mencukupi", item.Title)
            }
            subtotal += item.PriceIdr * item.Qty
        }

        ord, err := qtx.CreateOrder(ctx, db.CreateOrderParams{
            BuyerID:        buyerID,
            SellerID:       sellerID,
            HandoverLabel:  hp.Label,
            PaymentMethod:  paymentMethod,
            SubtotalIdr:    subtotal,
            ServiceFeeIdr:  0,
            ShippingFeeIdr: hp.FeeIdr,
            TotalIdr:       subtotal + hp.FeeIdr,
            Notes:          notes,
        })
        if err != nil {
            return nil, err
        }

        if paymentMethod == "transfer_sim" {
            ord, err = qtx.UpdateOrderStatus(ctx, db.UpdateOrderStatusParams{
                ID:     ord.ID,
                Status: "Menunggu Pembayaran",
            })
            if err != nil {
                return nil, err
            }
        }

        for _, item := range sellerItems {
            if _, err := qtx.CreateOrderItem(ctx, db.CreateOrderItemParams{
                OrderID:      ord.ID,
                ProductID:    item.ProductID,
                ProductTitle: item.Title,
                Qty:          item.Qty,
                UnitPriceIdr: item.PriceIdr,
            }); err != nil {
                return nil, err
            }
        }

        createdOrders = append(createdOrders, ord)
    }

    if err := qtx.ClearUserCart(ctx, buyerID); err != nil {
        return nil, err
    }

    if err := tx.Commit(ctx); err != nil {
        return nil, err
    }

    return createdOrders, nil
}