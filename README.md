# Beli-O — Marketplace Komunitas Kampus (Fakultas Teknik UKWMS)

Aplikasi marketplace berbasis komunitas kampus yang dirancang untuk memfasilitasi transaksi jual-beli kebutuhan kuliah antar sivitas akademika dengan verifikasi identitas penjual (KTP), transparansi promosi, kontrol privasi *Privacy-by-Default*, serta fleksibilitas metode transaksi **COD Kampus** dan **Transfer Simulasi**.

## Fitur Utama & Hasil Revisi

1. **Upload KTP Penjual di Dalam Aplikasi:** Penjual mengunggah file foto KTP (`JPG/PNG/WebP`) langsung pada tab *Verifikasi KTP Penjual* di Dashboard Penjual (`/seller`).
2. **Pratinjau Gambar KTP di Panel Admin:** Admin dapat melihat langsung gambar KTP yang diunggah penjual beserta fitur perbesar gambar sebelum menyetujui atau menolak verifikasi (`/admin`).
3. **Alur Konfirmasi Pembayaran Non-COD:** Pesanan dengan metode **Transfer Simulasi** berstatus `Menunggu Pembayaran` dan tombol penerimaan pesanan di sisi penjual terkunci hingga pembeli menekan **Konfirmasi Pembayaran** di halaman `/orders`.
4. **COD Tanpa Konfirmasi Pembayaran:** Pesanan dengan metode **Tunai saat COD** langsung berstatus `Menunggu` sehingga penjual dapat langsung menerima dan memproses pesanan.
5. **Identitas Visual Fakultas Teknik UKWMS:** Desain antarmuka mengusung palet *Deep Navy* (`#0B2447`), *Widya Mandala Gold* (`#F59E0B`), dan pola kisi rekayasa (*engineering grid*).
6. **Kategori Kebutuhan Kampus Terstandar:** `Buku & Modul Kuliah`, `Elektronik & Gadget`, `Alat Tulis & Perlengkapan Kuliah`, `Makanan & Minuman`, `Fashion & Aksesoris`, `Perlengkapan Kos & Rumah Tangga`, dan `Jasa & Lainnya`.
7. **Filter Berdasarkan Email:** Tersedia pada Katalog (email penjual), Dashboard Penjual (email pembeli), dan Panel Admin (email penjual).

## Arsitektur & Teknologi

- **Backend:** Go (`chi` router, `pgx/v5`, `sqlc`, JWT `HttpOnly` cookie session, static file server `/uploads`)
- **Frontend:** Next.js 16 (App Router, Turbopack, TypeScript, Tailwind CSS)
- **Database:** PostgreSQL
- **Pengujian E2E:** Playwright

## Cara Menjalankan Aplikasi

### 1. Backend (Go API)
~~~powershell
cd backend
go run ./cmd/seed
go build -o belio-api.exe ./cmd/api
.\belio-api.exe
~~~

### 2. Frontend (Next.js)
~~~powershell
cd frontend
npm install
npm run dev
~~~

### 3. Pengujian End-to-End (Playwright)
~~~powershell
cd frontend
npx playwright test
~~~

## Akun Demo (Password: `Password123!`)

- **Pembeli:** `pembeli@kampus.ac.id`
- **Penjual:** `penjual@kampus.ac.id`
- **Admin:** `admin@kampus.ac.id`