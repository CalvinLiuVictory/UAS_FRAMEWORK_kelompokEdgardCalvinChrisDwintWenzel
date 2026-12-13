"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import { getCategoryAccent } from "@/lib/categories";

type ProductDetail = {
  id: string;
  seller_id: string;
  title: string;
  description: string;
  category: string;
  price_idr: number;
  stock: number;
  image_url: string;
};

type ReviewItem = {
  id: string;
  rating: number;
  comment: string;
  created_at: string;
  reviewer_name: string;
};

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [sellerName, setSellerName] = useState("");
  const [sellerEmail, setSellerEmail] = useState("");
  const [isVerified, setIsVerified] = useState(false);
  const [isPromoted, setIsPromoted] = useState(false);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [avgRating, setAvgRating] = useState(0);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  useEffect(() => {
    if (!params?.id) return;
    fetch(`/api/v1/products/${params.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        setProduct(d.product);
        setSellerName(d.seller_name || "Penjual kampus");
        setSellerEmail(d.seller_email || "");
        setIsVerified(Boolean(d.is_verified));
        setIsPromoted(Boolean(d.is_promoted));
        setReviews(d.reviews || []);
        setAvgRating(d.avg_rating || 0);
      })
      .finally(() => setLoading(false));
  }, [params?.id]);

  async function handleAddToCart() {
    if (!product) return;
    setFeedback(null);
    setAdding(true);
    try {
      const res = await fetch("/api/v1/cart/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product_id: product.id, quantity: qty }),
      });
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      const d = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", msg: d.error || "Gagal menambahkan ke keranjang." });
        return;
      }
      setFeedback({ type: "ok", msg: "Produk masuk ke keranjang!" });
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />
      <main className="max-w-5xl w-full mx-auto px-4 py-8 space-y-8 flex-1">
        <Link href="/catalog" className="text-xs font-semibold text-[#0B2447] hover:underline">
          ← Kembali ke Katalog
        </Link>

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 animate-pulse h-64" />
        ) : !product ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
            <h1 className="font-bold text-slate-900">Produk tidak ditemukan</h1>
            <p className="text-sm text-slate-500">Produk mungkin telah dihapus atau diturunkan admin.</p>
          </div>
        ) : (
          <>
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 grid md:grid-cols-2 gap-8 shadow-2xs">
              <div>
                {product.image_url ? (
                  <img
                    src={product.image_url}
                    alt={product.title}
                    className="w-full h-72 object-cover rounded-2xl border border-slate-200"
                  />
                ) : (
                  <div
                    className={`w-full h-72 rounded-2xl bg-gradient-to-br ${getCategoryAccent(
                      product.category
                    )} flex items-center justify-center text-center px-6 font-bold text-base`}
                  >
                    {product.category}
                  </div>
                )}
              </div>

              <div className="space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg">
                      {product.category}
                    </span>
                    {isPromoted && (
                      <span className="text-xs font-bold bg-amber-100 text-amber-800 px-2.5 py-1 rounded-lg">
                        Promosi
                      </span>
                    )}
                    {isVerified && (
                      <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full">
                        Penjual Terverifikasi KTP
                      </span>
                    )}
                  </div>

                  <h1 className="text-2xl font-extrabold text-slate-900">{product.title}</h1>
                  <p className="text-2xl font-black text-[#0B2447]">
                    Rp {product.price_idr.toLocaleString("id-ID")}
                  </p>

                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs space-y-1">
                    <p className="text-slate-700">
                      Penjual: <strong>{sellerName}</strong>
                    </p>
                    {sellerEmail && (
                      <p className="text-slate-500">Email: {sellerEmail}</p>
                    )}
                    <p className="text-slate-600">
                      Stok tersedia: <strong>{product.stock} unit</strong>
                    </p>
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {product.description || "Tidak ada deskripsi tambahan."}
                  </p>
                </div>

                <div className="space-y-3 pt-4 border-t border-slate-100">
                  {feedback && (
                    <div
                      className={`text-xs px-3.5 py-2.5 rounded-xl border flex items-center justify-between ${
                        feedback.type === "ok"
                          ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                          : "bg-red-50 border-red-200 text-red-700"
                      }`}
                    >
                      <span>{feedback.msg}</span>
                      {feedback.type === "ok" && (
                        <Link href="/cart" className="font-bold underline ml-2">
                          Lihat Keranjang
                        </Link>
                      )}
                    </div>
                  )}

                  <div className="flex items-center gap-3">
                    <div className="flex items-center border border-slate-300 rounded-xl overflow-hidden bg-white">
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.max(1, q - 1))}
                        className="px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        -
                      </button>
                      <span className="px-4 py-2 text-sm font-semibold text-slate-900">{qty}</span>
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))}
                        className="px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={adding || product.stock < 1}
                      onClick={handleAddToCart}
                      className="flex-1 bg-[#0B2447] hover:bg-[#13315C] disabled:opacity-50 text-white font-bold py-2.5 px-4 rounded-xl text-sm transition cursor-pointer"
                    >
                      {product.stock < 1
                        ? "Stok Habis"
                        : adding
                        ? "Menambahkan..."
                        : "+ Tambah ke Keranjang"}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Ulasan Pembeli */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-900">
                  Ulasan Pembeli ({reviews.length})
                </h2>
                {reviews.length > 0 && (
                  <span className="text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1 rounded-full">
                    Rata-rata: {avgRating.toFixed(1)} / 5
                  </span>
                )}
              </div>

              {reviews.length === 0 ? (
                <p className="text-sm text-slate-500">Belum ada ulasan untuk produk ini.</p>
              ) : (
                <div className="space-y-3">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="border border-slate-100 bg-slate-50/70 rounded-xl p-4 space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <strong className="text-xs text-slate-900">{rev.reviewer_name}</strong>
                        <span className="text-xs font-bold text-amber-600">
                          {"★".repeat(rev.rating)} ({rev.rating}/5)
                        </span>
                      </div>
                      <p className="text-xs text-slate-700">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}