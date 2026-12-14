// "use client";

// import { useRouter } from "next/navigation";
// import { useCallback, useEffect, useState } from "react";
// import Navbar from "@/components/Navbar";

// type AdminProduct = {
//   id: string;
//   title: string;
//   category: string;
//   price_idr: number;
//   stock: number;
//   image_url?: string;
//   status: string;
//   takedown_reason?: string | null;
//   seller_name: string;
//   seller_email: string;
// };

// type AdminVerification = {
//   id: string;
//   seller_id: string;
//   evidence_url: string;
//   status: string;
//   reject_reason?: string | null;
//   updated_at: string;
//   seller_name: string;
//   seller_email: string;
// };

// export default function AdminPanelPage() {
//   const router = useRouter();
//   const [tab, setTab] = useState<"verifications" | "products" | "settings">("verifications");
//   const [products, setProducts] = useState<AdminProduct[]>([]);
//   const [verifications, setVerifications] = useState<AdminVerification[]>([]);
//   const [emailFilter, setEmailFilter] = useState("");
//   const [previewKtpUrl, setPreviewKtpUrl] = useState<string | null>(null);

//   const [smallSellerSharePct, setSmallSellerSharePct] = useState(40);
//   const [takedownReasons, setTakedownReasons] = useState<Record<string, string>>({});
//   const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});
//   const [loading, setLoading] = useState(true);
//   const [msg, setMsg] = useState("");
//   const [err, setErr] = useState("");

//   const loadAll = useCallback(async () => {
//     setLoading(true);
//     try {
//       const [pRes, vRes, sRes] = await Promise.all([
//         fetch("/api/v1/admin/products"),
//         fetch("/api/v1/admin/verifications"),
//         fetch("/api/v1/admin/promotion-settings"),
//       ]);

//       if (pRes.status === 401 || pRes.status === 403) {
//         router.push("/login");
//         return;
//       }

//       if (pRes.ok) {
//         const d = await pRes.json();
//         setProducts(d.items || []);
//       }
//       if (vRes.ok) {
//         const d = await vRes.json();
//         setVerifications(d.items || []);
//       }
//       if (sRes.ok) {
//         const d = await sRes.json();
//         if (d.setting) setSmallSellerSharePct(d.setting.small_seller_share_pct);
//       }
//     } finally {
//       setLoading(false);
//     }
//   }, [router]);

//   useEffect(() => {
//     loadAll();
//   }, [loadAll]);

//   async function handleReviewVerification(id: string, status: "Disetujui" | "Ditolak") {
//     setMsg("");
//     setErr("");
//     const reject_reason = rejectReasons[id] || "";
//     const res = await fetch(`/api/v1/admin/verifications/${id}`, {
//       method: "PATCH",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({ status, reject_reason }),
//     });
//     const d = await res.json();
//     if (!res.ok) {
//       setErr(d.error || "Gagal memproses verifikasi.");
//       return;
//     }
//     setMsg(`Pengajuan verifikasi ditandai "${status}".`);
//     loadAll();
//   }

//   async function handleTakedown(id: string) {
//     setMsg("");
//     setErr("");
//     const reason = takedownReasons[id] || "";
//     const res = await fetch(`/api/v1/admin/products/${id}/takedown`, {
//       method: "PATCH",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({ reason }),
//     });
//     const d = await res.json();
//     if (!res.ok) {
//       setErr(d.error || "Gagal melakukan takedown produk.");
//       return;
//     }
//     setMsg("Produk berhasil diturunkan dari katalog publik.");
//     loadAll();
//   }

//   async function handleRestore(id: string) {
//     setMsg("");
//     setErr("");
//     const res = await fetch(`/api/v1/admin/products/${id}/restore`, {
//       method: "PATCH",
//     });
//     if (!res.ok) {
//       setErr("Gagal memulihkan produk.");
//       return;
//     }
//     setMsg("Produk dipulihkan kembali ke katalog.");
//     loadAll();
//   }

//   async function handleSaveQuota(e: React.FormEvent) {
//     e.preventDefault();
//     setMsg("");
//     setErr("");
//     const res = await fetch("/api/v1/admin/promotion-settings", {
//       method: "PATCH",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({
//         id: 1,
//         small_seller_share_pct: Number(smallSellerSharePct),
//       }),
//     });
//     const d = await res.json();
//     if (!res.ok) {
//       setErr(d.error || "Gagal menyimpan kuota promosi.");
//       return;
//     }
//     setMsg("Pengaturan kuota promosi UMKM mahasiswa berhasil disimpan.");
//   }

//   const pendingVerifications = verifications.filter((v) => v.status === "Menunggu").length;

//   const filteredVerifications = verifications.filter((v) =>
//     v.seller_email.toLowerCase().includes(emailFilter.trim().toLowerCase())
//   );

//   const filteredProducts = products.filter((p) =>
//     p.seller_email.toLowerCase().includes(emailFilter.trim().toLowerCase())
//   );

//   return (
//     <div className="min-h-screen bg-slate-50 flex flex-col">
//       <Navbar />
//       <main className="max-w-6xl w-full mx-auto px-4 py-8 space-y-6 flex-1">
//         <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
//           <div>
//             <h1 className="text-2xl font-bold text-slate-900">Panel Moderasi Admin</h1>
//             <p className="text-sm text-slate-500">
//               Verifikasi foto KTP penjual kampus, moderasi listing produk, dan atur keadilan kuota promosi.
//             </p>
//           </div>

//           {tab !== "settings" && (
//             <input
//               type="search"
//               placeholder="Filter berdasarkan email penjual..."
//               value={emailFilter}
//               onChange={(e) => setEmailFilter(e.target.value)}
//               className="w-full sm:w-72 bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B2447]"
//             />
//           )}
//         </div>

//         <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
//           {[
//             {
//               key: "verifications",
//               label: `Verifikasi KTP Penjual (${verifications.length})${
//                 pendingVerifications > 0 ? ` · ${pendingVerifications} Menunggu` : ""
//               }`,
//             },
//             { key: "products", label: `Moderasi Produk (${products.length})` },
//             { key: "settings", label: "Kuota Promosi" },
//           ].map((t) => (
//             <button
//               key={t.key}
//               type="button"
//               onClick={() => {
//                 setTab(t.key as typeof tab);
//                 setMsg("");
//                 setErr("");
//               }}
//               className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition ${
//                 tab === t.key
//                   ? "bg-[#0B2447] text-white shadow-2xs"
//                   : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
//               }`}
//             >
//               {t.label}
//             </button>
//           ))}
//         </div>

//         {msg && (
//           <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm px-4 py-3 rounded-xl">
//             {msg}
//           </div>
//         )}
//         {err && (
//           <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
//             {err}
//           </div>
//         )}

//         {loading ? (
//           <div className="bg-white border border-slate-200 rounded-2xl p-8 animate-pulse h-48" />
//         ) : tab === "verifications" ? (
//           <div className="space-y-4">
//             {filteredVerifications.length === 0 ? (
//               <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
//                 Tidak ada pengajuan verifikasi penjual yang sesuai dengan filter email.
//               </div>
//             ) : (
//               filteredVerifications.map((v) => (
//                 <div
//                   key={v.id}
//                   className="bg-white border border-slate-200 rounded-2xl p-5 grid md:grid-cols-[240px_1fr] gap-5 items-start shadow-2xs"
//                 >
//                   {/* Preview Gambar KTP */}
//                   <div className="space-y-2">
//                     <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-100 h-40 flex items-center justify-center">
//                       {v.evidence_url ? (
//                         <img
//                           src={v.evidence_url}
//                           alt={`KTP ${v.seller_name}`}
//                           className="w-full h-full object-cover cursor-pointer hover:opacity-90 transition"
//                           onClick={() => setPreviewKtpUrl(v.evidence_url)}
//                         />
//                       ) : (
//                         <span className="text-xs text-slate-400">Tidak ada gambar KTP</span>
//                       )}
//                     </div>
//                     {v.evidence_url && (
//                       <button
//                         type="button"
//                         onClick={() => setPreviewKtpUrl(v.evidence_url)}
//                         className="w-full text-center text-xs font-semibold text-[#0B2447] bg-blue-50/70 hover:bg-teal-100 py-1.5 rounded-lg cursor-pointer"
//                       >
//                         Perbesar Gambar KTP
//                       </button>
//                     )}
//                   </div>

//                   {/* Detail & Kontrol Verifikasi */}
//                   <div className="space-y-3">
//                     <div className="flex flex-wrap items-center justify-between gap-2">
//                       <div>
//                         <h3 className="font-bold text-sm text-slate-900">{v.seller_name}</h3>
//                         <p className="text-xs text-slate-600 font-medium">{v.seller_email}</p>
//                         <p className="text-[11px] text-slate-400 mt-0.5">
//                           Diperbarui: {new Date(v.updated_at).toLocaleString("id-ID")}
//                         </p>
//                       </div>
//                       <span
//                         className={`text-xs font-bold px-3 py-1 rounded-full ${
//                           v.status === "Disetujui"
//                             ? "bg-emerald-100 text-emerald-800"
//                             : v.status === "Ditolak"
//                             ? "bg-red-100 text-red-700"
//                             : "bg-amber-100 text-amber-800"
//                         }`}
//                       >
//                         {v.status}
//                       </span>
//                     </div>

//                     {v.reject_reason && (
//                       <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
//                         Alasan penolakan: {v.reject_reason}
//                       </p>
//                     )}

//                     <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
//                       <button
//                         type="button"
//                         onClick={() => handleReviewVerification(v.id, "Disetujui")}
//                         className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
//                       >
//                         Setujui Verifikasi
//                       </button>
//                       <input
//                         type="text"
//                         placeholder="Alasan penolakan (jika ditolak)..."
//                         value={rejectReasons[v.id] || ""}
//                         onChange={(e) =>
//                           setRejectReasons((r) => ({ ...r, [v.id]: e.target.value }))
//                         }
//                         className="flex-1 min-w-[200px] border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-900"
//                       />
//                       <button
//                         type="button"
//                         onClick={() => handleReviewVerification(v.id, "Ditolak")}
//                         className="border border-red-300 bg-red-50 hover:bg-red-100 text-red-700 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
//                       >
//                         Tolak
//                       </button>
//                     </div>
//                   </div>
//                 </div>
//               ))
//             )}
//           </div>
//         ) : tab === "products" ? (
//           <div className="space-y-3">
//             {filteredProducts.length === 0 ? (
//               <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
//                 Tidak ada produk yang cocok dengan filter email penjual.
//               </div>
//             ) : (
//               filteredProducts.map((p) => (
//                 <div
//                   key={p.id}
//                   className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-2xs"
//                 >
//                   <div className="space-y-1">
//                     <div className="flex items-center gap-2 flex-wrap">
//                       <h3 className="font-bold text-sm text-slate-900">{p.title}</h3>
//                       <span
//                         className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
//                           p.status === "active"
//                             ? "bg-emerald-50 text-emerald-700"
//                             : "bg-red-50 text-red-700"
//                         }`}
//                       >
//                         {p.status === "active" ? "Aktif" : "Diturunkan"}
//                       </span>
//                     </div>
//                     <p className="text-xs text-slate-600">
//                       Penjual: <strong>{p.seller_name}</strong> ({p.seller_email}) ·{" "}
//                       {p.category} · Rp {p.price_idr.toLocaleString("id-ID")}
//                     </p>
//                     {p.takedown_reason && (
//                       <p className="text-xs text-red-600 font-medium">
//                         Alasan takedown: {p.takedown_reason}
//                       </p>
//                     )}
//                   </div>

//                   <div className="flex flex-wrap items-center gap-2">
//                     {p.status === "active" ? (
//                       <>
//                         <input
//                           type="text"
//                           placeholder="Alasan penurunan..."
//                           value={takedownReasons[p.id] || ""}
//                           onChange={(e) =>
//                             setTakedownReasons((r) => ({ ...r, [p.id]: e.target.value }))
//                           }
//                           className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
//                         />
//                         <button
//                           type="button"
//                           onClick={() => handleTakedown(p.id)}
//                           className="bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
//                         >
//                           Takedown
//                         </button>
//                       </>
//                     ) : (
//                       <button
//                         type="button"
//                         onClick={() => handleRestore(p.id)}
//                         className="bg-[#0B2447] hover:bg-[#13315C] text-amber-300 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
//                       >
//                         Pulihkan Produk
//                       </button>
//                     )}
//                   </div>
//                 </div>
//               ))
//             )}
//           </div>
//         ) : (
//           <form
//             onSubmit={handleSaveQuota}
//             className="bg-white border border-slate-200 rounded-2xl p-6 max-w-lg space-y-4 shadow-2xs"
//           >
//             <h2 className="font-bold text-slate-900">Kuota Promosi UMKM Mahasiswa</h2>
//             <p className="text-xs text-slate-500">
//               Menjamin visibilitas adil bagi penjual mahasiswa skala kecil di etalase promosi kampus.
//             </p>
//             <div>
//               <label className="block text-xs font-semibold text-slate-700 mb-1">
//                 Persentase Slot Penjual Kecil (%)
//               </label>
//               <input
//                 type="number"
//                 min={0}
//                 max={100}
//                 value={smallSellerSharePct}
//                 onChange={(e) => setSmallSellerSharePct(Number(e.target.value))}
//                 className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900"
//               />
//             </div>
//             <button
//               type="submit"
//               className="bg-[#0B2447] hover:bg-[#13315C] text-amber-300 font-semibold px-4 py-2 rounded-xl text-xs cursor-pointer"
//             >
//               Simpan Pengaturan Kuota
//             </button>
//           </form>
//         )}
//       </main>

//       {/* Modal Perbesar Gambar KTP */}
//       {previewKtpUrl && (
//         <div
//           className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
//           onClick={() => setPreviewKtpUrl(null)}
//         >
//           <div
//             className="bg-white rounded-2xl max-w-2xl w-full p-4 space-y-3 shadow-2xl"
//             onClick={(e) => e.stopPropagation()}
//           >
//             <div className="flex items-center justify-between border-b border-slate-100 pb-2">
//               <h3 className="font-bold text-sm text-slate-900">Pratinjau Dokumen KTP Penjual</h3>
//               <button
//                 type="button"
//                 onClick={() => setPreviewKtpUrl(null)}
//                 className="text-xs font-bold text-slate-500 hover:text-slate-900 px-2 py-1 cursor-pointer"
//               >
//                 Tutup
//               </button>
//             </div>
//             <div className="max-h-[75vh] overflow-auto flex justify-center bg-slate-100 rounded-xl p-2">
//               <img
//                 src={previewKtpUrl}
//                 alt="Dokumen KTP Penjual"
//                 className="max-w-full max-h-[70vh] object-contain rounded-lg"
//               />
//             </div>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }


"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/I18nProvider";
import { formatCurrencyIdr } from "@/lib/i18n";

interface VerificationItem {
  id: string;
  seller_email: string;
  ktp_url?: string;
  status: string;
}

interface AdminProduct {
  id: string;
  title: string;
  price: number;
  seller_email?: string;
  image_url?: string;
}

export default function AdminPage() {
  const { t, locale } = useI18n();
  const [tab, setTab] = useState<"verifications" | "products">("verifications");
  const [filterEmail, setFilterEmail] = useState("");
  const [verifications, setVerifications] = useState<VerificationItem[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [notice, setNotice] = useState("");

  async function loadData() {
    if (tab === "verifications") {
      const res = await fetch("/api/v1/admin/verifications", { credentials: "include" });
      const data = res.ok ? await res.json() : [];
      setVerifications(Array.isArray(data) ? data : data.verifications ?? []);
    } else {
      const params = filterEmail.trim()
        ? `?seller_email=${encodeURIComponent(filterEmail.trim())}`
        : "";
      const res = await fetch(`/api/v1/products${params}`, { credentials: "include" });
      const data = res.ok ? await res.json() : [];
      setProducts(Array.isArray(data) ? data : data.products ?? []);
    }
  }

  useEffect(() => {
    loadData();
  }, [tab, filterEmail]);

  async function reviewVerification(id: string, decision: "approved" | "rejected") {
    const res = await fetch(`/api/v1/admin/verifications/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status: decision }),
    });
    if (res.ok) {
      setNotice(t("admin.actionSuccess"));
      loadData();
    }
  }

  async function removeProduct(id: string) {
    const res = await fetch(`/api/v1/admin/products/${id}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (res.ok) {
      setNotice(t("admin.actionSuccess"));
      loadData();
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-bold text-[#0B2447] dark:text-amber-400">
        {t("admin.title")}
      </h1>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("verifications")}
            className={`rounded-xl px-4 py-2 text-xs font-bold ${
              tab === "verifications"
                ? "bg-[#0B2447] text-amber-400 dark:bg-amber-400 dark:text-[#0B2447]"
                : "border border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            }`}
          >
            {t("admin.tabVerifications")}
          </button>
          <button
            type="button"
            onClick={() => setTab("products")}
            className={`rounded-xl px-4 py-2 text-xs font-bold ${
              tab === "products"
                ? "bg-[#0B2447] text-amber-400 dark:bg-amber-400 dark:text-[#0B2447]"
                : "border border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            }`}
          >
            {t("admin.tabProducts")}
          </button>
        </div>

        <input
          type="email"
          value={filterEmail}
          onChange={(e) => setFilterEmail(e.target.value)}
          placeholder={t("admin.filterEmailPlaceholder")}
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 sm:w-72"
        />
      </div>

      {notice && (
        <div className="mb-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {tab === "verifications" ? (
        verifications.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t("admin.noVerifications")}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {verifications
              .filter((v) =>
                filterEmail ? v.seller_email.toLowerCase().includes(filterEmail.toLowerCase()) : true
              )
              .map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <p className="font-bold text-[#0B2447] dark:text-white">{item.seller_email}</p>
                  {item.ktp_url && (
                    <div className="mt-3">
                      <p className="mb-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {t("admin.ktpPreview")}
                      </p>
                      <img
                        src={item.ktp_url}
                        alt={t("admin.ktpPreview")}
                        className="max-h-48 w-full rounded-xl border border-slate-200 object-contain dark:border-slate-700"
                      />
                    </div>
                  )}
                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => reviewVerification(item.id, "approved")}
                      className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
                    >
                      {t("admin.approve")}
                    </button>
                    <button
                      type="button"
                      onClick={() => reviewVerification(item.id, "rejected")}
                      className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white"
                    >
                      {t("admin.reject")}
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )
      ) : products.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">{t("admin.noProducts")}</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <div
              key={product.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                {product.image_url && (
                  <img
                    src={product.image_url}
                    alt={product.title}
                    className="mb-3 h-36 w-full rounded-xl object-cover"
                  />
                )}
                <h2 className="font-bold text-[#0B2447] dark:text-white">{product.title}</h2>
                <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">
                  {formatCurrencyIdr(product.price, locale)}
                </p>
                {product.seller_email && (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {product.seller_email}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => removeProduct(product.id)}
                className="mt-4 rounded-xl bg-red-600 py-2 text-xs font-bold text-white hover:bg-red-700"
              >
                {t("admin.removeProduct")}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}