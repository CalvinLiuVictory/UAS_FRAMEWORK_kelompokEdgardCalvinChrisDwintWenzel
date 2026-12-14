"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";
import { QrisCodeCard } from "@/components/QrisCodeCard";
import { formatCurrencyIdr } from "@/lib/i18n";

interface CartItem {
  uid: string;
  serverId: string;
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

  return list.map((raw, idx) => {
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

    const serverId = String(
      item.id ?? item.ID ?? item.cartItemId ?? item.cart_item_id ?? item.itemId ?? ""
    ).trim();
    const productId = String(
      item.productId ?? item.product_id ?? productObj?.id ?? ""
    ).trim();

    const uid = serverId
      ? `item-${serverId}`
      : productId
      ? `prod-${productId}-${idx}`
      : `row-${idx}`;

    return {
      uid,
      serverId,
      product_id: productId,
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
    else if (Array.isArray(obj.handover_points)) list = obj.handover_points;
    else if (Array.isArray(obj.points)) list = obj.points;
    else if (Array.isArray(obj.data)) list = obj.data;
    else if (obj.community && typeof obj.community === "object") {
      const comm = obj.community as Record<string, unknown>;
      if (Array.isArray(comm.handoverPoints)) list = comm.handoverPoints;
      else if (Array.isArray(comm.handover_points)) list = comm.handover_points;
    } else if (obj.data && typeof obj.data === "object") {
      const nested = obj.data as Record<string, unknown>;
      if (Array.isArray(nested.items)) list = nested.items;
      else if (Array.isArray(nested.handoverPoints)) list = nested.handoverPoints;
    }
  }

  return list
    .map((raw) => {
      const p = (raw ?? {}) as Record<string, unknown>;
      const id = String(p.id ?? p.ID ?? "");
      const name = String(p.name ?? p.label ?? p.title ?? p.location ?? id);
      return { id, name };
    })
    .filter((p) => p.id !== "");
}

function extractApiError(data: unknown, rawText: string, fallback: string): string {
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    if (typeof obj.message === "string" && obj.message.trim()) return obj.message;
    if (typeof obj.detail === "string" && obj.detail.trim()) return obj.detail;
    if (typeof obj.error === "string" && obj.error.trim()) return obj.error;
    if (obj.error && typeof obj.error === "object") {
      const errObj = obj.error as Record<string, unknown>;
      if (typeof errObj.message === "string" && errObj.message.trim()) return errObj.message;
    }
    if (obj.errors && typeof obj.errors === "object") {
      const firstVal = Object.values(obj.errors as Record<string, unknown>)[0];
      if (typeof firstVal === "string" && firstVal.trim()) return firstVal;
    }
  }
  if (rawText && rawText.trim().length > 0 && rawText.trim().length < 220) {
    return rawText.trim();
  }
  return fallback;
}

export default function CartPage() {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [selectedUids, setSelectedUids] = useState<string[]>([]);
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);
  const [handoverPoints, setHandoverPoints] = useState<HandoverPoint[]>([]);
  const [selectedHandoverId, setSelectedHandoverId] = useState("");
  const [handoverChecked, setHandoverChecked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deliveryMethod, setDeliveryMethod] = useState<"handover" | "address">("handover");
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "TRANSFER_SIM" | "QRIS_SIM">("COD");
  const [paymentProvider, setPaymentProvider] = useState("QRIS");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function loadCart(silent = false) {
    if (!silent) setLoading(true);
    try {
      const res = await fetch("/api/v1/cart", { credentials: "include" });
      if (res.status === 401) {
        setError(t("cart.unauthorizedError"));
        setItems([]);
        return;
      }
      const data = res.ok ? await res.json() : [];
      const normalized = normalizeCartItems(data);
      setItems(normalized);
      setSelectedUids((prev) => {
        const validSet = new Set(normalized.map((i) => i.uid));
        return prev.filter((uid) => validSet.has(uid));
      });
    } finally {
      if (!silent) setLoading(false);
    }
  }

  async function loadHandoverPoints() {
    const endpoints = [
      "/api/v1/handover-points",
      "/api/v1/orders/handover-points",
      "/api/v1/handover_points",
      "/api/v1/communities/me",
      "/api/v1/auth/me",
    ];
    for (const endpoint of endpoints) {
      try {
        const res = await fetch(endpoint, { credentials: "include" });
        if (res.ok) {
          const data = await res.json();
          const pts = normalizeHandoverPoints(data);
          if (pts.length > 0) {
            setHandoverPoints(pts);
            setSelectedHandoverId((prev) => prev || pts[0].id);
            setHandoverChecked(true);
            return;
          }
        }
      } catch {
        // lanjut periksa endpoint berikutnya
      }
    }
    setHandoverChecked(true);
  }

  useEffect(() => {
    loadCart();
    loadHandoverPoints();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function toggleItemSelection(uid: string) {
    setError("");
    setSelectedUids((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  }

  const allSelected = items.length > 0 && selectedUids.length === items.length;

  function toggleSelectAll() {
    setError("");
    if (allSelected) {
      setSelectedUids([]);
    } else {
      setSelectedUids(items.map((i) => i.uid));
    }
  }

  async function updateQty(target: CartItem, nextQty: number) {
    setError("");
    setUpdatingUid(target.uid);

    const candidateIds = Array.from(
      new Set([target.serverId, target.product_id].filter((v) => v !== ""))
    );

    // Pembaruan tampilan secara langsung agar responsif
    if (nextQty <= 0) {
      setItems((prev) => prev.filter((i) => i.uid !== target.uid));
      setSelectedUids((prev) => prev.filter((uid) => uid !== target.uid));
    } else {
      setItems((prev) =>
        prev.map((i) => (i.uid === target.uid ? { ...i, quantity: nextQty } : i))
      );
    }

    try {
      let ok = false;
      let lastRes: Response | null = null;

      if (nextQty <= 0) {
        for (const id of candidateIds) {
          const res = await fetch(`/api/v1/cart/items/${encodeURIComponent(id)}`, {
            method: "DELETE",
            credentials: "include",
          });
          lastRes = res;
          if (res.ok) {
            ok = true;
            break;
          }
          if (res.status !== 404 && res.status !== 405) break;
        }
      } else {
        for (const id of candidateIds) {
          for (const method of ["PATCH", "PUT"] as const) {
            const res = await fetch(`/api/v1/cart/items/${encodeURIComponent(id)}`, {
              method,
              headers: { "Content-Type": "application/json" },
              credentials: "include",
              body: JSON.stringify({ qty: nextQty, quantity: nextQty }),
            });
            lastRes = res;
            if (res.ok) {
              ok = true;
              break;
            }
            if (res.status !== 404 && res.status !== 405) break;
          }
          if (ok) break;
        }

        // Fallback jika endpoint memakai POST /api/v1/cart/items untuk menambah
        if (!ok && target.product_id && nextQty > target.quantity) {
          const delta = nextQty - target.quantity;
          const res = await fetch("/api/v1/cart/items", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({
              productId: target.product_id,
              product_id: target.product_id,
              qty: delta,
              quantity: delta,
            }),
          });
          lastRes = res;
          if (res.ok) ok = true;
        }
      }

      if (!ok && lastRes) {
        const rawText = await lastRes.text().catch(() => "");
        let parsedJson: unknown = null;
        try {
          parsedJson = rawText ? JSON.parse(rawText) : null;
        } catch {
          parsedJson = null;
        }
        setError(
          extractApiError(
            parsedJson,
            rawText,
            `${t("cart.updateQtyError")} (HTTP ${lastRes.status})`
          )
        );
      }
    } catch {
      setError(t("cart.updateQtyError"));
    } finally {
      setUpdatingUid(null);
      await loadCart(true);
    }
  }

  const activeItems = items.filter((item) => selectedUids.includes(item.uid));
  const subtotal = activeItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingCost = deliveryMethod === "address" ? DELIVERY_FEE : 0;
  const total = activeItems.length > 0 ? subtotal + SERVICE_FEE + shippingCost : 0;

  async function handleCheckout() {
    setError("");

    if (activeItems.length === 0) {
      setError(t("cart.noItemsSelected"));
      return;
    }

    const normalizedDelivery = deliveryMethod === "address" ? "ADDRESS" : "HANDOVER";

    if (normalizedDelivery === "HANDOVER" && handoverPoints.length === 0 && handoverChecked) {
      setDeliveryMethod("address");
      setError(t("cart.noHandoverAvailable"));
      return;
    }

    if (normalizedDelivery === "ADDRESS" && address.trim().length < 5) {
      setError(t("cart.addressRequired"));
      return;
    }

    setSubmitting(true);
    try {
      const provider =
        paymentMethod === "COD"
          ? ""
          : paymentMethod === "QRIS_SIM"
          ? paymentProvider || "QRIS"
          : paymentProvider || "BCA";

      const chosenItemIds = activeItems
        .map((i) => i.serverId || i.product_id)
        .filter(Boolean);

      const payload: Record<string, unknown> = {
        deliveryMethod: normalizedDelivery,
        delivery_method: normalizedDelivery,
        paymentMethod,
        payment_method: paymentMethod,
        itemIds: chosenItemIds,
        item_ids: chosenItemIds,
        cartItemIds: chosenItemIds,
        cart_item_ids: chosenItemIds,
        items: activeItems.map((i) => ({
          id: i.serverId || i.product_id,
          productId: i.product_id,
          product_id: i.product_id,
          qty: i.quantity,
          quantity: i.quantity,
        })),
      };

      if (normalizedDelivery === "HANDOVER") {
        const hpId = selectedHandoverId || handoverPoints[0]?.id || "";
        if (hpId) {
          payload.handoverPointId = hpId;
          payload.handover_point_id = hpId;
        }
      } else {
        payload.deliveryAddress = address.trim();
        payload.delivery_address = address.trim();
      }

      if (provider) {
        payload.paymentProvider = provider;
        payload.payment_provider = provider;
      }

      const checkoutEndpoints = [
        "/api/v1/orders",
        "/api/v1/checkout",
        "/api/v1/cart/checkout",
        "/api/v1/orders/checkout",
      ];

      let lastRes: Response | null = null;
      for (const endpoint of checkoutEndpoints) {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          credentials: "include",
          body: JSON.stringify(payload),
        });
        lastRes = res;

        if (res.ok) {
          router.push("/orders");
          return;
        }

        if (res.status !== 404 && res.status !== 405) {
          break;
        }
      }

      if (lastRes) {
        if (lastRes.status === 401) {
          setError(t("cart.unauthorizedError"));
          return;
        }
        if (lastRes.status === 403) {
          setError(t("cart.forbiddenRoleError"));
          return;
        }
        const allowHeader = lastRes.headers.get("allow");
        const rawText = await lastRes.text().catch(() => "");
        let parsedJson: unknown = null;
        try {
          parsedJson = rawText ? JSON.parse(rawText) : null;
        } catch {
          parsedJson = null;
        }
        const fallbackMsg = allowHeader
          ? `${t("common.errorGeneric")} (HTTP ${lastRes.status}, Allow: ${allowHeader})`
          : `${t("common.errorGeneric")} (HTTP ${lastRes.status})`;
        setError(extractApiError(parsedJson, rawText, fallbackMsg));
      }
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
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-[#0B2447] dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleSelectAll}
                  className="h-4 w-4 rounded border-slate-300 accent-[#0B2447] dark:accent-amber-400"
                />
                <span>{t("cart.selectAll")}</span>
              </label>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t("cart.selectedCount", { count: activeItems.length })}
              </span>
            </div>

            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t("cart.selectItemsHint")}
            </p>

            {items.map((item) => {
              const checked = selectedUids.includes(item.uid);
              const isBusy = updatingUid === item.uid;
              return (
                <div
                  key={item.uid}
                  className={`flex items-center justify-between gap-3 rounded-2xl border bg-white p-4 transition dark:bg-slate-900 ${
                    checked
                      ? "border-[#0B2447] ring-1 ring-[#0B2447]/20 dark:border-amber-400 dark:ring-amber-400/20"
                      : "border-slate-200 dark:border-slate-800"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleItemSelection(item.uid)}
                      aria-label={item.title}
                      className="mt-1 h-4 w-4 cursor-pointer rounded border-slate-300 accent-[#0B2447] dark:accent-amber-400"
                    />
                    <div>
                      <h2 className="font-bold text-[#0B2447] dark:text-white">{item.title}</h2>
                      <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">
                        {formatCurrencyIdr(item.price, locale)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => updateQty(item, item.quantity - 1)}
                      aria-label={`Kurangi ${item.title}`}
                      className="h-8 w-8 rounded-lg border border-slate-300 font-bold transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      -
                    </button>
                    <span className="w-6 text-center text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => updateQty(item, item.quantity + 1)}
                      aria-label={`Tambah ${item.title}`}
                      className="h-8 w-8 rounded-lg border border-slate-300 font-bold transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => updateQty(item, 0)}
                      className="ml-2 text-xs font-semibold text-red-600 hover:underline disabled:opacity-50 dark:text-red-400"
                    >
                      {t("cart.remove")}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#0B2447] dark:text-slate-200">
                {t("cart.deliveryMethod")}
              </label>
              <select
                value={deliveryMethod}
                onChange={(e) => {
                  setDeliveryMethod(e.target.value as "handover" | "address");
                  setError("");
                }}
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

              {deliveryMethod === "handover" && handoverChecked && handoverPoints.length === 0 && (
                <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-2 text-[11px] text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                  {t("cart.noHandoverAvailable")}
                </p>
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
                  setPaymentProvider(
                    next === "QRIS_SIM" ? "QRIS" : next === "TRANSFER_SIM" ? "BCA" : ""
                  );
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
                    <option value="BRI">BRI Virtual Account</option>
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
                <span>{formatCurrencyIdr(activeItems.length > 0 ? SERVICE_FEE : 0, locale)}</span>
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

            {error && (
              <div className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:bg-red-950/60 dark:text-red-300">
                {error}
              </div>
            )}

            <button
              type="button"
              disabled={submitting || activeItems.length === 0}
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