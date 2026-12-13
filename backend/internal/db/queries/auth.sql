-- name: CreateUser :one
INSERT INTO users (name, email, password_hash, role, verify_token)
VALUES ($1, $2, $3, $4, $5)
RETURNING id, name, email, role, email_verified, verify_token, created_at;

-- name: GetUserByEmail :one
SELECT id, name, email, password_hash, role, email_verified, created_at
FROM users
WHERE email = $1 AND deleted_at IS NULL;

-- name: GetUserByID :one
SELECT id, name, email, role, email_verified, created_at
FROM users
WHERE id = $1 AND deleted_at IS NULL;

-- name: VerifyUserEmail :one
UPDATE users
SET email_verified = TRUE, verify_token = NULL
WHERE verify_token = $1 AND deleted_at IS NULL
RETURNING id, name, email, role, email_verified;

-- name: InitUserPreference :exec
INSERT INTO user_preferences (user_id, personalization_enabled, promo_notifications)
VALUES ($1, FALSE, 'off')
ON CONFLICT (user_id) DO NOTHING;

-- name: GetCommunityByDomain :one
SELECT id, name, email_domain
FROM communities
WHERE email_domain = $1;

-- name: JoinCommunity :exec
INSERT INTO community_memberships (user_id, community_id)
VALUES ($1, $2)
ON CONFLICT DO NOTHING;

-- name: GetUserCommunity :one
SELECT c.id, c.name, c.email_domain
FROM communities c
JOIN community_memberships cm ON cm.community_id = c.id
WHERE cm.user_id = $1
LIMIT 1;

-- === QUERIES UNTUK SEED ===
-- name: UpsertCommunity :one
INSERT INTO communities (name, email_domain)
VALUES ($1, $2)
ON CONFLICT (email_domain) DO UPDATE SET name = EXCLUDED.name
RETURNING id, name, email_domain;

-- name: CreateHandoverPoint :exec
INSERT INTO handover_points (community_id, label, fee_idr)
VALUES ($1, $2, $3);

-- name: UpsertVerifiedUser :one
INSERT INTO users (name, email, password_hash, role, email_verified)
VALUES ($1, $2, $3, $4, TRUE)
ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, role = EXCLUDED.role, email_verified = TRUE
RETURNING id, name, email, role;

-- name: ApproveSellerVerification :exec
INSERT INTO seller_verifications (seller_id, evidence_url, status)
VALUES ($1, $2, 'Disetujui')
ON CONFLICT (seller_id) DO UPDATE SET status = 'Disetujui';

-- name: InsertSeedProduct :exec
INSERT INTO products (seller_id, title, description, category, price_idr, stock, image_url, status)
VALUES ($1, $2, $3, $4, $5, $6, $7, 'active');  