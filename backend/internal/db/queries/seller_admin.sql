-- === SELLER: PRODUK ===

-- name: ListProductsBySeller :many
SELECT *
FROM products
WHERE seller_id = $1
  AND status != 'archived'
ORDER BY created_at DESC;

-- name: CreateSellerProduct :one
INSERT INTO products (
    seller_id,
    title,
    description,
    category,
    price_idr,
    stock,
    image_url,
    status
)
VALUES ($1, $2, $3, $4, $5, $6, $7, 'active')
RETURNING *;

-- name: UpdateSellerProduct :one
UPDATE products
SET title = $3,
    description = $4,
    category = $5,
    price_idr = $6,
    stock = $7,
    image_url = $8
WHERE id = $1
  AND seller_id = $2
  AND status != 'taken_down'
RETURNING *;

-- name: SoftDeleteSellerProduct :exec
UPDATE products
SET status = 'archived'
WHERE id = $1
  AND seller_id = $2;

-- === SELLER: PESANAN ===

-- name: ListOrdersBySeller :many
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
    u.name AS buyer_name,
    u.email AS buyer_email
FROM orders o
JOIN users u ON u.id = o.buyer_id
WHERE o.seller_id = $1
ORDER BY o.created_at DESC;

-- name: GetOrderByIDForSeller :one
SELECT *
FROM orders
WHERE id = $1
  AND seller_id = $2;

-- name: UpdateOrderStatus :one
UPDATE orders
SET status = $2
WHERE id = $1
RETURNING *;

-- === SELLER: VERIFIKASI & PROMOSI ===

-- name: GetSellerVerificationBySellerID :one
SELECT *
FROM seller_verifications
WHERE seller_id = $1
ORDER BY updated_at DESC
LIMIT 1;

-- name: InsertSellerVerification :one
INSERT INTO seller_verifications (
    seller_id,
    evidence_url,
    status
)
VALUES ($1, $2, 'Menunggu')
RETURNING *;

-- name: ResubmitSellerVerification :one
UPDATE seller_verifications
SET evidence_url = $2,
    status = 'Menunggu',
    reject_reason = NULL,
    reviewed_by = NULL,
    updated_at = NOW()
WHERE id = $1
RETURNING *;

-- name: ListPromotionsBySeller :many
SELECT
    pr.id,
    pr.seller_id,
    pr.product_id,
    pr.starts_at,
    pr.ends_at,
    pr.status,
    p.title AS product_title
FROM promotions pr
JOIN products p ON p.id = pr.product_id
WHERE pr.seller_id = $1
ORDER BY pr.starts_at DESC;

-- name: CreateSellerPromotion :one
INSERT INTO promotions (
    seller_id,
    product_id,
    starts_at,
    ends_at,
    status
)
VALUES ($1, $2, $3, $4, 'active')
RETURNING *;

-- === ADMIN: MODERASI PRODUK, VERIFIKASI & KUOTA PROMOSI ===

-- name: ListAllProductsForAdmin :many
SELECT
    p.id,
    p.seller_id,
    p.title,
    p.description,
    p.category,
    p.price_idr,
    p.stock,
    p.image_url,
    p.status,
    p.takedown_reason,
    p.created_at,
    u.name AS seller_name,
    u.email AS seller_email
FROM products p
JOIN users u ON u.id = p.seller_id
WHERE p.status != 'archived'
ORDER BY p.created_at DESC;

-- name: AdminSetProductTakedown :one
UPDATE products
SET status = 'taken_down',
    takedown_reason = $2
WHERE id = $1
RETURNING *;

-- name: AdminRestoreProduct :one
UPDATE products
SET status = 'active',
    takedown_reason = NULL
WHERE id = $1
RETURNING *;

-- name: ListSellerVerificationsForAdmin :many
SELECT
    sv.id,
    sv.seller_id,
    sv.evidence_url,
    sv.status,
    sv.reject_reason,
    sv.reviewed_by,
    sv.updated_at,
    u.name AS seller_name,
    u.email AS seller_email
FROM seller_verifications sv
JOIN users u ON u.id = sv.seller_id
ORDER BY
    CASE sv.status WHEN 'Menunggu' THEN 0 ELSE 1 END,
    sv.updated_at DESC;

-- name: AdminReviewSellerVerification :one
UPDATE seller_verifications
SET status = $2,
    reject_reason = sqlc.narg('reject_reason'),
    reviewed_by = sqlc.narg('reviewed_by'),
    updated_at = NOW()
WHERE id = $1
RETURNING *;

-- name: GetPromotionSetting :one
SELECT *
FROM promotion_settings
LIMIT 1;

-- name: UpdatePromotionSetting :one
UPDATE promotion_settings
SET small_seller_share_pct = $2
WHERE id = $1
RETURNING *;