// "use client";

// import Link from "next/link";
// import { useEffect, useState } from "react";
// import Navbar from "@/components/Navbar";
// import { CAMPUS_CATEGORIES, getCategoryAccent } from "@/lib/categories";

// type ProductItem = {
//   id: string;
//   title: string;
//   price_idr: number;
//   category: string;
//   image_url?: string;
//   seller_name: string;
//   seller_email?: string;
//   is_verified: boolean;
//   is_promoted: boolean;
// };

// export default function HomePage() {
//   const [products, setProducts] = useState<ProductItem[]>([]);
//   const [loading, setLoading] = useState(true);

//   useEffect(() => {
//     fetch("/api/v1/products?limit=4")
//       .then((r) => r.json())
//       .then((d) => setProducts(d.items || []))
//       .finally(() => setLoading(false));
//   }, []);

//   return (
//     <div className="min-h-screen bg-slate-50 bg-campus-dots flex flex-col">
//       <Navbar />
//       <main className="max-w-6xl w-full mx-auto px-4 py-8 space-y-10 flex-1">
//         {/* Hero Section bergaya Fakultas Teknik UKWMS */}
//         <section className="relative overflow-hidden bg-gradient-to-br from-[#0B2447] via-[#13315C] to-[#19376D] text-white rounded-3xl p-6 sm:p-10 shadow-xl border-b-4 border-amber-400">
//           <div className="absolute inset-0 bg-engineering-grid pointer-events-none" />
//           <div className="grid md:grid-cols-2 gap-8 items-center relative z-10">
//             <div className="space-y-4">
//               <div className="inline-flex items-center gap-2 text-xs uppercase tracking-wider bg-white/10 border border-amber-400/40 backdrop-blur px-3.5 py-1.5 rounded-full font-bold text-amber-300">
//                 <span>Fakultas Teknik Â· UKWMS Surabaya</span>
//               </div>
//               <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight tracking-tight">
//                 Ekosistem Niaga Mahasiswa{" "}
//                 <span className="text-amber-300">Terpercaya & Presisi</span>
//               </h1>
//               <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
//                 Platform jual-beli khusus sivitas kampus untuk buku diktat teknik, komponen elektronika, alat praktikum, hingga kebutuhan harian dengan verifikasi KTP resmi.
//               </p>
//               <div className="pt-2 flex flex-wrap gap-3">
//                 <Link
//                   href="/catalog"
//                   className="inline-block bg-amber-400 hover:bg-amber-300 text-[#0B2447] font-extrabold px-6 py-3 rounded-xl text-sm shadow-md transition"
//                 >
//                   Jelajahi Katalog
//                 </Link>
//                 <Link
//                   href="/register"
//                   className="inline-block bg-white/10 hover:bg-white/20 border border-white/30 text-white font-semibold px-5 py-3 rounded-xl text-sm transition"
//                 >
//                   Daftar Sivitas Kampus
//                 </Link>
//               </div>
//             </div>

//             <div className="bg-[#081A33]/80 backdrop-blur-md border border-amber-400/30 rounded-2xl p-6 space-y-4 shadow-inner">
//               <div className="flex items-center justify-between border-b border-white/10 pb-3">
//                 <p className="font-bold text-amber-300 text-sm tracking-wide uppercase">
//                   Standar Tata Kelola Beli-o
//                 </p>
//                 <span className="text-[11px] font-mono text-slate-300 bg-white/10 px-2 py-0.5 rounded">
//                   FT-UKWMS
//                 </span>
//               </div>
//               <div className="space-y-3 text-xs sm:text-sm text-slate-100">
//                 <div className="flex items-start gap-3">
//                   <span className="w-6 h-6 rounded-lg bg-amber-400 text-[#0B2447] font-extrabold flex items-center justify-center shrink-0 text-xs">
//                     01
//                   </span>
//                   <p>
//                     <strong>Validasi KTP Penjual:</strong> Setiap penjual mengunggah foto KTP langsung untuk ditinjau admin.
//                   </p>
//                 </div>
//                 <div className="flex items-start gap-3">
//                   <span className="w-6 h-6 rounded-lg bg-amber-400 text-[#0B2447] font-extrabold flex items-center justify-center shrink-0 text-xs">
//                     02
//                   </span>
//                   <p>
//                     <strong>COD Kampus & Transfer Terverifikasi:</strong> COD langsung diproses penjual; metode transfer melewati konfirmasi bayar.
//                   </p>
//                 </div>
//                 <div className="flex items-start gap-3">
//                   <span className="w-6 h-6 rounded-lg bg-amber-400 text-[#0B2447] font-extrabold flex items-center justify-center shrink-0 text-xs">
//                     03
//                   </span>
//                   <p>
//                     <strong>Privacy-by-Default:</strong> Rekomendasi personal nonaktif secara default demi melindungi privasi pengguna.
//                   </p>
//                 </div>
//               </div>
//             </div>
//           </div>
//         </section>

//         {/* Kategori Pilihan Kampus */}
//         <section className="space-y-3">
//           <div className="flex items-center justify-between">
//             <h2 className="text-lg font-extrabold text-[#0B2447]">
//               Kategori Kebutuhan Mahasiswa
//             </h2>
//             <Link href="/catalog" className="text-xs font-bold text-[#13315C] hover:underline">
//               Semua kategori â†’
//             </Link>
//           </div>
//           <div className="flex flex-wrap gap-2">
//             {CAMPUS_CATEGORIES.map((cat) => (
//               <Link
//                 key={cat}
//                 href={`/catalog?category=${encodeURIComponent(cat)}`}
//                 className="bg-white border border-slate-200 hover:border-[#0B2447] hover:bg-[#0B2447] text-slate-700 hover:text-amber-300 text-xs font-semibold px-3.5 py-2 rounded-full transition shadow-2xs"
//               >
//                 {cat}
//               </Link>
//             ))}
//           </div>
//         </section>

//         {/* Produk Terbaru */}
//         <section className="space-y-4">
//           <div className="flex items-center justify-between">
//             <div>
//               <h2 className="text-lg font-extrabold text-[#0B2447]">Produk Terbaru di Kampus</h2>
//               <p className="text-xs text-slate-500">
//                 Etalase pilihan dari sivitas akademika terverifikasi
//               </p>
//             </div>
//             <Link href="/catalog" className="text-sm font-bold text-[#0B2447] hover:underline">
//               Lihat semua â†’
//             </Link>
//           </div>

//           {loading ? (
//             <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
//               {[1, 2, 3, 4].map((i) => (
//                 <div key={i} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 animate-pulse">
//                   <div className="h-32 bg-slate-200 rounded-xl" />
//                   <div className="h-4 bg-slate-200 rounded w-3/4" />
//                   <div className="h-4 bg-slate-200 rounded w-1/2" />
//                 </div>
//               ))}
//             </div>
//           ) : (
//             <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
//               {products.map((p) => (
//                 <Link
//                   key={p.id}
//                   href={`/products/${p.id}`}
//                   className="group bg-white border border-slate-200 hover:border-[#0B2447] rounded-2xl p-4 flex flex-col justify-between gap-3 transition shadow-2xs hover:shadow-md"
//                 >
//                   <div className="space-y-2.5">
//                     {p.image_url ? (
//                       <div className="h-32 rounded-xl overflow-hidden bg-slate-100 border border-slate-100">
//                         <img
//                           src={p.image_url}
//                           alt={p.title}
//                           className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
//                         />
//                       </div>
//                     ) : (
//                       <div
//                         className={`h-32 rounded-xl bg-gradient-to-br ${getCategoryAccent(
//                           p.category
//                         )} flex items-center justify-center text-center px-3 text-xs font-bold`}
//                       >
//                         {p.category}
//                       </div>
//                     )}

//                     <div className="flex items-center gap-1.5 flex-wrap">
//                       {p.is_promoted && (
//                         <span className="inline-block text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-md">
//                           Promosi
//                         </span>
//                       )}
//                       {p.is_verified && (
//                         <span className="inline-block text-[10px] font-semibold bg-blue-50 text-[#0B2447] border border-blue-200 px-2 py-0.5 rounded-full">
//                           Terverifikasi
//                         </span>
//                       )}
//                     </div>

//                     <h3 className="font-bold text-sm text-slate-900 line-clamp-2 group-hover:text-[#0B2447] transition">
//                       {p.title}
//                     </h3>
//                     <p className="text-[#0B2447] font-extrabold text-base">
//                       Rp {p.price_idr.toLocaleString("id-ID")}
//                     </p>
//                   </div>

//                   <div className="pt-2.5 border-t border-slate-100 space-y-0.5">
//                     <p className="text-xs font-medium text-slate-700 truncate">{p.seller_name}</p>
//                     {p.seller_email && (
//                       <p className="text-[11px] text-slate-400 truncate">{p.seller_email}</p>
//                     )}
//                   </div>
//                 </Link>
//               ))}
//             </div>
//           )}
//         </section>

//         {/* VSD: Rekomendasi Personal (Default Mati) */}
//         <section className="bg-white border-l-4 border-l-amber-400 border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
//           <div className="space-y-1">
//             <div className="flex items-center gap-2">
//               <h2 className="font-bold text-[#0B2447] text-sm">Rekomendasi Personalisasi</h2>
//               <span className="text-xs bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full font-semibold">
//                 Privacy-by-Default: Nonaktif
//               </span>
//             </div>
//             <p className="text-xs text-slate-500">
//               Riwayat pencarian tidak digunakan untuk melacak Anda kecuali diaktifkan secara sadar di halaman profil.
//             </p>
//           </div>
//           <Link
//             href="/profile"
//             className="text-xs font-bold bg-[#0B2447] hover:bg-[#13315C] text-amber-300 px-4 py-2 rounded-xl whitespace-nowrap transition"
//           >
//             Kelola Kontrol Privasi
//           </Link>
//         </section>
//       </main>

//       {/* Institutional Footer */}
//       <footer className="bg-[#0B2447] text-slate-300 border-t-2 border-amber-400 mt-12">
//         <div className="max-w-6xl mx-auto px-4 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
//           <div className="flex items-center gap-2">
//             <span className="font-extrabold text-amber-300">Beli-o</span>
//             <span>Â·</span>
//             <span>Marketplace Komunitas Kampus â€” Fakultas Teknik UKWMS</span>
//           </div>
//           <span className="text-slate-400">
//             Non Scholae Sed Vitae Discimus
//           </span>
//         </div>
//       </footer>
//     </div>
//   );
// }


"use client";

import Link from "next/link";
import { useI18n } from "@/components/I18nProvider";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

export default function HomePage() {
  const { t } = useI18n();

  const pillars = [
    { badge: "01", title: t("home.pillar1.title"), desc: t("home.pillar1.desc") },
    { badge: "02", title: t("home.pillar2.title"), desc: t("home.pillar2.desc") },
    { badge: "03", title: t("home.pillar3.title"), desc: t("home.pillar3.desc") },
    { badge: "04", title: t("home.pillar4.title"), desc: t("home.pillar4.desc") },
  ];

  return (
    <div className="flex min-h-[calc(100vh-61px)] flex-col">
      <section className="bg-gradient-to-br from-[#0B2447] via-[#103160] to-[#0B2447] text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 md:py-20">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center rounded-full border border-amber-400/40 bg-amber-400/10 px-3.5 py-1 text-xs font-semibold text-amber-300">
              {t("home.campusBadge")}
            </span>
            <div className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-1.5 ring-1 ring-white/10">
              <span className="text-xs font-medium text-slate-200">
                {t("home.languageLabel")}
              </span>
              <LanguageSwitcher />
            </div>
          </div>

          <div className="max-w-3xl">
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl md:text-5xl">
              {t("home.heroTitle")}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-200 sm:text-lg">
              {t("home.heroSubtitle")}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/catalog"
                className="rounded-xl bg-amber-400 px-6 py-3 text-sm font-bold text-[#0B2447] shadow-md transition hover:bg-amber-300"
              >
                {t("home.ctaBrowse")}
              </Link>
              <Link
                href="/register"
                className="rounded-xl border border-amber-400/50 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                {t("home.ctaRegisterSeller")}
              </Link>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs text-slate-300">{t("home.stats.serviceFeeLabel")}</p>
              <p className="mt-1 text-xl font-bold text-amber-400">
                {t("home.stats.serviceFeeValue")}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs text-slate-300">{t("home.stats.handoverLabel")}</p>
              <p className="mt-1 text-xl font-bold text-amber-400">
                {t("home.stats.handoverValue")}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs text-slate-300">{t("home.stats.sellerDomainLabel")}</p>
              <p className="mt-1 text-xl font-bold text-amber-400">
                {t("home.stats.sellerDomainValue")}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl flex-1 px-4 py-14">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold text-[#0B2447] sm:text-3xl">
            {t("home.pillarsTitle")}
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            {t("home.pillarsSubtitle")}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          {pillars.map((item) => (
            <div
              key={item.badge}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-amber-400/70"
            >
              <span className="inline-block rounded-lg bg-[#0B2447] px-2.5 py-1 text-xs font-bold text-amber-400">
                {item.badge}
              </span>
              <h3 className="mt-3 text-lg font-bold text-[#0B2447]">{item.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        {t("home.footerText")}
      </footer>
    </div>
  );
}