// "use client";

// import Link from "next/link";
// import { useRouter } from "next/navigation";
// import { useCallback, useEffect, useState } from "react";
// import Navbar from "@/components/Navbar";

// type CartItem = {
//   product_id: string;
//   title: string;
//   price_idr: number;
//   qty: number;
//   stock: number;
//   seller_name: string;
// };

// type HandoverPoint = {
//   id: string;
//   label: string;
//   fee_idr: number;
// };

// export default function CartPage() {
//   const router = useRouter();
//   const [items, setItems] = useState<CartItem[]>([]);
//   const [subtotal, setSubtotal] = useState(0);
//   const [points, setPoints] = useState<HandoverPoint[]>([]);
//   const [selectedPoint, setSelectedPoint] = useState("");
//   const [paymentMethod, setPaymentMethod] = useState<"cod" | "transfer_sim">("cod");
//   const [notes, setNotes] = useState("");
//   const [loading, setLoading] = useState(true);
//   const [checkingOut, setCheckingOut] = useState(false);
//   const [error, setError] = useState("");

//   const loadCart = useCallback(async () => {
//     setLoading(true);
//     try {
//       const [cartRes, hpRes] = await Promise.all([
//         fetch("/api/v1/cart"),
//         fetch("/api/v1/handover-points"),
//       ]);
//       if (cartRes.status === 401) {
//         router.push("/login");
//         return;
//       }
//       if (cartRes.ok) {
//         const d = await cartRes.json();
//         setItems(d.items || []);
//         setSubtotal(d.subtotal_idr || 0);
//       }
//       if (hpRes.ok) {
//         const hp = await hpRes.json();
//         const list: HandoverPoint[] = hp.items || [];
//         setPoints(list);
//         if (list.length > 0) setSelectedPoint((prev) => prev || list[0].id);
//       }
//     } finally {
//       setLoading(false);
//     }
//   }, [router]);

//   useEffect(() => {
//     loadCart();
//   }, [loadCart]);

//   async function updateQty(productId: string, quantity: number) {
//     if (quantity < 1) return;
//     setError("");
//     const res = await fetch(`/api/v1/cart/items/${productId}`, {
//       method: "PATCH",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({ quantity }),
//     });
//     if (!res.ok) {
//       const d = await res.json();
//       setError(d.error || "Gagal mengubah jumlah.");
//       return;
//     }
//     loadCart();
//   }

//   async function removeItem(productId: string) {
//     await fetch(`/api/v1/cart/items/${productId}`, { method: "DELETE" });
//     loadCart();
//   }

//   async function handleCheckout() {
//     if (!selectedPoint) {
//       setError("Pilih titik temu COD terlebih dahulu.");
//       return;
//     }
//     setError("");
//     setCheckingOut(true);
//     try {
//       const res = await fetch("/api/v1/orders/checkout", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({
//           handover_point_id: selectedPoint,
//           payment_method: paymentMethod,
//           notes: notes.trim(),
//         }),
//       });
//       const d = await res.json();
//       if (!res.ok) {
//         setError(d.error || "Checkout gagal.");
//         return;
//       }
//       router.push("/orders?created=1");
//     } catch {
//       setError("Gagal menghubungi server.");
//     } finally {
//       setCheckingOut(false);
//     }
//   }

//   const activePoint = points.find((p) => p.id === selectedPoint);
//   const fee = activePoint?.fee_idr ?? 0;

//   return (
//     <div className="min-h-screen bg-slate-50 flex flex-col">
//       <Navbar />
//       <main className="max-w-5xl w-full mx-auto px-4 py-8 space-y-6 flex-1">
//         <h1 className="text-2xl font-bold text-slate-900">Keranjang Belanja</h1>

//         {error && (
//           <div
//             role="alert"
//             className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl"
//           >
//             {error}
//           </div>
//         )}

//         {loading ? (
//           <div className="bg-white border border-slate-200 rounded-2xl p-8 animate-pulse h-48" />
//         ) : items.length === 0 ? (
//           <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
//             <h2 className="font-bold text-slate-900">Keranjang Anda masih kosong</h2>
//             <p className="text-sm text-slate-500">
//               Yuk, cari kebutuhan kuliah dari penjual kampus terverifikasi.
//             </p>
//             <Link
//               href="/catalog"
//               className="inline-block bg-[#0B2447] text-white px-4 py-2 rounded-xl text-sm font-semibold"
//             >
//               Jelajahi Katalog
//             </Link>
//           </div>
//         ) : (
//           <div className="grid md:grid-cols-[1fr_360px] gap-6 items-start">
//             <div className="space-y-3">
//               {items.map((item) => (
//                 <div
//                   key={item.product_id}
//                   className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-4 shadow-2xs"
//                 >
//                   <div className="space-y-1">
//                     <Link
//                       href={`/products/${item.product_id}`}
//                       className="font-bold text-sm text-slate-900 hover:text-[#0B2447]"
//                     >
//                       {item.title}
//                     </Link>
//                     <p className="text-xs text-slate-500">
//                       {item.seller_name} · Stok: {item.stock}
//                     </p>
//                     <p className="text-sm font-extrabold text-[#0B2447]">
//                       Rp {item.price_idr.toLocaleString("id-ID")}
//                     </p>
//                   </div>

//                   <div className="flex items-center gap-3">
//                     <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden">
//                       <button
//                         type="button"
//                         onClick={() => updateQty(item.product_id, item.qty - 1)}
//                         className="px-2.5 py-1 text-sm font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
//                       >
//                         -
//                       </button>
//                       <span className="px-3 py-1 text-xs font-semibold text-slate-900">
//                         {item.qty}
//                       </span>
//                       <button
//                         type="button"
//                         onClick={() => updateQty(item.product_id, item.qty + 1)}
//                         className="px-2.5 py-1 text-sm font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
//                       >
//                         +
//                       </button>
//                     </div>
//                     <button
//                       type="button"
//                       onClick={() => removeItem(item.product_id)}
//                       className="text-xs text-red-600 hover:underline font-semibold cursor-pointer"
//                     >
//                       Hapus
//                     </button>
//                   </div>
//                 </div>
//               ))}
//             </div>

//             <aside className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-2xs">
//               <h2 className="font-bold text-slate-900">Ringkasan Checkout</h2>

//               <div>
//                 <label
//                   htmlFor="cod-point"
//                   className="block text-xs font-semibold text-slate-700 mb-1"
//                 >
//                   Titik temu COD kampus
//                 </label>
//                 <select
//                   id="cod-point"
//                   value={selectedPoint}
//                   onChange={(e) => setSelectedPoint(e.target.value)}
//                   className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 bg-white"
//                 >
//                   {points.map((pt) => (
//                     <option key={pt.id} value={pt.id}>
//                       {pt.label} (Rp {pt.fee_idr.toLocaleString("id-ID")})
//                     </option>
//                   ))}
//                 </select>
//               </div>

//               <div className="space-y-1.5">
//                 <span className="block text-xs font-semibold text-slate-700">
//                   Metode pembayaran
//                 </span>
//                 <div className="grid grid-cols-2 gap-2">
//                   <button
//                     type="button"
//                     onClick={() => setPaymentMethod("cod")}
//                     className={`py-2 px-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition ${
//                       paymentMethod === "cod"
//                         ? "border-[#0B2447] bg-blue-50/70 text-[#13315C]"
//                         : "border-slate-300 text-slate-600 hover:bg-slate-50"
//                     }`}
//                   >
//                     Tunai saat COD
//                   </button>
//                   <button
//                     type="button"
//                     onClick={() => setPaymentMethod("transfer_sim")}
//                     className={`py-2 px-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition ${
//                       paymentMethod === "transfer_sim"
//                         ? "border-[#0B2447] bg-blue-50/70 text-[#13315C]"
//                         : "border-slate-300 text-slate-600 hover:bg-slate-50"
//                     }`}
//                   >
//                     Transfer Simulasi
//                   </button>
//                 </div>
//                 <p className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
//                   {paymentMethod === "cod"
//                     ? "COD: Tanpa konfirmasi pembayaran. Pesanan langsung menunggu diterima penjual."
//                     : "Transfer: Setelah checkout, Anda wajib menekan Konfirmasi Pembayaran agar penjual bisa menerima pesanan."}
//                 </p>
//               </div>

//               <div>
//                 <label
//                   htmlFor="order-notes"
//                   className="block text-xs font-semibold text-slate-700 mb-1"
//                 >
//                   Catatan untuk penjual (opsional)
//                 </label>
//                 <input
//                   id="order-notes"
//                   type="text"
//                   placeholder="Contoh: ketemu jam 12.00 setelah kelas"
//                   value={notes}
//                   onChange={(e) => setNotes(e.target.value)}
//                   className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900"
//                 />
//               </div>

//               <div className="border-t border-slate-100 pt-3 space-y-2 text-sm">
//                 <div className="flex justify-between text-slate-600">
//                   <span>Subtotal produk</span>
//                   <span>Rp {subtotal.toLocaleString("id-ID")}</span>
//                 </div>
//                 <div className="flex justify-between text-slate-600">
//                   <span>Biaya layanan platform</span>
//                   <span>Rp 0</span>
//                 </div>
//                 <div className="flex justify-between text-slate-600">
//                   <span>Biaya titik temu COD</span>
//                   <span>Rp {fee.toLocaleString("id-ID")}</span>
//                 </div>
//                 <div className="flex justify-between font-extrabold text-slate-900 text-base pt-2 border-t border-slate-100">
//                   <span>Total bayar</span>
//                   <span className="text-[#0B2447]">Rp {(subtotal + fee).toLocaleString("id-ID")}</span>
//                 </div>
//               </div>

//               <button
//                 type="button"
//                 disabled={checkingOut}
//                 onClick={handleCheckout}
//                 className="w-full bg-[#0B2447] hover:bg-[#13315C] disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl text-sm transition cursor-pointer"
//               >
//                 {checkingOut ? "Membuat pesanan..." : "Buat Pesanan"}
//               </button>
//             </aside>
//           </div>
//         )}
//       </main>
//     </div>
//   );
// }


"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";
import { QrisCodeCard } from "@/components/QrisCodeCard";
import { formatCurrencyIdr } from "@/lib/i18n";

interface CartItem {
  id: string;
  product_id: string;
  title: string;
  price: number;
  quantity: number;
}

interface HandoverPoint {
  id: string;
  name: string;
}

const SERVICE_FEE = 1250;
const DELIVERY_FEE = 10000;

function parseNumber(val: unknown, fallback = 0): number {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string" && val.trim() !== "") {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function normalizeCartItems(payload: unknown): CartItem[] {
  let list: unknown[] = [];

  if (Array.isArray(payload)) {
    list = payload;
  } else if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.items)) list = obj.items;
    else if (Array.isArray(obj.cartItems)) list = obj.cartItems;
    else if (Array.isArray(obj.data)) list = obj.data;
    else if (obj.cart && typeof obj.cart === "object") {
      const cartObj = obj.cart as Record<string, unknown>;
      if (Array.isArray(cartObj.items)) list = cartObj.items;
    } else if (obj.data && typeof obj.data === "object") {
      const dataObj = obj.data as Record<string, unknown>;
      if (Array.isArray(dataObj.items)) list = dataObj.items;
    }
  }

  return list.map((raw) => {
    const item = (raw ?? {}) as Record<string, unknown>;
    const productObj =
      item.product && typeof item.product === "object"
        ? (item.product as Record<string, unknown>)
        : undefined;

    const quantity = Math.max(
      1,
      parseNumber(item.qty ?? item.quantity ?? item.Qty ?? item.Quantity, 1)
    );

    let price = parseNumber(
      item.priceIdr ??
        item.price_idr ??
        item.unitPriceIdr ??
        item.unit_price_idr ??
        item.price ??
        item.PriceIdr ??
        item.Price ??
        productObj?.priceIdr ??
        productObj?.price_idr ??
        productObj?.price,
      0
    );

    if (price === 0) {
      const lineTotal = parseNumber(
        item.subtotalIdr ?? item.subtotal_idr ?? item.lineTotalIdr ?? item.subtotal,
        0
      );
      if (lineTotal > 0) {
        price = Math.round(lineTotal / quantity);
      }
    }

    return {
      id: String(item.id ?? item.ID ?? item.itemId ?? ""),
      product_id: String(
        item.productId ?? item.product_id ?? productObj?.id ?? ""
      ),
      title: String(
        item.title ?? item.productTitle ?? productObj?.title ?? productObj?.name ?? "Produk"
      ),
      price,
      quantity,
    };
  });
}

function normalizeHandoverPoints(payload: unknown): HandoverPoint[] {
  let list: unknown[] = [];
  if (Array.isArray(payload)) {
    list = payload;
  } else if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.items)) list = obj.items;
    else if (Array.isArray(obj.handoverPoints)) list = obj.handoverPoints;
    else if (Array.isArray(obj.points)) list = obj.points;
    else if (Array.isArray(obj.data)) list = obj.data;
  }

  return list
    .map((raw) => {
      const p = (raw ?? {}) as Record<string, unknown>;
      const id = String(p.id ?? p.ID ?? "");
      const name = String(p.name ?? p.label ?? p.title ?? id);
      return { id, name };
    })
    .filter((p) => p.id !== "");
}

function extractApiError(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object") return fallback;
  const obj = data as Record<string, unknown>;
  if (typeof obj.message === "string" && obj.message) return obj.message;
  if (typeof obj.detail === "string" && obj.detail) return obj.detail;
  if (typeof obj.error === "string" && obj.error) return obj.error;
  if (obj.error && typeof obj.error === "object") {
    const errObj = obj.error as Record<string, unknown>;
    if (typeof errObj.message === "string" && errObj.message) return errObj.message;
  }
  return fallback;
}

export default function CartPage() {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [handoverPoints, setHandoverPoints] = useState<HandoverPoint[]>([]);
  const [selectedHandoverId, setSelectedHandoverId] = useState("");
  const [loading, setLoading] = useState(true);
  const [deliveryMethod, setDeliveryMethod] = useState<"handover" | "address">("handover");
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "TRANSFER_SIM" | "QRIS_SIM">("COD");
  const [paymentProvider, setPaymentProvider] = useState("QRIS");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function loadCart() {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/cart", { credentials: "include" });
      const data = res.ok ? await res.json() : [];
      setItems(normalizeCartItems(data));
    } finally {
      setLoading(false);
    }
  }

  async function loadHandoverPoints() {
    for (const endpoint of ["/api/v1/handover-points", "/api/v1/orders/handover-points"]) {
      try {
        const res = await fetch(endpoint, { credentials: "include" });
        if (res.ok) {
          const data = await res.json();
          const pts = normalizeHandoverPoints(data);
          if (pts.length > 0) {
            setHandoverPoints(pts);
            setSelectedHandoverId((prev) => prev || pts[0].id);
            return;
          }
        }
      } catch {
        // lanjut coba endpoint berikutnya
      }
    }
  }

  useEffect(() => {
    loadCart();
    loadHandoverPoints();
  }, []);

  async function updateQty(itemId: string, nextQty: number) {
    if (nextQty <= 0) {
      await fetch(`/api/v1/cart/items/${itemId}`, { method: "DELETE", credentials: "include" });
    } else {
      await fetch(`/api/v1/cart/items/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ qty: nextQty, quantity: nextQty }),
      });
    }
    loadCart();
  }

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingCost = deliveryMethod === "address" ? DELIVERY_FEE : 0;
  const total = subtotal + SERVICE_FEE + shippingCost;

  async function handleCheckout() {
    setError("");
    setSubmitting(true);
    try {
      const normalizedDelivery = deliveryMethod === "address" ? "ADDRESS" : "HANDOVER";
      const provider =
        paymentMethod === "COD"
          ? ""
          : paymentMethod === "QRIS_SIM"
          ? paymentProvider || "QRIS"
          : paymentProvider || "BCA";

      const payload: Record<string, unknown> = {
        deliveryMethod: normalizedDelivery,
        delivery_method: normalizedDelivery,
        paymentMethod,
        payment_method: paymentMethod,
      };

      if (normalizedDelivery === "HANDOVER") {
        if (selectedHandoverId) {
          payload.handoverPointId = selectedHandoverId;
          payload.handover_point_id = selectedHandoverId;
        }
      } else {
        payload.deliveryAddress = address.trim();
        payload.delivery_address = address.trim();
      }

      if (provider) {
        payload.paymentProvider = provider;
        payload.payment_provider = provider;
      }

      const res = await fetch("/api/v1/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(extractApiError(data, t("common.errorGeneric")));
        return;
      }
      router.push("/orders");
    } catch {
      setError(t("common.errorGeneric"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-bold text-[#0B2447] dark:text-amber-400">
        {t("cart.title")}
      </h1>

      {loading ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">{t("common.loading")}</p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-600 dark:text-slate-300">{t("cart.empty")}</p>
          <Link
            href="/catalog"
            className="mt-4 inline-block rounded-xl bg-[#0B2447] px-5 py-2.5 text-xs font-bold text-amber-400 dark:bg-amber-400 dark:text-[#0B2447]"
          >
            {t("cart.goShopping")}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-3 lg:col-span-2">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <h2 className="font-bold text-[#0B2447] dark:text-white">{item.title}</h2>
                  <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">
                    {formatCurrencyIdr(item.price, locale)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateQty(item.id, item.quantity - 1)}
                    className="h-8 w-8 rounded-lg border border-slate-300 font-bold dark:border-slate-700"
                  >
                    -
                  </button>
                  <span className="w-6 text-center text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQty(item.id, item.quantity + 1)}
                    className="h-8 w-8 rounded-lg border border-slate-300 font-bold dark:border-slate-700"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => updateQty(item.id, 0)}
                    className="ml-2 text-xs font-semibold text-red-600 hover:underline dark:text-red-400"
                  >
                    {t("cart.remove")}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#0B2447] dark:text-slate-200">
                {t("cart.deliveryMethod")}
              </label>
              <select
                value={deliveryMethod}
                onChange={(e) => setDeliveryMethod(e.target.value as "handover" | "address")}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="handover">{t("cart.methodHandover")}</option>
                <option value="address">{t("cart.methodAddress")}</option>
              </select>

              {deliveryMethod === "handover" && handoverPoints.length > 0 && (
                <div className="mt-2">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    {t("cart.handoverPointLabel")}
                  </label>
                  <select
                    value={selectedHandoverId}
                    onChange={(e) => setSelectedHandoverId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    {handoverPoints.map((pt) => (
                      <option key={pt.id} value={pt.id}>
                        {pt.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {deliveryMethod === "address" && (
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={t("cart.addressPlaceholder")}
                  className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#0B2447] dark:text-slate-200">
                {t("cart.paymentMethod")}
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => {
                  const next = e.target.value as "COD" | "TRANSFER_SIM" | "QRIS_SIM";
                  setPaymentMethod(next);
                  setPaymentProvider(next === "QRIS_SIM" ? "QRIS" : next === "TRANSFER_SIM" ? "BCA" : "");
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="COD">{t("cart.paymentCod")}</option>
                <option value="TRANSFER_SIM">{t("cart.paymentTransfer")}</option>
                <option value="QRIS_SIM">{t("cart.paymentQris")}</option>
              </select>

              {paymentMethod === "TRANSFER_SIM" && (
                <div className="mt-2">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    {t("cart.paymentProviderLabel")}
                  </label>
                  <select
                    value={paymentProvider}
                    onChange={(e) => setPaymentProvider(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="BCA">BCA Virtual Account</option>
                    <option value="BNI">BNI Virtual Account</option>
                    <option value="MANDIRI">Mandiri Virtual Account</option>
                  </select>
                </div>
              )}

              {paymentMethod === "QRIS_SIM" && (
                <div className="mt-3 space-y-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      {t("cart.paymentProviderLabel")}
                    </label>
                    <select
                      value={paymentProvider}
                      onChange={(e) => setPaymentProvider(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <option value="QRIS">QRIS Universal</option>
                      <option value="GOPAY">GoPay</option>
                      <option value="OVO">OVO</option>
                      <option value="DANA">DANA</option>
                      <option value="SHOPEEPAY">ShopeePay</option>
                    </select>
                  </div>
                  <QrisCodeCard totalAmount={total} />
                </div>
              )}
            </div>

            <div className="space-y-1.5 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
              <div className="flex justify-between">
                <span>{t("cart.subtotal")}</span>
                <span>{formatCurrencyIdr(subtotal, locale)}</span>
              </div>
              <div className="flex justify-between">
                <span>{t("cart.serviceFee")}</span>
                <span>{formatCurrencyIdr(SERVICE_FEE, locale)}</span>
              </div>
              <div className="flex justify-between">
                <span>{t("cart.deliveryFee")}</span>
                <span>
                  {shippingCost === 0
                    ? t("cart.handoverFree")
                    : formatCurrencyIdr(shippingCost, locale)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-[#0B2447] dark:border-slate-800 dark:text-amber-400">
                <span>{t("cart.total")}</span>
                <span>{formatCurrencyIdr(total, locale)}</span>
              </div>
            </div>

            {error && <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}

            <button
              type="button"
              disabled={submitting}
              onClick={handleCheckout}
              className="w-full rounded-xl bg-amber-400 py-2.5 text-sm font-bold text-[#0B2447] transition hover:bg-amber-300 disabled:opacity-60"
            >
              {submitting ? t("common.loading") : t("cart.checkout")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}