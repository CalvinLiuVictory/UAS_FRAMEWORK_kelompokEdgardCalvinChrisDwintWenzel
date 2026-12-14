// "use client";

// import Link from "next/link";
// import { useParams, useRouter } from "next/navigation";
// import { useEffect, useState } from "react";
// import Navbar from "@/components/Navbar";
// import { getCategoryAccent } from "@/lib/categories";

// type ProductDetail = {
//   id: string;
//   seller_id: string;
//   title: string;
//   description: string;
//   category: string;
//   price_idr: number;
//   stock: number;
//   image_url: string;
// };

// type ReviewItem = {
//   id: string;
//   rating: number;
//   comment: string;
//   created_at: string;
//   reviewer_name: string;
// };

// export default function ProductDetailPage() {
//   const params = useParams<{ id: string }>();
//   const router = useRouter();
//   const [product, setProduct] = useState<ProductDetail | null>(null);
//   const [sellerName, setSellerName] = useState("");
//   const [sellerEmail, setSellerEmail] = useState("");
//   const [isVerified, setIsVerified] = useState(false);
//   const [isPromoted, setIsPromoted] = useState(false);
//   const [reviews, setReviews] = useState<ReviewItem[]>([]);
//   const [avgRating, setAvgRating] = useState(0);
//   const [qty, setQty] = useState(1);
//   const [loading, setLoading] = useState(true);
//   const [adding, setAdding] = useState(false);
//   const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

//   useEffect(() => {
//     if (!params?.id) return;
//     fetch(`/api/v1/products/${params.id}`)
//       .then((r) => (r.ok ? r.json() : null))
//       .then((d) => {
//         if (!d) return;
//         setProduct(d.product);
//         setSellerName(d.seller_name || "Penjual kampus");
//         setSellerEmail(d.seller_email || "");
//         setIsVerified(Boolean(d.is_verified));
//         setIsPromoted(Boolean(d.is_promoted));
//         setReviews(d.reviews || []);
//         setAvgRating(d.avg_rating || 0);
//       })
//       .finally(() => setLoading(false));
//   }, [params?.id]);

//   async function handleAddToCart() {
//     if (!product) return;
//     setFeedback(null);
//     setAdding(true);
//     try {
//       const res = await fetch("/api/v1/cart/items", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({ product_id: product.id, quantity: qty }),
//       });
//       if (res.status === 401) {
//         router.push("/login");
//         return;
//       }
//       const d = await res.json();
//       if (!res.ok) {
//         setFeedback({ type: "err", msg: d.error || "Gagal menambahkan ke keranjang." });
//         return;
//       }
//       setFeedback({ type: "ok", msg: "Produk masuk ke keranjang!" });
//     } finally {
//       setAdding(false);
//     }
//   }

//   return (
//     <div className="min-h-screen bg-slate-50 flex flex-col">
//       <Navbar />
//       <main className="max-w-5xl w-full mx-auto px-4 py-8 space-y-8 flex-1">
//         <Link href="/catalog" className="text-xs font-semibold text-[#0B2447] hover:underline">
//           ← Kembali ke Katalog
//         </Link>

//         {loading ? (
//           <div className="bg-white border border-slate-200 rounded-2xl p-8 animate-pulse h-64" />
//         ) : !product ? (
//           <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
//             <h1 className="font-bold text-slate-900">Produk tidak ditemukan</h1>
//             <p className="text-sm text-slate-500">Produk mungkin telah dihapus atau diturunkan admin.</p>
//           </div>
//         ) : (
//           <>
//             <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 grid md:grid-cols-2 gap-8 shadow-2xs">
//               <div>
//                 {product.image_url ? (
//                   <img
//                     src={product.image_url}
//                     alt={product.title}
//                     className="w-full h-72 object-cover rounded-2xl border border-slate-200"
//                   />
//                 ) : (
//                   <div
//                     className={`w-full h-72 rounded-2xl bg-gradient-to-br ${getCategoryAccent(
//                       product.category
//                     )} flex items-center justify-center text-center px-6 font-bold text-base`}
//                   >
//                     {product.category}
//                   </div>
//                 )}
//               </div>

//               <div className="space-y-4 flex flex-col justify-between">
//                 <div className="space-y-3">
//                   <div className="flex flex-wrap items-center gap-2">
//                     <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg">
//                       {product.category}
//                     </span>
//                     {isPromoted && (
//                       <span className="text-xs font-bold bg-amber-100 text-amber-800 px-2.5 py-1 rounded-lg">
//                         Promosi
//                       </span>
//                     )}
//                     {isVerified && (
//                       <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full">
//                         Penjual Terverifikasi KTP
//                       </span>
//                     )}
//                   </div>

//                   <h1 className="text-2xl font-extrabold text-slate-900">{product.title}</h1>
//                   <p className="text-2xl font-black text-[#0B2447]">
//                     Rp {product.price_idr.toLocaleString("id-ID")}
//                   </p>

//                   <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs space-y-1">
//                     <p className="text-slate-700">
//                       Penjual: <strong>{sellerName}</strong>
//                     </p>
//                     {sellerEmail && (
//                       <p className="text-slate-500">Email: {sellerEmail}</p>
//                     )}
//                     <p className="text-slate-600">
//                       Stok tersedia: <strong>{product.stock} unit</strong>
//                     </p>
//                   </div>

//                   <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
//                     {product.description || "Tidak ada deskripsi tambahan."}
//                   </p>
//                 </div>

//                 <div className="space-y-3 pt-4 border-t border-slate-100">
//                   {feedback && (
//                     <div
//                       className={`text-xs px-3.5 py-2.5 rounded-xl border flex items-center justify-between ${
//                         feedback.type === "ok"
//                           ? "bg-emerald-50 border-emerald-200 text-emerald-800"
//                           : "bg-red-50 border-red-200 text-red-700"
//                       }`}
//                     >
//                       <span>{feedback.msg}</span>
//                       {feedback.type === "ok" && (
//                         <Link href="/cart" className="font-bold underline ml-2">
//                           Lihat Keranjang
//                         </Link>
//                       )}
//                     </div>
//                   )}

//                   <div className="flex items-center gap-3">
//                     <div className="flex items-center border border-slate-300 rounded-xl overflow-hidden bg-white">
//                       <button
//                         type="button"
//                         onClick={() => setQty((q) => Math.max(1, q - 1))}
//                         className="px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
//                       >
//                         -
//                       </button>
//                       <span className="px-4 py-2 text-sm font-semibold text-slate-900">{qty}</span>
//                       <button
//                         type="button"
//                         onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))}
//                         className="px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
//                       >
//                         +
//                       </button>
//                     </div>

//                     <button
//                       type="button"
//                       disabled={adding || product.stock < 1}
//                       onClick={handleAddToCart}
//                       className="flex-1 bg-[#0B2447] hover:bg-[#13315C] disabled:opacity-50 text-white font-bold py-2.5 px-4 rounded-xl text-sm transition cursor-pointer"
//                     >
//                       {product.stock < 1
//                         ? "Stok Habis"
//                         : adding
//                         ? "Menambahkan..."
//                         : "+ Tambah ke Keranjang"}
//                     </button>
//                   </div>
//                 </div>
//               </div>
//             </div>

//             {/* Ulasan Pembeli */}
//             <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-2xs">
//               <div className="flex items-center justify-between">
//                 <h2 className="font-bold text-slate-900">
//                   Ulasan Pembeli ({reviews.length})
//                 </h2>
//                 {reviews.length > 0 && (
//                   <span className="text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1 rounded-full">
//                     Rata-rata: {avgRating.toFixed(1)} / 5
//                   </span>
//                 )}
//               </div>

//               {reviews.length === 0 ? (
//                 <p className="text-sm text-slate-500">Belum ada ulasan untuk produk ini.</p>
//               ) : (
//                 <div className="space-y-3">
//                   {reviews.map((rev) => (
//                     <div
//                       key={rev.id}
//                       className="border border-slate-100 bg-slate-50/70 rounded-xl p-4 space-y-1"
//                     >
//                       <div className="flex items-center justify-between">
//                         <strong className="text-xs text-slate-900">{rev.reviewer_name}</strong>
//                         <span className="text-xs font-bold text-amber-600">
//                           {"★".repeat(rev.rating)} ({rev.rating}/5)
//                         </span>
//                       </div>
//                       <p className="text-xs text-slate-700">{rev.comment}</p>
//                     </div>
//                   ))}
//                 </div>
//               )}
//             </section>
//           </>
//         )}
//       </main>
//     </div>
//   );
// }


"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";
import { formatCurrencyIdr } from "@/lib/i18n";

interface ProductDetail {
  id: string;
  title: string;
  description?: string;
  price: number;
  stock: number;
  image_url: string;
  seller_email?: string;
  category_name?: string;
}

function parseNumber(val: unknown, fallback = 0): number {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string" && val.trim() !== "") {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function normalizeProductDetail(payload: unknown): ProductDetail | null {
  if (!payload || typeof payload !== "object") return null;
  const root = payload as Record<string, unknown>;
  const raw =
    root.product && typeof root.product === "object"
      ? (root.product as Record<string, unknown>)
      : root.data && typeof root.data === "object"
      ? (root.data as Record<string, unknown>)
      : root;

  if (!raw.id && !raw.ID && !raw.title && !raw.name) return null;

  const sellerObj =
    raw.seller && typeof raw.seller === "object"
      ? (raw.seller as Record<string, unknown>)
      : undefined;
  const categoryObj =
    raw.category && typeof raw.category === "object"
      ? (raw.category as Record<string, unknown>)
      : undefined;

  const rawImg = String(
    raw.imageUrl ?? raw.image_url ?? raw.ImageURL ?? raw.image ?? raw.photoUrl ?? ""
  ).trim();
  const image_url =
    !rawImg ||
    rawImg.startsWith("http://") ||
    rawImg.startsWith("https://") ||
    rawImg.startsWith("data:") ||
    rawImg.startsWith("/")
      ? rawImg
      : `/${rawImg}`;

  return {
    id: String(raw.id ?? raw.ID ?? ""),
    title: String(raw.title ?? raw.name ?? raw.Title ?? ""),
    description: String(raw.description ?? raw.Description ?? ""),
    price: parseNumber(
      raw.priceIdr ?? raw.price_idr ?? raw.PriceIdr ?? raw.price ?? raw.Price,
      0
    ),
    stock: parseNumber(raw.stock ?? raw.Stock ?? raw.availableStock, 0),
    image_url,
    seller_email: String(
      raw.sellerEmail ?? raw.seller_email ?? sellerObj?.email ?? ""
    ),
    category_name: String(
      raw.categoryName ?? raw.category_name ?? categoryObj?.name ?? ""
    ),
  };
}

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { t, locale } = useI18n();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [imgSrc, setImgSrc] = useState("");
  const [imgFailed, setImgFailed] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    fetch(`/api/v1/products/${id}`, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const detail = normalizeProductDetail(data);
        setProduct(detail);
        setImgSrc(detail?.image_url ?? "");
        setImgFailed(!detail?.image_url);
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleAddToCart() {
    if (!product) return;
    const res = await fetch("/api/v1/cart/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        productId: product.id,
        product_id: product.id,
        qty: quantity,
        quantity,
      }),
    });
    setNotice(res.ok ? t("catalog.addedToCart") : t("common.errorGeneric"));
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-sm text-slate-500 dark:text-slate-400">
        {t("common.loading")}
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center">
        <p className="text-sm text-slate-600 dark:text-slate-300">{t("product.notFound")}</p>
        <Link
          href="/catalog"
          className="mt-4 inline-block text-sm font-bold text-[#0B2447] underline dark:text-amber-400"
        >
          {t("product.backToCatalog")}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link
        href="/catalog"
        className="text-xs font-semibold text-[#0B2447] hover:underline dark:text-amber-400"
      >
        &larr; {t("product.backToCatalog")}
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:grid-cols-2">
        <div className="h-72 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
          {!imgFailed && imgSrc ? (
            <img
              src={imgSrc}
              alt={product.title}
              onError={() => {
                if (imgSrc.startsWith("/uploads/")) {
                  setImgSrc(`/api/v1${imgSrc}`);
                } else {
                  setImgFailed(true);
                }
              }}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center bg-gradient-to-br from-[#0B2447]/10 to-amber-400/15 p-4 text-center">
              <span className="rounded-lg bg-[#0B2447] px-3 py-1 text-sm font-extrabold text-amber-400">
                Beli-o
              </span>
              <span className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                {product.title}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#0B2447] dark:text-white">{product.title}</h1>
            <p className="mt-2 text-2xl font-extrabold text-amber-600 dark:text-amber-400">
              {formatCurrencyIdr(product.price, locale)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {product.stock > 0
                ? t("catalog.stockAvailable", { count: product.stock })
                : t("catalog.outOfStock")}
            </p>

            {product.seller_email && (
              <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">
                <span className="font-semibold">{t("product.sellerLabel")}:</span>{" "}
                {product.seller_email}
              </p>
            )}
            {product.category_name && (
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                <span className="font-semibold">{t("product.categoryLabel")}:</span>{" "}
                {product.category_name}
              </p>
            )}

            <div className="mt-4">
              <h2 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
                {t("product.descriptionLabel")}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {product.description || t("common.noData")}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            <div className="flex items-center gap-3">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t("product.quantityLabel")}
              </label>
              <input
                type="number"
                min={1}
                max={Math.max(1, product.stock)}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                className="w-20 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={handleAddToCart}
              className="w-full rounded-xl bg-[#0B2447] py-3 text-sm font-bold text-amber-400 transition hover:bg-[#103160] disabled:opacity-50 dark:bg-amber-400 dark:text-[#0B2447] dark:hover:bg-amber-300"
            >
              {t("catalog.addToCart")}
            </button>

            {notice && (
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                {notice}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}