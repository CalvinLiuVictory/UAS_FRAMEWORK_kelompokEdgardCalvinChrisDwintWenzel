-- +goose Up
SELECT 'up SQL query';
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- === AUTH & USER ===
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('buyer', 'seller', 'admin')),
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    verify_token TEXT,
    deleted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- === CONCEPT 1: COMMUNITY ===
CREATE TABLE communities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email_domain TEXT UNIQUE NOT NULL
);

CREATE TABLE community_memberships (
    user_id UUID NOT NULL,
    community_id UUID NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, community_id)
);

CREATE TABLE handover_points (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    community_id UUID NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    label TEXT NOT NULL,
    fee_idr INT NOT NULL DEFAULT 0
);

-- === CONCEPT 2: PRODUCT ===
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID NOT NULL, -- reference by ID (no cross-concept FK)
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    price_idr INT NOT NULL CHECK (price_idr > 0),
    stock INT NOT NULL CHECK (stock >= 0),
    image_url TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived', 'taken_down')),
    takedown_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- === CONCEPT 3: CART ===
CREATE TABLE cart_items (
    user_id UUID NOT NULL,
    product_id UUID NOT NULL,
    qty INT NOT NULL CHECK (qty >= 1),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, product_id)
);

-- === CONCEPT 4: ORDER ===
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    buyer_id UUID NOT NULL,
    seller_id UUID NOT NULL,
    handover_label TEXT NOT NULL,
    payment_method TEXT NOT NULL CHECK (payment_method IN ('cod', 'transfer_sim')),
    subtotal_idr INT NOT NULL,
    service_fee_idr INT NOT NULL DEFAULT 0,
    shipping_fee_idr INT NOT NULL DEFAULT 0,
    total_idr INT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Menunggu' CHECK (status IN ('Menunggu', 'Diproses', 'Siap', 'Diterima', 'Dibatalkan')),
    notes TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id UUID NOT NULL,
    product_title TEXT NOT NULL,
    qty INT NOT NULL CHECK (qty >= 1),
    unit_price_idr INT NOT NULL
);

-- === CONCEPT 5: REVIEW ===
CREATE TABLE reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID UNIQUE NOT NULL,
    product_id UUID NOT NULL,
    buyer_id UUID, -- nullable agar bisa dianonimkan saat akun dihapus
    rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- === CONCEPT 6: SELLER VERIFICATION ===
CREATE TABLE seller_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID UNIQUE NOT NULL,
    evidence_url TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Menunggu' CHECK (status IN ('Menunggu', 'Disetujui', 'Ditolak')),
    reject_reason TEXT,
    reviewed_by UUID,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- === CONCEPT 7: PROMOTION ===
CREATE TABLE promotions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID NOT NULL,
    product_id UUID NOT NULL,
    starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ends_at TIMESTAMPTZ NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'expired'))
);

CREATE TABLE promotion_settings (
    id INT PRIMARY KEY DEFAULT 1,
    small_seller_share_pct INT NOT NULL DEFAULT 30 CHECK (small_seller_share_pct BETWEEN 0 AND 100)
);
INSERT INTO promotion_settings (id, small_seller_share_pct) VALUES (1, 30);

-- === CONCEPT 8: PREFERENCE (VSD Privacy-by-Default) ===
CREATE TABLE user_preferences (
    user_id UUID PRIMARY KEY,
    personalization_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    promo_notifications TEXT NOT NULL DEFAULT 'off' CHECK (promo_notifications IN ('off', 'weekly', 'every_promo')),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- +goose Down
DROP TABLE IF EXISTS user_preferences, promotion_settings, promotions, seller_verifications, reviews, order_items, orders, cart_items, products, handover_points, community_memberships, communities, users;
