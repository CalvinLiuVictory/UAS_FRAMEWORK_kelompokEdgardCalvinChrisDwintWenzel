// // "use client";

// // import { useRouter } from "next/navigation";
// // import { useCallback, useEffect, useState } from "react";
// // import Navbar from "@/components/Navbar";
// // import { CAMPUS_CATEGORIES } from "@/lib/categories";

// // type SellerProduct = {
// //   id: string;
// //   title: string;
// //   description: string;
// //   category: string;
// //   price_idr: number;
// //   stock: number;
// //   image_url: string;
// //   status: string;
// //   takedown_reason?: string | null;
// // };

// // type SellerOrder = {
// //   id: string;
// //   buyer_name: string;
// //   buyer_email: string;
// //   handover_label: string;
// //   payment_method: string;
// //   total_idr: number;
// //   status: string;
// //   notes: string;
// //   created_at: string;
// //   items: { id: string; product_title: string; qty: number; unit_price_idr: number }[];
// // };

// // type SellerVerification = {
// //   id: string;
// //   evidence_url: string;
// //   status: string;
// //   reject_reason?: string | null;
// //   updated_at: string;
// // };

// // type SellerPromotion = {
// //   id: string;
// //   product_id: string;
// //   product_title: string;
// //   starts_at: string;
// //   ends_at: string;
// //   status: string;
// // };

// // export default function SellerDashboardPage() {
// //   const router = useRouter();
// //   const [tab, setTab] = useState<"products" | "orders" | "verification" | "promotions">("products");

// //   const [products, setProducts] = useState<SellerProduct[]>([]);
// //   const [orders, setOrders] = useState<SellerOrder[]>([]);
// //   const [buyerEmailFilter, setBuyerEmailFilter] = useState("");
// //   const [verification, setVerification] = useState<SellerVerification | null>(null);
// //   const [promotions, setPromotions] = useState<SellerPromotion[]>([]);

// //   // Form produk
// //   const [editingId, setEditingId] = useState<string | null>(null);
// //   const [title, setTitle] = useState("");
// //   const [description, setDescription] = useState("");
// //   const [category, setCategory] = useState<string>(CAMPUS_CATEGORIES[0]);
// //   const [priceIDR, setPriceIDR] = useState("25000");
// //   const [stock, setStock] = useState("5");
// //   const [imageURL, setImageURL] = useState("");
// //   const [uploadingProductImg, setUploadingProductImg] = useState(false);

// //   // Form verifikasi KTP (Upload File)
// //   const [ktpFile, setKtpFile] = useState<File | null>(null);
// //   const [ktpPreview, setKtpPreview] = useState<string>("");
// //   const [uploadingKtp, setUploadingKtp] = useState(false);

// //   // Form promosi
// //   const [promoProductID, setPromoProductID] = useState("");
// //   const [promoDays, setPromoDays] = useState("7");

// //   const [loading, setLoading] = useState(true);
// //   const [msg, setMsg] = useState("");
// //   const [err, setErr] = useState("");

// //   const loadAll = useCallback(async () => {
// //     setLoading(true);
// //     try {
// //       const [pRes, oRes, vRes, prRes] = await Promise.all([
// //         fetch("/api/v1/seller/products"),
// //         fetch("/api/v1/seller/orders"),
// //         fetch("/api/v1/seller/verification"),
// //         fetch("/api/v1/seller/promotions"),
// //       ]);

// //       if (pRes.status === 401 || pRes.status === 403) {
// //         router.push("/login");
// //         return;
// //       }

// //       if (pRes.ok) {
// //         const d = await pRes.json();
// //         const items: SellerProduct[] = d.items || [];
// //         setProducts(items);
// //         if (items.length > 0 && !promoProductID) {
// //           setPromoProductID(items[0].id);
// //         }
// //       }
// //       if (oRes.ok) {
// //         const d = await oRes.json();
// //         setOrders(d.orders || []);
// //       }
// //       if (vRes.ok) {
// //         const d = await vRes.json();
// //         setVerification(d.verification || null);
// //       }
// //       if (prRes.ok) {
// //         const d = await prRes.json();
// //         setPromotions(d.items || []);
// //       }
// //     } finally {
// //       setLoading(false);
// //     }
// //   }, [router, promoProductID]);

// //   useEffect(() => {
// //     loadAll();
// //   }, [loadAll]);

// //   function resetProductForm() {
// //     setEditingId(null);
// //     setTitle("");
// //     setDescription("");
// //     setCategory(CAMPUS_CATEGORIES[0]);
// //     setPriceIDR("25000");
// //     setStock("5");
// //     setImageURL("");
// //   }

// //   function startEditProduct(p: SellerProduct) {
// //     setEditingId(p.id);
// //     setTitle(p.title);
// //     setDescription(p.description);
// //     setCategory(p.category);
// //     setPriceIDR(String(p.price_idr));
// //     setStock(String(p.stock));
// //     setImageURL(p.image_url);
// //     setMsg("");
// //     setErr("");
// //   }

// //   async function handleProductFileChange(e: React.ChangeEvent<HTMLInputElement>) {
// //     const file = e.target.files?.[0];
// //     if (!file) return;
// //     setErr("");
// //     setUploadingProductImg(true);
// //     try {
// //       const fd = new FormData();
// //       fd.append("image_file", file);
// //       const res = await fetch("/api/v1/seller/products/upload-image", {
// //         method: "POST",
// //         body: fd,
// //       });
// //       const d = await res.json();
// //       if (!res.ok) {
// //         setErr(d.error || "Gagal mengunggah foto produk.");
// //         return;
// //       }
// //       setImageURL(d.image_url);
// //       setMsg("Foto produk berhasil diunggah.");
// //     } finally {
// //       setUploadingProductImg(false);
// //     }
// //   }

// //   async function handleSaveProduct(e: React.FormEvent) {
// //     e.preventDefault();
// //     setMsg("");
// //     setErr("");

// //     const payload = {
// //       title: title.trim(),
// //       description: description.trim(),
// //       category,
// //       price_idr: Number(priceIDR),
// //       stock: Number(stock),
// //       image_url: imageURL.trim(),
// //     };

// //     const url = editingId ? `/api/v1/seller/products/${editingId}` : "/api/v1/seller/products";
// //     const method = editingId ? "PATCH" : "POST";

// //     const res = await fetch(url, {
// //       method,
// //       headers: { "Content-Type": "application/json" },
// //       body: JSON.stringify(payload),
// //     });
// //     const d = await res.json();
// //     if (!res.ok) {
// //       setErr(d.error || "Gagal menyimpan produk.");
// //       return;
// //     }

// //     setMsg(editingId ? "Produk berhasil diperbarui." : "Produk baru berhasil diterbitkan.");
// //     resetProductForm();
// //     loadAll();
// //   }

// //   async function handleDeleteProduct(id: string) {
// //     setMsg("");
// //     setErr("");
// //     const res = await fetch(`/api/v1/seller/products/${id}`, { method: "DELETE" });
// //     if (!res.ok) {
// //       setErr("Gagal menghapus produk.");
// //       return;
// //     }
// //     setMsg("Produk telah dihapus dari katalog.");
// //     loadAll();
// //   }

// //   async function handleOrderStatus(orderId: string, status: string) {
// //     setMsg("");
// //     setErr("");
// //     const res = await fetch(`/api/v1/seller/orders/${orderId}/status`, {
// //       method: "PATCH",
// //       headers: { "Content-Type": "application/json" },
// //       body: JSON.stringify({ status }),
// //     });
// //     const d = await res.json();
// //     if (!res.ok) {
// //       setErr(d.error || "Gagal memperbarui status pesanan.");
// //       return;
// //     }
// //     setMsg(`Status pesanan diperbarui menjadi "${status}".`);
// //     loadAll();
// //   }

// //   function handleKtpFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
// //     const file = e.target.files?.[0] || null;
// //     setKtpFile(file);
// //     if (file) {
// //       setKtpPreview(URL.createObjectURL(file));
// //     } else {
// //       setKtpPreview("");
// //     }
// //   }

// //   async function handleUploadKtp(e: React.FormEvent) {
// //     e.preventDefault();
// //     setMsg("");
// //     setErr("");
// //     if (!ktpFile) {
// //       setErr("Pilih file gambar KTP (JPG, PNG, atau WebP) terlebih dahulu.");
// //       return;
// //     }
// //     setUploadingKtp(true);
// //     try {
// //       const fd = new FormData();
// //       fd.append("ktp_file", ktpFile);
// //       const res = await fetch("/api/v1/seller/verification/upload", {
// //         method: "POST",
// //         body: fd,
// //       });
// //       const d = await res.json();
// //       if (!res.ok) {
// //         setErr(d.error || "Gagal mengunggah foto KTP.");
// //         return;
// //       }
// //       setMsg("Foto KTP berhasil diunggah dan sedang menunggu verifikasi admin.");
// //       setKtpFile(null);
// //       setKtpPreview("");
// //       loadAll();
// //     } finally {
// //       setUploadingKtp(false);
// //     }
// //   }

// //   async function handleCreatePromotion(e: React.FormEvent) {
// //     e.preventDefault();
// //     setMsg("");
// //     setErr("");
// //     const res = await fetch("/api/v1/seller/promotions", {
// //       method: "POST",
// //       headers: { "Content-Type": "application/json" },
// //       body: JSON.stringify({
// //         product_id: promoProductID,
// //         duration_days: Number(promoDays),
// //       }),
// //     });
// //     const d = await res.json();
// //     if (!res.ok) {
// //       setErr(d.error || "Gagal mengaktifkan promosi.");
// //       return;
// //     }
// //     setMsg("Promosi produk aktif!");
// //     loadAll();
// //   }

// //   const actionableOrdersCount = orders.filter(
// //     (o) => o.status === "Menunggu" || o.status === "Menunggu Pembayaran"
// //   ).length;

// //   const filteredOrders = orders.filter((o) =>
// //     o.buyer_email.toLowerCase().includes(buyerEmailFilter.trim().toLowerCase())
// //   );

// //   return (
// //     <div className="min-h-screen bg-slate-50 flex flex-col">
// //       <Navbar />
// //       <main className="max-w-6xl w-full mx-auto px-4 py-8 space-y-6 flex-1">
// //         <div className="flex flex-wrap items-center justify-between gap-4">
// //           <div>
// //             <h1 className="text-2xl font-bold text-slate-900">Dashboard Penjual</h1>
// //             <p className="text-sm text-slate-500">
// //               Kelola etalase produk kampus, proses pesanan COD & transfer, unggah KTP verifikasi, dan promosi.
// //             </p>
// //           </div>
// //           {verification?.status === "Disetujui" ? (
// //             <span className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold px-3.5 py-1.5 rounded-full">
// //               Penjual Terverifikasi KTP
// //             </span>
// //           ) : (
// //             <button
// //               type="button"
// //               onClick={() => setTab("verification")}
// //               className="bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 text-xs font-bold px-3.5 py-1.5 rounded-full cursor-pointer"
// //             >
// //               {verification?.status === "Menunggu"
// //                 ? "Verifikasi KTP: Menunggu Admin"
// //                 : "Unggah KTP untuk Verifikasi"}
// //             </button>
// //           )}
// //         </div>

// //         {/* Tabs */}
// //         <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
// //           {[
// //             { key: "products", label: `Produk Saya (${products.length})` },
// //             {
// //               key: "orders",
// //               label: `Pesanan Masuk (${orders.length})${
// //                 actionableOrdersCount > 0 ? ` · ${actionableOrdersCount} Perlu Aksi` : ""
// //               }`,
// //             },
// //             { key: "verification", label: "Verifikasi KTP Penjual" },
// //             { key: "promotions", label: `Promosi (${promotions.length})` },
// //           ].map((t) => (
// //             <button
// //               key={t.key}
// //               type="button"
// //               onClick={() => {
// //                 setTab(t.key as typeof tab);
// //                 setMsg("");
// //                 setErr("");
// //               }}
// //               className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition ${
// //                 tab === t.key
// //                   ? "bg-[#0B2447] text-white shadow-2xs"
// //                   : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
// //               }`}
// //             >
// //               {t.label}
// //             </button>
// //           ))}
// //         </div>

// //         {msg && (
// //           <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm px-4 py-3 rounded-xl">
// //             {msg}
// //           </div>
// //         )}
// //         {err && (
// //           <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
// //             {err}
// //           </div>
// //         )}

// //         {loading ? (
// //           <div className="bg-white border border-slate-200 rounded-2xl p-8 animate-pulse h-48" />
// //         ) : tab === "products" ? (
// //           <div className="grid lg:grid-cols-[370px_1fr] gap-6 items-start">
// //             {/* Form Tambah / Edit */}
// //             <form
// //               onSubmit={handleSaveProduct}
// //               className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5 shadow-2xs"
// //             >
// //               <h2 className="font-bold text-slate-900">
// //                 {editingId ? "Edit Produk" : "Tambah Produk Baru"}
// //               </h2>

// //               <div>
// //                 <label className="block text-xs font-semibold text-slate-700 mb-1">
// //                   Nama Produk
// //                 </label>
// //                 <input
// //                   type="text"
// //                   required
// //                   value={title}
// //                   onChange={(e) => setTitle(e.target.value)}
// //                   placeholder="Contoh: Kalkulus Purcell Edisi 9"
// //                   className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900"
// //                 />
// //               </div>

// //               <div>
// //                 <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
// //                 <select
// //                   value={category}
// //                   onChange={(e) => setCategory(e.target.value)}
// //                   className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 bg-white"
// //                 >
// //                   {CAMPUS_CATEGORIES.map((c) => (
// //                     <option key={c} value={c}>
// //                       {c}
// //                     </option>
// //                   ))}
// //                 </select>
// //               </div>

// //               <div className="grid grid-cols-2 gap-3">
// //                 <div>
// //                   <label className="block text-xs font-semibold text-slate-700 mb-1">
// //                     Harga (Rp)
// //                   </label>
// //                   <input
// //                     type="number"
// //                     min={100}
// //                     required
// //                     value={priceIDR}
// //                     onChange={(e) => setPriceIDR(e.target.value)}
// //                     className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900"
// //                   />
// //                 </div>
// //                 <div>
// //                   <label className="block text-xs font-semibold text-slate-700 mb-1">Stok</label>
// //                   <input
// //                     type="number"
// //                     min={0}
// //                     required
// //                     value={stock}
// //                     onChange={(e) => setStock(e.target.value)}
// //                     className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900"
// //                   />
// //                 </div>
// //               </div>

// //               <div>
// //                 <label className="block text-xs font-semibold text-slate-700 mb-1">
// //                   Deskripsi & Info Titik COD
// //                 </label>
// //                 <textarea
// //                   rows={3}
// //                   value={description}
// //                   onChange={(e) => setDescription(e.target.value)}
// //                   placeholder="Kondisi barang, kelengkapan, dan jam siap COD..."
// //                   className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900"
// //                 />
// //               </div>

// //               <div className="space-y-1.5">
// //                 <label className="block text-xs font-semibold text-slate-700">
// //                   Foto Produk (Upload dari Perangkat)
// //                 </label>
// //                 <input
// //                   type="file"
// //                   accept="image/jpeg,image/png,image/webp"
// //                   onChange={handleProductFileChange}
// //                   className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50/70 file:text-[#0B2447] hover:file:bg-teal-100"
// //                 />
// //                 {uploadingProductImg && (
// //                   <p className="text-[11px] text-[#0B2447]">Mengunggah foto produk...</p>
// //                 )}
// //                 {imageURL && (
// //                   <img
// //                     src={imageURL}
// //                     alt="Pratinjau produk"
// //                     className="w-full h-28 object-cover rounded-lg border border-slate-200 mt-1"
// //                   />
// //                 )}
// //               </div>

// //               <div className="flex gap-2 pt-2">
// //                 <button
// //                   type="submit"
// //                   className="flex-1 bg-[#0B2447] hover:bg-[#13315C] text-amber-300 font-semibold py-2 rounded-xl text-xs cursor-pointer"
// //                 >
// //                   {editingId ? "Simpan Perubahan" : "Terbitkan Produk"}
// //                 </button>
// //                 {editingId && (
// //                   <button
// //                     type="button"
// //                     onClick={resetProductForm}
// //                     className="border border-slate-300 text-slate-700 font-semibold px-3 py-2 rounded-xl text-xs cursor-pointer"
// //                   >
// //                     Batal
// //                   </button>
// //                 )}
// //               </div>
// //             </form>

// //             {/* Daftar Produk Penjual */}
// //             <div className="space-y-3">
// //               {products.length === 0 ? (
// //                 <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
// //                   Belum ada produk di etalase Anda. Tambahkan produk pertama di formulir sebelah kiri.
// //                 </div>
// //               ) : (
// //                 products.map((p) => (
// //                   <div
// //                     key={p.id}
// //                     className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-2xs"
// //                   >
// //                     <div className="flex items-center gap-3.5">
// //                       {p.image_url ? (
// //                         <img
// //                           src={p.image_url}
// //                           alt={p.title}
// //                           className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
// //                         />
// //                       ) : (
// //                         <div className="w-16 h-16 rounded-xl bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-500 text-center px-1 shrink-0">
// //                           {p.category}
// //                         </div>
// //                       )}
// //                       <div className="space-y-1">
// //                         <div className="flex items-center gap-2 flex-wrap">
// //                           <h3 className="font-bold text-sm text-slate-900">{p.title}</h3>
// //                           <span
// //                             className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
// //                               p.status === "active"
// //                                 ? "bg-emerald-50 text-emerald-700"
// //                                 : "bg-red-50 text-red-700"
// //                             }`}
// //                           >
// //                             {p.status === "active" ? "Aktif" : "Diturunkan Admin"}
// //                           </span>
// //                         </div>
// //                         <p className="text-xs text-slate-500">
// //                           {p.category} · Stok: <strong>{p.stock}</strong> ·{" "}
// //                           <strong className="text-[#0B2447]">
// //                             Rp {p.price_idr.toLocaleString("id-ID")}
// //                           </strong>
// //                         </p>
// //                         {p.status === "taken_down" && p.takedown_reason && (
// //                           <p className="text-xs text-red-600 font-medium">
// //                             Alasan takedown: {p.takedown_reason}
// //                           </p>
// //                         )}
// //                       </div>
// //                     </div>

// //                     <div className="flex items-center gap-2">
// //                       {p.status === "active" && (
// //                         <button
// //                           type="button"
// //                           onClick={() => startEditProduct(p)}
// //                           className="border border-slate-300 hover:bg-slate-100 text-slate-700 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
// //                         >
// //                           Edit
// //                         </button>
// //                       )}
// //                       <button
// //                         type="button"
// //                         onClick={() => handleDeleteProduct(p.id)}
// //                         className="border border-red-200 hover:bg-red-50 text-red-600 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
// //                       >
// //                         Hapus
// //                       </button>
// //                     </div>
// //                   </div>
// //                 ))
// //               )}
// //             </div>
// //           </div>
// //         ) : tab === "orders" ? (
// //           <div className="space-y-4">
// //             {/* Filter Berdasarkan Email Pembeli */}
// //             <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
// //               <div>
// //                 <h2 className="font-bold text-sm text-slate-900">Daftar Pesanan Masuk</h2>
// //                 <p className="text-xs text-slate-500">
// //                   Pesanan COD langsung siap diterima; pesanan transfer menunggu konfirmasi pembayaran pembeli.
// //                 </p>
// //               </div>
// //               <input
// //                 type="search"
// //                 placeholder="Filter berdasarkan email pembeli..."
// //                 value={buyerEmailFilter}
// //                 onChange={(e) => setBuyerEmailFilter(e.target.value)}
// //                 className="w-full sm:w-72 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B2447]"
// //               />
// //             </div>

// //             {filteredOrders.length === 0 ? (
// //               <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
// //                 Tidak ada pesanan masuk yang cocok dengan filter email tersebut.
// //               </div>
// //             ) : (
// //               filteredOrders.map((ord) => {
// //                 const isCOD = ord.payment_method === "cod";
// //                 return (
// //                   <div
// //                     key={ord.id}
// //                     className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-2xs"
// //                   >
// //                     <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-100">
// //                       <div className="space-y-0.5">
// //                         <p className="text-xs text-slate-700">
// //                           Pembeli: <strong>{ord.buyer_name}</strong> ({ord.buyer_email})
// //                         </p>
// //                         <p className="text-xs text-slate-500">
// //                           Titik COD: <strong>{ord.handover_label}</strong> ·{" "}
// //                           <span className="font-semibold text-slate-700">
// //                             {isCOD ? "Tunai COD (Tanpa Konfirmasi Bayar)" : "Transfer Simulasi"}
// //                           </span>
// //                         </p>
// //                         {ord.notes && (
// //                           <p className="text-xs text-slate-500 italic">
// //                             Catatan pembeli: “{ord.notes}”
// //                           </p>
// //                         )}
// //                       </div>
// //                       <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-100 text-slate-800 border border-slate-200">
// //                         Status: {ord.status}
// //                       </span>
// //                     </div>

// //                     <div className="space-y-1 text-xs text-slate-700">
// //                       {ord.items.map((it) => (
// //                         <div key={it.id} className="flex justify-between">
// //                           <span>
// //                             {it.product_title} x{it.qty}
// //                           </span>
// //                           <span>Rp {(it.unit_price_idr * it.qty).toLocaleString("id-ID")}</span>
// //                         </div>
// //                       ))}
// //                       <div className="flex justify-between font-bold text-slate-900 pt-2 border-t border-slate-100">
// //                         <span>Total Pesanan</span>
// //                         <span className="text-[#0B2447]">
// //                           Rp {ord.total_idr.toLocaleString("id-ID")}
// //                         </span>
// //                       </div>
// //                     </div>

// //                     {/* Tombol Transisi Status Sesuai Aturan Konfirmasi Pembayaran */}
// //                     <div className="flex flex-wrap items-center gap-2 pt-2">
// //                       {ord.status === "Menunggu Pembayaran" && (
// //                         <div className="w-full flex flex-wrap items-center justify-between gap-2 bg-orange-50 border border-orange-200 rounded-xl px-3.5 py-2.5">
// //                           <span className="text-xs font-semibold text-orange-800">
// //                             Menunggu konfirmasi pembayaran dari pembeli sebelum pesanan dapat diterima.
// //                           </span>
// //                           <button
// //                             type="button"
// //                             disabled
// //                             className="bg-slate-200 text-slate-500 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-not-allowed"
// //                           >
// //                             Terima Pesanan (Terkunci)
// //                           </button>
// //                         </div>
// //                       )}

// //                       {ord.status === "Menunggu" && (
// //                         <>
// //                           <button
// //                             type="button"
// //                             onClick={() => handleOrderStatus(ord.id, "Diproses")}
// //                             className="bg-[#0B2447] hover:bg-[#13315C] text-amber-300 px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
// //                           >
// //                             Terima & Proses Pesanan
// //                           </button>
// //                           <button
// //                             type="button"
// //                             onClick={() => handleOrderStatus(ord.id, "Dibatalkan")}
// //                             className="border border-red-200 hover:bg-red-50 text-red-600 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
// //                           >
// //                             Batalkan
// //                           </button>
// //                         </>
// //                       )}

// //                       {ord.status === "Diproses" && (
// //                         <button
// //                           type="button"
// //                           onClick={() => handleOrderStatus(ord.id, "Siap")}
// //                           className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
// //                         >
// //                           Tandai Siap COD / Diserahkan
// //                         </button>
// //                       )}

// //                       {ord.status === "Siap" && (
// //                         <button
// //                           type="button"
// //                           onClick={() => handleOrderStatus(ord.id, "Diterima")}
// //                           className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
// //                         >
// //                           Selesaikan Pesanan (Diterima)
// //                         </button>
// //                       )}
// //                     </div>
// //                   </div>
// //                 );
// //               })
// //             )}
// //           </div>
// //         ) : tab === "verification" ? (
// //           <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-2xl space-y-5 shadow-2xs">
// //             <div className="space-y-1">
// //               <h2 className="font-bold text-slate-900 text-base">
// //                 Verifikasi Identitas Penjual (Upload KTP)
// //               </h2>
// //               <p className="text-xs text-slate-500">
// //                 Unggah foto KTP asli Anda langsung di dalam aplikasi agar tim admin dapat memvalidasi identitas penjual.
// //               </p>
// //             </div>

// //             {verification && (
// //               <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
// //                 <div className="flex items-center justify-between">
// //                   <span className="text-slate-600">Status Pengajuan:</span>
// //                   <span
// //                     className={`font-bold px-2.5 py-0.5 rounded-full ${
// //                       verification.status === "Disetujui"
// //                         ? "bg-emerald-100 text-emerald-800"
// //                         : verification.status === "Ditolak"
// //                         ? "bg-red-100 text-red-700"
// //                         : "bg-amber-100 text-amber-800"
// //                     }`}
// //                   >
// //                     {verification.status}
// //                   </span>
// //                 </div>

// //                 {verification.evidence_url && (
// //                   <div className="space-y-1.5">
// //                     <span className="block font-semibold text-slate-700">Foto KTP Terunggah:</span>
// //                     <img
// //                       src={verification.evidence_url}
// //                       alt="KTP Penjual"
// //                       className="max-h-56 rounded-xl border border-slate-300 object-contain bg-white p-1"
// //                     />
// //                   </div>
// //                 )}

// //                 {verification.reject_reason && (
// //                   <p className="text-red-600 font-medium">
// //                     Alasan penolakan: {verification.reject_reason}
// //                   </p>
// //                 )}
// //               </div>
// //             )}

// //             {verification?.status !== "Disetujui" && (
// //               <form onSubmit={handleUploadKtp} className="space-y-4">
// //                 <div>
// //                   <label
// //                     htmlFor="ktp-upload-input"
// //                     className="block text-xs font-semibold text-slate-700 mb-1.5"
// //                   >
// //                     Pilih File Foto KTP (JPG, PNG, WebP · Maks 8MB)
// //                   </label>
// //                   <input
// //                     id="ktp-upload-input"
// //                     type="file"
// //                     accept="image/jpeg,image/png,image/webp"
// //                     onChange={handleKtpFileSelect}
// //                     className="w-full border border-slate-300 rounded-xl p-2 text-xs text-slate-700 bg-slate-50 file:mr-3 file:py-1.5 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#0B2447] file:text-white hover:file:bg-teal-800 cursor-pointer"
// //                   />
// //                 </div>

// //                 {ktpPreview && (
// //                   <div className="space-y-1">
// //                     <span className="block text-xs font-semibold text-slate-600">
// //                       Pratinjau KTP Sebelum Dikirim:
// //                     </span>
// //                     <img
// //                       src={ktpPreview}
// //                       alt="Pratinjau KTP"
// //                       className="max-h-52 rounded-xl border border-blue-200 object-contain bg-white p-1"
// //                     />
// //                   </div>
// //                 )}

// //                 <button
// //                   type="submit"
// //                   disabled={uploadingKtp}
// //                   className="bg-[#0B2447] hover:bg-[#13315C] disabled:opacity-50 text-white font-semibold px-5 py-2.5 rounded-xl text-xs cursor-pointer"
// //                 >
// //                   {uploadingKtp ? "Mengunggah KTP..." : "Unggah KTP & Ajukan Verifikasi"}
// //                 </button>
// //               </form>
// //             )}
// //           </div>
// //         ) : (
// //           <div className="grid md:grid-cols-[340px_1fr] gap-6 items-start">
// //             <form
// //               onSubmit={handleCreatePromotion}
// //               className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-2xs"
// //             >
// //               <h2 className="font-bold text-slate-900">Aktifkan Promosi Produk</h2>
// //               <p className="text-xs text-slate-500">
// //                 Produk yang dipromosikan tampil dengan label jujur <strong>Promosi</strong> di katalog kampus.
// //               </p>

// //               <div>
// //                 <label className="block text-xs font-semibold text-slate-700 mb-1">
// //                   Pilih Produk Aktif
// //                 </label>
// //                 <select
// //                   value={promoProductID}
// //                   onChange={(e) => setPromoProductID(e.target.value)}
// //                   className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 bg-white"
// //                 >
// //                   {products
// //                     .filter((p) => p.status === "active")
// //                     .map((p) => (
// //                       <option key={p.id} value={p.id}>
// //                         {p.title}
// //                       </option>
// //                     ))}
// //                 </select>
// //               </div>

// //               <div>
// //                 <label className="block text-xs font-semibold text-slate-700 mb-1">
// //                   Durasi Promosi
// //                 </label>
// //                 <select
// //                   value={promoDays}
// //                   onChange={(e) => setPromoDays(e.target.value)}
// //                   className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 bg-white"
// //                 >
// //                   <option value="3">3 Hari</option>
// //                   <option value="7">7 Hari</option>
// //                   <option value="14">14 Hari</option>
// //                 </select>
// //               </div>

// //               <button
// //                 type="submit"
// //                 className="w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold py-2 rounded-xl text-xs cursor-pointer"
// //               >
// //                 Aktifkan Promosi
// //               </button>
// //             </form>

// //             <div className="space-y-3">
// //               {promotions.length === 0 ? (
// //                 <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
// //                   Belum ada kampanye promosi aktif.
// //                 </div>
// //               ) : (
// //                 promotions.map((pr) => (
// //                   <div
// //                     key={pr.id}
// //                     className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-2xs"
// //                   >
// //                     <div>
// //                       <h3 className="font-bold text-sm text-slate-900">{pr.product_title}</h3>
// //                       <p className="text-xs text-slate-500">
// //                         Berakhir: {new Date(pr.ends_at).toLocaleDateString("id-ID")}
// //                       </p>
// //                     </div>
// //                     <span className="text-xs font-bold bg-amber-100 text-amber-800 px-3 py-1 rounded-full">
// //                       {pr.status}
// //                     </span>
// //                   </div>
// //                 ))
// //               )}
// //             </div>
// //           </div>
// //         )}
// //       </main>
// //     </div>
// //   );
// // }


// "use client";

// import { FormEvent, useEffect, useState } from "react";
// import { useI18n } from "@/components/I18nProvider";
// import { formatCurrencyIdr } from "@/lib/i18n";
// import { TranslationKey } from "@/lib/keys";

// interface SellerOrder {
//   id: string;
//   total_amount: number;
//   status: "PENDING" | "ACCEPTED" | "READY" | "RECEIVED" | "CANCELLED";
// }

// export default function SellerPage() {
//   const { t, locale } = useI18n();
//   const [tab, setTab] = useState<"products" | "orders" | "verification">("products");

//   const [title, setTitle] = useState("");
//   const [price, setPrice] = useState("");
//   const [stock, setStock] = useState("10");
//   const [description, setDescription] = useState("");
//   const [ktpFile, setKtpFile] = useState<File | null>(null);
//   const [orders, setOrders] = useState<SellerOrder[]>([]);
//   const [notice, setNotice] = useState("");

//   async function loadSellerOrders() {
//     const res = await fetch("/api/v1/orders", { credentials: "include" });
//     const data = res.ok ? await res.json() : [];
//     setOrders(Array.isArray(data) ? data : data.orders ?? []);
//   }

//   useEffect(() => {
//     if (tab === "orders") loadSellerOrders();
//   }, [tab]);

//   async function handleAddProduct(e: FormEvent) {
//     e.preventDefault();
//     setNotice("");
//     const res = await fetch("/api/v1/products", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       credentials: "include",
//       body: JSON.stringify({
//         title,
//         price: Number(price),
//         stock: Number(stock),
//         description,
//       }),
//     });
//     if (res.ok) {
//       setTitle("");
//       setPrice("");
//       setStock("10");
//       setDescription("");
//       setNotice(t("seller.productAdded"));
//     } else {
//       setNotice(t("common.errorGeneric"));
//     }
//   }

//   async function updateOrderStatus(orderId: string, nextStatus: string) {
//     await fetch(`/api/v1/orders/${orderId}/status`, {
//       method: "PATCH",
//       headers: { "Content-Type": "application/json" },
//       credentials: "include",
//       body: JSON.stringify({ status: nextStatus }),
//     });
//     loadSellerOrders();
//   }

//   async function handleKtpUpload(e: FormEvent) {
//     e.preventDefault();
//     if (!ktpFile) return;
//     const formData = new FormData();
//     formData.append("ktp", ktpFile);

//     const res = await fetch("/api/v1/seller/verification", {
//       method: "POST",
//       credentials: "include",
//       body: formData,
//     });
//     setNotice(res.ok ? t("seller.ktpSubmitted") : t("common.errorGeneric"));
//   }

//   return (
//     <div className="mx-auto max-w-5xl px-4 py-10">
//       <h1 className="mb-6 text-2xl font-bold text-[#0B2447] dark:text-amber-400">
//         {t("seller.title")}
//       </h1>

//       <div className="mb-6 flex flex-wrap gap-2">
//         {(["products", "orders", "verification"] as const).map((item) => (
//           <button
//             key={item}
//             type="button"
//             onClick={() => {
//               setTab(item);
//               setNotice("");
//             }}
//             className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
//               tab === item
//                 ? "bg-[#0B2447] text-amber-400 dark:bg-amber-400 dark:text-[#0B2447]"
//                 : "border border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
//             }`}
//           >
//             {item === "products"
//               ? t("seller.tabProducts")
//               : item === "orders"
//               ? t("seller.tabOrders")
//               : t("seller.tabVerification")}
//           </button>
//         ))}
//       </div>

//       {notice && (
//         <div className="mb-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
//           {notice}
//         </div>
//       )}

//       {tab === "products" && (
//         <form
//           onSubmit={handleAddProduct}
//           className="max-w-xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
//         >
//           <h2 className="text-lg font-bold text-[#0B2447] dark:text-white">
//             {t("seller.addProductTitle")}
//           </h2>
//           <div>
//             <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
//               {t("seller.productTitleLabel")}
//             </label>
//             <input
//               type="text"
//               required
//               value={title}
//               onChange={(e) => setTitle(e.target.value)}
//               className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
//             />
//           </div>
//           <div className="grid grid-cols-2 gap-3">
//             <div>
//               <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
//                 {t("seller.priceLabel")}
//               </label>
//               <input
//                 type="number"
//                 required
//                 min={500}
//                 value={price}
//                 onChange={(e) => setPrice(e.target.value)}
//                 className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
//               />
//             </div>
//             <div>
//               <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
//                 {t("seller.stockLabel")}
//               </label>
//               <input
//                 type="number"
//                 required
//                 min={1}
//                 value={stock}
//                 onChange={(e) => setStock(e.target.value)}
//                 className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
//               />
//             </div>
//           </div>
//           <div>
//             <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
//               {t("seller.descriptionLabel")}
//             </label>
//             <textarea
//               rows={3}
//               value={description}
//               onChange={(e) => setDescription(e.target.value)}
//               className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
//             />
//           </div>
//           <button
//             type="submit"
//             className="rounded-xl bg-[#0B2447] px-5 py-2.5 text-sm font-bold text-amber-400 dark:bg-amber-400 dark:text-[#0B2447]"
//           >
//             {t("seller.addProductBtn")}
//           </button>
//         </form>
//       )}

//       {tab === "orders" && (
//         <div className="space-y-4">
//           <h2 className="text-lg font-bold text-[#0B2447] dark:text-white">
//             {t("seller.incomingOrdersTitle")}
//           </h2>
//           {orders.length === 0 ? (
//             <p className="text-sm text-slate-500 dark:text-slate-400">{t("common.noData")}</p>
//           ) : (
//             orders.map((order) => (
//               <div
//                 key={order.id}
//                 className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
//               >
//                 <div>
//                   <p className="font-bold text-[#0B2447] dark:text-white">
//                     {t("orders.orderNumber", { id: order.id.slice(0, 8) })}
//                   </p>
//                   <p className="text-xs text-slate-600 dark:text-slate-300">
//                     {formatCurrencyIdr(order.total_amount, locale)} &bull;{" "}
//                     {t(`order.status.${order.status}` as TranslationKey)}
//                   </p>
//                 </div>
//                 <div className="flex gap-2">
//                   {order.status === "PENDING" && (
//                     <button
//                       type="button"
//                       onClick={() => updateOrderStatus(order.id, "ACCEPTED")}
//                       className="rounded-lg bg-[#0B2447] px-3 py-1.5 text-xs font-bold text-amber-400 dark:bg-amber-400 dark:text-[#0B2447]"
//                     >
//                       {t("seller.acceptOrder")}
//                     </button>
//                   )}
//                   {order.status === "ACCEPTED" && (
//                     <button
//                       type="button"
//                       onClick={() => updateOrderStatus(order.id, "READY")}
//                       className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-[#0B2447]"
//                     >
//                       {t("seller.markReady")}
//                     </button>
//                   )}
//                   {order.status === "READY" && (
//                     <button
//                       type="button"
//                       onClick={() => updateOrderStatus(order.id, "RECEIVED")}
//                       className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
//                     >
//                       {t("seller.markReceived")}
//                     </button>
//                   )}
//                 </div>
//               </div>
//             ))
//           )}
//         </div>
//       )}

//       {tab === "verification" && (
//         <form
//           onSubmit={handleKtpUpload}
//           className="max-w-xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
//         >
//           <h2 className="text-lg font-bold text-[#0B2447] dark:text-white">
//             {t("seller.verificationTitle")}
//           </h2>
//           <p className="text-sm text-slate-600 dark:text-slate-300">
//             {t("seller.verificationDesc")}
//           </p>
//           <div>
//             <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
//               {t("seller.ktpFileLabel")}
//             </label>
//             <input
//               type="file"
//               accept="image/jpeg,image/png,image/webp"
//               required
//               onChange={(e) => setKtpFile(e.target.files?.[0] ?? null)}
//               className="block w-full text-xs text-slate-600 dark:text-slate-300"
//             />
//           </div>
//           <button
//             type="submit"
//             className="rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-[#0B2447]"
//           >
//             {t("seller.submitKtpBtn")}
//           </button>
//         </form>
//       )}
//     </div>
//   );
// }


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
                {products.map((prod) => (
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
                      <div className="mt-3 pt-2">
                        <span className="inline-block rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          {t("seller.stockBadge", { count: prod.stock })}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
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