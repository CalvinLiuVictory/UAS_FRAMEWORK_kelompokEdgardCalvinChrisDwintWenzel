"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import Navbar from "@/components/Navbar";

type CartItem = {
  product_id: string;
  title: string;
  price_idr: number;
  qty: number;
  stock: number;
  seller_name: string;
};

type HandoverPoint = {
  id: string;
  label: string;
  fee_idr: number;
};

export default function CartPage() {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [subtotal, setSubtotal] = useState(0);
  const [points, setPoints] = useState<HandoverPoint[]>([]);
  const [selectedPoint, setSelectedPoint] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "transfer_sim">("cod");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState("");

  const loadCart = useCallback(async () => {
    setLoading(true);
    try {
      const [cartRes, hpRes] = await Promise.all([
        fetch("/api/v1/cart"),
        fetch("/api/v1/handover-points"),
      ]);
      if (cartRes.status === 401) {
        router.push("/login");
        return;
      }
      if (cartRes.ok) {
        const d = await cartRes.json();
        setItems(d.items || []);
        setSubtotal(d.subtotal_idr || 0);
      }
      if (hpRes.ok) {
        const hp = await hpRes.json();
        const list: HandoverPoint[] = hp.items || [];
        setPoints(list);
        if (list.length > 0) setSelectedPoint((prev) => prev || list[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  async function updateQty(productId: string, quantity: number) {
    if (quantity < 1) return;
    setError("");
    const res = await fetch(`/api/v1/cart/items/${productId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity }),
    });
    if (!res.ok) {
      const d = await res.json();
      setError(d.error || "Gagal mengubah jumlah.");
      return;
    }
    loadCart();
  }

  async function removeItem(productId: string) {
    await fetch(`/api/v1/cart/items/${productId}`, { method: "DELETE" });
    loadCart();
  }

  async function handleCheckout() {
    if (!selectedPoint) {
      setError("Pilih titik temu COD terlebih dahulu.");
      return;
    }
    setError("");
    setCheckingOut(true);
    try {
      const res = await fetch("/api/v1/orders/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          handover_point_id: selectedPoint,
          payment_method: paymentMethod,
          notes: notes.trim(),
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || "Checkout gagal.");
        return;
      }
      router.push("/orders?created=1");
    } catch {
      setError("Gagal menghubungi server.");
    } finally {
      setCheckingOut(false);
    }
  }

  const activePoint = points.find((p) => p.id === selectedPoint);
  const fee = activePoint?.fee_idr ?? 0;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />
      <main className="max-w-5xl w-full mx-auto px-4 py-8 space-y-6 flex-1">
        <h1 className="text-2xl font-bold text-slate-900">Keranjang Belanja</h1>

        {error && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 animate-pulse h-48" />
        ) : items.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
            <h2 className="font-bold text-slate-900">Keranjang Anda masih kosong</h2>
            <p className="text-sm text-slate-500">
              Yuk, cari kebutuhan kuliah dari penjual kampus terverifikasi.
            </p>
            <Link
              href="/catalog"
              className="inline-block bg-[#0B2447] text-white px-4 py-2 rounded-xl text-sm font-semibold"
            >
              Jelajahi Katalog
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-[1fr_360px] gap-6 items-start">
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.product_id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-4 shadow-2xs"
                >
                  <div className="space-y-1">
                    <Link
                      href={`/products/${item.product_id}`}
                      className="font-bold text-sm text-slate-900 hover:text-[#0B2447]"
                    >
                      {item.title}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {item.seller_name} · Stok: {item.stock}
                    </p>
                    <p className="text-sm font-extrabold text-[#0B2447]">
                      Rp {item.price_idr.toLocaleString("id-ID")}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden">
                      <button
                        type="button"
                        onClick={() => updateQty(item.product_id, item.qty - 1)}
                        className="px-2.5 py-1 text-sm font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        -
                      </button>
                      <span className="px-3 py-1 text-xs font-semibold text-slate-900">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.product_id, item.qty + 1)}
                        className="px-2.5 py-1 text-sm font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.product_id)}
                      className="text-xs text-red-600 hover:underline font-semibold cursor-pointer"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <aside className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-2xs">
              <h2 className="font-bold text-slate-900">Ringkasan Checkout</h2>

              <div>
                <label
                  htmlFor="cod-point"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Titik temu COD kampus
                </label>
                <select
                  id="cod-point"
                  value={selectedPoint}
                  onChange={(e) => setSelectedPoint(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 bg-white"
                >
                  {points.map((pt) => (
                    <option key={pt.id} value={pt.id}>
                      {pt.label} (Rp {pt.fee_idr.toLocaleString("id-ID")})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-slate-700">
                  Metode pembayaran
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("cod")}
                    className={`py-2 px-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition ${
                      paymentMethod === "cod"
                        ? "border-[#0B2447] bg-blue-50/70 text-[#13315C]"
                        : "border-slate-300 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    Tunai saat COD
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("transfer_sim")}
                    className={`py-2 px-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition ${
                      paymentMethod === "transfer_sim"
                        ? "border-[#0B2447] bg-blue-50/70 text-[#13315C]"
                        : "border-slate-300 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    Transfer Simulasi
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
                  {paymentMethod === "cod"
                    ? "COD: Tanpa konfirmasi pembayaran. Pesanan langsung menunggu diterima penjual."
                    : "Transfer: Setelah checkout, Anda wajib menekan Konfirmasi Pembayaran agar penjual bisa menerima pesanan."}
                </p>
              </div>

              <div>
                <label
                  htmlFor="order-notes"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Catatan untuk penjual (opsional)
                </label>
                <input
                  id="order-notes"
                  type="text"
                  placeholder="Contoh: ketemu jam 12.00 setelah kelas"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <div className="border-t border-slate-100 pt-3 space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal produk</span>
                  <span>Rp {subtotal.toLocaleString("id-ID")}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Biaya layanan platform</span>
                  <span>Rp 0</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Biaya titik temu COD</span>
                  <span>Rp {fee.toLocaleString("id-ID")}</span>
                </div>
                <div className="flex justify-between font-extrabold text-slate-900 text-base pt-2 border-t border-slate-100">
                  <span>Total bayar</span>
                  <span className="text-[#0B2447]">Rp {(subtotal + fee).toLocaleString("id-ID")}</span>
                </div>
              </div>

              <button
                type="button"
                disabled={checkingOut}
                onClick={handleCheckout}
                className="w-full bg-[#0B2447] hover:bg-[#13315C] disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl text-sm transition cursor-pointer"
              >
                {checkingOut ? "Membuat pesanan..." : "Buat Pesanan"}
              </button>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}