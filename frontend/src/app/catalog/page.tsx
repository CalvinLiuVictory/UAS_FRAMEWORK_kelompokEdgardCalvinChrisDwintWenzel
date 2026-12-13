"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import { CAMPUS_CATEGORIES, getCategoryAccent } from "@/lib/categories";

type CatalogItem = {
  id: string;
  title: string;
  price_idr: number;
  stock: number;
  category: string;
  image_url?: string;
  seller_name: string;
  seller_email?: string;
  is_verified: boolean;
  is_promoted: boolean;
};

export default function CatalogPage() {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [hasCommunity, setHasCommunity] = useState(false);

  const [query, setQuery] = useState("");
  const [sellerEmail, setSellerEmail] = useState("");
  const [category, setCategory] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [myCommunityOnly, setMyCommunityOnly] = useState(false);

  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialCat = params.get("category");
    if (initialCat) setCategory(initialCat);
  }, []);

  const fetchProducts = useCallback(async () => {
    setStatus("loading");
    try {
      const params = new URLSearchParams({ page: String(page), limit: "12" });
      if (query.trim()) params.set("q", query.trim());
      if (sellerEmail.trim()) params.set("seller_email", sellerEmail.trim());
      if (category) params.set("category", category);
      if (minPrice) params.set("min_price", minPrice);
      if (maxPrice) params.set("max_price", maxPrice);
      if (verifiedOnly) params.set("verified", "true");
      if (myCommunityOnly) params.set("my_community", "true");

      const res = await fetch(`/api/v1/products?${params.toString()}`);
      if (!res.ok) throw new Error("fetch failed");

      const data = await res.json();
      setItems(data.items || []);
      setTotal(data.total || 0);
      setTotalPages(data.total_pages || 1);
      setHasCommunity(Boolean(data.has_community));
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, [page, query, sellerEmail, category, minPrice, maxPrice, verifiedOnly, myCommunityOnly]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  function resetFilters() {
    setQuery("");
    setSellerEmail("");
    setCategory("");
    setMinPrice("");
    setMaxPrice("");
    setVerifiedOnly(false);
    setMyCommunityOnly(false);
    setPage(1);
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />
      <main className="max-w-6xl w-full mx-auto px-4 py-6 space-y-6 flex-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Katalog Kampus</h1>
            <p className="text-xs text-slate-500">
              Menampilkan {total} produk aktif dari sivitas kampus
            </p>
          </div>
          <input
            type="search"
            placeholder="Cari judul atau deskripsi produk..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            className="w-full sm:w-80 bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B2447]"
          />
        </div>

        <div className="grid md:grid-cols-[260px_1fr] gap-6 items-start">
          {/* Sidebar Filter */}
          <aside className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4 shadow-2xs">
            <h2 className="font-bold text-sm text-slate-900">Filter Produk</h2>

            <div>
              <label
                htmlFor="filter-seller-email"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Filter Email Penjual
              </label>
              <input
                id="filter-seller-email"
                type="search"
                placeholder="Contoh: penjual@kampus.ac.id"
                value={sellerEmail}
                onChange={(e) => {
                  setSellerEmail(e.target.value);
                  setPage(1);
                }}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B2447]"
              />
            </div>

            <div>
              <label
                htmlFor="filter-category"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Kategori
              </label>
              <select
                id="filter-category"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(1);
                }}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs text-slate-800 bg-white"
              >
                <option value="">Semua kategori</option>
                {CAMPUS_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-slate-700">
                Rentang harga (Rp)
              </span>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => {
                    setMinPrice(e.target.value);
                    setPage(1);
                  }}
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Maks"
                  value={maxPrice}
                  onChange={(e) => {
                    setMaxPrice(e.target.value);
                    setPage(1);
                  }}
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => {
                  setVerifiedOnly(e.target.checked);
                  setPage(1);
                }}
              />
              <span>Hanya penjual terverifikasi</span>
            </label>

            {hasCommunity && (
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={myCommunityOnly}
                  onChange={(e) => {
                    setMyCommunityOnly(e.target.checked);
                    setPage(1);
                  }}
                />
                <span>Hanya Komunitas saya</span>
              </label>
            )}

            <button
              type="button"
              onClick={resetFilters}
              className="w-full text-xs font-semibold text-slate-600 border border-slate-300 py-2 rounded-lg hover:bg-slate-50 cursor-pointer transition"
            >
              Atur ulang filter
            </button>
          </aside>

          {/* Grid Produk */}
          <section className="space-y-4">
            {status === "loading" && (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div
                    key={n}
                    className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 animate-pulse"
                  >
                    <div className="h-32 bg-slate-200 rounded-xl" />
                    <div className="h-4 bg-slate-200 rounded w-3/4" />
                    <div className="h-4 bg-slate-200 rounded w-1/2" />
                  </div>
                ))}
              </div>
            )}

            {status === "error" && (
              <div className="bg-white border border-red-200 rounded-2xl p-8 text-center space-y-3">
                <h3 className="font-bold text-slate-900">Produk gagal dimuat</h3>
                <p className="text-sm text-slate-500">
                  Periksa koneksi server Go API lalu coba lagi.
                </p>
                <button
                  type="button"
                  onClick={fetchProducts}
                  className="bg-[#0B2447] hover:bg-[#13315C] text-amber-300 text-sm font-semibold px-4 py-2 rounded-lg cursor-pointer"
                >
                  Coba lagi
                </button>
              </div>
            )}

            {status === "ready" && items.length === 0 && (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
                <h3 className="font-bold text-slate-900">
                  Tidak ada produk yang cocok
                </h3>
                <p className="text-sm text-slate-500">
                  Coba kata kunci lain, email penjual lain, atau hapus filter aktif.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="bg-[#0B2447] hover:bg-[#13315C] text-amber-300 text-sm font-semibold px-4 py-2 rounded-lg cursor-pointer"
                >
                  Atur ulang filter
                </button>
              </div>
            )}

            {status === "ready" && items.length > 0 && (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                  {items.map((p) => (
                    <div
                      key={p.id}
                      className="group bg-white border border-slate-200 hover:border-[#0B2447] rounded-2xl p-4 flex flex-col justify-between gap-3 transition shadow-2xs hover:shadow-md"
                    >
                      <Link href={`/products/${p.id}`} className="space-y-2.5 block">
                        {p.image_url ? (
                          <div className="h-32 rounded-xl overflow-hidden bg-slate-100 border border-slate-100">
                            <img
                              src={p.image_url}
                              alt={p.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                            />
                          </div>
                        ) : (
                          <div
                            className={`h-32 rounded-xl bg-gradient-to-br ${getCategoryAccent(
                              p.category
                            )} flex items-center justify-center text-center px-3 text-xs font-bold`}
                          >
                            {p.category}
                          </div>
                        )}

                        <div className="flex items-center gap-1.5 flex-wrap">
                          {p.is_promoted && (
                            <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-md">
                              Promosi
                            </span>
                          )}
                          {p.is_verified && (
                            <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                              Terverifikasi
                            </span>
                          )}
                        </div>

                        <h3 className="font-bold text-sm text-slate-900 line-clamp-2 group-hover:text-[#0B2447]">
                          {p.title}
                        </h3>
                        <p className="text-[#0B2447] font-extrabold text-base">
                          Rp {p.price_idr.toLocaleString("id-ID")}
                        </p>
                        <div className="pt-2 border-t border-slate-100 space-y-0.5">
                          <p className="text-xs text-slate-700 font-medium truncate">
                            {p.seller_name} · Stok: {p.stock}
                          </p>
                          {p.seller_email && (
                            <p className="text-[11px] text-slate-400 truncate">
                              {p.seller_email}
                            </p>
                          )}
                        </div>
                      </Link>
                    </div>
                  ))}
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-center gap-2 pt-4">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm text-slate-700 disabled:opacity-40 bg-white cursor-pointer"
                  >
                    ‹ Sebelumnya
                  </button>
                  <span className="text-sm font-semibold text-slate-700 px-2">
                    Halaman {page} dari {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm text-slate-700 disabled:opacity-40 bg-white cursor-pointer"
                  >
                    Berikutnya ›
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}