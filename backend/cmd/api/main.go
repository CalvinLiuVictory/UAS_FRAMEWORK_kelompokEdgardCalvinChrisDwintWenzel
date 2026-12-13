package main

import (
    "context"
    "encoding/json"
    "log"
    "net/http"
    "os"
    "os/exec"
    "strings"
    "time"

    "github.com/go-chi/chi/v5"
    "github.com/go-chi/chi/v5/middleware"
    "github.com/go-chi/httprate"
    "github.com/go-playground/validator/v10"
    "github.com/jackc/pgx/v5/pgxpool"
    "github.com/joho/godotenv"
    "github.com/org-tim/belio/backend/internal/api"
    "github.com/org-tim/belio/backend/internal/auth"
    "github.com/org-tim/belio/backend/internal/concepts/cart"
    "github.com/org-tim/belio/backend/internal/concepts/community"
    "github.com/org-tim/belio/backend/internal/concepts/order"
    "github.com/org-tim/belio/backend/internal/concepts/product"
    "github.com/org-tim/belio/backend/internal/db"
    "github.com/org-tim/belio/backend/internal/syncs"
)

func bootstrapDatabase(ctx context.Context, pool *pgxpool.Pool) {
    var exists bool
    if err := pool.QueryRow(ctx, `SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_schema='public' AND table_name='users')`).Scan(&exists); err != nil {
        log.Fatalf("gagal memeriksa skema DB: %v", err)
    }
    if !exists {
        rawSQL, err := os.ReadFile("migrations/20261212162306_init_belio.sql")
        if err != nil {
            log.Fatalf("gagal membaca migrasi: %v", err)
        }
        upSQL := strings.ReplaceAll(strings.Split(string(rawSQL), "-- +goose Down")[0], "-- +goose Up", "")
        if _, err := pool.Exec(ctx, upSQL); err != nil {
            log.Fatalf("gagal migrasi awal: %v", err)
        }
        log.Println("Migrasi awal database berhasil.")
    }
    for _, s := range []string{
        `ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;`,
        `ALTER TABLE orders ADD CONSTRAINT orders_status_check CHECK (status IN ('Menunggu Pembayaran', 'Menunggu', 'Diproses', 'Siap', 'Diterima', 'Dibatalkan'));`,
        `UPDATE products SET category = 'Buku & Modul Kuliah' WHERE category = 'Buku & Modul';`,
        `UPDATE products SET category = 'Elektronik & Gadget' WHERE category = 'Elektronik';`,
        `UPDATE products SET category = 'Alat Tulis & Perlengkapan Kuliah' WHERE category = 'Alat Tulis';`,
    } {
        _, _ = pool.Exec(ctx, s)
    }
    if os.Getenv("AUTO_SEED") == "true" {
        var count int
        if err := pool.QueryRow(ctx, `SELECT COUNT(*) FROM users`).Scan(&count); err == nil && count == 0 {
            if out, err := exec.Command("./seed").CombinedOutput(); err != nil {
                log.Printf("peringatan auto-seed: %v (%s)", err, string(out))
            } else {
                log.Println("Auto-seed berhasil dijalankan.")
            }
        }
    }
}

func main() {
    _ = godotenv.Load()
    dbURL, jwtSecret := os.Getenv("DATABASE_URL"), os.Getenv("JWT_SECRET")
    if dbURL == "" || jwtSecret == "" {
        log.Fatal("DATABASE_URL dan JWT_SECRET wajib diisi")
    }
    ctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
    defer cancel()

    pool, err := pgxpool.New(ctx, dbURL)
    if err != nil {
        log.Fatalf("gagal inisialisasi pool DB: %v", err)
    }
    defer pool.Close()

    bootstrapDatabase(ctx, pool)
    _ = os.MkdirAll("uploads/ktp", 0755)
    _ = os.MkdirAll("uploads/products", 0755)

    queries := db.New(pool)
    productSvc, communitySvc, cartSvc, orderSvc := product.NewService(queries), community.NewService(queries), cart.NewService(queries), order.NewService(queries)

    catalogHandler := &api.CatalogHandler{Sync: &syncs.CatalogSync{Pool: pool, Product: productSvc, Community: communitySvc, Queries: queries}}
    authHandler := &api.AuthHandler{Queries: queries, JWTSecret: jwtSecret, Validate: validator.New(), IsProd: os.Getenv("APP_ENV") == "production"}
    commerceHandler := &api.CommerceHandler{Queries: queries, Product: productSvc, Cart: cartSvc, Order: orderSvc, CheckoutSync: &syncs.CheckoutSync{Pool: pool, Queries: queries, Cart: cartSvc}}
    sellerHandler := &api.SellerHandler{Queries: queries, Product: productSvc}
    adminHandler := &api.AdminHandler{Queries: queries}
    profileHandler := &api.ProfileHandler{Pool: pool, Queries: queries}

    r := chi.NewRouter()
    r.Use(middleware.Logger, middleware.Recoverer, middleware.Timeout(15*time.Second))

    r.Get("/healthz", func(w http.ResponseWriter, r *http.Request) {
        if err := pool.Ping(r.Context()); err != nil {
            http.Error(w, "db down", http.StatusServiceUnavailable)
            return
        }
        w.Header().Set("Content-Type", "application/json")
        _ = json.NewEncoder(w).Encode(map[string]string{"status": "ok", "service": "belio-api"})
    })
    r.Handle("/uploads/*", http.StripPrefix("/uploads/", http.FileServer(http.Dir("uploads"))))

    r.Route("/api/v1", func(r chi.Router) {
        r.With(auth.OptionalAuthenticate(jwtSecret)).Get("/products", catalogHandler.ListProducts)
        r.With(auth.OptionalAuthenticate(jwtSecret)).Get("/products/{id}", commerceHandler.GetProductDetail)
        r.Get("/handover-points", commerceHandler.ListHandoverPoints)

        r.Route("/auth", func(r chi.Router) {
            r.With(httprate.LimitByIP(10, time.Minute)).Post("/register", authHandler.Register)
            r.With(httprate.LimitByIP(10, time.Minute)).Post("/login", authHandler.Login)
            r.Get("/verify", authHandler.VerifyEmail)
            r.Post("/logout", authHandler.Logout)
            r.With(auth.Authenticate(jwtSecret)).Get("/me", authHandler.Me)
        })

        r.Group(func(r chi.Router) {
            r.Use(auth.Authenticate(jwtSecret), auth.RequireRole("buyer"))
            r.Get("/cart", commerceHandler.GetCart)
            r.Post("/cart/items", commerceHandler.AddToCart)
            r.Patch("/cart/items/{product_id}", commerceHandler.UpdateCartItem)
            r.Delete("/cart/items/{product_id}", commerceHandler.RemoveCartItem)
            r.Post("/orders/checkout", commerceHandler.Checkout)
            r.Get("/orders", commerceHandler.ListBuyerOrders)
            r.Patch("/orders/{id}/confirm-payment", commerceHandler.ConfirmPayment)
            r.Post("/orders/{id}/review", commerceHandler.CreateOrderReview)
        })

        r.Group(func(r chi.Router) {
            r.Use(auth.Authenticate(jwtSecret), auth.RequireRole("seller"))
            r.Get("/seller/products", sellerHandler.ListMyProducts)
            r.Post("/seller/products/upload-image", sellerHandler.UploadProductImage)
            r.Post("/seller/products", sellerHandler.CreateProduct)
            r.Patch("/seller/products/{id}", sellerHandler.UpdateProduct)
            r.Delete("/seller/products/{id}", sellerHandler.DeleteProduct)
            r.Get("/seller/orders", sellerHandler.ListMyOrders)
            r.Patch("/seller/orders/{id}/status", sellerHandler.UpdateOrderStatus)
            r.Get("/seller/verification", sellerHandler.GetVerification)
            r.Post("/seller/verification", sellerHandler.SubmitVerification)
            r.Post("/seller/verification/upload", sellerHandler.UploadVerificationKTP)
            r.Get("/seller/promotions", sellerHandler.ListPromotions)
            r.Post("/seller/promotions", sellerHandler.CreatePromotion)
        })

        r.Group(func(r chi.Router) {
            r.Use(auth.Authenticate(jwtSecret), auth.RequireRole("admin"))
            r.Get("/admin/products", adminHandler.ListProducts)
            r.Patch("/admin/products/{id}/takedown", adminHandler.TakedownProduct)
            r.Patch("/admin/products/{id}/restore", adminHandler.RestoreProduct)
            r.Get("/admin/verifications", adminHandler.ListVerifications)
            r.Patch("/admin/verifications/{id}", adminHandler.ReviewVerification)
            r.Get("/admin/promotion-settings", adminHandler.GetPromotionSetting)
            r.Patch("/admin/promotion-settings", adminHandler.UpdatePromotionSetting)
        })

        r.Group(func(r chi.Router) {
            r.Use(auth.Authenticate(jwtSecret))
            r.Get("/profile", profileHandler.GetProfile)
            r.Patch("/profile/preferences", profileHandler.UpdatePreferences)
            r.Delete("/profile", profileHandler.DeleteAccount)
        })
    })

    port := os.Getenv("PORT")
    if port == "" {
        port = "8080"
    }
    log.Printf("Beli-O API berjalan di port %s", port)
    log.Fatal(http.ListenAndServe(":"+port, r))
}