"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/components/I18nProvider";
import { formatCurrencyIdr } from "@/lib/i18n";

interface OrderItem {
  id: string;
  product_id: string;
  product_title: string;
  unit_price_idr: number;
  qty: number;
}

interface OrderReview {
  id: string;
  product_id: string;
  rating: number;
  comment: string;
  created_at: string;
}

interface BuyerOrder {
  id: string;
  status: string;
  payment_method: string;
  subtotal_idr: number;
  service_fee_idr: number;
  shipping_fee_idr: number;
  total_idr: number;
  notes: string;
  created_at: string;
  seller_name: string;
  handover_label: string;
  items: OrderItem[];
  review?: OrderReview | null;
}

const statusBadgeStyle: Record<string, string> = {
  "Menunggu Pembayaran":
    "border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-800 dark:bg-orange-950/60 dark:text-orange-300",
  Menunggu:
    "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  Diproses:
    "border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300",
  Siap:
    "border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300",
  Diterima:
    "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
  Dibatalkan:
    "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300",
};

function parseNum(val: unknown, fallback = 0): number {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string" && val.trim() !== "") {
    const n = Number(val);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

function normalizeOrders(payload: unknown): BuyerOrder[] {
  const obj = (payload ?? {}) as Record<string, unknown>;
  const list = Array.isArray(payload)
    ? payload
    : Array.isArray(obj.orders)
    ? obj.orders
    : Array.isArray(obj.items)
    ? obj.items
    : [];

  return list.map((raw) => {
    const o = (raw ?? {}) as Record<string, unknown>;
    const rawItems = Array.isArray(o.items) ? o.items : [];
    const items: OrderItem[] = rawItems.map((ri) => {
      const it = (ri ?? {}) as Record<string, unknown>;
      return {
        id: String(it.id ?? ""),
        product_id: String(it.product_id ?? it.productId ?? ""),
        product_title: String(it.product_title ?? it.title ?? it.name ?? "Produk"),
        unit_price_idr: parseNum(it.unit_price_idr ?? it.price_idr ?? it.price, 0),
        qty: Math.max(1, parseNum(it.qty ?? it.quantity, 1)),
      };
    });

    const revRaw = o.review && typeof o.review === "object" ? (o.review as Record<string, unknown>) : null;
    const review: OrderReview | null = revRaw
      ? {
          id: String(revRaw.id ?? ""),
          product_id: String(revRaw.product_id ?? ""),
          rating: parseNum(revRaw.rating, 5),
          comment: String(revRaw.comment ?? ""),
          created_at: String(revRaw.created_at ?? ""),
        }
      : null;

    return {
      id: String(o.id ?? ""),
      status: String(o.status ?? "Menunggu"),
      payment_method: String(o.payment_method ?? "cod"),
      subtotal_idr: parseNum(o.subtotal_idr, 0),
      service_fee_idr: parseNum(o.service_fee_idr, 0),
      shipping_fee_idr: parseNum(o.shipping_fee_idr, 0),
      total_idr: parseNum(o.total_idr, 0),
      notes: String(o.notes ?? ""),
      created_at: String(o.created_at ?? ""),
      seller_name: String(o.seller_name ?? "Penjual Kampus"),
      handover_label: String(o.handover_label ?? "Titik Temu Kampus"),
      items,
      review,
    };
  });
}

export default function BuyerOrdersPage() {
  const router = useRouter();
  const { locale } = useI18n();
  const isEn = locale === "en";

  const [orders, setOrders] = useState<BuyerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [justCreated, setJustCreated] = useState(false);

  const [selectedProducts, setSelectedProducts] = useState<Record<string, string>>({});
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  const fetchOrders = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/orders", { credentials: "include" });
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        setOrders(normalizeOrders(data));
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("created") === "1") setJustCreated(true);
    fetchOrders();
  }, [fetchOrders]);

  async function handleConfirmPayment(orderId: string) {
    setFeedback(null);
    setConfirmingId(orderId);
    try {
      const res = await fetch(`/api/v1/orders/${encodeURIComponent(orderId)}/confirm-payment`, {
        method: "PATCH",
        credentials: "include",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "err",
          msg: data.error || (isEn ? "Failed to confirm payment." : "Gagal mengonfirmasi pembayaran."),
        });
        return;
      }
      setFeedback({
        type: "ok",
        msg: isEn
          ? "Payment confirmed! Your order is now waiting for seller acceptance."
          : "Pembayaran berhasil dikonfirmasi! Pesanan kini menunggu diterima oleh penjual.",
      });
      await fetchOrders();
    } catch {
      setFeedback({
        type: "err",
        msg: isEn ? "Network error occurred." : "Terjadi kesalahan jaringan.",
      });
    } finally {
      setConfirmingId(null);
    }
  }

  async function handleSubmitReview(ord: BuyerOrder) {
    setFeedback(null);
    const rating = ratings[ord.id] ?? 5;
    const comment = (comments[ord.id] || "").trim();
    const productId = selectedProducts[ord.id] || ord.items[0]?.product_id || "";

    if (!comment) {
      setFeedback({
        type: "err",
        msg: isEn ? "Review comment cannot be empty." : "Komentar ulasan tidak boleh kosong.",
      });
      return;
    }

    setSubmittingId(ord.id);
    try {
      const res = await fetch(`/api/v1/orders/${encodeURIComponent(ord.id)}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          product_id: productId,
          rating,
          comment,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "err",
          msg: data.error || (isEn ? "Failed to submit review." : "Gagal mengirim ulasan."),
        });
        return;
      }
      setFeedback({
        type: "ok",
        msg: isEn
          ? "Thank you! Your review has been published."
          : "Terima kasih! Ulasan Anda telah diterbitkan.",
      });
      await fetchOrders();
    } catch {
      setFeedback({
        type: "err",
        msg: isEn ? "Network error occurred." : "Terjadi kesalahan jaringan.",
      });
    } finally {
      setSubmittingId(null);
    }
  }

  function formatOrderDate(iso: string) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString(isEn ? "en-US" : "id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0B2447] dark:text-amber-400">
            {isEn ? "My Order History" : "Riwayat Pesanan Saya"}
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {isEn
              ? "Track your campus COD and transfer orders in real-time."
              : "Pantau status transaksi COD maupun transfer kampus Anda secara real-time."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            fetchOrders();
          }}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          {isEn ? "Refresh Status" : "Segarkan Status"}
        </button>
      </div>

      {justCreated && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
          {isEn
            ? "Order created! If you chose Transfer Simulation, click Confirm Payment so the seller can accept your order."
            : "Pesanan berhasil dibuat! Jika memilih Transfer Simulasi, klik tombol Konfirmasi Pembayaran agar penjual dapat menerima pesanan."}
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
              : "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300"
          }`}
        >
          {feedback.msg}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          <div className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900" />
          <div className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900" />
        </div>
      ) : orders.length === 0 ? (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-bold text-[#0B2447] dark:text-white">
            {isEn ? "No orders yet" : "Belum ada riwayat pesanan"}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isEn
              ? "Explore campus products and place your first order."
              : "Jelajahi katalog produk kampus dan buat pesanan pertama Anda."}
          </p>
          <Link
            href="/catalog"
            className="inline-block rounded-xl bg-[#0B2447] px-5 py-2.5 text-xs font-bold text-amber-400 hover:bg-[#103160] dark:bg-amber-400 dark:text-[#0B2447]"
          >
            {isEn ? "Browse Catalog" : "Mulai Belanja"}
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((ord) => {
            const isCOD = ord.payment_method.toLowerCase() === "cod";
            const steps = isCOD
              ? ["Menunggu", "Diproses", "Siap", "Diterima"]
              : ["Menunggu Pembayaran", "Menunggu", "Diproses", "Siap", "Diterima"];
            const currentIdx = steps.indexOf(ord.status);
            const isCancelled = ord.status === "Dibatalkan";
            const badgeCls =
              statusBadgeStyle[ord.status] ||
              "border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200";

            return (
              <div
                key={ord.id}
                className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                {/* Header Pesanan */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[#0B2447] dark:text-white">
                        {isEn ? "Order" : "Pesanan"} #{ord.id.slice(0, 8)}
                      </span>
                      {ord.created_at && (
                        <span className="text-[11px] text-slate-400">
                          • {formatOrderDate(ord.created_at)}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {isEn ? "Seller" : "Penjual"}:{" "}
                      <strong className="text-slate-900 dark:text-white">{ord.seller_name}</strong>
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {ord.handover_label} ·{" "}
                      <strong className="text-slate-700 dark:text-slate-200">
                        {isCOD
                          ? isEn
                            ? "Cash on Delivery (COD)"
                            : "Tunai COD (Tanpa Konfirmasi Bayar)"
                          : isEn
                          ? "Simulated Transfer"
                          : "Transfer Simulasi"}
                      </strong>
                    </p>
                    {ord.notes && (
                      <p className="text-xs italic text-slate-500 dark:text-slate-400">
                        {isEn ? "Notes" : "Catatan"}: “{ord.notes}”
                      </p>
                    )}
                  </div>

                  <span className={`rounded-full border px-3 py-1 text-xs font-bold ${badgeCls}`}>
                    {ord.status}
                  </span>
                </div>

                {/* Stepper Status */}
                {!isCancelled && (
                  <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:justify-between">
                    {steps.map((step, idx) => {
                      const done = currentIdx >= idx;
                      return (
                        <div
                          key={step}
                          className={`flex-1 rounded-lg border px-2.5 py-1.5 text-center text-[11px] font-semibold transition ${
                            done
                              ? "border-[#0B2447] bg-[#0B2447] text-amber-400 dark:border-amber-400 dark:bg-amber-400 dark:text-[#0B2447]"
                              : "border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-500"
                          }`}
                        >
                          {idx + 1}. {step}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Daftar Item Pesanan */}
                <div className="rounded-xl bg-slate-50 p-3.5 text-xs dark:bg-slate-800/70">
                  <p className="mb-2 font-semibold text-slate-700 dark:text-slate-200">
                    {isEn ? "Purchased Items" : "Rincian Barang"}:
                  </p>
                  <ul className="space-y-1.5 text-slate-600 dark:text-slate-300">
                    {ord.items.map((item, idx) => (
                      <li key={item.id || idx} className="flex items-center justify-between gap-2">
                        <span>
                          {item.product_title} × {item.qty}
                        </span>
                        <span className="font-semibold text-slate-800 dark:text-slate-100">
                          {formatCurrencyIdr(item.unit_price_idr * item.qty, locale)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-3 space-y-1 border-t border-slate-200 pt-2.5 text-[11px] text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    {ord.subtotal_idr > 0 && (
                      <div className="flex justify-between">
                        <span>Subtotal</span>
                        <span>{formatCurrencyIdr(ord.subtotal_idr, locale)}</span>
                      </div>
                    )}
                    {ord.service_fee_idr > 0 && (
                      <div className="flex justify-between">
                        <span>{isEn ? "Service Fee" : "Biaya Layanan"}</span>
                        <span>{formatCurrencyIdr(ord.service_fee_idr, locale)}</span>
                      </div>
                    )}
                    {ord.shipping_fee_idr > 0 && (
                      <div className="flex justify-between">
                        <span>{isEn ? "Handover Fee" : "Biaya Titik Temu"}</span>
                        <span>{formatCurrencyIdr(ord.shipping_fee_idr, locale)}</span>
                      </div>
                    )}
                    <div className="flex justify-between pt-1 text-xs font-extrabold text-[#0B2447] dark:text-amber-400">
                      <span>Total</span>
                      <span>{formatCurrencyIdr(ord.total_idr, locale)}</span>
                    </div>
                  </div>
                </div>

                {/* Tombol Konfirmasi Pembayaran untuk Transfer Simulasi */}
                {!isCOD && ord.status === "Menunggu Pembayaran" && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orange-200 bg-orange-50/70 p-3.5 dark:border-orange-900/60 dark:bg-orange-950/30">
                    <p className="text-xs text-orange-800 dark:text-orange-300">
                      {isEn
                        ? "Complete simulated payment confirmation so the seller can process your order."
                        : "Lakukan konfirmasi pembayaran simulasi agar penjual dapat segera memproses pesanan Anda."}
                    </p>
                    <button
                      type="button"
                      disabled={confirmingId === ord.id}
                      onClick={() => handleConfirmPayment(ord.id)}
                      className="rounded-xl bg-[#0B2447] px-4 py-2 text-xs font-bold text-amber-400 transition hover:bg-[#103160] disabled:opacity-50 dark:bg-amber-400 dark:text-[#0B2447]"
                    >
                      {confirmingId === ord.id
                        ? isEn
                          ? "Confirming..."
                          : "Mengonfirmasi..."
                        : isEn
                        ? "Confirm Payment"
                        : "Konfirmasi Pembayaran"}
                    </button>
                  </div>
                )}

                {/* Bagian Ulasan setelah Pesanan Diterima */}
                {ord.status === "Diterima" && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/25">
                    {ord.review ? (
                      <div className="space-y-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-emerald-800 dark:text-emerald-300">
                            {isEn ? "Your Review" : "Ulasan Anda"}
                          </span>
                          <span className="font-bold text-amber-500">
                            {"★".repeat(ord.review.rating)}
                            {"☆".repeat(Math.max(0, 5 - ord.review.rating))} ({ord.review.rating}/5)
                          </span>
                        </div>
                        <p className="text-slate-700 dark:text-slate-200">{ord.review.comment}</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-xs font-bold text-[#0B2447] dark:text-amber-400">
                          {isEn
                            ? "Order completed! Rate & review this product:"
                            : "Pesanan telah diterima! Berikan rating & ulasan Anda:"}
                        </p>

                        {ord.items.length > 1 && (
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                              {isEn ? "Select Product" : "Pilih Produk yang Diulas"}
                            </label>
                            <select
                              value={selectedProducts[ord.id] || ord.items[0]?.product_id || ""}
                              onChange={(e) =>
                                setSelectedProducts((prev) => ({
                                  ...prev,
                                  [ord.id]: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                            >
                              {ord.items.map((it) => (
                                <option key={it.product_id} value={it.product_id}>
                                  {it.product_title}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            Rating:
                          </span>
                          {[1, 2, 3, 4, 5].map((star) => {
                            const active = (ratings[ord.id] ?? 5) >= star;
                            return (
                              <button
                                key={star}
                                type="button"
                                onClick={() =>
                                  setRatings((prev) => ({ ...prev, [ord.id]: star }))
                                }
                                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                                  active
                                    ? "bg-amber-400 text-[#0B2447]"
                                    : "bg-white text-slate-400 border border-slate-200 dark:bg-slate-800 dark:border-slate-700"
                                }`}
                              >
                                {star} ★
                              </button>
                            );
                          })}
                        </div>

                        <textarea
                          rows={2}
                          value={comments[ord.id] || ""}
                          onChange={(e) =>
                            setComments((prev) => ({ ...prev, [ord.id]: e.target.value }))
                          }
                          placeholder={
                            isEn
                              ? "Share your experience with this product and seller..."
                              : "Tulis pengalaman Anda mengenai produk dan penjual ini..."
                          }
                          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        />

                        <button
                          type="button"
                          disabled={submittingId === ord.id}
                          onClick={() => handleSubmitReview(ord)}
                          className="rounded-xl bg-[#0B2447] px-4 py-2 text-xs font-bold text-amber-400 transition hover:bg-[#103160] disabled:opacity-50 dark:bg-amber-400 dark:text-[#0B2447]"
                        >
                          {submittingId === ord.id
                            ? isEn
                              ? "Submitting..."
                              : "Mengirim..."
                            : isEn
                            ? "Submit Review"
                            : "Kirim Ulasan"}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}