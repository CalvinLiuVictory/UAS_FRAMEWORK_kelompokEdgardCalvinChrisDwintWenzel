import { TranslationKey } from "./keys";

export type Locale = "id" | "en";

export const DEFAULT_LOCALE: Locale = "id";

export const dictionaries: Record<Locale, Record<TranslationKey, string>> = {
  id: {
    // Umum
    "common.loading": "Memuat data...",
    "common.errorGeneric": "Terjadi kesalahan. Silakan coba lagi.",
    "common.save": "Simpan",
    "common.saving": "Menyimpan...",
    "common.saved": "Tersimpan",
    "common.cancel": "Batal",
    "common.delete": "Hapus",
    "common.submit": "Kirim",
    "common.back": "Kembali",
    "common.search": "Cari",
    "common.all": "Semua",
    "common.noData": "Belum ada data.",

    // Tema (Light & Dark Mode)
    "theme.light": "Terang",
    "theme.dark": "Gelap",
    "theme.toggleAria": "Ubah tema tampilan (Terang / Gelap)",

    // Navigasi
    "nav.home": "Beranda",
    "nav.catalog": "Katalog",
    "nav.cart": "Keranjang",
    "nav.orders": "Pesanan",
    "nav.sellerDashboard": "Dasbor Penjual",
    "nav.adminDashboard": "Panel Admin",
    "nav.profile": "Profil",
    "nav.login": "Masuk",
    "nav.register": "Daftar",
    "auth.logout": "Keluar",

    // Halaman Utama
    "home.campusBadge": "Marketplace Komunitas — FT UKWMS Surabaya",
    "home.heroTitle": "Jual Beli Kampus Lebih Aman, Transparan, dan Adil",
    "home.heroSubtitle":
      "Temukan makanan, jasa cetak, dan perlengkapan kuliah dari sesama civitas kampus terverifikasi. Tanpa biaya tersembunyi, tanpa dorongan impulsif, dengan titik temu langsung di area kampus.",
    "home.ctaBrowse": "Jelajahi Katalog",
    "home.ctaRegisterSeller": "Daftar Sebagai Penjual",
    "home.languageLabel": "Bahasa:",
    "home.pillarsTitle": "Empat Pilar Utama Beli-o",
    "home.pillarsSubtitle":
      "Dirancang dengan prinsip Value Sensitive Design untuk melindungi pembeli dan mendukung penjual kecil di lingkungan kampus.",
    "home.pillar1.title": "Biaya Jelas di Awal",
    "home.pillar1.desc":
      "Rincian harga barang, biaya layanan Rp1.250, dan ongkos kirim atau titik temu gratis ditampilkan utuh sebelum pembayaran.",
    "home.pillar2.title": "Privasi & Rekomendasi Opt-In",
    "home.pillar2.desc":
      "Rekomendasi personal nonaktif secara bawaan. Anda bebas mengaktifkan, mematikan, atau menghapus data akun kapan saja.",
    "home.pillar3.title": "Promosi Berlabel & Adil",
    "home.pillar3.desc":
      "Setiap produk promosi diberi label terbuka dan tersedia kuota slot khusus agar penjual kecil tetap mudah ditemukan.",
    "home.pillar4.title": "Penjual Terverifikasi & COD Kampus",
    "home.pillar4.desc":
      "Penjual wajib menggunakan email @kampus.ac.id serta verifikasi KTP oleh admin, mendukung serah terima COD di titik temu kampus.",
    "home.stats.serviceFeeLabel": "Biaya Layanan Tetap",
    "home.stats.serviceFeeValue": "Rp1.250",
    "home.stats.handoverLabel": "Serah Terima Titik Temu",
    "home.stats.handoverValue": "Gratis (Rp0)",
    "home.stats.sellerDomainLabel": "Verifikasi Email Penjual",
    "home.stats.sellerDomainValue": "@kampus.ac.id",
    "home.footerText":
      "© 2026 Beli-o — Fakultas Teknik Universitas Katolik Widya Mandala Surabaya.",

    // Autentikasi
    "auth.loginTitle": "Masuk ke Beli-o",
    "auth.loginSubtitle": "Gunakan akun kampus atau akun terdaftar Anda untuk melanjutkan.",
    "auth.registerTitle": "Buat Akun Beli-o",
    "auth.registerSubtitle": "Bergabung dengan ekosistem jual beli komunitas FT UKWMS.",
    "auth.nameLabel": "Nama Lengkap",
    "auth.namePlaceholder": "Contoh: Budi Santoso",
    "auth.emailLabel": "Alamat Email",
    "auth.emailPlaceholder": "nama@kampus.ac.id",
    "auth.passwordLabel": "Kata Sandi",
    "auth.passwordPlaceholder": "Minimal 8 karakter",
    "auth.showPassword": "Tampilkan",
    "auth.hidePassword": "Sembunyikan",
    "auth.passwordTooShort": "Kata sandi wajib minimal 8 karakter.",
    "auth.roleLabel": "Daftar Sebagai",
    "auth.roleBuyer": "Pembeli",
    "auth.roleBuyerDesc": "Belanja kebutuhan kampus (@kampus.ac.id / @gmail.com)",
    "auth.roleSeller": "Penjual",
    "auth.roleSellerDesc": "Buka etalase toko (khusus email @kampus.ac.id)",
    "auth.sellerEmailRule": "Penjual wajib menggunakan email berakhiran @kampus.ac.id.",
    "auth.sellerEmailError":
      "Pendaftaran Penjual ditolak: alamat email wajib menggunakan domain @kampus.ac.id.",
    "auth.buyerEmailHint": "Pembeli dapat menggunakan email @kampus.ac.id maupun @gmail.com.",
    "auth.noAccount": "Belum punya akun?",
    "auth.hasAccount": "Sudah punya akun?",
    "auth.loginSuccess": "Berhasil masuk. Mengalihkan...",
    "auth.registerSuccess": "Pendaftaran berhasil! Silakan masuk.",
    "auth.demoQuickFill": "Isi Cepat Akun Demo:",

    // Katalog & Detail Produk
    "catalog.title": "Katalog Komunitas FT UKWMS",
    "catalog.subtitle": "Cari kebutuhan kuliah, makanan, dan jasa dari penjual terverifikasi.",
    "catalog.searchPlaceholder": "Cari produk atau jasa...",
    "catalog.filterBySellerEmail": "Filter email penjual (contoh: penjual@kampus.ac.id)",
    "catalog.allCategories": "Semua Kategori",
    "catalog.promotedBadge": "Promosi",
    "catalog.verifiedSeller": "Terverifikasi",
    "catalog.stockAvailable": "Stok tersisa {count}",
    "catalog.outOfStock": "Stok habis",
    "catalog.addToCart": "Tambah ke Keranjang",
    "catalog.addedToCart": "Produk ditambahkan ke keranjang.",
    "catalog.viewDetail": "Lihat Detail",
    "catalog.empty": "Tidak ada produk yang cocok dengan pencarian Anda.",
    "product.backToCatalog": "Kembali ke Katalog",
    "product.sellerLabel": "Penjual",
    "product.categoryLabel": "Kategori",
    "product.descriptionLabel": "Deskripsi Produk",
    "product.quantityLabel": "Jumlah",
    "product.notFound": "Produk tidak ditemukan.",

    // Keranjang & Checkout
    "cart.title": "Keranjang Belanja",
    "cart.empty": "Keranjang belanja Anda masih kosong.",
    "cart.goShopping": "Mulai Belanja",
    "cart.remove": "Hapus",
    "cart.selectItemsHint": "Centang barang yang ingin di-checkout:",
    "cart.noItemsSelected": "Pilih minimal 1 barang untuk membuat pesanan.",
    "cart.noHandoverAvailable":
      "Titik temu kampus belum tersedia untuk akun ini. Gunakan metode Antar ke Alamat.",
    "cart.addressRequired": "Masukkan alamat pengantaran yang lengkap (minimal 5 karakter).",
    "cart.unauthorizedError": "Sesi login Anda telah berakhir. Silakan masuk kembali.",
    "cart.forbiddenRoleError": "Hanya akun Pembeli yang dapat membuat pesanan.",
    "cart.deliveryMethod": "Metode Serah Terima",
    "cart.handoverPointLabel": "Pilih Titik Temu Kampus",
    "cart.methodHandover": "Titik Temu Kampus (Gratis Rp0)",
    "cart.methodAddress": "Antar ke Alamat (+Rp10.000)",
    "cart.addressPlaceholder": "Masukkan alamat lengkap pengantaran...",
    "cart.paymentMethod": "Metode Pembayaran (Simulasi)",
    "cart.paymentProviderLabel": "Penyedia Pembayaran",
    "cart.paymentCod": "Tunai saat COD (Langsung Aktif)",
    "cart.paymentTransfer": "Transfer Bank Simulasi",
    "cart.paymentQris": "QRIS Simulasi",
    "cart.qrisTitle": "Kode QR Pembayaran QRIS (Simulasi)",
    "cart.qrisSubtitle": "Pindai kode QR di bawah menggunakan e-wallet atau mobile banking Anda.",
    "cart.qrisMerchant": "Merchant: Beli-o FT UKWMS (NMID: ID1026000881234)",
    "cart.qrisAmountLabel": "Nominal Pembayaran",
    "cart.qrisScanNote": "Setelah membuat pesanan, klik Konfirmasi Pembayaran di halaman Pesanan.",
    "cart.subtotal": "Subtotal Barang",
    "cart.serviceFee": "Biaya Layanan Platform",
    "cart.deliveryFee": "Biaya Pengantaran",
    "cart.handoverFree": "Gratis (Titik Temu)",
    "cart.total": "Total Pembayaran",
    "cart.checkout": "Buat Pesanan",
    "cart.checkoutSuccess": "Pesanan berhasil dibuat!",

    // Pesanan
    "orders.title": "Riwayat Pesanan",
    "orders.subtitle": "Pantau status pembayaran dan serah terima pesanan Anda.",
    "orders.empty": "Anda belum memiliki pesanan.",
    "orders.orderNumber": "Pesanan #{id}",
    "orders.paymentLabel": "Pembayaran",
    "orders.statusLabel": "Status",
    "orders.confirmPayment": "Konfirmasi Pembayaran",
    "orders.paymentConfirmedMsg": "Konfirmasi pembayaran berhasil dikirim.",
    "orders.codActiveNote": "Pesanan COD langsung aktif — bayar tunai saat serah terima.",
    "orders.awaitingPaymentNote": "Menunggu konfirmasi pembayaran dari pembeli.",
    "order.status.PENDING": "Menunggu Konfirmasi",
    "order.status.ACCEPTED": "Diterima Penjual",
    "order.status.READY": "Siap Diambil / Diantar",
    "order.status.RECEIVED": "Selesai",
    "order.status.CANCELLED": "Dibatalkan",

    // Penjual
    "seller.title": "Dasbor Penjual",
    "seller.tabProducts": "Produk Etalase",
    "seller.tabOrders": "Pesanan Masuk",
    "seller.tabVerification": "Verifikasi KTP",
    "seller.addProductTitle": "Tambah Produk Baru",
    "seller.productTitleLabel": "Nama Produk",
    "seller.priceLabel": "Harga (Rp)",
    "seller.stockLabel": "Stok",
    "seller.descriptionLabel": "Deskripsi",
    "seller.imageLabel": "Foto Produk",
    "seller.addProductBtn": "Simpan Produk",
    "seller.productAdded": "Produk berhasil ditambahkan ke etalase.",
    "seller.incomingOrdersTitle": "Daftar Pesanan Masuk",
    "seller.acceptOrder": "Terima Pesanan",
    "seller.markReady": "Tandai Siap",
    "seller.markReceived": "Selesaikan Pesanan",
    "seller.verificationTitle": "Verifikasi Identitas Penjual (KTP)",
    "seller.verificationDesc":
      "Unggah foto KTP untuk mendapatkan lencana Penjual Terverifikasi dari Admin.",
    "seller.ktpFileLabel": "Pilih Berkas Foto KTP (JPG/PNG/WebP)",
    "seller.submitKtpBtn": "Kirim Pengajuan Verifikasi",
    "seller.ktpSubmitted": "Foto KTP berhasil diunggah dan sedang ditinjau Admin.",
    "seller.verifiedBadge": "Penjual Terverifikasi",
    "seller.pendingBadge": "Menunggu Verifikasi Admin",

    // Admin
    "admin.title": "Panel Moderasi Admin",
    "admin.tabVerifications": "Verifikasi Penjual (KTP)",
    "admin.tabProducts": "Moderasi Produk",
    "admin.filterEmailPlaceholder": "Saring berdasarkan email penjual...",
    "admin.ktpPreview": "Pratinjau Foto KTP",
    "admin.approve": "Setujui",
    "admin.reject": "Tolak",
    "admin.removeProduct": "Turunkan Produk",
    "admin.actionSuccess": "Tindakan berhasil disimpan.",
    "admin.noVerifications": "Tidak ada pengajuan verifikasi penjual.",
    "admin.noProducts": "Tidak ada produk ditemukan.",

    // Profil & Privasi
    "profile.title": "Profil & Pengaturan Privasi",
    "profile.accountInfo": "Informasi Akun",
    "profile.roleLabel": "Peran",
    "profile.communityLabel": "Keanggotaan Komunitas",
    "profile.communityMember": "Anggota Komunitas FT UKWMS (@kampus.ac.id)",
    "profile.communityNonMember": "Pengguna Umum (Luar Domain Kampus)",
    "profile.communityLeave": "Tinggalkan",
    "profile.privacyTitle": "Kontrol Data & Rekomendasi",
    "profile.personalizationToggle": "Aktifkan Rekomendasi Personal (Opt-in)",
    "profile.personalizationHint":
      "Nonaktif secara bawaan. Anda memegang kendali penuh atas penggunaan riwayat belanja.",
    "profile.privacySaved": "Pengaturan privasi diperbarui.",
  },

  en: {
    // Common
    "common.loading": "Loading data...",
    "common.errorGeneric": "Something went wrong. Please try again.",
    "common.save": "Save",
    "common.saving": "Saving...",
    "common.saved": "Saved",
    "common.cancel": "Cancel",
    "common.delete": "Delete",
    "common.submit": "Submit",
    "common.back": "Back",
    "common.search": "Search",
    "common.all": "All",
    "common.noData": "No data available.",

    // Theme (Light & Dark Mode)
    "theme.light": "Light",
    "theme.dark": "Dark",
    "theme.toggleAria": "Toggle display theme (Light / Dark)",

    // Navigation
    "nav.home": "Home",
    "nav.catalog": "Catalog",
    "nav.cart": "Cart",
    "nav.orders": "Orders",
    "nav.sellerDashboard": "Seller Dashboard",
    "nav.adminDashboard": "Admin Panel",
    "nav.profile": "Profile",
    "nav.login": "Sign In",
    "nav.register": "Sign Up",
    "auth.logout": "Sign Out",

    // Home Page
    "home.campusBadge": "Campus Community Marketplace — FT UKWMS Surabaya",
    "home.heroTitle": "Safer, Transparent, and Fairer Campus Trading",
    "home.heroSubtitle":
      "Discover food, printing services, and study essentials from verified campus sellers. No hidden fees, no impulse traps, with convenient campus handover points.",
    "home.ctaBrowse": "Browse Catalog",
    "home.ctaRegisterSeller": "Register as Seller",
    "home.languageLabel": "Language:",
    "home.pillarsTitle": "Four Core Pillars of Beli-o",
    "home.pillarsSubtitle":
      "Built with Value Sensitive Design principles to protect campus buyers and give small student sellers fair visibility.",
    "home.pillar1.title": "Upfront Cost Transparency",
    "home.pillar1.desc":
      "Full breakdown of item price, flat Rp1,250 service fee, and delivery or free campus handover is shown before checkout.",
    "home.pillar2.title": "Opt-In Privacy & Recommendations",
    "home.pillar2.desc":
      "Personalized suggestions are turned off by default. You can toggle them anytime or delete your account and data.",
    "home.pillar3.title": "Labeled & Fair Promotions",
    "home.pillar3.desc":
      "Paid listings are clearly marked as Promoted, with dedicated promotional slots reserved for small sellers.",
    "home.pillar4.title": "Verified Sellers & Campus COD",
    "home.pillar4.desc":
      "Sellers must register with @kampus.ac.id and pass admin ID (KTP) verification, with cash-on-handover at campus meetup points.",
    "home.stats.serviceFeeLabel": "Flat Platform Fee",
    "home.stats.serviceFeeValue": "Rp1,250",
    "home.stats.handoverLabel": "Campus Meetup Handover",
    "home.stats.handoverValue": "Free (Rp0)",
    "home.stats.sellerDomainLabel": "Required Seller Domain",
    "home.stats.sellerDomainValue": "@kampus.ac.id",
    "home.footerText":
      "© 2026 Beli-o — Faculty of Engineering, Widya Mandala Surabaya Catholic University.",

    // Authentication
    "auth.loginTitle": "Sign In to Beli-o",
    "auth.loginSubtitle": "Use your campus or registered account to continue.",
    "auth.registerTitle": "Create a Beli-o Account",
    "auth.registerSubtitle": "Join the FT UKWMS campus marketplace community.",
    "auth.nameLabel": "Full Name",
    "auth.namePlaceholder": "e.g. Budi Santoso",
    "auth.emailLabel": "Email Address",
    "auth.emailPlaceholder": "name@kampus.ac.id",
    "auth.passwordLabel": "Password",
    "auth.passwordPlaceholder": "Minimum 8 characters",
    "auth.showPassword": "Show",
    "auth.hidePassword": "Hide",
    "auth.passwordTooShort": "Password must be at least 8 characters.",
    "auth.roleLabel": "Register As",
    "auth.roleBuyer": "Buyer",
    "auth.roleBuyerDesc": "Shop campus items (@kampus.ac.id / @gmail.com)",
    "auth.roleSeller": "Seller",
    "auth.roleSellerDesc": "Open a campus store (@kampus.ac.id required)",
    "auth.sellerEmailRule": "Sellers must use a campus email ending in @kampus.ac.id.",
    "auth.sellerEmailError":
      "Seller registration rejected: email must use the @kampus.ac.id domain.",
    "auth.buyerEmailHint": "Buyers may register with @kampus.ac.id or general emails like @gmail.com.",
    "auth.noAccount": "Don't have an account yet?",
    "auth.hasAccount": "Already have an account?",
    "auth.loginSuccess": "Signed in successfully. Redirecting...",
    "auth.registerSuccess": "Registration successful! Please sign in.",
    "auth.demoQuickFill": "Quick-Fill Demo Account:",

    // Catalog & Product Detail
    "catalog.title": "FT UKWMS Community Catalog",
    "catalog.subtitle": "Find study essentials, food, and services from verified sellers.",
    "catalog.searchPlaceholder": "Search products or services...",
    "catalog.filterBySellerEmail": "Filter by seller email (e.g. penjual@kampus.ac.id)",
    "catalog.allCategories": "All Categories",
    "catalog.promotedBadge": "Promoted",
    "catalog.verifiedSeller": "Verified",
    "catalog.stockAvailable": "{count} left in stock",
    "catalog.outOfStock": "Out of stock",
    "catalog.addToCart": "Add to Cart",
    "catalog.addedToCart": "Item added to cart.",
    "catalog.viewDetail": "View Details",
    "catalog.empty": "No products match your search criteria.",
    "product.backToCatalog": "Back to Catalog",
    "product.sellerLabel": "Seller",
    "product.categoryLabel": "Category",
    "product.descriptionLabel": "Product Description",
    "product.quantityLabel": "Quantity",
    "product.notFound": "Product not found.",

    // Cart & Checkout
    "cart.title": "Shopping Cart",
    "cart.empty": "Your shopping cart is currently empty.",
    "cart.goShopping": "Start Shopping",
    "cart.remove": "Remove",
    "cart.selectItemsHint": "Select items to include in this order:",
    "cart.noItemsSelected": "Please select at least 1 item to place an order.",
    "cart.noHandoverAvailable":
      "No campus handover points are available for this account. Please use Address Delivery.",
    "cart.addressRequired": "Please enter a complete delivery address (minimum 5 characters).",
    "cart.unauthorizedError": "Your login session has expired. Please sign in again.",
    "cart.forbiddenRoleError": "Only Buyer accounts can place orders.",
    "cart.deliveryMethod": "Handover Method",
    "cart.handoverPointLabel": "Select Campus Handover Point",
    "cart.methodHandover": "Campus Handover Point (Free Rp0)",
    "cart.methodAddress": "Address Delivery (+Rp10,000)",
    "cart.addressPlaceholder": "Enter complete delivery address...",
    "cart.paymentMethod": "Payment Method (Simulation)",
    "cart.paymentProviderLabel": "Payment Provider",
    "cart.paymentCod": "Cash on Handover / COD (Active Immediately)",
    "cart.paymentTransfer": "Simulated Bank Transfer",
    "cart.paymentQris": "Simulated QRIS",
    "cart.qrisTitle": "QRIS Payment QR Code (Simulation)",
    "cart.qrisSubtitle": "Scan the QR code below using your e-wallet or mobile banking app.",
    "cart.qrisMerchant": "Merchant: Beli-o FT UKWMS (NMID: ID1026000881234)",
    "cart.qrisAmountLabel": "Payment Amount",
    "cart.qrisScanNote": "After placing your order, click Confirm Payment on the Orders page.",
    "cart.subtotal": "Items Subtotal",
    "cart.serviceFee": "Platform Service Fee",
    "cart.deliveryFee": "Delivery Fee",
    "cart.handoverFree": "Free (Campus Meetup)",
    "cart.total": "Total Payment",
    "cart.checkout": "Place Order",
    "cart.checkoutSuccess": "Order placed successfully!",

    // Orders
    "orders.title": "Order History",
    "orders.subtitle": "Track your payment status and item handover progress.",
    "orders.empty": "You have no orders yet.",
    "orders.orderNumber": "Order #{id}",
    "orders.paymentLabel": "Payment",
    "orders.statusLabel": "Status",
    "orders.confirmPayment": "Confirm Payment",
    "orders.paymentConfirmedMsg": "Payment confirmation submitted.",
    "orders.codActiveNote": "COD order is active immediately — pay cash at handover.",
    "orders.awaitingPaymentNote": "Awaiting payment confirmation from buyer.",
    "order.status.PENDING": "Awaiting Confirmation",
    "order.status.ACCEPTED": "Accepted by Seller",
    "order.status.READY": "Ready for Pickup / Delivery",
    "order.status.RECEIVED": "Completed",
    "order.status.CANCELLED": "Cancelled",

    // Seller
    "seller.title": "Seller Dashboard",
    "seller.tabProducts": "Store Products",
    "seller.tabOrders": "Incoming Orders",
    "seller.tabVerification": "ID (KTP) Verification",
    "seller.addProductTitle": "Add New Product",
    "seller.productTitleLabel": "Product Name",
    "seller.priceLabel": "Price (IDR)",
    "seller.stockLabel": "Stock",
    "seller.descriptionLabel": "Description",
    "seller.imageLabel": "Product Photo",
    "seller.addProductBtn": "Save Product",
    "seller.productAdded": "Product added to your store.",
    "seller.incomingOrdersTitle": "Incoming Orders",
    "seller.acceptOrder": "Accept Order",
    "seller.markReady": "Mark Ready",
    "seller.markReceived": "Complete Order",
    "seller.verificationTitle": "Seller Identity Verification (KTP)",
    "seller.verificationDesc":
      "Upload your ID card (KTP) photo to receive the Verified Seller badge from Admin.",
    "seller.ktpFileLabel": "Select KTP Photo File (JPG/PNG/WebP)",
    "seller.submitKtpBtn": "Submit Verification Request",
    "seller.ktpSubmitted": "KTP photo uploaded and awaiting Admin review.",
    "seller.verifiedBadge": "Verified Seller",
    "seller.pendingBadge": "Pending Admin Review",

    // Admin
    "admin.title": "Admin Moderation Panel",
    "admin.tabVerifications": "Seller Verifications (KTP)",
    "admin.tabProducts": "Product Moderation",
    "admin.filterEmailPlaceholder": "Filter by seller email...",
    "admin.ktpPreview": "KTP Photo Preview",
    "admin.approve": "Approve",
    "admin.reject": "Reject",
    "admin.removeProduct": "Take Down Product",
    "admin.actionSuccess": "Action saved successfully.",
    "admin.noVerifications": "No pending seller verification requests.",
    "admin.noProducts": "No products found.",

    // Profile & Privacy
    "profile.title": "Profile & Privacy Settings",
    "profile.accountInfo": "Account Information",
    "profile.roleLabel": "Role",
    "profile.communityLabel": "Community Membership",
    "profile.communityMember": "FT UKWMS Campus Community Member (@kampus.ac.id)",
    "profile.communityNonMember": "General User (Non-Campus Domain)",
    "profile.communityLeave": "Leave",
    "profile.privacyTitle": "Data Control & Recommendations",
    "profile.personalizationToggle": "Enable Personalized Recommendations (Opt-in)",
    "profile.personalizationHint":
      "Disabled by default. You remain in full control of how your shopping history is used.",
    "profile.privacySaved": "Privacy settings updated.",
  },
};

export function translate(
  locale: Locale,
  key: TranslationKey,
  params?: Record<string, string | number>
): string {
  const dict = dictionaries[locale] ?? dictionaries[DEFAULT_LOCALE];
  let text = dict[key] ?? dictionaries[DEFAULT_LOCALE][key] ?? key;

  if (params) {
    for (const [paramKey, value] of Object.entries(params)) {
      text = text.replace(new RegExp(`\\{${paramKey}\\}`, "g"), String(value));
    }
  }
  return text;
}

export function formatCurrencyIdr(amount: number, locale: Locale): string {
  const safeAmount = typeof amount === "number" && Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat(locale === "id" ? "id-ID" : "en-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(safeAmount);
}