// "use client";

// import Link from "next/link";
// import { useCallback, useEffect, useState } from "react";
// import Navbar from "@/components/Navbar";
// import { CAMPUS_CATEGORIES, getCategoryAccent } from "@/lib/categories";

// type CatalogItem = {
//   id: string;
//   title: string;
//   price_idr: number;
//   stock: number;
//   category: string;
//   image_url?: string;
//   seller_name: string;
//   seller_email?: string;
//   is_verified: boolean;
//   is_promoted: boolean;
// };

// export default function CatalogPage() {
//   const [items, setItems] = useState<CatalogItem[]>([]);
//   const [total, setTotal] = useState(0);
//   const [page, setPage] = useState(1);
//   const [totalPages, setTotalPages] = useState(1);
//   const [hasCommunity, setHasCommunity] = useState(false);

//   const [query, setQuery] = useState("");
//   const [sellerEmail, setSellerEmail] = useState("");
//   const [category, setCategory] = useState("");
//   const [minPrice, setMinPrice] = useState("");
//   const [maxPrice, setMaxPrice] = useState("");
//   const [verifiedOnly, setVerifiedOnly] = useState(false);
//   const [myCommunityOnly, setMyCommunityOnly] = useState(false);

//   const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

//   useEffect(() => {
//     const params = new URLSearchParams(window.location.search);
//     const initialCat = params.get("category");
//     if (initialCat) setCategory(initialCat);
//   }, []);

//   const fetchProducts = useCallback(async () => {
//     setStatus("loading");
//     try {
//       const params = new URLSearchParams({ page: String(page), limit: "12" });
//       if (query.trim()) params.set("q", query.trim());
//       if (sellerEmail.trim()) params.set("seller_email", sellerEmail.trim());
//       if (category) params.set("category", category);
//       if (minPrice) params.set("min_price", minPrice);
//       if (maxPrice) params.set("max_price", maxPrice);
//       if (verifiedOnly) params.set("verified", "true");
//       if (myCommunityOnly) params.set("my_community", "true");

//       const res = await fetch(`/api/v1/products?${params.toString()}`);
//       if (!res.ok) throw new Error("fetch failed");

//       const data = await res.json();
//       setItems(data.items || []);
//       setTotal(data.total || 0);
//       setTotalPages(data.total_pages || 1);
//       setHasCommunity(Boolean(data.has_community));
//       setStatus("ready");
//     } catch {
//       setStatus("error");
//     }
//   }, [page, query, sellerEmail, category, minPrice, maxPrice, verifiedOnly, myCommunityOnly]);

//   useEffect(() => {
//     fetchProducts();
//   }, [fetchProducts]);

//   function resetFilters() {
//     setQuery("");
//     setSellerEmail("");
//     setCategory("");
//     setMinPrice("");
//     setMaxPrice("");
//     setVerifiedOnly(false);
//     setMyCommunityOnly(false);
//     setPage(1);
//   }

//   return (
//     <div className="min-h-screen bg-slate-50 flex flex-col">
//       <Navbar />
//       <main className="max-w-6xl w-full mx-auto px-4 py-6 space-y-6 flex-1">
//         <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
//           <div>
//             <h1 className="text-2xl font-bold text-slate-900">Katalog Kampus</h1>
//             <p className="text-xs text-slate-500">
//               Menampilkan {total} produk aktif dari sivitas kampus
//             </p>
//           </div>
//           <input
//             type="search"
//             placeholder="Cari judul atau deskripsi produk..."
//             value={query}
//             onChange={(e) => {
//               setQuery(e.target.value);
//               setPage(1);
//             }}
//             className="w-full sm:w-80 bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B2447]"
//           />
//         </div>

//         <div className="grid md:grid-cols-[260px_1fr] gap-6 items-start">
//           {/* Sidebar Filter */}
//           <aside className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4 shadow-2xs">
//             <h2 className="font-bold text-sm text-slate-900">Filter Produk</h2>

//             <div>
//               <label
//                 htmlFor="filter-seller-email"
//                 className="block text-xs font-semibold text-slate-700 mb-1"
//               >
//                 Filter Email Penjual
//               </label>
//               <input
//                 id="filter-seller-email"
//                 type="search"
//                 placeholder="Contoh: penjual@kampus.ac.id"
//                 value={sellerEmail}
//                 onChange={(e) => {
//                   setSellerEmail(e.target.value);
//                   setPage(1);
//                 }}
//                 className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B2447]"
//               />
//             </div>

//             <div>
//               <label
//                 htmlFor="filter-category"
//                 className="block text-xs font-semibold text-slate-700 mb-1"
//               >
//                 Kategori
//               </label>
//               <select
//                 id="filter-category"
//                 value={category}
//                 onChange={(e) => {
//                   setCategory(e.target.value);
//                   setPage(1);
//                 }}
//                 className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs text-slate-800 bg-white"
//               >
//                 <option value="">Semua kategori</option>
//                 {CAMPUS_CATEGORIES.map((cat) => (
//                   <option key={cat} value={cat}>
//                     {cat}
//                   </option>
//                 ))}
//               </select>
//             </div>

//             <div className="space-y-1.5">
//               <span className="block text-xs font-semibold text-slate-700">
//                 Rentang harga (Rp)
//               </span>
//               <div className="grid grid-cols-2 gap-2">
//                 <input
//                   type="number"
//                   min={0}
//                   placeholder="Min"
//                   value={minPrice}
//                   onChange={(e) => {
//                     setMinPrice(e.target.value);
//                     setPage(1);
//                   }}
//                   className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
//                 />
//                 <input
//                   type="number"
//                   min={0}
//                   placeholder="Maks"
//                   value={maxPrice}
//                   onChange={(e) => {
//                     setMaxPrice(e.target.value);
//                     setPage(1);
//                   }}
//                   className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
//                 />
//               </div>
//             </div>

//             <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
//               <input
//                 type="checkbox"
//                 checked={verifiedOnly}
//                 onChange={(e) => {
//                   setVerifiedOnly(e.target.checked);
//                   setPage(1);
//                 }}
//               />
//               <span>Hanya penjual terverifikasi</span>
//             </label>

//             {hasCommunity && (
//               <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
//                 <input
//                   type="checkbox"
//                   checked={myCommunityOnly}
//                   onChange={(e) => {
//                     setMyCommunityOnly(e.target.checked);
//                     setPage(1);
//                   }}
//                 />
//                 <span>Hanya Komunitas saya</span>
//               </label>
//             )}

//             <button
//               type="button"
//               onClick={resetFilters}
//               className="w-full text-xs font-semibold text-slate-600 border border-slate-300 py-2 rounded-lg hover:bg-slate-50 cursor-pointer transition"
//             >
//               Atur ulang filter
//             </button>
//           </aside>

//           {/* Grid Produk */}
//           <section className="space-y-4">
//             {status === "loading" && (
//               <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
//                 {[1, 2, 3, 4, 5, 6].map((n) => (
//                   <div
//                     key={n}
//                     className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 animate-pulse"
//                   >
//                     <div className="h-32 bg-slate-200 rounded-xl" />
//                     <div className="h-4 bg-slate-200 rounded w-3/4" />
//                     <div className="h-4 bg-slate-200 rounded w-1/2" />
//                   </div>
//                 ))}
//               </div>
//             )}

//             {status === "error" && (
//               <div className="bg-white border border-red-200 rounded-2xl p-8 text-center space-y-3">
//                 <h3 className="font-bold text-slate-900">Produk gagal dimuat</h3>
//                 <p className="text-sm text-slate-500">
//                   Periksa koneksi server Go API lalu coba lagi.
//                 </p>
//                 <button
//                   type="button"
//                   onClick={fetchProducts}
//                   className="bg-[#0B2447] hover:bg-[#13315C] text-amber-300 text-sm font-semibold px-4 py-2 rounded-lg cursor-pointer"
//                 >
//                   Coba lagi
//                 </button>
//               </div>
//             )}

//             {status === "ready" && items.length === 0 && (
//               <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
//                 <h3 className="font-bold text-slate-900">
//                   Tidak ada produk yang cocok
//                 </h3>
//                 <p className="text-sm text-slate-500">
//                   Coba kata kunci lain, email penjual lain, atau hapus filter aktif.
//                 </p>
//                 <button
//                   type="button"
//                   onClick={resetFilters}
//                   className="bg-[#0B2447] hover:bg-[#13315C] text-amber-300 text-sm font-semibold px-4 py-2 rounded-lg cursor-pointer"
//                 >
//                   Atur ulang filter
//                 </button>
//               </div>
//             )}

//             {status === "ready" && items.length > 0 && (
//               <>
//                 <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
//                   {items.map((p) => (
//                     <div
//                       key={p.id}
//                       className="group bg-white border border-slate-200 hover:border-[#0B2447] rounded-2xl p-4 flex flex-col justify-between gap-3 transition shadow-2xs hover:shadow-md"
//                     >
//                       <Link href={`/products/${p.id}`} className="space-y-2.5 block">
//                         {p.image_url ? (
//                           <div className="h-32 rounded-xl overflow-hidden bg-slate-100 border border-slate-100">
//                             <img
//                               src={p.image_url}
//                               alt={p.title}
//                               className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
//                             />
//                           </div>
//                         ) : (
//                           <div
//                             className={`h-32 rounded-xl bg-gradient-to-br ${getCategoryAccent(
//                               p.category
//                             )} flex items-center justify-center text-center px-3 text-xs font-bold`}
//                           >
//                             {p.category}
//                           </div>
//                         )}

//                         <div className="flex items-center gap-1.5 flex-wrap">
//                           {p.is_promoted && (
//                             <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-md">
//                               Promosi
//                             </span>
//                           )}
//                           {p.is_verified && (
//                             <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
//                               Terverifikasi
//                             </span>
//                           )}
//                         </div>

//                         <h3 className="font-bold text-sm text-slate-900 line-clamp-2 group-hover:text-[#0B2447]">
//                           {p.title}
//                         </h3>
//                         <p className="text-[#0B2447] font-extrabold text-base">
//                           Rp {p.price_idr.toLocaleString("id-ID")}
//                         </p>
//                         <div className="pt-2 border-t border-slate-100 space-y-0.5">
//                           <p className="text-xs text-slate-700 font-medium truncate">
//                             {p.seller_name} · Stok: {p.stock}
//                           </p>
//                           {p.seller_email && (
//                             <p className="text-[11px] text-slate-400 truncate">
//                               {p.seller_email}
//                             </p>
//                           )}
//                         </div>
//                       </Link>
//                     </div>
//                   ))}
//                 </div>

//                 {/* Pagination */}
//                 <div className="flex items-center justify-center gap-2 pt-4">
//                   <button
//                     type="button"
//                     disabled={page <= 1}
//                     onClick={() => setPage((p) => Math.max(1, p - 1))}
//                     className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm text-slate-700 disabled:opacity-40 bg-white cursor-pointer"
//                   >
//                     ‹ Sebelumnya
//                   </button>
//                   <span className="text-sm font-semibold text-slate-700 px-2">
//                     Halaman {page} dari {totalPages}
//                   </span>
//                   <button
//                     type="button"
//                     disabled={page >= totalPages}
//                     onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
//                     className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm text-slate-700 disabled:opacity-40 bg-white cursor-pointer"
//                   >
//                     Berikutnya ›
//                   </button>
//                 </div>
//               </>
//             )}
//           </section>
//         </div>
//       </main>
//     </div>
//   );
// }


"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/I18nProvider";
import { formatCurrencyIdr } from "@/lib/i18n";

interface Product {
  id: string;
  title: string;
  price: number;
  stock: number;
  image_url: string;
  seller_email: string;
  seller_verified: boolean;
  is_promoted: boolean;
}

function parseNumber(val: unknown, fallback = 0): number {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string" && val.trim() !== "") {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function extractImageUrl(item: Record<string, unknown>): string {
  const candidates: unknown[] = [
    item.imageUrl,
    item.image_url,
    item.ImageURL,
    item.image,
    item.photoUrl,
    item.photo_url,
    item.pictureUrl,
    item.picture_url,
    item.thumbnailUrl,
    item.thumbnail_url,
    item.thumbnail,
    item.coverUrl,
    item.cover_url,
  ];

  if (Array.isArray(item.images) && item.images.length > 0) {
    const first = item.images[0];
    if (typeof first === "string") candidates.unshift(first);
    else if (first && typeof first === "object") {
      const firstObj = first as Record<string, unknown>;
      candidates.unshift(firstObj.url, firstObj.imageUrl, firstObj.image_url);
    }
  }

  for (const cand of candidates) {
    if (typeof cand === "string" && cand.trim() !== "") {
      const trimmed = cand.trim();
      if (
        trimmed.startsWith("http://") ||
        trimmed.startsWith("https://") ||
        trimmed.startsWith("data:") ||
        trimmed.startsWith("/")
      ) {
        return trimmed;
      }
      return `/${trimmed}`;
    }
  }
  return "";
}

function normalizeProducts(payload: unknown): Product[] {
  let list: unknown[] = [];

  if (Array.isArray(payload)) {
    list = payload;
  } else if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.items)) list = obj.items;
    else if (Array.isArray(obj.products)) list = obj.products;
    else if (Array.isArray(obj.results)) list = obj.results;
    else if (Array.isArray(obj.data)) list = obj.data;
    else if (obj.data && typeof obj.data === "object") {
      const nested = obj.data as Record<string, unknown>;
      if (Array.isArray(nested.items)) list = nested.items;
      else if (Array.isArray(nested.products)) list = nested.products;
    }
  }

  return list.map((raw) => {
    const item = (raw ?? {}) as Record<string, unknown>;
    const sellerObj =
      item.seller && typeof item.seller === "object"
        ? (item.seller as Record<string, unknown>)
        : undefined;

    const price = parseNumber(
      item.priceIdr ??
        item.price_idr ??
        item.PriceIdr ??
        item.price ??
        item.Price ??
        item.unitPriceIdr ??
        item.unit_price_idr,
      0
    );

    return {
      id: String(item.id ?? item.ID ?? ""),
      title: String(item.title ?? item.name ?? item.Title ?? ""),
      price,
      stock: parseNumber(item.stock ?? item.Stock ?? item.availableStock, 0),
      image_url: extractImageUrl(item),
      seller_email: String(
        item.sellerEmail ?? item.seller_email ?? sellerObj?.email ?? ""
      ),
      seller_verified: Boolean(
        item.sellerVerified ?? item.seller_verified ?? item.verified ?? false
      ),
      is_promoted: Boolean(
        item.isPromoted ?? item.is_promoted ?? item.promoted ?? false
      ),
    };
  });
}

function ProductImage({ src, alt }: { src: string; alt: string }) {
  const [currentSrc, setCurrentSrc] = useState(src);
  const [failed, setFailed] = useState(!src);

  useEffect(() => {
    setCurrentSrc(src);
    setFailed(!src);
  }, [src]);

  if (failed || !currentSrc) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0B2447]/10 to-amber-400/15 px-4 text-center dark:from-slate-800 dark:to-slate-900">
        <span className="rounded-lg bg-[#0B2447] px-2.5 py-1 text-xs font-extrabold text-amber-400">
          Beli-o
        </span>
        <span className="mt-1.5 line-clamp-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      onError={() => {
        if (currentSrc.startsWith("/uploads/")) {
          setCurrentSrc(`/api/v1${currentSrc}`);
        } else {
          setFailed(true);
        }
      }}
      className="h-full w-full object-cover"
    />
  );
}

export default function CatalogPage() {
  const { t, locale } = useI18n();
  const [products, setProducts] = useState<Product[]>([]);
  const [query, setQuery] = useState("");
  const [sellerEmail, setSellerEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (sellerEmail.trim()) params.set("seller_email", sellerEmail.trim());

    const qs = params.toString();
    const url = qs ? `/api/v1/products?${qs}` : "/api/v1/products";

    setLoading(true);
    setErrorMsg("");

    fetch(url, { credentials: "include" })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        const normalized = normalizeProducts(data);
        const emailFilter = sellerEmail.trim().toLowerCase();
        const filtered = emailFilter
          ? normalized.filter(
              (p) =>
                !p.seller_email ||
                p.seller_email.toLowerCase().includes(emailFilter)
            )
          : normalized;
        setProducts(filtered);
      })
      .catch(() => {
        setProducts([]);
        setErrorMsg(t("common.errorGeneric"));
      })
      .finally(() => setLoading(false));
  }, [query, sellerEmail, t]);

  async function addToCart(productId: string) {
    setNotice("");
    const res = await fetch("/api/v1/cart/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        productId,
        product_id: productId,
        qty: 1,
        quantity: 1,
      }),
    });
    if (res.ok) {
      setNotice(t("catalog.addedToCart"));
    } else {
      const errData = await res.json().catch(() => ({}));
      setNotice(errData.message || errData.error || t("common.errorGeneric"));
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[#0B2447] dark:text-amber-400 sm:text-3xl">
          {t("catalog.title")}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          {t("catalog.subtitle")}
        </p>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("catalog.searchPlaceholder")}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-[#0B2447] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-amber-400"
        />
        <input
          type="email"
          value={sellerEmail}
          onChange={(e) => setSellerEmail(e.target.value)}
          placeholder={t("catalog.filterBySellerEmail")}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-[#0B2447] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-amber-400"
        />
      </div>

      {notice && (
        <div className="mb-6 rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-[#0B2447] ring-1 ring-amber-300 dark:bg-amber-950/50 dark:text-amber-200 dark:ring-amber-500/40">
          {notice}
        </div>
      )}

      {errorMsg && (
        <div className="mb-6 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:bg-red-950/60 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">{t("common.loading")}</p>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          {t("catalog.empty")}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <div
              key={product.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="relative h-44 bg-slate-100 dark:bg-slate-800">
                <ProductImage src={product.image_url} alt={product.title} />
                {product.is_promoted && (
                  <span className="absolute left-3 top-3 rounded-md bg-amber-400 px-2 py-0.5 text-xs font-bold text-[#0B2447]">
                    {t("catalog.promotedBadge")}
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="line-clamp-1 font-bold text-[#0B2447] dark:text-white">
                    {product.title}
                  </h2>
                  {product.seller_verified && (
                    <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                      {t("catalog.verifiedSeller")}
                    </span>
                  )}
                </div>

                <p className="mt-1 text-lg font-extrabold text-amber-600 dark:text-amber-400">
                  {formatCurrencyIdr(product.price, locale)}
                </p>

                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {product.stock > 0
                    ? t("catalog.stockAvailable", { count: product.stock })
                    : t("catalog.outOfStock")}
                </p>

                <div className="mt-4 flex gap-2 pt-2">
                  <Link
                    href={`/products/${product.id}`}
                    className="flex-1 rounded-xl border border-slate-300 py-2 text-center text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    {t("catalog.viewDetail")}
                  </Link>
                  <button
                    type="button"
                    disabled={product.stock <= 0}
                    onClick={() => addToCart(product.id)}
                    className="flex-1 rounded-xl bg-[#0B2447] py-2 text-xs font-bold text-amber-400 transition hover:bg-[#103160] disabled:opacity-40 dark:bg-amber-400 dark:text-[#0B2447] dark:hover:bg-amber-300"
                  >
                    {t("catalog.addToCart")}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}