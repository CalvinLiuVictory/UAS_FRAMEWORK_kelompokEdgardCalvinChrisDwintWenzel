"use client";

import { useEffect, useState, useCallback, useRef } from "react";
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

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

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

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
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
  if (norm === "diproses" || norm === "accepted" || norm === "confirmed" || norm === "processing") {
    return "ACCEPTED";
  }
  if (norm === "siap" || norm === "ready" || norm === "ready_for_pickup" || norm === "shipped") {
    return "READY";
  }
  if (norm === "diterima" || norm === "received" || norm === "completed" || norm === "delivered") {
    return "RECEIVED";
  }
  if (norm === "dibatalkan" || norm === "cancelled" || norm === "canceled") {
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
        price: parseNumber(line.unit_price_idr ?? line.price_idr ?? line.priceIdr ?? line.price, 0),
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
        o.handover_label ??
        o.handover_point_label ??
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
      payment_method: String(o.payment_method ?? o.paymentMethod ?? "cod"),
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

async function uploadProductImageToServer(
  file: File,
  fallbackError: string
): Promise<string> {
  const attemptFieldGroups: string[][] = [
    ["image_file", "image"],
    ["file", "product_image"],
  ];

  let lastRes: Response | null = null;

  for (const fields of attemptFieldGroups) {
    const formData = new FormData();
    for (const fieldName of fields) {
      formData.append(fieldName, file);
    }

    const res = await fetch("/api/v1/seller/products/upload-image", {
      method: "POST",
      credentials: "include",
      body: formData,
    });
    lastRes = res;

    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      const obj = (data ?? {}) as Record<string, unknown>;
      const nested =
        obj.data && typeof obj.data === "object"
          ? (obj.data as Record<string, unknown>)
          : undefined;
      const prodObj =
        obj.product && typeof obj.product === "object"
          ? (obj.product as Record<string, unknown>)
          : undefined;

      const uploadedUrl = String(
        obj.image_url ??
          obj.imageUrl ??
          obj.url ??
          obj.public_url ??
          obj.publicUrl ??
          obj.path ??
          nested?.image_url ??
          nested?.url ??
          prodObj?.image_url ??
          ""
      ).trim();

      if (uploadedUrl) {
        return uploadedUrl;
      }
      throw new Error(fallbackError);
    }

    if (res.status !== 400) {
      break;
    }
  }

  if (lastRes) {
    throw new Error(await readResponseError(lastRes, fallbackError));
  }
  throw new Error(fallbackError);
}

export default function SellerDashboardPage() {
  const { t, locale } = useI18n();
  const isEn = locale === "en";

  const [activeTab, setActiveTab] = useState<"products" | "orders" | "verification">("products");
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [orders, setOrders] = useState<IncomingOrder[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Form tambah produk (unggah berkas dari penyimpanan internal)
  const addImageInputRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(DEFAULT_CATEGORIES[0]);
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("10");
  const [description, setDescription] = useState("");
  const [productImageFile, setProductImageFile] = useState<File | null>(null);
  const [productImagePreview, setProductImagePreview] = useState<string>("");
  const [dragOverAddImage, setDragOverAddImage] = useState(false);
  const [submittingProduct, setSubmittingProduct] = useState(false);

  // State edit produk
  const editImageInputRef = useRef<HTMLInputElement | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCategory, setEditCategory] = useState(DEFAULT_CATEGORIES[0]);
  const [editPrice, setEditPrice] = useState("");
  const [editStock, setEditStock] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editImageUrl, setEditImageUrl] = useState("");
  const [editImageFile, setEditImageFile] = useState<File | null>(null);
  const [editImagePreview, setEditImagePreview] = useState<string>("");
  const [savingEdit, setSavingEdit] = useState(false);

  // State & Form Verifikasi KTP
  const ktpInputRef = useRef<HTMLInputElement | null>(null);
  const [verificationStatus, setVerificationStatus] = useState<"APPROVED" | "PENDING" | "REJECTED" | "">("");
  const [verificationNote, setVerificationNote] = useState<string>("");
  const [existingEvidenceUrl, setExistingEvidenceUrl] = useState<string>("");
  const [ktpFile, setKtpFile] = useState<File | null>(null);
  const [ktpPreviewUrl, setKtpPreviewUrl] = useState<string>("");
  const [dragOverKtp, setDragOverKtp] = useState(false);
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

  function validateImageFile(file: File): string | null {
    if (!file.type.startsWith("image/")) {
      return isEn
        ? "Please select a valid image file (JPG, PNG, or WEBP)."
        : "Pilih berkas gambar yang valid (JPG, PNG, atau WEBP).";
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return isEn
        ? "Image size must not exceed 5 MB."
        : "Ukuran foto maksimal 5 MB.";
    }
    return null;
  }

  function handleSelectProductImage(file: File | null) {
    if (!file) {
      if (productImagePreview) URL.revokeObjectURL(productImagePreview);
      setProductImageFile(null);
      setProductImagePreview("");
      if (addImageInputRef.current) addImageInputRef.current.value = "";
      return;
    }

    const validationErr = validateImageFile(file);
    if (validationErr) {
      setErrorMsg(validationErr);
      return;
    }

    setErrorMsg("");
    if (productImagePreview) URL.revokeObjectURL(productImagePreview);
    setProductImageFile(file);
    setProductImagePreview(URL.createObjectURL(file));
  }

  function handleSelectEditImage(file: File | null) {
    if (!file) {
      if (editImagePreview) URL.revokeObjectURL(editImagePreview);
      setEditImageFile(null);
      setEditImagePreview("");
      if (editImageInputRef.current) editImageInputRef.current.value = "";
      return;
    }

    const validationErr = validateImageFile(file);
    if (validationErr) {
      setErrorMsg(validationErr);
      return;
    }

    setErrorMsg("");
    if (editImagePreview) URL.revokeObjectURL(editImagePreview);
    setEditImageFile(file);
    setEditImagePreview(URL.createObjectURL(file));
  }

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
    handleSelectEditImage(null);
  }

  function cancelEditing() {
    handleSelectEditImage(null);
    setEditingId(null);
  }

  async function handleSaveEdit(productId: string) {
    setNotice("");
    setErrorMsg("");
    setSavingEdit(true);

    const numericPrice = Math.max(0, Math.round(Number(editPrice) || 0));
    const numericStock = Math.max(0, Math.round(Number(editStock) || 0));
    const chosenCat = (editCategory || category || DEFAULT_CATEGORIES[0]).trim();

    try {
      let finalImageUrl = editImageUrl.trim();
      if (editImageFile) {
        finalImageUrl = await uploadProductImageToServer(
          editImageFile,
          isEn ? "Failed to upload product photo." : "Gagal mengunggah foto produk."
        );
      }

      const payload = {
        title: editTitle.trim(),
        category: chosenCat,
        price_idr: numericPrice,
        priceIdr: numericPrice,
        stock: numericStock,
        description: editDescription.trim(),
        image_url: finalImageUrl,
        imageUrl: finalImageUrl,
      };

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
          handleSelectEditImage(null);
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
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t("common.errorGeneric"));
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

    try {
      let uploadedImageUrl = "";
      if (productImageFile) {
        uploadedImageUrl = await uploadProductImageToServer(
          productImageFile,
          isEn ? "Failed to upload product photo." : "Gagal mengunggah foto produk."
        );
      }

      const payload = {
        title: title.trim(),
        category: chosenCat,
        price_idr: numericPrice,
        priceIdr: numericPrice,
        stock: numericStock,
        description: description.trim(),
        image_url: uploadedImageUrl,
        imageUrl: uploadedImageUrl,
      };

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
        handleSelectProductImage(null);
        await loadData();
        return;
      }

      setErrorMsg(await readResponseError(res, t("common.errorGeneric")));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t("common.errorGeneric"));
    } finally {
      setSubmittingProduct(false);
    }
  }

  async function updateOrderStatus(
    orderId: string,
    nextBackendStatus: "Diproses" | "Siap" | "Diterima" | "Dibatalkan"
  ) {
    setNotice("");
    setErrorMsg("");
    setUpdatingOrderId(orderId);

    try {
      const res = await fetch(`/api/v1/seller/orders/${encodeURIComponent(orderId)}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ status: nextBackendStatus }),
      });

      if (res.ok) {
        setNotice(t("seller.orderStatusUpdated"));
        await loadOrders();
        return;
      }

      setErrorMsg(await readResponseError(res, t("common.errorGeneric")));
    } catch {
      setErrorMsg(t("common.errorGeneric"));
    } finally {
      setUpdatingOrderId(null);
    }
  }

  function handleSelectKtpFile(file: File | null) {
    if (!file) {
      if (ktpPreviewUrl) URL.revokeObjectURL(ktpPreviewUrl);
      setKtpFile(null);
      setKtpPreviewUrl("");
      if (ktpInputRef.current) ktpInputRef.current.value = "";
      return;
    }

    const validationErr = validateImageFile(file);
    if (validationErr) {
      setErrorMsg(validationErr);
      return;
    }

    setErrorMsg("");
    if (ktpPreviewUrl) URL.revokeObjectURL(ktpPreviewUrl);
    setKtpFile(file);
    setKtpPreviewUrl(URL.createObjectURL(file));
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

  const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
  const activeOrdersCount = orders.filter(
    (o) => o.status === "PENDING" || o.status === "ACCEPTED" || o.status === "READY"
  ).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10 space-y-6">
      {/* Header Banner & Ringkasan Toko */}
      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-br from-[#0B2447] via-[#102E5A] to-[#0B2447] p-6 text-white shadow-md dark:border-slate-800 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-[11px] font-bold tracking-wide text-amber-300 ring-1 ring-amber-400/30">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              {isEn ? "Campus Seller Workspace" : "Pusat Kelola Toko Kampus"}
            </span>
            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {t("seller.title")}
            </h1>
            <p className="mt-1 text-xs text-slate-300 sm:text-sm">
              {isEn
                ? "Manage your storefront catalog, incoming campus orders, and KTP seller verification."
                : "Kelola etalase produk, proses pesanan mahasiswa, dan status verifikasi KTP penjual."}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setActiveTab("verification");
              setErrorMsg("");
              loadVerificationStatus();
            }}
            className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              verificationStatus === "APPROVED"
                ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40"
                : verificationStatus === "PENDING"
                ? "bg-amber-400/20 text-amber-300 ring-1 ring-amber-400/40"
                : "bg-white/10 text-slate-200 ring-1 ring-white/20 hover:bg-white/20"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                verificationStatus === "APPROVED"
                  ? "bg-emerald-400"
                  : verificationStatus === "PENDING"
                  ? "bg-amber-400"
                  : "bg-slate-400"
              }`}
            />
            {verificationStatus === "APPROVED"
              ? t("seller.verifiedBadge")
              : verificationStatus === "PENDING"
              ? t("seller.pendingBadge")
              : verificationStatus === "REJECTED"
              ? t("seller.rejectedBadge")
              : t("seller.unverifiedBadge")}
          </button>
        </div>

        {/* Kartu KPI Ringkasan */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-white/10 px-4 py-3.5 backdrop-blur-xs ring-1 ring-white/10">
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-300">
              {isEn ? "Storefront Items" : "Produk Etalase"}
            </p>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-amber-400">{products.length}</span>
              <span className="text-xs text-slate-300">
                {isEn ? `${totalStock} units in stock` : `${totalStock} total stok`}
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-white/10 px-4 py-3.5 backdrop-blur-xs ring-1 ring-white/10">
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-300">
              {isEn ? "Active Orders" : "Pesanan Aktif"}
            </p>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-amber-400">{activeOrdersCount}</span>
              <span className="text-xs text-slate-300">
                {isEn ? `${orders.length} total orders` : `${orders.length} total pesanan`}
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-white/10 px-4 py-3.5 backdrop-blur-xs ring-1 ring-white/10">
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-300">
              {isEn ? "Identity Badge" : "Status Verifikasi"}
            </p>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-sm font-bold text-white">
                {verificationStatus === "APPROVED"
                  ? t("seller.verifiedBadge")
                  : verificationStatus === "PENDING"
                  ? t("seller.pendingBadge")
                  : verificationStatus === "REJECTED"
                  ? t("seller.rejectedBadge")
                  : t("seller.unverifiedBadge")}
              </span>
              <span className="text-[11px] text-amber-300">KTP Kampus</span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigasi Tab */}
      <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-slate-100/80 p-1.5 dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => {
            setActiveTab("products");
            setErrorMsg("");
          }}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            activeTab === "products"
              ? "bg-[#0B2447] text-amber-400 shadow-xs dark:bg-amber-400 dark:text-[#0B2447]"
              : "text-slate-600 hover:bg-white/80 hover:text-[#0B2447] dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
          </svg>
          <span>{t("seller.tabProducts")}</span>
          <span className="rounded-full bg-black/10 px-2 py-0.5 text-[10px] dark:bg-white/10">
            {products.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("orders");
            setErrorMsg("");
            loadOrders();
          }}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            activeTab === "orders"
              ? "bg-[#0B2447] text-amber-400 shadow-xs dark:bg-amber-400 dark:text-[#0B2447]"
              : "text-slate-600 hover:bg-white/80 hover:text-[#0B2447] dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <span>{t("seller.tabOrders")}</span>
          <span className="rounded-full bg-black/10 px-2 py-0.5 text-[10px] dark:bg-white/10">
            {orders.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("verification");
            setErrorMsg("");
            loadVerificationStatus();
          }}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            activeTab === "verification"
              ? "bg-[#0B2447] text-amber-400 shadow-xs dark:bg-amber-400 dark:text-[#0B2447]"
              : "text-slate-600 hover:bg-white/80 hover:text-[#0B2447] dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
          <span>{t("seller.tabVerification")}</span>
        </button>
      </div>

      {/* Notifikasi Sukses / Galat */}
      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="text-emerald-600 hover:text-emerald-900 dark:text-emerald-400"
          >
            ✕
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 dark:border-red-800/70 dark:bg-red-950/60 dark:text-red-300">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg("")}
            className="text-red-500 hover:text-red-800 dark:text-red-400"
          >
            ✕
          </button>
        </div>
      )}

      {/* TAB 1: PRODUK ETALASE */}
      {activeTab === "products" && (
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
          {/* Form Tambah Produk */}
          <form
            onSubmit={handleAddProduct}
            className="h-fit space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-5"
          >
            <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
              <h2 className="text-base font-bold text-[#0B2447] dark:text-amber-400">
                {t("seller.addProductTitle")}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {isEn
                  ? "Upload a clear product photo directly from your device storage."
                  : "Unggah foto produk langsung dari galeri atau penyimpanan internal perangkat Anda."}
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {t("seller.productTitleLabel")}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  isEn
                    ? "e.g., Calculus Textbook 2nd Ed"
                    : "Contoh: Modul Praktikum Algoritma & Pemrograman"
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-[#0B2447] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-amber-400"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {t("seller.categoryLabel")}
              </label>
              <select
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-[#0B2447] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-amber-400"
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
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {t("seller.priceLabel")}
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="15000"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-[#0B2447] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-amber-400"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {t("seller.stockLabel")}
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-[#0B2447] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-amber-400"
                />
              </div>
            </div>

            {/* Pemilih Foto dari Penyimpanan Internal */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {t("seller.imageLabel")}
              </label>

              <input
                ref={addImageInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/jpg"
                onChange={(e) => handleSelectProductImage(e.target.files?.[0] ?? null)}
                className="hidden"
              />

              {productImagePreview && productImageFile ? (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/80">
                  <div className="relative h-44 w-full bg-slate-100 dark:bg-slate-800">
                    <img
                      src={productImagePreview}
                      alt="Pratinjau Foto Produk"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-slate-200 px-3.5 py-2.5 dark:border-slate-700">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                        {productImageFile.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {formatFileSize(productImageFile.size)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => addImageInputRef.current?.click()}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200"
                      >
                        {isEn ? "Change" : "Ganti"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectProductImage(null)}
                        className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-100 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300"
                      >
                        {isEn ? "Remove" : "Hapus"}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => addImageInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      addImageInputRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverAddImage(true);
                  }}
                  onDragLeave={() => setDragOverAddImage(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverAddImage(false);
                    const dropped = e.dataTransfer.files?.[0] ?? null;
                    handleSelectProductImage(dropped);
                  }}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-6 text-center transition ${
                    dragOverAddImage
                      ? "border-[#0B2447] bg-[#0B2447]/5 dark:border-amber-400 dark:bg-amber-400/10"
                      : "border-slate-300 bg-slate-50/70 hover:border-[#0B2447] hover:bg-slate-100/70 dark:border-slate-700 dark:bg-slate-800/50 dark:hover:border-amber-400"
                  }`}
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0B2447]/10 text-[#0B2447] dark:bg-amber-400/15 dark:text-amber-400">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <p className="mt-2.5 text-xs font-bold text-[#0B2447] dark:text-amber-400">
                    {isEn
                      ? "Choose photo from device storage"
                      : "Pilih Foto dari Penyimpanan Internal"}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {isEn
                      ? "Click to browse or drag & drop (JPG, PNG, WEBP • Max 5 MB)"
                      : "Klik untuk memilih berkas atau seret foto ke sini (JPG, PNG, WEBP • Maks. 5 MB)"}
                  </p>
                </div>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {t("seller.descriptionLabel")}
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  isEn
                    ? "Condition, edition, or campus handover notes..."
                    : "Jelaskan kondisi barang, kelengkapan, atau catatan titik temu kampus..."
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-[#0B2447] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-amber-400"
              />
            </div>

            <button
              type="submit"
              disabled={submittingProduct}
              className="w-full rounded-xl bg-[#0B2447] px-5 py-3 text-xs font-bold text-amber-400 shadow-xs transition hover:bg-[#103160] disabled:opacity-60 dark:bg-amber-400 dark:text-[#0B2447] dark:hover:bg-amber-300"
            >
              {submittingProduct ? t("common.loading") : t("seller.addProductBtn")}
            </button>
          </form>

          {/* Daftar Produk Etalase */}
          <div className="space-y-4 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0B2447] dark:text-amber-400">
                {t("seller.myProductsTitle")} ({products.length})
              </h2>
            </div>

            {loadingProducts ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="h-64 animate-pulse rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
                <div className="h-64 animate-pulse rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
              </div>
            ) : products.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                {t("seller.noProductsYet")}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {products.map((prod) => {
                  const isEditing = editingId === prod.id;
                  return (
                    <div
                      key={prod.id}
                      className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xs transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="relative h-40 overflow-hidden bg-slate-100 dark:bg-slate-800">
                        {isEditing && editImagePreview ? (
                          <img
                            src={editImagePreview}
                            alt={editTitle}
                            className="h-full w-full object-cover"
                          />
                        ) : prod.image_url ? (
                          <img
                            src={prod.image_url}
                            alt={prod.title}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full flex-col items-center justify-center bg-gradient-to-br from-[#0B2447]/10 via-slate-100 to-amber-400/20 text-xs font-bold text-[#0B2447] dark:from-[#0B2447]/40 dark:via-slate-800 dark:to-amber-400/15 dark:text-amber-400">
                            <span>Beli-o</span>
                            <span className="mt-0.5 text-[10px] font-normal text-slate-500 dark:text-slate-400">
                              {isEn ? "No photo uploaded" : "Belum ada foto"}
                            </span>
                          </div>
                        )}
                        {prod.category && !isEditing && (
                          <span className="absolute left-3 top-3 rounded-full bg-[#0B2447]/85 px-2.5 py-1 text-[10px] font-bold text-amber-300 backdrop-blur-xs">
                            {prod.category}
                          </span>
                        )}
                      </div>

                      {isEditing ? (
                        <div className="flex flex-1 flex-col justify-between space-y-3 p-4">
                          <div className="space-y-2.5">
                            <p className="text-xs font-bold text-[#0B2447] dark:text-amber-400">
                              {t("seller.editProductTitle")}
                            </p>

                            {/* Ganti Foto dari Penyimpanan Internal saat Edit */}
                            <div>
                              <input
                                ref={editImageInputRef}
                                type="file"
                                accept="image/png,image/jpeg,image/webp,image/jpg"
                                onChange={(e) =>
                                  handleSelectEditImage(e.target.files?.[0] ?? null)
                                }
                                className="hidden"
                              />
                              <button
                                type="button"
                                onClick={() => editImageInputRef.current?.click()}
                                className="w-full rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-[11px] font-semibold text-[#0B2447] transition hover:border-[#0B2447] dark:border-slate-700 dark:bg-slate-800 dark:text-amber-400"
                              >
                                {editImageFile
                                  ? `${isEn ? "Selected" : "Terpilih"}: ${editImageFile.name}`
                                  : isEn
                                  ? "Choose New Photo from Storage"
                                  : "Pilih Foto Baru dari Penyimpanan Internal"}
                              </button>
                            </div>

                            <div>
                              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                {t("seller.productTitleLabel")}
                              </label>
                              <input
                                type="text"
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                {t("seller.categoryLabel")}
                              </label>
                              <select
                                value={editCategory}
                                onChange={(e) => setEditCategory(e.target.value)}
                                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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
                                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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
                                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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
                                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                              />
                            </div>
                          </div>

                          <div className="flex gap-2 pt-1">
                            <button
                              type="button"
                              disabled={savingEdit}
                              onClick={() => handleSaveEdit(prod.id)}
                              className="flex-1 rounded-xl bg-[#0B2447] py-2 text-xs font-bold text-amber-400 transition hover:bg-[#103160] disabled:opacity-60 dark:bg-amber-400 dark:text-[#0B2447]"
                            >
                              {savingEdit ? t("common.saving") : t("common.save")}
                            </button>
                            <button
                              type="button"
                              disabled={savingEdit}
                              onClick={cancelEditing}
                              className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                              {t("common.cancel")}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-1 flex-col justify-between p-4">
                          <div>
                            <h3 className="line-clamp-1 text-sm font-bold text-[#0B2447] dark:text-white">
                              {prod.title}
                            </h3>
                            <p className="mt-1 text-base font-extrabold text-amber-600 dark:text-amber-400">
                              {formatCurrencyIdr(prod.price, locale)}
                            </p>
                            {prod.description && (
                              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                                {prod.description}
                              </p>
                            )}
                          </div>
                          <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold ${
                                prod.stock > 0
                                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                  : "bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-300"
                              }`}
                            >
                              {t("seller.stockBadge", { count: prod.stock })}
                            </span>
                            <button
                              type="button"
                              onClick={() => startEditing(prod)}
                              className="rounded-xl border border-[#0B2447]/25 px-3 py-1.5 text-[11px] font-bold text-[#0B2447] transition hover:bg-[#0B2447] hover:text-amber-400 dark:border-amber-400/40 dark:text-amber-400 dark:hover:bg-amber-400 dark:hover:text-[#0B2447]"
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

      {/* TAB 2: PESANAN MASUK */}
      {activeTab === "orders" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0B2447] dark:text-amber-400">
              {t("seller.incomingOrdersTitle")}
            </h2>
            <button
              type="button"
              onClick={loadOrders}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {isEn ? "Refresh" : "Segarkan"}
            </button>
          </div>

          {loadingOrders ? (
            <div className="h-40 animate-pulse rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
          ) : orders.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
              {t("seller.noOrdersYet")}
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => {
                const statusKey = `order.status.${order.status}` as TranslationKey;
                const isBusy = updatingOrderId === order.id;
                return (
                  <div
                    key={order.id}
                    className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                      <div className="flex items-center gap-2.5">
                        <span className="text-sm font-extrabold text-[#0B2447] dark:text-white">
                          {t("orders.orderNumber", { id: order.id.slice(0, 8) })}
                        </span>
                        <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          {order.payment_method}
                        </span>
                      </div>
                      <span className="rounded-full bg-[#0B2447] px-3.5 py-1 text-xs font-bold text-amber-400 dark:bg-amber-400 dark:text-[#0B2447]">
                        {t(statusKey)}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-2 text-xs text-slate-600 dark:text-slate-300 sm:grid-cols-2">
                      {order.buyer_label && (
                        <p>
                          {t("seller.buyerLabel")}:{" "}
                          <strong className="text-slate-900 dark:text-white">
                            {order.buyer_label}
                          </strong>
                        </p>
                      )}
                      {order.delivery_info && (
                        <p>
                          {t("seller.deliveryLabel")}:{" "}
                          <strong className="text-slate-900 dark:text-white">
                            {order.delivery_info}
                          </strong>
                        </p>
                      )}
                    </div>

                    {order.items.length > 0 && (
                      <div className="mt-3.5 rounded-2xl bg-slate-50 p-3.5 text-xs dark:bg-slate-800/70">
                        <p className="mb-2 font-bold text-slate-700 dark:text-slate-200">
                          {t("seller.orderItemsLabel")}:
                        </p>
                        <ul className="space-y-1.5 text-slate-600 dark:text-slate-300">
                          {order.items.map((item, idx) => (
                            <li key={idx} className="flex justify-between">
                              <span>
                                {item.title} × {item.quantity}
                              </span>
                              {item.price > 0 && (
                                <span className="font-semibold">
                                  {formatCurrencyIdr(item.price * item.quantity, locale)}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                        <div className="mt-2.5 flex items-center justify-between border-t border-slate-200 pt-2 font-extrabold text-[#0B2447] dark:border-slate-700 dark:text-amber-400">
                          <span>Total</span>
                          <span>{formatCurrencyIdr(order.total_amount, locale)}</span>
                        </div>
                      </div>
                    )}

                    {order.status !== "RECEIVED" && order.status !== "CANCELLED" && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {order.status === "PENDING" && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => updateOrderStatus(order.id, "Diproses")}
                              className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-[#0B2447] transition hover:bg-amber-300 disabled:opacity-50"
                            >
                              {t("seller.acceptOrder")}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => updateOrderStatus(order.id, "Dibatalkan")}
                              className="rounded-xl border border-red-300 px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/50"
                            >
                              {isEn ? "Cancel" : "Batalkan"}
                            </button>
                          </>
                        )}
                        {order.status === "ACCEPTED" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => updateOrderStatus(order.id, "Siap")}
                            className="rounded-xl bg-[#0B2447] px-4 py-2 text-xs font-bold text-amber-400 transition hover:bg-[#103160] disabled:opacity-50 dark:bg-amber-400 dark:text-[#0B2447]"
                          >
                            {t("seller.markReady")}
                          </button>
                        )}
                        {order.status === "READY" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => updateOrderStatus(order.id, "Diterima")}
                            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                          >
                            {t("seller.markReceived")}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: VERIFIKASI KTP */}
      {activeTab === "verification" && (
        <form
          onSubmit={handleUploadKtp}
          className="max-w-xl space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-7"
        >
          <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 className="text-base font-bold text-[#0B2447] dark:text-amber-400">
              {t("seller.verificationTitle")}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {t("seller.verificationDesc")}
            </p>
          </div>

          <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-xs dark:bg-slate-800">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {t("seller.verificationStatusLabel")}
            </span>
            <span
              className={`rounded-full px-3 py-1 font-bold ${
                verificationStatus === "APPROVED"
                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                  : verificationStatus === "PENDING"
                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                  : verificationStatus === "REJECTED"
                  ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                  : "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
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
          </div>

          {verificationNote && (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300">
              {verificationNote}
            </div>
          )}

          {!ktpPreviewUrl && existingEvidenceUrl && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {isEn ? "Submitted KTP Document:" : "Dokumen KTP Terunggah:"}
              </p>
              <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700">
                <img
                  src={existingEvidenceUrl}
                  alt="Dokumen KTP Terunggah"
                  className="max-h-52 w-full bg-slate-100 object-contain dark:bg-slate-800"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {t("seller.ktpFileLabel")}
            </label>
            <input
              ref={ktpInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/jpg"
              onChange={(e) => handleSelectKtpFile(e.target.files?.[0] ?? null)}
              className="hidden"
            />

            {ktpPreviewUrl && ktpFile ? (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/80">
                <img
                  src={ktpPreviewUrl}
                  alt="Pratinjau KTP"
                  className="max-h-52 w-full bg-slate-100 object-contain dark:bg-slate-800"
                />
                <div className="flex items-center justify-between gap-2 border-t border-slate-200 px-3.5 py-2.5 dark:border-slate-700">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                      {ktpFile.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {formatFileSize(ktpFile.size)}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      onClick={() => ktpInputRef.current?.click()}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200"
                    >
                      {isEn ? "Change" : "Ganti"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectKtpFile(null)}
                      className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-600 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300"
                    >
                      {isEn ? "Remove" : "Hapus"}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div
                role="button"
                tabIndex={0}
                onClick={() => ktpInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    ktpInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverKtp(true);
                }}
                onDragLeave={() => setDragOverKtp(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverKtp(false);
                  handleSelectKtpFile(e.dataTransfer.files?.[0] ?? null);
                }}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-6 text-center transition ${
                  dragOverKtp
                    ? "border-[#0B2447] bg-[#0B2447]/5 dark:border-amber-400 dark:bg-amber-400/10"
                    : "border-slate-300 bg-slate-50/70 hover:border-[#0B2447] hover:bg-slate-100/70 dark:border-slate-700 dark:bg-slate-800/50 dark:hover:border-amber-400"
                }`}
              >
                <p className="text-xs font-bold text-[#0B2447] dark:text-amber-400">
                  {isEn
                    ? "Choose KTP Photo from Device Storage"
                    : "Pilih Foto KTP dari Penyimpanan Internal"}
                </p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {isEn
                    ? "Click to browse or drag & drop (JPG, PNG, WEBP • Max 5 MB)"
                    : "Klik untuk memilih berkas atau seret foto ke sini (JPG, PNG, WEBP • Maks. 5 MB)"}
                </p>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submittingKtp || !ktpFile}
            className="w-full rounded-xl bg-[#0B2447] px-5 py-3 text-xs font-bold text-amber-400 transition hover:bg-[#103160] disabled:opacity-60 dark:bg-amber-400 dark:text-[#0B2447] dark:hover:bg-amber-300"
          >
            {submittingKtp ? t("common.loading") : t("seller.submitKtpBtn")}
          </button>
        </form>
      )}
    </div>
  );
}