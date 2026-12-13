-- name: SearchProducts :many
SELECT *
FROM products
WHERE status = 'active'
  AND (sqlc.narg('query')::text IS NULL OR title ILIKE '%' || sqlc.narg('query')::text || '%' OR description ILIKE '%' || sqlc.narg('query')::text || '%')
  AND (sqlc.narg('category')::text IS NULL OR category = sqlc.narg('category')::text)
  AND (sqlc.narg('min_price')::int IS NULL OR price_idr >= sqlc.narg('min_price')::int)
  AND (sqlc.narg('max_price')::int IS NULL OR price_idr <= sqlc.narg('max_price')::int)
  AND (sqlc.narg('seller_ids')::uuid[] IS NULL OR seller_id = ANY(sqlc.narg('seller_ids')::uuid[]))
ORDER BY created_at DESC
LIMIT $1 OFFSET $2;

-- name: CountSearchProducts :one
SELECT COUNT(*)
FROM products
WHERE status = 'active'
  AND (sqlc.narg('query')::text IS NULL OR title ILIKE '%' || sqlc.narg('query')::text || '%' OR description ILIKE '%' || sqlc.narg('query')::text || '%')
  AND (sqlc.narg('category')::text IS NULL OR category = sqlc.narg('category')::text)
  AND (sqlc.narg('min_price')::int IS NULL OR price_idr >= sqlc.narg('min_price')::int)
  AND (sqlc.narg('max_price')::int IS NULL OR price_idr <= sqlc.narg('max_price')::int)
  AND (sqlc.narg('seller_ids')::uuid[] IS NULL OR seller_id = ANY(sqlc.narg('seller_ids')::uuid[]));

-- name: GetProductByID :one
SELECT *
FROM products
WHERE id = $1;

-- name: ListCommunityMemberIDs :many
SELECT user_id
FROM community_memberships
WHERE community_id = $1;

-- name: ListVerifiedSellerIDs :many
SELECT seller_id
FROM seller_verifications
WHERE status = 'Disetujui';

-- name: ListActivePromotedProductIDs :many
SELECT DISTINCT product_id
FROM promotions
WHERE status = 'active' AND starts_at <= NOW() AND ends_at >= NOW();

-- name: GetSellerName :one
SELECT name
FROM users
WHERE id = $1;