-- === CONCEPT 5: REVIEWS ===

-- name: CreateReview :one
INSERT INTO reviews (
    order_id,
    product_id,
    buyer_id,
    rating,
    comment
)
VALUES ($1, $2, $3, $4, $5)
RETURNING *;

-- name: GetReviewByOrderID :one
SELECT *
FROM reviews
WHERE order_id = $1;

-- name: ListReviewsByProductID :many
SELECT
    r.id,
    r.order_id,
    r.product_id,
    r.buyer_id,
    r.rating,
    r.comment,
    r.created_at,
    COALESCE(u.name, 'Pengguna Terhapus') AS reviewer_name
FROM reviews r
LEFT JOIN users u ON u.id = r.buyer_id AND u.deleted_at IS NULL
WHERE r.product_id = $1
ORDER BY r.created_at DESC;

-- name: GetOrderForBuyerReview :one
SELECT *
FROM orders
WHERE id = $1
  AND buyer_id = $2;

-- name: ListItemsForOrderReview :many
SELECT *
FROM order_items
WHERE order_id = $1;

-- === CONCEPT 8: USER PREFERENCES & ACCOUNT PRIVACY ===

-- name: GetActiveUserByID :one
SELECT id, name, email, role, email_verified, created_at
FROM users
WHERE id = $1
  AND deleted_at IS NULL;

-- name: GetUserPreference :one
SELECT *
FROM user_preferences
WHERE user_id = $1;

-- name: UpsertUserPreference :one
INSERT INTO user_preferences (
    user_id,
    personalization_enabled,
    promo_notifications,
    updated_at
)
VALUES ($1, $2, $3, NOW())
ON CONFLICT (user_id) DO UPDATE
SET personalization_enabled = EXCLUDED.personalization_enabled,
    promo_notifications = EXCLUDED.promo_notifications,
    updated_at = NOW()
RETURNING *;

-- name: AnonymizeUserReviews :exec
UPDATE reviews
SET buyer_id = NULL
WHERE buyer_id = $1;

-- name: SoftDeleteUser :exec
UPDATE users
SET deleted_at = NOW()
WHERE id = $1;