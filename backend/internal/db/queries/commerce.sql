-- === DETAIL PRODUK & HANDOVER COD ===
-- name: GetSellerVerificationStatus :one
SELECT status
FROM seller_verifications
WHERE seller_id = $1;

-- name: IsProductPromoted :one
SELECT EXISTS(
  SELECT 1
  FROM promotions
  WHERE product_id = $1 AND status = 'active' AND starts_at <= NOW() AND ends_at >= NOW()
) AS is_promoted;

-- name: ListHandoverPoints :many
SELECT id, community_id, label, fee_idr
FROM handover_points
ORDER BY label ASC;

-- name: GetHandoverPointByID :one
SELECT id, community_id, label, fee_idr
FROM handover_points
WHERE id = $1;

-- === KERANJANG (CART) ===
-- name: GetCartItemsByUser :many
SELECT
  ci.user_id,
  ci.product_id,
  ci.qty,
  ci.updated_at,
  p.title,
  p.price_idr,
  p.stock,
  p.category,
  p.seller_id,
  p.status AS product_status,
  u.name AS seller_name
FROM cart_items ci
JOIN products p ON p.id = ci.product_id
JOIN users u ON u.id = p.seller_id
WHERE ci.user_id = $1
ORDER BY ci.updated_at DESC;

-- name: UpsertCartItem :one
INSERT INTO cart_items (user_id, product_id, qty, updated_at)
VALUES ($1, $2, $3, NOW())
ON CONFLICT (user_id, product_id)
DO UPDATE SET qty = cart_items.qty + EXCLUDED.qty, updated_at = NOW()
RETURNING *;

-- name: SetCartItemQuantity :one
UPDATE cart_items
SET qty = $3, updated_at = NOW()
WHERE user_id = $1 AND product_id = $2
RETURNING *;

-- name: DeleteCartItem :exec
DELETE FROM cart_items
WHERE user_id = $1 AND product_id = $2;

-- name: ClearUserCart :exec
DELETE FROM cart_items
WHERE user_id = $1;

-- === PESANAN (ORDER) & STOK ===
-- name: ReduceProductStock :one
UPDATE products
SET stock = stock - $2
WHERE id = $1 AND stock >= $2 AND status = 'active'
RETURNING id, stock;

-- name: CreateOrder :one
INSERT INTO orders (
  buyer_id, seller_id, handover_label, payment_method,
  subtotal_idr, service_fee_idr, shipping_fee_idr, total_idr, status, notes
)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Menunggu', $9)
RETURNING *;

-- name: CreateOrderItem :one
INSERT INTO order_items (order_id, product_id, product_title, qty, unit_price_idr)
VALUES ($1, $2, $3, $4, $5)
RETURNING *;

-- name: ListOrdersByBuyer :many
SELECT
  o.id,
  o.buyer_id,
  o.seller_id,
  o.handover_label,
  o.payment_method,
  o.subtotal_idr,
  o.service_fee_idr,
  o.shipping_fee_idr,
  o.total_idr,
  o.status,
  o.notes,
  o.created_at,
  u.name AS seller_name
FROM orders o
JOIN users u ON u.id = o.seller_id
WHERE o.buyer_id = $1
ORDER BY o.created_at DESC;

-- name: ListOrderItemsByOrderID :many
SELECT *
FROM order_items
WHERE order_id = $1;