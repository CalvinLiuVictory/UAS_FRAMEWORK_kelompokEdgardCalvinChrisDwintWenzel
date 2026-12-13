import { test, expect } from "@playwright/test";

test.describe.serial("Beli-O End-to-End Flow (Full Revision & FT-UKWMS)", () => {
  const suffix = Date.now();
  const sellerEmail = `penjual_${suffix}@kampus.ac.id`;
  const buyerEmail = `pembeli_${suffix}@kampus.ac.id`;
  const password = "Password123!";
  const productTitle = `Diktat Rangkaian Listrik ${suffix}`;
  let createdProductId = "";

  test("1. Registrasi penjual, upload file KTP dalam aplikasi, dan tambah produk kategori baru", async ({ page }) => {
    await page.goto("/register");

    await page.fill("#name", "Penjual E2E Teknik");
    await page.fill("#reg-email", sellerEmail);
    await page.fill("#reg-password", password);
    await page.getByRole("button", { name: /Penjual/i }).click();
    await page.locator('input[type="checkbox"]').check();
    await page.getByRole("button", { name: "Buat akun" }).click();

    await expect(page.getByRole("heading", { name: "Cek email Anda" })).toBeVisible();
    await page.getByRole("button", { name: "Simulasikan Klik Tautan Verifikasi" }).click();
    await expect(page.getByText(/Email terverifikasi!/)).toBeVisible();

    await page.getByRole("link", { name: "Ke halaman Masuk" }).click();
    await page.fill("#email", sellerEmail);
    await page.fill("#password", password);
    await page.getByRole("button", { name: "Masuk" }).click();
    await expect(page).toHaveURL(/\/seller/);

    // Revisi 1: Upload file KTP penjual langsung di dalam aplikasi
    await page.getByRole("button", { name: "Verifikasi KTP Penjual" }).click();
    const tinyPng = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      "base64"
    );
    await page.locator("#ktp-upload-input").setInputFiles({
      name: "ktp-penjual-e2e.png",
      mimeType: "image/png",
      buffer: tinyPng,
    });
    await page.getByRole("button", { name: "Unggah KTP & Ajukan Verifikasi" }).click();
    await expect(
      page.getByText("Foto KTP berhasil diunggah dan sedang menunggu verifikasi admin.")
    ).toBeVisible();

    // Revisi 6: Tambah produk dengan kategori yang telah disesuaikan
    const createRes = await page.request.post("/api/v1/seller/products", {
      data: {
        title: productTitle,
        description: "Buku diktat kuliah FT UKWMS kondisi mulus, siap COD kampus.",
        category: "Buku & Modul Kuliah",
        price_idr: 55000,
        stock: 10,
        image_url: "",
      },
    });
    expect(createRes.ok()).toBeTruthy();
    const createBody = await createRes.json();
    createdProductId = createBody.product.id;
    expect(createdProductId).toBeTruthy();
  });

  test("2. Admin verification menampilkan gambar KTP & filter berdasarkan email", async ({ page }) => {
    await page.goto("/login");
    await page.fill("#email", "admin@kampus.ac.id");
    await page.fill("#password", password);
    await page.getByRole("button", { name: "Masuk" }).click();
    await expect(page).not.toHaveURL(/\/login/);

    await page.goto("/admin");

    // Revisi 7: Filter berdasarkan email penjual
    await page.getByPlaceholder("Filter berdasarkan email penjual...").fill(sellerEmail);

    // Revisi 2: Admin verification mengeluarkan gambar KTP
    const ktpImg = page.locator('img[alt="KTP Penjual E2E Teknik"]');
    await expect(ktpImg).toBeVisible();

    await page.getByRole("button", { name: "Setujui Verifikasi" }).first().click();
    await expect(page.getByText('Pengajuan verifikasi ditandai "Disetujui".')).toBeVisible();
  });

  test("3. Registrasi pembeli, Privacy-by-Default, dan filter email pada katalog", async ({ page }) => {
    await page.goto("/register");

    await page.fill("#name", "Pembeli E2E Teknik");
    await page.fill("#reg-email", buyerEmail);
    await page.fill("#reg-password", password);
    await page.getByRole("button", { name: /Pembeli/i }).click();
    await page.locator('input[type="checkbox"]').check();
    await page.getByRole("button", { name: "Buat akun" }).click();

    await page.getByRole("button", { name: "Simulasikan Klik Tautan Verifikasi" }).click();
    await expect(page.getByText(/Email terverifikasi!/)).toBeVisible();

    await page.getByRole("link", { name: "Ke halaman Masuk" }).click();
    await page.fill("#email", buyerEmail);
    await page.fill("#password", password);
    await page.getByRole("button", { name: "Masuk" }).click();
    await expect(page).toHaveURL("/");

    await page.goto("/profile");
    await expect(page.locator('input[type="checkbox"]')).not.toBeChecked();
    await expect(page.locator("select")).toHaveValue("off");

    // Revisi 7: Filter katalog berdasarkan email penjual
    await page.goto("/catalog");
    await page.getByLabel("Filter Email Penjual").fill(sellerEmail);
    await expect(page.getByText(productTitle)).toBeVisible();
  });

  test("4. Alur COD (tanpa konfirmasi bayar) & Transfer Simulasi (konfirmasi pembayaran baru terima)", async ({ page }) => {
    await page.goto("/login");
    await page.fill("#email", buyerEmail);
    await page.fill("#password", password);
    await page.getByRole("button", { name: "Masuk" }).click();
    await expect(page).toHaveURL("/");

    // --- BAGIAN A: TRANSAKSI COD (Tanpa Konfirmasi Pembayaran) ---
    await page.goto(`/products/${createdProductId}`);
    await page.getByRole("button", { name: "+ Tambah ke Keranjang" }).click();
    await expect(page.getByText("Produk masuk ke keranjang!")).toBeVisible();

    await page.goto("/cart");
    await page.fill("#order-notes", "COD depan lab teknik jam 13.00");
    await page.getByRole("button", { name: "Buat Pesanan" }).click();

    await expect(page).toHaveURL(/\/orders\?created=1/);
    await expect(page.getByText("Menunggu", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Konfirmasi Pembayaran" })).toHaveCount(0);

    // --- BAGIAN B: TRANSAKSI TRANSFER SIMULASI (Konfirmasi Pembayaran Baru Terima) ---
    await page.goto(`/products/${createdProductId}`);
    await page.getByRole("button", { name: "+ Tambah ke Keranjang" }).click();
    await expect(page.getByText("Produk masuk ke keranjang!")).toBeVisible();

    await page.goto("/cart");
    await page.getByRole("button", { name: "Transfer Simulasi" }).click();
    await page.getByRole("button", { name: "Buat Pesanan" }).click();

    await expect(page).toHaveURL(/\/orders\?created=1/);
    await expect(page.getByText("Menunggu Pembayaran", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Konfirmasi Pembayaran" })).toBeVisible();

    // Cek dari sisi penjual: pesanan transfer terkunci sebelum dikonfirmasi bayar, sedangkan COD siap diproses
    await page.getByRole("button", { name: "Keluar" }).click();
    await page.fill("#email", sellerEmail);
    await page.fill("#password", password);
    await page.getByRole("button", { name: "Masuk" }).click();
    await expect(page).toHaveURL(/\/seller/);

    await page.getByRole("button", { name: /Pesanan Masuk/ }).click();
    await expect(page.getByRole("button", { name: "Terima Pesanan (Terkunci)" })).toBeDisabled();

    // Penjual memproses & menyelesaikan pesanan COD yang sudah berstatus "Menunggu"
    await page.getByRole("button", { name: "Terima & Proses Pesanan" }).first().click();
    await page.getByRole("button", { name: "Tandai Siap COD / Diserahkan" }).first().click();
    await page.getByRole("button", { name: "Selesaikan Pesanan (Diterima)" }).first().click();

    // Pembeli melakukan konfirmasi pembayaran untuk pesanan transfer & memberi ulasan pada pesanan COD
    await page.getByRole("button", { name: "Keluar" }).click();
    await page.fill("#email", buyerEmail);
    await page.fill("#password", password);
    await page.getByRole("button", { name: "Masuk" }).click();
    await expect(page).toHaveURL("/");

    await page.goto("/orders");
    await page.getByRole("button", { name: "Konfirmasi Pembayaran" }).click();
    await expect(
      page.getByText("Pembayaran berhasil dikonfirmasi! Pesanan kini menunggu diterima oleh penjual.")
    ).toBeVisible();

    await expect(page.getByText("Beri Rating & Ulasan Produk")).toBeVisible();
    await page
      .getByPlaceholder("Bagikan pengalaman transaksi COD & kualitas barang...")
      .fill("Transaksi COD tepat waktu dan buku sesuai deskripsi!");
    await page.getByRole("button", { name: "Kirim Ulasan" }).click();
    await expect(page.getByText("Terima kasih! Ulasan Anda telah diterbitkan.")).toBeVisible();
  });
});