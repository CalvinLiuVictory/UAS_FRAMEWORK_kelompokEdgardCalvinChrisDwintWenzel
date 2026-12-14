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
  seller_id: string;
  seller_email: string;
}

interface CategoryItem {
  id: string;
  name: string;
}

interface IncomingOrder {
  id: string;
  total_amount: number;
  payment_method: string;
  status: "PENDING" | "ACCEPTED" | "READY" | "RECEIVED" | "CANCELLED";
}

function parseNumber(val: unknown, fallback = 0): number {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string" && val.trim() !== "") {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function normalizeSellerProducts(payload: unknown): SellerProduct[] {
  let list: unknown[] = [];
  if (Array.isArray(payload)) list = payload;
  else if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.items)) list = obj.items;
    else if (Array.isArray(obj.products)) list = obj.products;
    else if (Array.isArray(obj.data)) list = obj.data;
    else if (obj.data && typeof obj.data === "object") {
      const nested = obj.data as Record<string, unknown>;
      if (Array.isArray(nested.items)) list = nested.items;
      else if (Array.isArray(nested.products)) list = nested.products;
    }
  }

  return list.map((raw) => {
    const item = (raw ?? {}) as Record<string, unknown>;
    const sellerObj =
      item.seller && typeof item.seller === "object"
        ? (item.seller as Record<string, unknown>)
        : undefined;

    return {
      id: String(item.id ?? item.ID ?? ""),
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
      seller_id: String(
        item.sellerId ?? item.seller_id ?? sellerObj?.id ?? ""
      ),
      seller_email: String(
        item.sellerEmail ?? item.seller_email ?? sellerObj?.email ?? ""
      ),
    };
  });
}

function normalizeCategories(payload: unknown): CategoryItem[] {
  let list: unknown[] = [];
  if (Array.isArray(payload)) list = payload;
  else if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.items)) list = obj.items;
    else if (Array.isArray(obj.categories)) list = obj.categories;
    else if (Array.isArray(obj.data)) list = obj.data;
  }

  return list
    .map((raw) => {
      const c = (raw ?? {}) as Record<string, unknown>;
      return {
        id: String(c.id ?? c.ID ?? ""),
        name: String(c.name ?? c.title ?? c.Name ?? ""),
      };
    })
    .filter((c) => c.id !== "" && c.name !== "");
}

function normalizeIncomingOrders(payload: unknown): IncomingOrder[] {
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
    return {
      id: String(o.id ?? o.ID ?? ""),
      total_amount: parseNumber(
        o.totalIdr ?? o.total_idr ?? o.totalAmount ?? o.total_amount ?? o.total,
        0
      ),
      payment_method: String(o.paymentMethod ?? o.payment_method ?? "COD"),
      status: String(o.status ?? "PENDING") as IncomingOrder["status"],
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
  const [savingEdit, setSavingEdit] = useState(false);

  // Form KTP
  const [ktpFile, setKtpFile] = useState<File | null>(null);
  const [submittingKtp, setSubmittingKtp] = useState(false);

  const loadData = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const meRes = await fetch("/api/v1/auth/me", { credentials: "include" });
      const meData = meRes.ok ? await meRes.json().catch(() => ({})) : {};
      const userObj = (meData?.user ?? meData ?? {}) as Record<string, unknown>;
      const myId = String(userObj.id ?? userObj.ID ?? "");
      const myEmail = String(userObj.email ?? "").toLowerCase();

      let loadedProducts: SellerProduct[] = [];

      const sellerProdRes = await fetch("/api/v1/seller/products", {
        credentials: "include",
      }).catch(() => null);

      if (sellerProdRes && sellerProdRes.ok) {
        const sellerProdData = await sellerProdRes.json().catch(() => []);
        loadedProducts = normalizeSellerProducts(sellerProdData);
      }

      if (loadedProducts.length === 0) {
        const queryUrl = myEmail
          ? `/api/v1/products?seller_email=${encodeURIComponent(myEmail)}`
          : "/api/v1/products";
        const allProdRes = await fetch(queryUrl, { credentials: "include" }).catch(() => null);
        if (allProdRes && allProdRes.ok) {
          const allProdData = await allProdRes.json().catch(() => []);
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

      setProducts(loadedProducts);

      const [catRes, ordRes] = await Promise.all([
        fetch("/api/v1/categories", { credentials: "include" }).catch(() => null),
        fetch("/api/v1/orders", { credentials: "include" }).catch(() => null),
      ]);

      if (catRes && catRes.ok) {
        const catData = await catRes.json().catch(() => []);
        const normalizedCats = normalizeCategories(catData);
        setCategories(normalizedCats);
        if (normalizedCats.length > 0) {
          setCategoryId((prev) => prev || normalizedCats[0].id);
        }
      }

      if (ordRes && ordRes.ok) {
        const ordData = await ordRes.json().catch(() => []);
        setOrders(normalizeIncomingOrders(ordData));
      }
    } finally {
      setLoadingProducts(false);
    }
  }, []);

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
  }

  function cancelEditing() {
    setEditingId(null);
  }

  async function handleSaveEdit(productId: string) {
    setNotice("");
    setErrorMsg("");
    setSavingEdit(true);

    const numericPrice = Math.max(0, Number(editPrice) || 0);
    const numericStock = Math.max(0, Number(editStock) || 0);

    const payload = {
      title: editTitle.trim(),
      priceIdr: numericPrice,
      price_idr: numericPrice,
      price: numericPrice,
      stock: numericStock,
      description: editDescription.trim(),
    };

    try {
      let lastRes: Response | null = null;
      for (const method of ["PATCH", "PUT"] as const) {
        const res = await fetch(`/api/v1/products/${encodeURIComponent(productId)}`, {
          method,
          headers: { "Content-Type": "application/json" },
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
        if (res.status !== 405) break;
      }

      if (lastRes) {
        const errData = await lastRes.json().catch(() => ({}));
        setErrorMsg(
          errData.message || errData.error || `${t("common.errorGeneric")} (HTTP ${lastRes.status})`
        );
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

    const numericPrice = Math.max(0, Number(price) || 0);
    const numericStock = Math.max(0, Number(stock) || 0);

    try {
      const payload: Record<string, unknown> = {
        title: title.trim(),
        priceIdr: numericPrice,
        price_idr: numericPrice,
        price: numericPrice,
        stock: numericStock,
        description: description.trim(),
      };

      if (categoryId) {
        payload.categoryId = categoryId;
        payload.category_id = categoryId;
      }

      if (imageUrl.trim()) {
        payload.imageUrl = imageUrl.trim();
        payload.image_url = imageUrl.trim();
      }

      const res = await fetch("/api/v1/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setErrorMsg(errData.message || errData.error || t("common.errorGeneric"));
        return;
      }

      setNotice(t("seller.productAdded"));
      setTitle("");
      setPrice("");
      setStock("10");
      setDescription("");
      setImageUrl("");
      loadData();
    } catch {
      setErrorMsg(t("common.errorGeneric"));
    } finally {
      setSubmittingProduct(false);
    }
  }

  async function updateOrderStatus(orderId: string, status: string) {
    setNotice("");
    setErrorMsg("");
    const res = await fetch(`/api/v1/orders/${orderId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      loadData();
    } else {
      setErrorMsg(t("common.errorGeneric"));
    }
  }

  async function handleUploadKtp(e: React.FormEvent) {
    e.preventDefault();
    if (!ktpFile) return;
    setNotice("");
    setErrorMsg("");
    setSubmittingKtp(true);
    try {
      const formData = new FormData();
      formData.append("file", ktpFile);
      formData.append("ktp", ktpFile);
      const res = await fetch("/api/v1/seller/verification", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      if (res.ok) {
        setNotice(t("seller.ktpSubmitted"));
        setKtpFile(null);
      } else {
        setErrorMsg(t("common.errorGeneric"));
      }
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
          onClick={() => setActiveTab("products")}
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
          onClick={() => setActiveTab("orders")}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === "orders"
              ? "bg-[#0B2447] text-amber-400 dark:bg-amber-400 dark:text-[#0B2447]"
              : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          }`}
        >
          {t("seller.tabOrders")}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("verification")}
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

            {categories.length > 0 && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {t("seller.categoryLabel")}
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="">{t("seller.selectCategory")}</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {t("seller.priceLabel")}
                </label>
                <input
                  type="number"
                  required
                  min={0}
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
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                  {t("seller.priceLabel")}
                                </label>
                                <input
                                  type="number"
                                  min={0}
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

          {orders.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              {t("seller.noOrdersYet")}
            </div>
          ) : (
            orders.map((order) => {
              const statusKey = `order.status.${order.status}` as TranslationKey;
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
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                    {t("orders.paymentLabel")}: {order.payment_method} —{" "}
                    <strong>{formatCurrencyIdr(order.total_amount, locale)}</strong>
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(order.id, "ACCEPTED")}
                      className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-[#0B2447] hover:bg-amber-300"
                    >
                      {t("seller.acceptOrder")}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(order.id, "READY")}
                      className="rounded-lg bg-[#0B2447] px-3 py-1.5 text-xs font-bold text-amber-400 hover:bg-[#103160]"
                    >
                      {t("seller.markReady")}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(order.id, "RECEIVED")}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      {t("seller.markReceived")}
                    </button>
                  </div>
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
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {t("seller.ktpFileLabel")}
            </label>
            <input
              type="file"
              accept="image/*"
              required
              onChange={(e) => setKtpFile(e.target.files?.[0] ?? null)}
              className="w-full text-xs text-slate-700 dark:text-slate-200"
            />
          </div>
          <button
            type="submit"
            disabled={submittingKtp}
            className="rounded-xl bg-[#0B2447] px-5 py-2.5 text-xs font-bold text-amber-400 transition hover:bg-[#103160] disabled:opacity-60 dark:bg-amber-400 dark:text-[#0B2447] dark:hover:bg-amber-300"
          >
            {submittingKtp ? t("common.loading") : t("seller.submitKtpBtn")}
          </button>
        </form>
      )}
    </div>
  );
}