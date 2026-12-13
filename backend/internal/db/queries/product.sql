-- name: ListActiveProducts :many
SELECT * FROM products
WHERE status = 'active'
ORDER BY created_at DESC
LIMIT $1 OFFSET $2;