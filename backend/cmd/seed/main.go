package main

import (
    "context"
    "fmt"
    "log"
    "os"

    "github.com/jackc/pgx/v5/pgxpool"
    "github.com/joho/godotenv"
    "github.com/org-tim/belio/backend/internal/auth"
    "github.com/org-tim/belio/backend/internal/db"
)

func main() {
    _ = godotenv.Load()
    ctx := context.Background()

    pool, err := pgxpool.New(ctx, os.Getenv("DATABASE_URL"))
    if err != nil {
        log.Fatalf("gagal koneksi DB: %v", err)
    }
    defer pool.Close()

    q := db.New(pool)

    // 1. Komunitas Kampus & Titik Temu COD
    comm, err := q.UpsertCommunity(ctx, db.UpsertCommunityParams{
        Name:        "Komunitas Kampus Utama",
        EmailDomain: "kampus.ac.id",
    })
    if err != nil {
        log.Fatalf("gagal membuat komunitas: %v", err)
    }
    _ = q.CreateHandoverPoint(ctx, db.CreateHandoverPointParams{
        CommunityID: comm.ID,
        Label:       "Titik temu COD: Gerbang utama kampus",
        FeeIdr:      0,
    })
    _ = q.CreateHandoverPoint(ctx, db.CreateHandoverPointParams{
        CommunityID: comm.ID,
        Label:       "Titik temu COD: Kantin pusat",
        FeeIdr:      0,
    })

    // 2. Buat ilustrasi sample KTP lokal agar langsung tampil di Panel Admin
    _ = os.MkdirAll("uploads/ktp", 0755)
    sampleKtpSvg := `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="300" viewBox="0 0 480 300">
  <rect width="480" height="300" rx="16" fill="#e0f2fe" stroke="#0284c7" stroke-width="3"/>
  <rect x="0" y="0" width="480" height="52" rx="14" fill="#0369a1"/>
  <text x="24" y="33" fill="#ffffff" font-family="sans-serif" font-size="16" font-weight="bold">KARTU TANDA PENDUDUK (SAMPLE DEMO)</text>
  <rect x="340" y="75" width="110" height="140" rx="8" fill="#bae6fd" stroke="#0284c7"/>
  <text x="395" y="150" text-anchor="middle" fill="#0369a1" font-family="sans-serif" font-size="12" font-weight="bold">FOTO KTP</text>
  <text x="24" y="95" fill="#0f172a" font-family="sans-serif" font-size="13" font-weight="bold">NIK: 3578012345670001</text>
  <text x="24" y="122" fill="#1e293b" font-family="sans-serif" font-size="12">Nama: Toko Buku & Alat Tulis Kampus</text>
  <text x="24" y="146" fill="#1e293b" font-family="sans-serif" font-size="12">Status: Sivitas Akademika Kampus</text>
  <text x="24" y="170" fill="#1e293b" font-family="sans-serif" font-size="12">Email: penjual@kampus.ac.id</text>
  <text x="24" y="255" fill="#0369a1" font-family="sans-serif" font-size="11" font-weight="bold">Terverifikasi untuk Marketplace Kampus Beli-O</text>
</svg>`
    _ = os.WriteFile("uploads/ktp/demo-ktp.svg", []byte(sampleKtpSvg), 0644)

    // 3. Tiga Akun Demo (Password semua: Password123!)
    passHash, err := auth.HashPassword("Password123!")
    if err != nil {
        log.Fatal(err)
    }

    buyer, err := q.UpsertVerifiedUser(ctx, db.UpsertVerifiedUserParams{
        Name: "Rina Mahasiswa", Email: "pembeli@kampus.ac.id", PasswordHash: passHash, Role: "buyer",
    })
    if err != nil {
        log.Fatalf("gagal membuat akun pembeli: %v", err)
    }
    _ = q.InitUserPreference(ctx, buyer.ID)
    _ = q.JoinCommunity(ctx, db.JoinCommunityParams{UserID: buyer.ID, CommunityID: comm.ID})

    seller, err := q.UpsertVerifiedUser(ctx, db.UpsertVerifiedUserParams{
        Name: "Toko Buku & Alat Tulis Kampus", Email: "penjual@kampus.ac.id", PasswordHash: passHash, Role: "seller",
    })
    if err != nil {
        log.Fatalf("gagal membuat akun penjual: %v", err)
    }
    _ = q.InitUserPreference(ctx, seller.ID)
    _ = q.JoinCommunity(ctx, db.JoinCommunityParams{UserID: seller.ID, CommunityID: comm.ID})
    _ = q.ApproveSellerVerification(ctx, db.ApproveSellerVerificationParams{
        SellerID:    seller.ID,
        EvidenceUrl: "/uploads/ktp/demo-ktp.svg",
    })

    admin, err := q.UpsertVerifiedUser(ctx, db.UpsertVerifiedUserParams{
        Name: "Admin Beli-O", Email: "admin@kampus.ac.id", PasswordHash: passHash, Role: "admin",
    })
    if err != nil {
        log.Fatalf("gagal membuat akun admin: %v", err)
    }
    _ = q.InitUserPreference(ctx, admin.ID)

    // 4. 15 Produk Kampus dengan kategori baru
    categories := []string{
        "Buku & Modul Kuliah",
        "Elektronik & Gadget",
        "Alat Tulis & Perlengkapan Kuliah",
        "Makanan & Minuman",
        "Fashion & Aksesoris",
        "Perlengkapan Kos & Rumah Tangga",
        "Jasa & Lainnya",
    }
    for i := 1; i <= 15; i++ {
        _ = q.InsertSeedProduct(ctx, db.InsertSeedProductParams{
            SellerID:    seller.ID,
            Title:       fmt.Sprintf("Produk Kampus #%d - Paket Hemat Mahasiswa", i),
            Description: "Kondisi terawat, siap COD di area gerbang utama atau kantin pusat kampus.",
            Category:    categories[i%len(categories)],
            PriceIdr:    int32(15000 + (i * 5000)),
            Stock:       int32(3 + (i % 7)),
            ImageUrl:    "",
        })
    }

    log.Println("Seed selesai!")
}