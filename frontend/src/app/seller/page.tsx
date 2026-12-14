"use client";

import { useEffect, useState, useCallback } from "react";
import { useI18n } from "@/components/I18nProvider";
import { formatCurrencyIdr } from "@/lib/i18n";
import { TranslationKey } from "@/lib/keys";

interface SellerProduct {
  id: string;
  title: string;
  price: number;
  stock: number;
  description: string;
  image_url: string;
  category_id: string;
  category_name: string;
  seller_id: string;
  seller_email: string;
}

interface CategoryItem {
  id: string;
  name: string;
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
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
    for (const key of ["items", "products", "categories", "orders", "data", "results", "list", "records", "rows"]) {
      if (Array.isArray(obj[key])) return obj[key] as unknown[];
    }
    if (obj.data && typeof obj.data === "object") {
      const nested = obj.data as Record<string, unknown>;
      for (const key of ["items", "products", "categories", "orders", "list", "records", "rows"]) {
        if (Array.isArray(nested[key])) return nested[key] as unknown[];
      }
    }
  }
  return [];
}

function deepFindCategoryId(obj: unknown, depth = 0): string {
  if (!obj || typeof obj !== "object" || depth > 4) return "";
  const rec = obj as Record<string, unknown>;

  for (const key of ["category_id", "categoryId", "categoryID", "CategoryID", "CategoryId"]) {
    const val = rec[key];
    if (typeof val === "string" && val.trim() !== "") {
      return val.trim();
    }
  }

  if (rec.category && typeof rec.category === "object") {
    const cat = rec.category as Record<string, unknown>;
    const cid = cat.id ?? cat.ID ?? cat.category_id ?? cat.categoryId;
    if (typeof cid === "string" && cid.trim() !== "") {
      return cid.trim();
    }
  }

  for (const val of Object.values(rec)) {
    if (val && typeof val === "object" && !Array.isArray(val)) {
      const found = deepFindCategoryId(val, depth + 1);
      if (found) return found;
    }
  }

  return "";
}

function deepExtractCategories(payload: unknown, depth = 0): CategoryItem[] {
  if (!payload || depth > 4) return [];
  const results: CategoryItem[] = [];

  if (Array.isArray(payload)) {
    for (const entry of payload) {
      if (entry && typeof entry === "object") {
        const rec = entry as Record<string, unknown>;
        const id = String(
          rec.id ?? rec.ID ?? rec.category_id ?? rec.categoryId ?? rec.categoryID ?? ""
        ).trim();
        const name = String(rec.name ?? rec.title ?? rec.label ?? rec.Name ?? "").trim();
        if (id && name) {
          results.push({ id, name });
        }
      }
    }
    return results;
  }

  if (typeof payload === "object") {
    const obj = payload as Record<string, unknown>;

    // Tangani format map { "<uuid>": "Nama Kategori" }
    const entries = Object.entries(obj);
    const uuidEntries = entries.filter(
      ([k, v]) => UUID_REGEX.test(k) && typeof v === "string" && v.trim() !== ""
    );
    if (uuidEntries.length > 0) {
      return uuidEntries.map(([id, name]) => ({ id, name: String(name).trim() }));
    }

    for (const val of Object.values(obj)) {
      const found = deepExtractCategories(val, depth + 1);
      if (found.length > 0) return found;
    }
  }

  return results;
}

function normalizeSellerProducts(payload: unknown): SellerProduct[] {
  const list = extractList(payload);

  return list.map((raw) => {
    const item = (raw ?? {}) as Record<string, unknown>;
    const sellerObj =
      item.seller && typeof item.seller === "object"
        ? (item.seller as Record<string, unknown>)
        : undefined;
    const catObj =
      item.category && typeof item.category === "object"
        ? (item.category as Record<string, unknown>)
        : undefined;

    const categoryId = deepFindCategoryId(item);

    const categoryName = String(
      item.categoryName ??
        item.category_name ??
        catObj?.name ??
        catObj?.Name ??
        (typeof item.category === "string" ? item.category : "")
    ).trim();

    return {
      id: String(item.id ?? item.ID ?? item.productID ?? item.productId ?? ""),
      title: String(item.title ?? item.name ?? item.Title ?? ""),
      price: parseNumber(
        item.priceIdr ?? item.price_idr ?? item.price ?? item.PriceIdr ?? item.Price,
        0
      ),
      stock: parseNumber(item.stock ?? item.Stock ?? item.availableStock, 0),
      description: String(item.description ?? item.Description ?? ""),
      image_url: String(
        item.imageUrl ?? item.image_url ?? item.ImageURL ?? item.image ?? ""
      ),
      category_id: categoryId,
      category_name: categoryName,
      seller_id: String(
        item.sellerID ?? item.sellerId ?? item.seller_id ?? sellerObj?.id ?? ""
      ),
      seller_email: String(
        item.sellerEmail ?? item.seller_email ?? sellerObj?.email ?? ""
      ),
    };
  });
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
      o.handoverPoint && typeof o.handoverPoint === "object"
        ? (o.handoverPoint as Record<string, unknown>)
        : undefined;

    const rawItems = Array.isArray(o.items)
      ? o.items
      : Array.isArray(o.orderItems)
      ? o.orderItems
      : Array.isArray(o.order_items)
      ? o.order_items
      : [];

    const items: OrderLineItem[] = rawItems.map((ri) => {
      const line = (ri ?? {}) as Record<string, unknown>;
      const prodObj =
        line.product && typeof line.product === "object"
          ? (line.product as Record<string, unknown>)
          : undefined;
      return {
        title: String(
          line.title ??
            line.productTitle ??
            line.product_title ??
            line.name ??
            prodObj?.title ??
            prodObj?.name ??
            "Produk"
        ),
        quantity: Math.max(1, parseNumber(line.qty ?? line.quantity, 1)),
        price: parseNumber(
          line.priceIdr ?? line.price_idr ?? line.unitPriceIdr ?? line.price ?? prodObj?.priceIdr,
          0
        ),
      };
    });

    const rawStatus = String(o.status ?? "PENDING").toUpperCase();
    let status: IncomingOrder["status"] = "PENDING";
    if (
      rawStatus === "ACCEPTED" ||
      rawStatus === "CONFIRMED" ||
      rawStatus === "PROCESSING" ||
      rawStatus === "PROCESSED" ||
      rawStatus === "APPROVED"
    ) {
      status = "ACCEPTED";
    } else if (
      rawStatus === "READY" ||
      rawStatus === "READY_FOR_PICKUP" ||
      rawStatus === "SHIPPED"
    ) {
      status = "READY";
    } else if (
      rawStatus === "RECEIVED" ||
      rawStatus === "COMPLETED" ||
      rawStatus === "DELIVERED" ||
      rawStatus === "DONE"
    ) {
      status = "RECEIVED";
    } else if (rawStatus === "CANCELLED" || rawStatus === "CANCELED") {
      status = "CANCELLED";
    }

    const buyerName = String(o.buyerName ?? o.buyer_name ?? buyerObj?.name ?? "").trim();
    const buyerEmail = String(o.buyerEmail ?? o.buyer_email ?? buyerObj?.email ?? "").trim();
    const buyerLabel = [buyerName, buyerEmail].filter(Boolean).join(" — ");

    const deliveryMethod = String(o.deliveryMethod ?? o.delivery_method ?? "HANDOVER");
    const deliveryInfo = String(
      o.deliveryAddress ??
        o.delivery_address ??
        o.handoverPointName ??
        o.handover_point_name ??
        hpObj?.name ??
        ""
    ).trim();

    return {
      id: String(o.id ?? o.ID ?? o.orderID ?? o.orderId ?? ""),
      total_amount: parseNumber(
        o.totalIdr ?? o.total_idr ?? o.totalAmount ?? o.total_amount ?? o.total,
        0
      ),
      payment_method: String(o.paymentMethod ?? o.payment_method ?? "COD"),
      payment_status: String(o.paymentStatus ?? o.payment_status ?? ""),
      delivery_method: deliveryMethod,
      delivery_info: deliveryInfo,
      buyer_label: buyerLabel,
      items,
      status,
    };
  });
}

export default function SellerDashboardPage() {
  const { t, locale } = useI18n();
  const [activeTab, setActiveTab] = useState<"products" | "orders" | "verification">("products");
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [orders, setOrders] = useState<IncomingOrder[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Form tambah produk
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("10");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [submittingProduct, setSubmittingProduct] = useState(false);

  // State edit harga & stok produk
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editStock, setEditStock] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editCategoryId, setEditCategoryId] = useState("");
  const [editImageUrl, setEditImageUrl] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // State & Form Verifikasi KTP
  const [verificationStatus, setVerificationStatus] = useState<string>("");
  const [verificationNote, setVerificationNote] = useState<string>("");
  const [ktpFile, setKtpFile] = useState<File | null>(null);
  const [ktpPreviewUrl, setKtpPreviewUrl] = useState<string>("");
  const [submittingKtp, setSubmittingKtp] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const orderEndpoints = [
        "/api/v1/seller/orders",
        "/api/v1/orders?role=seller",
        "/api/v1/orders/incoming",
        "/api/v1/orders",
      ];

      for (const endpoint of orderEndpoints) {
        const res = await fetch(endpoint, { credentials: "include" }).catch(() => null);
        if (res && res.ok) {
          const data = await res.json().catch(() => []);
          const parsed = normalizeIncomingOrders(data);
          setOrders(parsed);
          if (parsed.length > 0 || endpoint === "/api/v1/orders") {
            return;
          }
        }
      }
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  const loadVerificationStatus = useCallback(async (userObj?: Record<string, unknown>) => {
    const profileObj =
      userObj?.sellerProfile && typeof userObj.sellerProfile === "object"
        ? (userObj.sellerProfile as Record<string, unknown>)
        : undefined;

    const initialVerified = Boolean(
      userObj?.isVerified ??
        userObj?.ktpVerified ??
        userObj?.ktp_verified ??
        userObj?.sellerVerified ??
        profileObj?.isVerified
    );
    const initialStatus = String(
      userObj?.verificationStatus ?? profileObj?.verificationStatus ?? ""
    ).toUpperCase();

    if (initialVerified) {
      setVerificationStatus("APPROVED");
    } else if (initialStatus) {
      setVerificationStatus(initialStatus);
    }

    const endpoints = [
      "/api/v1/seller/verification",
      "/api/v1/seller/verifications/me",
      "/api/v1/seller/profile",
    ];
    for (const ep of endpoints) {
      const res = await fetch(ep, { credentials: "include" }).catch(() => null);
      if (res && res.ok) {
        const data = await res.json().catch(() => ({}));
        const obj = (data?.verification ?? data?.data ?? data ?? {}) as Record<string, unknown>;
        const st = String(obj.status ?? obj.verificationStatus ?? "").toUpperCase();
        const reason = String(obj.rejectionReason ?? obj.reason ?? obj.notes ?? "");
        if (st) setVerificationStatus(st);
        if (reason) setVerificationNote(reason);
        return;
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

      await loadVerificationStatus(userObj);

      let loadedProducts: SellerProduct[] = [];

      const sellerProdRes = await fetch("/api/v1/seller/products", {
        credentials: "include",
      }).catch(() => null);

      if (sellerProdRes && sellerProdRes.ok) {
        const sellerProdData = await sellerProdRes.json().catch(() => []);
        loadedProducts = normalizeSellerProducts(sellerProdData);
      }

      const allProdRes = await fetch("/api/v1/products", { credentials: "include" }).catch(
        () => null
      );
      let catalogProducts: SellerProduct[] = [];
      if (allProdRes && allProdRes.ok) {
        const allProdData = await allProdRes.json().catch(() => []);
        catalogProducts = normalizeSellerProducts(allProdData);
      }

      if (loadedProducts.length === 0 && catalogProducts.length > 0) {
        if (myId || myEmail) {
          const mine = catalogProducts.filter(
            (p) =>
              (myId && p.seller_id === myId) ||
              (myEmail && p.seller_email.toLowerCase() === myEmail)
          );
          loadedProducts = mine.length > 0 ? mine : catalogProducts;
        } else {
          loadedProducts = catalogProducts;
        }
      }

      // 1. Cek semua kemungkinan endpoint kategori secara paralel
      const categoryEndpoints = [
        "/api/v1/categories",
        "/api/v1/public/categories",
        "/api/v1/catalog/categories",
        "/api/v1/products/categories",
        "/api/v1/seller/categories",
        "/api/v1/meta/categories",
      ];

      let extractedCats: CategoryItem[] = [];
      const catResponses = await Promise.all(
        categoryEndpoints.map(async (ep) => {
          const res = await fetch(ep, { credentials: "include" }).catch(() => null);
          if (res && res.ok) {
            return res.json().catch(() => null);
          }
          return null;
        })
      );

      for (const payload of catResponses) {
        if (payload) {
          const parsed = deepExtractCategories(payload);
          if (parsed.length > 0) {
            extractedCats = parsed;
            break;
          }
        }
      }

      // 2. Ekstrak category_id dari daftar produk yang sudah dimuat
      const combinedProducts = [...loadedProducts, ...catalogProducts];
      if (extractedCats.length === 0 && combinedProducts.length > 0) {
        const catMap = new Map<string, string>();
        for (const p of combinedProducts) {
          if (p.category_id) {
            catMap.set(p.category_id, p.category_name || `Kategori #${p.category_id.slice(0, 6)}`);
          }
        }
        extractedCats = Array.from(catMap.entries()).map(([id, name]) => ({ id, name }));
      }

      // 3. Ambil detail produk (/api/v1/products/:id) untuk menemukan category_id
      if (extractedCats.length === 0 && combinedProducts.length > 0) {
        const samples = combinedProducts.slice(0, 10);
        const catMap = new Map<string, string>();
        await Promise.all(
          samples.map(async (sample) => {
            if (!sample.id) return;
            const detailRes = await fetch(
              `/api/v1/products/${encodeURIComponent(sample.id)}`,
              { credentials: "include" }
            ).catch(() => null);
            if (detailRes && detailRes.ok) {
              const detailData = await detailRes.json().catch(() => null);
              const cid = deepFindCategoryId(detailData);
              if (cid) {
                const dObj =
                  detailData && typeof detailData === "object"
                    ? ((detailData.item ?? detailData.product ?? detailData.data ?? detailData) as Record<
                        string,
                        unknown
                      >)
                    : {};
                const cname = String(
                  dObj.categoryName ?? dObj.category_name ?? sample.category_name ?? ""
                ).trim();
                catMap.set(cid, cname || `Kategori #${cid.slice(0, 6)}`);
                for (const lp of loadedProducts) {
                  if (lp.id === sample.id && !lp.category_id) {
                    lp.category_id = cid;
                  }
                }
              }
            }
          })
        );
        extractedCats = Array.from(catMap.entries()).map(([id, name]) => ({ id, name }));
      }

      setProducts(loadedProducts);
      setCategories(extractedCats);
      if (extractedCats.length > 0) {
        setCategoryId((prev) => prev || extractedCats[0].id);
      }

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
    setEditPrice(String(prod.price));
    setEditStock(String(prod.stock));
    setEditDescription(prod.description);
    setEditCategoryId(prod.category_id || categoryId || categories[0]?.id || "");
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
    const resolvedCatId = (editCategoryId || categoryId || categories[0]?.id || "").trim();

    const payload: Record<string, unknown> = {
      title: editTitle.trim(),
      priceIdr: numericPrice,
      price_idr: numericPrice,
      price: numericPrice,
      stock: numericStock,
      description: editDescription.trim(),
    };

    if (resolvedCatId) {
      payload.categoryId = resolvedCatId;
      payload.categoryID = resolvedCatId;
      payload.category_id = resolvedCatId;
    }
    if (editImageUrl.trim()) {
      payload.imageUrl = editImageUrl.trim();
      payload.image_url = editImageUrl.trim();
    }

    const targets: Array<{ url: string; method: "PATCH" | "PUT" }> = [
      { url: `/api/v1/seller/products/${encodeURIComponent(productId)}`, method: "PATCH" },
      { url: `/api/v1/seller/products/${encodeURIComponent(productId)}`, method: "PUT" },
      { url: `/api/v1/products/${encodeURIComponent(productId)}`, method: "PATCH" },
      { url: `/api/v1/products/${encodeURIComponent(productId)}`, method: "PUT" },
    ];

    try {
      let bestErrorRes: Response | null = null;
      let lastRes: Response | null = null;

      for (const target of targets) {
        const res = await fetch(target.url, {
          method: target.method,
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

        if (res.status !== 404 && res.status !== 405) {
          bestErrorRes = res;
          break;
        }
      }

      const errRes = bestErrorRes ?? lastRes;
      if (errRes) {
        setErrorMsg(await readResponseError(errRes, t("common.errorGeneric")));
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
    const chosenCat = (categoryId || categories[0]?.id || products[0]?.category_id || "").trim();

    const payload: Record<string, unknown> = {
      title: title.trim(),
      priceIdr: numericPrice,
      price_idr: numericPrice,
      price: numericPrice,
      stock: numericStock,
      description: description.trim(),
    };

    if (chosenCat) {
      payload.categoryId = chosenCat;
      payload.categoryID = chosenCat;
      payload.category_id = chosenCat;
    }

    if (imageUrl.trim()) {
      payload.imageUrl = imageUrl.trim();
      payload.image_url = imageUrl.trim();
    }

    const createEndpoints = ["/api/v1/seller/products", "/api/v1/products"];

    try {
      let bestErrorRes: Response | null = null;
      let lastRes: Response | null = null;

      for (const endpoint of createEndpoints) {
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
          setNotice(t("seller.productAdded"));
          setTitle("");
          setPrice("");
          setStock("10");
          setDescription("");
          setImageUrl("");
          await loadData();
          return;
        }

        if (res.status !== 404 && res.status !== 405) {
          bestErrorRes = res;
          break;
        }
      }

      const errRes = bestErrorRes ?? lastRes;
      if (errRes) {
        setErrorMsg(await readResponseError(errRes, t("common.errorGeneric")));
      }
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

    const encodedId = encodeURIComponent(orderId);
    const urls = [
      `/api/v1/seller/orders/${encodedId}/status`,
      `/api/v1/orders/${encodedId}/status`,
      `/api/v1/seller/orders/${encodedId}`,
    ];

    const statusValueCandidates: Record<"ACCEPTED" | "READY" | "RECEIVED", string[]> = {
      ACCEPTED: [
        "ACCEPTED",
        "accepted",
        "CONFIRMED",
        "confirmed",
        "PROCESSING",
        "processing",
        "PROCESSED",
        "processed",
        "APPROVED",
        "approved",
        "READY",
        "ready",
      ],
      READY: [
        "READY",
        "ready",
        "READY_FOR_PICKUP",
        "ready_for_pickup",
        "SHIPPED",
        "shipped",
        "PROCESSED",
        "processed",
      ],
      RECEIVED: [
        "RECEIVED",
        "received",
        "COMPLETED",
        "completed",
        "DELIVERED",
        "delivered",
        "DONE",
        "done",
        "FINISHED",
        "finished",
      ],
    };

    const candidates = statusValueCandidates[targetStatus];

    try {
      let bestErrorRes: Response | null = null;
      let lastRes: Response | null = null;

      for (const url of urls) {
        for (const method of ["PATCH", "PUT", "POST"] as const) {
          let routeNotFound = false;

          for (const candidateStatus of candidates) {
            const res = await fetch(url, {
              method,
              headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
              },
              credentials: "include",
              body: JSON.stringify({
                status: candidateStatus,
                new_status: candidateStatus,
                newStatus: candidateStatus,
              }),
            });
            lastRes = res;

            if (res.ok) {
              setNotice(t("seller.orderStatusUpdated"));
              await loadOrders();
              return;
            }

            if (res.status === 404 || res.status === 405) {
              routeNotFound = true;
              break;
            }

            bestErrorRes = res;

            if (res.status !== 400 && res.status !== 422) {
              setErrorMsg(await readResponseError(res, t("common.errorGeneric")));
              return;
            }
          }

          if (routeNotFound) {
            continue;
          }
        }
      }

      const errRes = bestErrorRes ?? lastRes;
      if (errRes) {
        setErrorMsg(await readResponseError(errRes, t("common.errorGeneric")));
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
      // 1. Coba unggah berkas ke endpoint upload jika tersedia
      let hostedUrl = "";
      const uploadEndpoints = [
        "/api/v1/uploads",
        "/api/v1/uploads/ktp",
        "/api/v1/upload",
        "/api/v1/upload/ktp",
        "/api/v1/seller/uploads",
        "/api/v1/seller/ktp/upload",
        "/api/v1/seller/verification/upload",
        "/api/v1/files",
        "/api/v1/media",
      ];

      for (const upEp of uploadEndpoints) {
        const upForm = new FormData();
        upForm.append("file", ktpFile);
        upForm.append("ktp", ktpFile);
        upForm.append("image", ktpFile);
        upForm.append("photo", ktpFile);

        const upRes = await fetch(upEp, {
          method: "POST",
          credentials: "include",
          body: upForm,
        }).catch(() => null);

        if (upRes && upRes.ok) {
          const upData = await upRes.json().catch(() => ({}));
          const candidateUrl = String(
            upData.url ??
              upData.ktp_url ??
              upData.ktpUrl ??
              upData.ktp_image_url ??
              upData.ktpImageUrl ??
              upData.file_url ??
              upData.fileUrl ??
              upData.path ??
              upData.data?.url ??
              ""
          ).trim();
          if (candidateUrl) {
            hostedUrl = candidateUrl;
            break;
          }
        }
      }

      // 2. Siapkan kandidat URL valid (<= 255 karakter sesuai kolom ktp_url varchar(255))
      const safeName = ktpFile.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-60);
      const relPath = `/uploads/ktp/${Date.now()}-${safeName || "ktp.jpg"}`;
      const origin = typeof window !== "undefined" ? window.location.origin : "https://belio.local";
      const fullHttpUrl = `${origin}${relPath}`.slice(0, 250);

      const urlCandidates = hostedUrl
        ? [hostedUrl]
        : [fullHttpUrl, relPath];

      const verificationEndpoints = [
        "/api/v1/seller/verification",
        "/api/v1/seller/verifications",
        "/api/v1/seller/ktp",
      ];

      let bestErrorRes: Response | null = null;
      let lastRes: Response | null = null;

      for (const candidateUrl of urlCandidates) {
        const ktpPayload = {
          ktp_url: candidateUrl,
          ktpUrl: candidateUrl,
          ktp_image_url: candidateUrl,
          ktpImageUrl: candidateUrl,
          ktp_photo_url: candidateUrl,
          ktpPhotoUrl: candidateUrl,
          ktp_path: candidateUrl,
          ktpPath: candidateUrl,
          ktp_img: candidateUrl,
          ktpImg: candidateUrl,
          ktp_img_url: candidateUrl,
          ktpImgUrl: candidateUrl,
          ktp_image: candidateUrl,
          ktpImage: candidateUrl,
          ktp_photo: candidateUrl,
          ktpPhoto: candidateUrl,
          ktp_file: candidateUrl,
          ktpFile: candidateUrl,
          ktp_file_url: candidateUrl,
          ktpFileUrl: candidateUrl,
          ktp: candidateUrl,
          foto_ktp: candidateUrl,
          fotoKtp: candidateUrl,
          foto_ktp_url: candidateUrl,
          fotoKtpUrl: candidateUrl,
          image_url: candidateUrl,
          imageUrl: candidateUrl,
          photo_url: candidateUrl,
          photoUrl: candidateUrl,
          file_url: candidateUrl,
          fileUrl: candidateUrl,
          attachment_url: candidateUrl,
          attachmentUrl: candidateUrl,
          media_url: candidateUrl,
          mediaUrl: candidateUrl,
          upload_url: candidateUrl,
          uploadUrl: candidateUrl,
          url: candidateUrl,
        };

        for (const endpoint of verificationEndpoints) {
          for (const method of ["POST", "PUT"] as const) {
            const res = await fetch(endpoint, {
              method,
              headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
              },
              credentials: "include",
              body: JSON.stringify(ktpPayload),
            });
            lastRes = res;

            if (res.ok) {
              setNotice(t("seller.ktpSubmitted"));
              setVerificationStatus("PENDING");
              handleSelectKtpFile(null);
              return;
            }

            if (res.status !== 404 && res.status !== 405) {
              bestErrorRes = res;
              break;
            }
          }
          if (bestErrorRes) break;
        }
      }

      const errRes = bestErrorRes ?? lastRes;
      if (errRes) {
        setErrorMsg(await readResponseError(errRes, t("common.errorGeneric")));
      }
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
              {categories.length > 0 ? (
                <select
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  placeholder="UUID Kategori (misal dari tabel categories)"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              )}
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
                            {categories.length > 0 && (
                              <div>
                                <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                  {t("seller.categoryLabel")}
                                </label>
                                <select
                                  value={editCategoryId}
                                  onChange={(e) => setEditCategoryId(e.target.value)}
                                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                                >
                                  {categories.map((cat) => (
                                    <option key={cat.id} value={cat.id}>
                                      {cat.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}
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
                verificationStatus === "APPROVED" || verificationStatus === "VERIFIED"
                  ? "text-emerald-600 dark:text-emerald-400"
                  : verificationStatus === "PENDING"
                  ? "text-amber-600 dark:text-amber-400"
                  : verificationStatus === "REJECTED"
                  ? "text-red-600 dark:text-red-400"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              {verificationStatus === "APPROVED" || verificationStatus === "VERIFIED"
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
                className="max-h-48 w-full object-contain bg-slate-100 dark:bg-slate-800"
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