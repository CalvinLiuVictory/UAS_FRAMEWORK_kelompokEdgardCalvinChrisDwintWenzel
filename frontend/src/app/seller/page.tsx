"use client";

import { useEffect, useState, useCallback } from "react";
import { useI18n } from "@/components/I18nProvider";
import { formatCurrencyIdr } from "@/lib/i18n";
import { TranslationKey } from "@/lib/keys";

const DEFAULT_CATEGORIES = [
  "Buku & Modul Kuliah",
  "Elektronik & Gadget",
  "Alat Tulis & Perlengkapan Kuliah",
  "Makanan & Minuman",
  "Fashion & Aksesoris",
  "Perlengkapan Kos & Rumah Tangga",
  "Jasa & Lainnya",
];

interface SellerProduct {
  id: string;
  title: string;
  price: number;
  stock: number;
  description: string;
  image_url: string;
  category: string;
  seller_id: string;
  seller_email: string;
}

interface OrderLineItem {
  title: string;
  quantity: number;
  price: number;
}

interface IncomingOrder {
  id: string;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  delivery_method: string;
  delivery_info: string;
  buyer_label: string;
  items: OrderLineItem[];
  status: "PENDING" | "ACCEPTED" | "READY" | "RECEIVED" | "CANCELLED";
  raw_status: string;
}

function parseNumber(val: unknown, fallback = 0): number {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string" && val.trim() !== "") {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function extractApiError(data: unknown, rawText: string, fallback: string): string {
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    if (typeof obj.error === "string" && obj.error.trim()) return obj.error;
    if (typeof obj.message === "string" && obj.message.trim()) return obj.message;
    if (typeof obj.detail === "string" && obj.detail.trim()) return obj.detail;
  }
  if (rawText && rawText.trim().length > 0 && rawText.trim().length < 220) {
    return rawText.trim();
  }
  return fallback;
}

async function readResponseError(res: Response, fallback: string): Promise<string> {
  const rawText = await res.text().catch(() => "");
  let parsedJson: unknown = null;
  try {
    parsedJson = rawText ? JSON.parse(rawText) : null;
  } catch {
    parsedJson = null;
  }
  return extractApiError(parsedJson, rawText, `${fallback} (HTTP ${res.status})`);
}

function extractList(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    for (const key of ["items", "products", "orders", "data"]) {
      if (Array.isArray(obj[key])) return obj[key] as unknown[];
    }
  }
  return [];
}

function normalizeSellerProducts(payload: unknown): SellerProduct[] {
  const list = extractList(payload);

  return list.map((raw) => {
    const item = (raw ?? {}) as Record<string, unknown>;
    const sellerObj =
      item.seller && typeof item.seller === "object"
        ? (item.seller as Record<string, unknown>)
        : undefined;

    return {
      id: String(item.id ?? item.ID ?? ""),
      title: String(item.title ?? item.name ?? ""),
      price: parseNumber(item.price_idr ?? item.priceIdr ?? item.price, 0),
      stock: parseNumber(item.stock ?? item.Stock, 0),
      description: String(item.description ?? ""),
      image_url: String(item.image_url ?? item.imageUrl ?? ""),
      category: String(
        typeof item.category === "string"
          ? item.category
          : item.category_name ?? item.categoryName ?? ""
      ).trim(),
      seller_id: String(item.seller_id ?? item.sellerId ?? sellerObj?.id ?? ""),
      seller_email: String(item.seller_email ?? item.sellerEmail ?? sellerObj?.email ?? ""),
    };
  });
}

function normalizeOrderStatus(raw: string): IncomingOrder["status"] {
  const norm = raw.trim().toLowerCase();
  if (
    norm === "accepted" ||
    norm === "diterima" ||
    norm === "diproses" ||
    norm === "dikonfirmasi" ||
    norm === "diterima penjual" ||
    norm === "sedang diproses" ||
    norm === "confirmed" ||
    norm === "processing"
  ) {
    return "ACCEPTED";
  }
  if (
    norm === "ready" ||
    norm === "siap" ||
    norm === "siap diambil" ||
    norm === "siap diambil / diantar" ||
    norm === "siap diserahkan" ||
    norm === "dikirim" ||
    norm === "ready_for_pickup" ||
    norm === "shipped"
  ) {
    return "READY";
  }
  if (
    norm === "received" ||
    norm === "selesai" ||
    norm === "diterima pembeli" ||
    norm === "terkirim" ||
    norm === "completed" ||
    norm === "delivered"
  ) {
    return "RECEIVED";
  }
  if (norm === "cancelled" || norm === "canceled" || norm === "dibatalkan") {
    return "CANCELLED";
  }
  return "PENDING";
}

function normalizeIncomingOrders(payload: unknown): IncomingOrder[] {
  const list = extractList(payload);

  return list.map((raw) => {
    const o = (raw ?? {}) as Record<string, unknown>;
    const buyerObj =
      o.buyer && typeof o.buyer === "object"
        ? (o.buyer as Record<string, unknown>)
        : undefined;
    const hpObj =
      o.handover_point && typeof o.handover_point === "object"
        ? (o.handover_point as Record<string, unknown>)
        : undefined;

    const rawItems = Array.isArray(o.items)
      ? o.items
      : Array.isArray(o.order_items)
      ? o.order_items
      : [];

    const items: OrderLineItem[] = rawItems.map((ri) => {
      const line = (ri ?? {}) as Record<string, unknown>;
      return {
        title: String(line.title ?? line.product_title ?? line.name ?? "Produk"),
        quantity: Math.max(1, parseNumber(line.quantity ?? line.qty, 1)),
        price: parseNumber(line.price_idr ?? line.priceIdr ?? line.price, 0),
      };
    });

    const rawStatus = String(o.status ?? "Menunggu");
    const buyerName = String(o.buyer_name ?? o.buyerName ?? buyerObj?.name ?? "").trim();
    const buyerEmail = String(o.buyer_email ?? o.buyerEmail ?? buyerObj?.email ?? "").trim();
    const buyerLabel = [buyerName, buyerEmail].filter(Boolean).join(" — ");

    const deliveryMethod = String(o.delivery_method ?? o.deliveryMethod ?? "HANDOVER");
    const deliveryInfo = String(
      o.delivery_address ??
        o.deliveryAddress ??
        o.handover_point_label ??
        o.handover_point_name ??
        hpObj?.label ??
        hpObj?.name ??
        ""
    ).trim();

    return {
      id: String(o.id ?? o.ID ?? ""),
      total_amount: parseNumber(
        o.total_idr ?? o.totalIdr ?? o.total_amount ?? o.totalAmount ?? o.total,
        0
      ),
      payment_method: String(o.payment_method ?? o.paymentMethod ?? "COD"),
      payment_status: String(o.payment_status ?? o.paymentStatus ?? ""),
      delivery_method: deliveryMethod,
      delivery_info: deliveryInfo,
      buyer_label: buyerLabel,
      items,
      status: normalizeOrderStatus(rawStatus),
      raw_status: rawStatus,
    };
  });
}

function normalizeVerificationState(rawStatus: string): "APPROVED" | "PENDING" | "REJECTED" | "" {
  const norm = rawStatus.trim().toLowerCase();
  if (norm === "disetujui" || norm === "approved" || norm === "verified") return "APPROVED";
  if (norm === "menunggu" || norm === "pending") return "PENDING";
  if (norm === "ditolak" || norm === "rejected") return "REJECTED";
  return "";
}

export default function SellerDashboardPage() {
  const { t, locale } = useI18n();
  const [activeTab, setActiveTab] = useState<"products" | "orders" | "verification">("products");
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [orders, setOrders] = useState<IncomingOrder[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Form tambah produk
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(DEFAULT_CATEGORIES[0]);
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("10");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [submittingProduct, setSubmittingProduct] = useState(false);

  // State edit produk
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCategory, setEditCategory] = useState(DEFAULT_CATEGORIES[0]);
  const [editPrice, setEditPrice] = useState("");
  const [editStock, setEditStock] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editImageUrl, setEditImageUrl] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // State & Form Verifikasi KTP
  const [verificationStatus, setVerificationStatus] = useState<"APPROVED" | "PENDING" | "REJECTED" | "">("");
  const [verificationNote, setVerificationNote] = useState<string>("");
  const [existingEvidenceUrl, setExistingEvidenceUrl] = useState<string>("");
  const [ktpFile, setKtpFile] = useState<File | null>(null);
  const [ktpPreviewUrl, setKtpPreviewUrl] = useState<string>("");
  const [submittingKtp, setSubmittingKtp] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const res = await fetch("/api/v1/seller/orders", { credentials: "include" }).catch(() => null);
      if (res && res.ok) {
        const data = await res.json().catch(() => ({}));
        setOrders(normalizeIncomingOrders(data));
      }
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  const loadVerificationStatus = useCallback(async () => {
    const res = await fetch("/api/v1/seller/verification", { credentials: "include" }).catch(
      () => null
    );
    if (res && res.ok) {
      const data = await res.json().catch(() => ({}));
      const ver = data?.verification as Record<string, unknown> | null | undefined;
      if (ver && typeof ver === "object") {
        const st = normalizeVerificationState(String(ver.status ?? ver.Status ?? ""));
        const reason = String(ver.reject_reason ?? ver.RejectReason ?? "").trim();
        const evidence = String(ver.evidence_url ?? ver.EvidenceUrl ?? "").trim();
        if (st) setVerificationStatus(st);
        setVerificationNote(reason);
        setExistingEvidenceUrl(evidence);
      }
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const meRes = await fetch("/api/v1/auth/me", { credentials: "include" });
      const meData = meRes.ok ? await meRes.json().catch(() => ({})) : {};
      const userObj = (meData?.user ?? meData ?? {}) as Record<string, unknown>;
      const myId = String(userObj.id ?? userObj.ID ?? "");
      const myEmail = String(userObj.email ?? "").toLowerCase();

      await loadVerificationStatus();

      let loadedProducts: SellerProduct[] = [];
      const sellerProdRes = await fetch("/api/v1/seller/products", {
        credentials: "include",
      }).catch(() => null);

      if (sellerProdRes && sellerProdRes.ok) {
        const sellerProdData = await sellerProdRes.json().catch(() => ({}));
        loadedProducts = normalizeSellerProducts(sellerProdData);
      }

      if (loadedProducts.length === 0) {
        const allProdRes = await fetch("/api/v1/products", { credentials: "include" }).catch(
          () => null
        );
        if (allProdRes && allProdRes.ok) {
          const allProdData = await allProdRes.json().catch(() => ({}));
          const allNormalized = normalizeSellerProducts(allProdData);
          if (myId || myEmail) {
            const mine = allNormalized.filter(
              (p) =>
                (myId && p.seller_id === myId) ||
                (myEmail && p.seller_email.toLowerCase() === myEmail)
            );
            loadedProducts = mine.length > 0 ? mine : allNormalized;
          } else {
            loadedProducts = allNormalized;
          }
        }
      }

      const mergedCats = new Set<string>(DEFAULT_CATEGORIES);
      for (const p of loadedProducts) {
        if (p.category) mergedCats.add(p.category);
      }
      const catList = Array.from(mergedCats);
      setCategories(catList);
      setCategory((prev) => prev || catList[0]);
      setProducts(loadedProducts);

      await loadOrders();
    } finally {
      setLoadingProducts(false);
    }
  }, [loadOrders, loadVerificationStatus]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function startEditing(prod: SellerProduct) {
    setErrorMsg("");
    setNotice("");
    setEditingId(prod.id);
    setEditTitle(prod.title);
    setEditCategory(prod.category || category || DEFAULT_CATEGORIES[0]);
    setEditPrice(String(prod.price));
    setEditStock(String(prod.stock));
    setEditDescription(prod.description);
    setEditImageUrl(prod.image_url);
  }

  function cancelEditing() {
    setEditingId(null);
  }

  async function handleSaveEdit(productId: string) {
    setNotice("");
    setErrorMsg("");
    setSavingEdit(true);

    const numericPrice = Math.max(0, Math.round(Number(editPrice) || 0));
    const numericStock = Math.max(0, Math.round(Number(editStock) || 0));
    const chosenCat = (editCategory || category || DEFAULT_CATEGORIES[0]).trim();

    const payload = {
      title: editTitle.trim(),
      category: chosenCat,
      price_idr: numericPrice,
      priceIdr: numericPrice,
      stock: numericStock,
      description: editDescription.trim(),
      image_url: editImageUrl.trim(),
      imageUrl: editImageUrl.trim(),
    };

    try {
      let lastRes: Response | null = null;
      for (const method of ["PATCH", "PUT"] as const) {
        const res = await fetch(`/api/v1/seller/products/${encodeURIComponent(productId)}`, {
          method,
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          credentials: "include",
          body: JSON.stringify(payload),
        });
        lastRes = res;

        if (res.ok) {
          setNotice(t("seller.productUpdated"));
          setEditingId(null);
          await loadData();
          return;
        }

        if (res.status !== 405) {
          break;
        }
      }

      if (lastRes) {
        setErrorMsg(await readResponseError(lastRes, t("common.errorGeneric")));
      }
    } catch {
      setErrorMsg(t("common.errorGeneric"));
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleAddProduct(e: React.FormEvent) {
    e.preventDefault();
    setNotice("");
    setErrorMsg("");
    setSubmittingProduct(true);

    const numericPrice = Math.max(0, Math.round(Number(price) || 0));
    const numericStock = Math.max(0, Math.round(Number(stock) || 0));
    const chosenCat = (category || DEFAULT_CATEGORIES[0]).trim();

    const payload = {
      title: title.trim(),
      category: chosenCat,
      price_idr: numericPrice,
      priceIdr: numericPrice,
      stock: numericStock,
      description: description.trim(),
      image_url: imageUrl.trim(),
      imageUrl: imageUrl.trim(),
    };

    try {
      const res = await fetch("/api/v1/seller/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setNotice(t("seller.productAdded"));
        setTitle("");
        setPrice("");
        setStock("10");
        setDescription("");
        setImageUrl("");
        await loadData();
        return;
      }

      setErrorMsg(await readResponseError(res, t("common.errorGeneric")));
    } catch {
      setErrorMsg(t("common.errorGeneric"));
    } finally {
      setSubmittingProduct(false);
    }
  }

  async function updateOrderStatus(
    orderId: string,
    targetStatus: "ACCEPTED" | "READY" | "RECEIVED"
  ) {
    setNotice("");
    setErrorMsg("");
    setUpdatingOrderId(orderId);

    const statusCandidates: Record<"ACCEPTED" | "READY" | "RECEIVED", string[]> = {
      ACCEPTED: [
        "Diterima",
        "Diproses",
        "Dikonfirmasi",
        "Diterima Penjual",
        "Sedang Diproses",
        "ACCEPTED",
        "CONFIRMED",
        "PROCESSING",
      ],
      READY: [
        "Siap",
        "Siap Diambil",
        "Siap Diambil / Diantar",
        "Siap Diserahkan",
        "Dikirim",
        "READY",
        "READY_FOR_PICKUP",
        "SHIPPED",
      ],
      RECEIVED: [
        "Selesai",
        "Diterima Pembeli",
        "Terkirim",
        "RECEIVED",
        "COMPLETED",
        "DELIVERED",
      ],
    };

    const url = `/api/v1/seller/orders/${encodeURIComponent(orderId)}/status`;
    const candidates = statusCandidates[targetStatus];

    try {
      let lastRes: Response | null = null;
      for (const candidateStatus of candidates) {
        const res = await fetch(url, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          credentials: "include",
          body: JSON.stringify({ status: candidateStatus }),
        });
        lastRes = res;

        if (res.ok) {
          setNotice(t("seller.orderStatusUpdated"));
          await loadOrders();
          return;
        }

        if (res.status !== 400 && res.status !== 422) {
          break;
        }
      }

      if (lastRes) {
        setErrorMsg(await readResponseError(lastRes, t("common.errorGeneric")));
      }
    } catch {
      setErrorMsg(t("common.errorGeneric"));
    } finally {
      setUpdatingOrderId(null);
    }
  }

  function handleSelectKtpFile(file: File | null) {
    setKtpFile(file);
    if (ktpPreviewUrl) {
      URL.revokeObjectURL(ktpPreviewUrl);
    }
    setKtpPreviewUrl(file ? URL.createObjectURL(file) : "");
  }

  async function handleUploadKtp(e: React.FormEvent) {
    e.preventDefault();
    if (!ktpFile) return;
    setNotice("");
    setErrorMsg("");
    setSubmittingKtp(true);

    try {
      const formData = new FormData();
      formData.append("ktp_file", ktpFile);

      const res = await fetch("/api/v1/seller/verification/upload", {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        const ver = data?.verification as Record<string, unknown> | undefined;
        const st = normalizeVerificationState(String(ver?.status ?? "Menunggu"));
        const evidence = String(ver?.evidence_url ?? "").trim();
        setNotice(t("seller.ktpSubmitted"));
        setVerificationStatus(st || "PENDING");
        setVerificationNote("");
        if (evidence) setExistingEvidenceUrl(evidence);
        handleSelectKtpFile(null);
        return;
      }

      setErrorMsg(await readResponseError(res, t("common.errorGeneric")));
    } catch {
      setErrorMsg(t("common.errorGeneric"));
    } finally {
      setSubmittingKtp(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-2xl font-bold text-[#0B2447] dark:text-amber-400">
        {t("seller.title")}
      </h1>

      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setActiveTab("products");
            setErrorMsg("");
          }}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === "products"
              ? "bg-[#0B2447] text-amber-400 dark:bg-amber-400 dark:text-[#0B2447]"
              : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          }`}
        >
          {t("seller.tabProducts")}
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab("orders");
            setErrorMsg("");
            loadOrders();
          }}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === "orders"
              ? "bg-[#0B2447] text-amber-400 dark:bg-amber-400 dark:text-[#0B2447]"
              : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          }`}
        >
          {t("seller.tabOrders")} ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab("verification");
            setErrorMsg("");
            loadVerificationStatus();
          }}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === "verification"
              ? "bg-[#0B2447] text-amber-400 dark:bg-amber-400 dark:text-[#0B2447]"
              : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          }`}
        >
          {t("seller.tabVerification")}
        </button>
      </div>

      {notice && (
        <div className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {errorMsg && (
        <div className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-xs font-medium text-red-700 dark:bg-red-950/60 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {activeTab === "products" && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAddProduct}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-5"
          >
            <h2 className="font-bold text-[#0B2447] dark:text-amber-400">
              {t("seller.addProductTitle")}
            </h2>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {t("seller.productTitleLabel")}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {t("seller.categoryLabel")}
              </label>
              <select
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {t("seller.priceLabel")}
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {t("seller.stockLabel")}
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {t("seller.imageLabel")}
              </label>
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder={t("seller.imageUrlPlaceholder")}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {t("seller.descriptionLabel")}
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <button
              type="submit"
              disabled={submittingProduct}
              className="rounded-xl bg-[#0B2447] px-5 py-2.5 text-xs font-bold text-amber-400 transition hover:bg-[#103160] disabled:opacity-60 dark:bg-amber-400 dark:text-[#0B2447] dark:hover:bg-amber-300"
            >
              {submittingProduct ? t("common.loading") : t("seller.addProductBtn")}
            </button>
          </form>

          <div className="space-y-4 lg:col-span-7">
            <h2 className="font-bold text-[#0B2447] dark:text-amber-400">
              {t("seller.myProductsTitle")} ({products.length})
            </h2>

            {loadingProducts ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">{t("common.loading")}</p>
            ) : products.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                {t("seller.noProductsYet")}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {products.map((prod) => {
                  const isEditing = editingId === prod.id;
                  return (
                    <div
                      key={prod.id}
                      className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="h-32 bg-slate-100 dark:bg-slate-800">
                        {prod.image_url ? (
                          <img
                            src={prod.image_url}
                            alt={prod.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#0B2447]/10 to-amber-400/15 text-xs font-bold text-[#0B2447] dark:text-amber-400">
                            Beli-o
                          </div>
                        )}
                      </div>

                      {isEditing ? (
                        <div className="flex flex-1 flex-col justify-between space-y-3 p-4">
                          <div className="space-y-2.5">
                            <p className="text-xs font-bold text-[#0B2447] dark:text-amber-400">
                              {t("seller.editProductTitle")}
                            </p>
                            <div>
                              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                {t("seller.productTitleLabel")}
                              </label>
                              <input
                                type="text"
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                {t("seller.categoryLabel")}
                              </label>
                              <select
                                value={editCategory}
                                onChange={(e) => setEditCategory(e.target.value)}
                                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                              >
                                {categories.map((cat) => (
                                  <option key={cat} value={cat}>
                                    {cat}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                  {t("seller.priceLabel")}
                                </label>
                                <input
                                  type="number"
                                  min={1}
                                  value={editPrice}
                                  onChange={(e) => setEditPrice(e.target.value)}
                                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                  {t("seller.stockLabel")}
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  value={editStock}
                                  onChange={(e) => setEditStock(e.target.value)}
                                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                {t("seller.descriptionLabel")}
                              </label>
                              <textarea
                                rows={2}
                                value={editDescription}
                                onChange={(e) => setEditDescription(e.target.value)}
                                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                              />
                            </div>
                          </div>

                          <div className="flex gap-2 pt-1">
                            <button
                              type="button"
                              disabled={savingEdit}
                              onClick={() => handleSaveEdit(prod.id)}
                              className="flex-1 rounded-lg bg-[#0B2447] py-1.5 text-xs font-bold text-amber-400 transition hover:bg-[#103160] disabled:opacity-60 dark:bg-amber-400 dark:text-[#0B2447]"
                            >
                              {savingEdit ? t("common.saving") : t("common.save")}
                            </button>
                            <button
                              type="button"
                              disabled={savingEdit}
                              onClick={cancelEditing}
                              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                              {t("common.cancel")}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-1 flex-col justify-between p-4">
                          <div>
                            {prod.category && (
                              <span className="mb-1 inline-block rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                {prod.category}
                              </span>
                            )}
                            <h3 className="line-clamp-1 font-bold text-[#0B2447] dark:text-white">
                              {prod.title}
                            </h3>
                            <p className="mt-1 text-base font-extrabold text-amber-600 dark:text-amber-400">
                              {formatCurrencyIdr(prod.price, locale)}
                            </p>
                            {prod.description && (
                              <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                                {prod.description}
                              </p>
                            )}
                          </div>
                          <div className="mt-3 flex items-center justify-between gap-2 pt-2">
                            <span className="inline-block rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                              {t("seller.stockBadge", { count: prod.stock })}
                            </span>
                            <button
                              type="button"
                              onClick={() => startEditing(prod)}
                              className="rounded-lg border border-[#0B2447]/30 px-2.5 py-1 text-[11px] font-bold text-[#0B2447] transition hover:bg-[#0B2447] hover:text-amber-400 dark:border-amber-400/40 dark:text-amber-400 dark:hover:bg-amber-400 dark:hover:text-[#0B2447]"
                            >
                              {t("seller.editProductBtn")}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "orders" && (
        <div className="mt-6 space-y-4">
          <h2 className="font-bold text-[#0B2447] dark:text-amber-400">
            {t("seller.incomingOrdersTitle")}
          </h2>

          {loadingOrders ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">{t("common.loading")}</p>
          ) : orders.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              {t("seller.noOrdersYet")}
            </div>
          ) : (
            orders.map((order) => {
              const statusKey = `order.status.${order.status}` as TranslationKey;
              const isBusy = updatingOrderId === order.id;
              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#0B2447] dark:text-white">
                      {t("orders.orderNumber", { id: order.id.slice(0, 8) })}
                    </span>
                    <span className="rounded-full bg-[#0B2447] px-3 py-1 text-xs font-bold text-amber-400 dark:bg-amber-400 dark:text-[#0B2447]">
                      {t(statusKey)}
                    </span>
                  </div>

                  <div className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                    <p>
                      {t("orders.paymentLabel")}: <strong>{order.payment_method}</strong>
                      {order.payment_status ? ` (${order.payment_status})` : ""} —{" "}
                      <strong>{formatCurrencyIdr(order.total_amount, locale)}</strong>
                    </p>
                    {order.buyer_label && (
                      <p>
                        {t("seller.buyerLabel")}: <strong>{order.buyer_label}</strong>
                      </p>
                    )}
                    {order.delivery_info && (
                      <p>
                        {t("seller.deliveryLabel")} ({order.delivery_method}):{" "}
                        <span>{order.delivery_info}</span>
                      </p>
                    )}
                  </div>

                  {order.items.length > 0 && (
                    <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/70">
                      <p className="mb-1 font-semibold text-slate-700 dark:text-slate-200">
                        {t("seller.orderItemsLabel")}:
                      </p>
                      <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                        {order.items.map((item, idx) => (
                          <li key={idx} className="flex justify-between">
                            <span>
                              {item.title} × {item.quantity}
                            </span>
                            {item.price > 0 && (
                              <span>{formatCurrencyIdr(item.price * item.quantity, locale)}</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {order.status !== "RECEIVED" && order.status !== "CANCELLED" && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {order.status === "PENDING" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => updateOrderStatus(order.id, "ACCEPTED")}
                          className="rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-[#0B2447] hover:bg-amber-300 disabled:opacity-50"
                        >
                          {t("seller.acceptOrder")}
                        </button>
                      )}
                      {order.status === "ACCEPTED" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => updateOrderStatus(order.id, "READY")}
                          className="rounded-lg bg-[#0B2447] px-3.5 py-1.5 text-xs font-bold text-amber-400 hover:bg-[#103160] disabled:opacity-50 dark:bg-amber-400 dark:text-[#0B2447]"
                        >
                          {t("seller.markReady")}
                        </button>
                      )}
                      {order.status === "READY" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => updateOrderStatus(order.id, "RECEIVED")}
                          className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                        >
                          {t("seller.markReceived")}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === "verification" && (
        <form
          onSubmit={handleUploadKtp}
          className="mt-6 max-w-lg space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="font-bold text-[#0B2447] dark:text-amber-400">
            {t("seller.verificationTitle")}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {t("seller.verificationDesc")}
          </p>

          <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs dark:bg-slate-800">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {t("seller.verificationStatusLabel")}{" "}
            </span>
            <span
              className={`font-bold ${
                verificationStatus === "APPROVED"
                  ? "text-emerald-600 dark:text-emerald-400"
                  : verificationStatus === "PENDING"
                  ? "text-amber-600 dark:text-amber-400"
                  : verificationStatus === "REJECTED"
                  ? "text-red-600 dark:text-red-400"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              {verificationStatus === "APPROVED"
                ? t("seller.verifiedBadge")
                : verificationStatus === "PENDING"
                ? t("seller.pendingBadge")
                : verificationStatus === "REJECTED"
                ? t("seller.rejectedBadge")
                : t("seller.unverifiedBadge")}
            </span>
            {verificationNote && (
              <p className="mt-1 text-[11px] text-red-600 dark:text-red-300">{verificationNote}</p>
            )}
          </div>

          {!ktpPreviewUrl && existingEvidenceUrl && (
            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
              <img
                src={existingEvidenceUrl}
                alt="Dokumen KTP Terunggah"
                className="max-h-48 w-full bg-slate-100 object-contain dark:bg-slate-800"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {t("seller.ktpFileLabel")}
            </label>
            <input
              type="file"
              accept="image/*"
              required
              onChange={(e) => handleSelectKtpFile(e.target.files?.[0] ?? null)}
              className="w-full text-xs text-slate-700 dark:text-slate-200"
            />
          </div>

          {ktpPreviewUrl && (
            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
              <img
                src={ktpPreviewUrl}
                alt="Pratinjau KTP"
                className="max-h-48 w-full bg-slate-100 object-contain dark:bg-slate-800"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submittingKtp || !ktpFile}
            className="rounded-xl bg-[#0B2447] px-5 py-2.5 text-xs font-bold text-amber-400 transition hover:bg-[#103160] disabled:opacity-60 dark:bg-amber-400 dark:text-[#0B2447] dark:hover:bg-amber-300"
          >
            {submittingKtp ? t("common.loading") : t("seller.submitKtpBtn")}
          </button>
        </form>
      )}
    </div>
  );
}