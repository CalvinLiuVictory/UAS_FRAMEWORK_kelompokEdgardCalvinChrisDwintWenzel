// "use client";

// import Link from "next/link";
// import { useRouter } from "next/navigation";
// import { useCallback, useEffect, useState } from "react";
// import Navbar from "@/components/Navbar";

// type OrderItem = {
//   id: string;
//   product_id: string;
//   product_title: string;
//   unit_price_idr: number;
//   qty: number;
// };

// type OrderReview = {
//   id: string;
//   product_id: string;
//   rating: number;
//   comment: string;
//   created_at: string;
// };

// type BuyerOrder = {
//   id: string;
//   status: string;
//   payment_method: string;
//   subtotal_idr: number;
//   service_fee_idr: number;
//   shipping_fee_idr: number;
//   total_idr: number;
//   notes: string;
//   created_at: string;
//   seller_name: string;
//   handover_label: string;
//   items: OrderItem[];
//   review?: OrderReview | null;
// };

// const statusColor: Record<string, string> = {
//   "Menunggu Pembayaran": "bg-orange-50 text-orange-800 border-orange-200",
//   Menunggu: "bg-amber-50 text-amber-800 border-amber-200",
//   Diproses: "bg-sky-50 text-sky-800 border-sky-200",
//   Siap: "bg-indigo-50 text-indigo-800 border-indigo-200",
//   Diterima: "bg-emerald-50 text-emerald-800 border-emerald-200",
//   Dibatalkan: "bg-red-50 text-red-700 border-red-200",
// };

// export default function OrdersPage() {
//   const router = useRouter();
//   const [orders, setOrders] = useState<BuyerOrder[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [justCreated, setJustCreated] = useState(false);

//   const [ratings, setRatings] = useState<Record<string, number>>({});
//   const [comments, setComments] = useState<Record<string, string>>({});
//   const [submittingId, setSubmittingId] = useState<string | null>(null);
//   const [confirmingId, setConfirmingId] = useState<string | null>(null);
//   const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

//   const fetchOrders = useCallback(async () => {
//     try {
//       const r = await fetch("/api/v1/orders");
//       if (r.status === 401) {
//         router.push("/login");
//         return;
//       }
//       if (r.ok) {
//         const d = await r.json();
//         setOrders(d.orders || []);
//       }
//     } finally {
//       setLoading(false);
//     }
//   }, [router]);

//   useEffect(() => {
//     const params = new URLSearchParams(window.location.search);
//     if (params.get("created") === "1") setJustCreated(true);
//     fetchOrders();
//   }, [fetchOrders]);

//   async function handleConfirmPayment(orderId: string) {
//     setFeedback(null);
//     setConfirmingId(orderId);
//     try {
//       const res = await fetch(`/api/v1/orders/${orderId}/confirm-payment`, {
//         method: "PATCH",
//       });
//       const d = await res.json();
//       if (!res.ok) {
//         setFeedback({ type: "err", msg: d.error || "Gagal mengonfirmasi pembayaran." });
//         return;
//       }
//       setFeedback({
//         type: "ok",
//         msg: "Pembayaran berhasil dikonfirmasi! Pesanan kini menunggu diterima oleh penjual.",
//       });
//       fetchOrders();
//     } finally {
//       setConfirmingId(null);
//     }
//   }

//   async function handleSubmitReview(ord: BuyerOrder) {
//     setFeedback(null);
//     const rating = ratings[ord.id] ?? 5;
//     const comment = (comments[ord.id] || "").trim();
//     if (!comment) {
//       setFeedback({ type: "err", msg: "Komentar ulasan tidak boleh kosong." });
//       return;
//     }

//     setSubmittingId(ord.id);
//     try {
//       const res = await fetch(`/api/v1/orders/${ord.id}/review`, {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({
//           product_id: ord.items[0]?.product_id || "",
//           rating,
//           comment,
//         }),
//       });
//       const d = await res.json();
//       if (!res.ok) {
//         setFeedback({ type: "err", msg: d.error || "Gagal mengirim ulasan." });
//         return;
//       }
//       setFeedback({ type: "ok", msg: "Terima kasih! Ulasan Anda telah diterbitkan." });
//       fetchOrders();
//     } finally {
//       setSubmittingId(null);
//     }
//   }

//   return (
//     <div className="min-h-screen bg-slate-50 flex flex-col">
//       <Navbar />
//       <main className="max-w-5xl w-full mx-auto px-4 py-8 space-y-6 flex-1">
//         <div>
//           <h1 className="text-2xl font-bold text-slate-900">Pesanan Saya</h1>
//           <p className="text-xs text-slate-500">
//             Pantau status transaksi COD maupun transfer kampus Anda secara real-time.
//           </p>
//         </div>

//         {justCreated && (
//           <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm px-4 py-3 rounded-xl">
//             Pesanan berhasil dibuat! Jika memilih Transfer Simulasi, klik tombol Konfirmasi Pembayaran agar penjual dapat menerima pesanan.
//           </div>
//         )}

//         {feedback && (
//           <div
//             className={`text-sm px-4 py-3 rounded-xl border ${
//               feedback.type === "ok"
//                 ? "bg-emerald-50 border-emerald-200 text-emerald-800"
//                 : "bg-red-50 border-red-200 text-red-700"
//             }`}
//           >
//             {feedback.msg}
//           </div>
//         )}

//         {loading ? (
//           <div className="bg-white border border-slate-200 rounded-2xl p-8 animate-pulse h-44" />
//         ) : orders.length === 0 ? (
//           <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
//             <h2 className="font-bold text-slate-900">Belum ada pesanan</h2>
//             <Link
//               href="/catalog"
//               className="inline-block bg-[#0B2447] text-white px-4 py-2 rounded-xl text-sm font-semibold"
//             >
//               Mulai belanja
//             </Link>
//           </div>
//         ) : (
//           <div className="space-y-4">
//             {orders.map((ord) => {
//               const isCOD = ord.payment_method === "cod";
//               const steps = isCOD
//                 ? ["Menunggu", "Diproses", "Siap", "Diterima"]
//                 : ["Menunggu Pembayaran", "Menunggu", "Diproses", "Siap", "Diterima"];
//               const currentIdx = steps.indexOf(ord.status);

//               return (
//                 <div
//                   key={ord.id}
//                   className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-2xs"
//                 >
//                   <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100">
//                     <div className="space-y-1">
//                       <p className="text-xs text-slate-600">
//                         Penjual: <strong className="text-slate-900">{ord.seller_name}</strong>
//                       </p>
//                       <p className="text-xs text-slate-500">
//                         {ord.handover_label} ·{" "}
//                         <strong className="text-slate-700">
//                           {isCOD ? "Tunai COD (Tanpa Konfirmasi Bayar)" : "Transfer Simulasi"}
//                         </strong>
//                       </p>
//                       {ord.notes && (
//                         <p className="text-xs text-slate-500 italic">
//                           Catatan: “{ord.notes}”
//                         </p>
//                       )}
//                     </div>
//                     <span
//                       className={`text-xs font-bold px-3 py-1 rounded-full border ${
//                         statusColor[ord.status] || "bg-slate-100 text-slate-700 border-slate-200"
//                       }`}
//                     >
//                       {ord.status}
//                     </span>
//                   </div>

//                   {/* Stepper Status Pesanan */}
//                   {ord.status !== "Dibatalkan" && (
//                     <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-[11px]">
//                       {steps.map((st, idx) => {
//                         const done = currentIdx >= idx;
//                         return (
//                           <div
//                             key={st}
//                             className={`px-2.5 py-1.5 rounded-lg border text-center font-semibold ${
//                               done
//                                 ? "bg-blue-50/70 border-blue-200 text-[#13315C]"
//                                 : "bg-slate-50 border-slate-200 text-slate-400"
//                             }`}
//                           >
//                             {idx + 1}. {st}
//                           </div>
//                         );
//                       })}
//                     </div>
//                   )}

//                   {/* Item Pesanan */}
//                   <div className="space-y-1.5">
//                     {ord.items.map((it) => (
//                       <div key={it.id} className="flex justify-between text-xs text-slate-700">
//                         <span>
//                           {it.product_title} <strong>x{it.qty}</strong>
//                         </span>
//                         <span className="font-semibold">
//                           Rp {(it.unit_price_idr * it.qty).toLocaleString("id-ID")}
//                         </span>
//                       </div>
//                     ))}
//                     <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-2 border-t border-slate-100">
//                       <span>Total Transaksi</span>
//                       <span className="text-[#0B2447]">
//                         Rp {ord.total_idr.toLocaleString("id-ID")}
//                       </span>
//                     </div>
//                   </div>

//                   {/* Aksi Konfirmasi Pembayaran (Khusus Non-COD) */}
//                   {!isCOD && ord.status === "Menunggu Pembayaran" && (
//                     <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
//                       <div className="space-y-0.5">
//                         <p className="text-xs font-bold text-orange-900">
//                           Menunggu Konfirmasi Pembayaran Transfer
//                         </p>
//                         <p className="text-xs text-orange-800">
//                           Selesaikan pembayaran sebesar{" "}
//                           <strong>Rp {ord.total_idr.toLocaleString("id-ID")}</strong> lalu klik konfirmasi agar penjual dapat menerima pesanan Anda.
//                         </p>
//                       </div>
//                       <button
//                         type="button"
//                         disabled={confirmingId === ord.id}
//                         onClick={() => handleConfirmPayment(ord.id)}
//                         className="bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white font-bold px-4 py-2 rounded-xl text-xs whitespace-nowrap cursor-pointer shadow-2xs"
//                       >
//                         {confirmingId === ord.id ? "Memproses..." : "Konfirmasi Pembayaran"}
//                       </button>
//                     </div>
//                   )}

//                   {/* Form Ulasan saat pesanan Diterima */}
//                   {ord.status === "Diterima" && (
//                     <div className="pt-3 border-t border-slate-100">
//                       {ord.review ? (
//                         <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 text-xs space-y-1">
//                           <p className="font-bold text-emerald-900">
//                             Ulasan Terkirim ({ord.review.rating}/5)
//                           </p>
//                           <p className="text-emerald-800">{ord.review.comment}</p>
//                         </div>
//                       ) : (
//                         <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
//                           <p className="text-xs font-bold text-slate-900">
//                             Beri Rating & Ulasan Produk
//                           </p>
//                           <div className="flex items-center gap-2">
//                             <label className="text-xs text-slate-600">Rating:</label>
//                             <select
//                               value={ratings[ord.id] ?? 5}
//                               onChange={(e) =>
//                                 setRatings((r) => ({ ...r, [ord.id]: Number(e.target.value) }))
//                               }
//                               className="border border-slate-300 rounded-lg px-2.5 py-1 text-xs bg-white text-slate-900"
//                             >
//                               {[5, 4, 3, 2, 1].map((num) => (
//                                 <option key={num} value={num}>
//                                   {num} Bintang
//                                 </option>
//                               ))}
//                             </select>
//                           </div>
//                           <textarea
//                             rows={2}
//                             placeholder="Bagikan pengalaman transaksi COD & kualitas barang..."
//                             value={comments[ord.id] || ""}
//                             onChange={(e) =>
//                               setComments((c) => ({ ...c, [ord.id]: e.target.value }))
//                             }
//                             className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 bg-white"
//                           />
//                           <button
//                             type="button"
//                             disabled={submittingId === ord.id}
//                             onClick={() => handleSubmitReview(ord)}
//                             className="bg-[#0B2447] hover:bg-[#13315C] disabled:opacity-50 text-white font-semibold px-4 py-2 rounded-lg text-xs cursor-pointer"
//                           >
//                             {submittingId === ord.id ? "Mengirim..." : "Kirim Ulasan"}
//                           </button>
//                         </div>
//                       )}
//                     </div>
//                   )}
//                 </div>
//               );
//             })}
//           </div>
//         )}
//       </main>
//     </div>
//   );
// }


"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/I18nProvider";
import { QrisCodeCard } from "@/components/QrisCodeCard";
import { formatCurrencyIdr } from "@/lib/i18n";
import { TranslationKey } from "@/lib/keys";

interface Order {
  id: string;
  total_amount: number;
  payment_method: "COD" | "TRANSFER_SIM" | "QRIS_SIM";
  payment_status: string;
  status: "PENDING" | "ACCEPTED" | "READY" | "RECEIVED" | "CANCELLED";
}

function normalizeOrders(payload: unknown): Order[] {
  let list: unknown[] = [];
  if (Array.isArray(payload)) list = payload;
  else if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.items)) list = obj.items;
    else if (Array.isArray(obj.orders)) list = obj.orders;
    else if (Array.isArray(obj.data)) list = obj.data;
  }

  return list.map((raw) => {
    const o = (raw ?? {}) as Record<string, unknown>;
    const rawTotal = Number(
      o.totalIdr ?? o.total_idr ?? o.totalAmount ?? o.total_amount ?? o.total ?? 0
    );
    return {
      id: String(o.id ?? o.ID ?? ""),
      total_amount: Number.isFinite(rawTotal) ? rawTotal : 0,
      payment_method: String(
        o.paymentMethod ?? o.payment_method ?? "COD"
      ) as Order["payment_method"],
      payment_status: String(o.paymentStatus ?? o.payment_status ?? "UNPAID"),
      status: String(o.status ?? "PENDING") as Order["status"],
    };
  });
}

export default function OrdersPage() {
  const { t, locale } = useI18n();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");

  async function loadOrders() {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/orders", { credentials: "include" });
      const data = res.ok ? await res.json() : [];
      setOrders(normalizeOrders(data));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  async function confirmPayment(orderId: string) {
    const res = await fetch(`/api/v1/orders/${orderId}/confirm-payment`, {
      method: "POST",
      credentials: "include",
    });
    if (res.ok) {
      setNotice(t("orders.paymentConfirmedMsg"));
      loadOrders();
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-bold text-[#0B2447] dark:text-amber-400">
        {t("orders.title")}
      </h1>
      <p className="mt-1 mb-6 text-sm text-slate-600 dark:text-slate-300">
        {t("orders.subtitle")}
      </p>

      {notice && (
        <div className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">{t("common.loading")}</p>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          {t("orders.empty")}
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const statusKey = `order.status.${order.status}` as TranslationKey;
            const needsPaymentConfirm =
              order.payment_method !== "COD" && order.payment_status === "UNPAID";

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold text-[#0B2447] dark:text-white">
                    {t("orders.orderNumber", { id: order.id.slice(0, 8) })}
                  </h2>
                  <span className="rounded-full bg-[#0B2447] px-3 py-1 text-xs font-bold text-amber-400 dark:bg-amber-400 dark:text-[#0B2447]">
                    {t(statusKey)}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="text-slate-600 dark:text-slate-300">
                    {t("orders.paymentLabel")}: <strong>{order.payment_method}</strong>
                  </span>
                  <span className="font-extrabold text-[#0B2447] dark:text-amber-400">
                    {formatCurrencyIdr(order.total_amount, locale)}
                  </span>
                </div>

                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  {order.payment_method === "COD"
                    ? t("orders.codActiveNote")
                    : needsPaymentConfirm
                    ? t("orders.awaitingPaymentNote")
                    : ""}
                </p>

                {needsPaymentConfirm && order.payment_method === "QRIS_SIM" && (
                  <div className="mt-4 max-w-xs">
                    <QrisCodeCard
                      totalAmount={order.total_amount}
                      referenceId={order.id}
                    />
                  </div>
                )}

                {needsPaymentConfirm && (
                  <button
                    type="button"
                    onClick={() => confirmPayment(order.id)}
                    className="mt-4 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-[#0B2447] hover:bg-amber-300"
                  >
                    {t("orders.confirmPayment")}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}