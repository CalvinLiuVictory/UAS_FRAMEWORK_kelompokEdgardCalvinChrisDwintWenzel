// "use client";

// import Link from "next/link";
// import { usePathname, useRouter } from "next/navigation";
// import { useEffect, useState } from "react";

// type CurrentUser = {
//   id: string;
//   name: string;
//   email: string;
//   role: "buyer" | "seller" | "admin";
// };

// const roleLabel: Record<string, string> = {
//   buyer: "Pembeli",
//   seller: "Penjual",
//   admin: "Admin",
// };

// export default function Navbar() {
//   const router = useRouter();
//   const pathname = usePathname();
//   const [user, setUser] = useState<CurrentUser | null>(null);

//   useEffect(() => {
//     fetch("/api/v1/auth/me", { cache: "no-store" })
//       .then((r) => (r.ok ? r.json() : null))
//       .then((d) => {
//         if (!d) return;
//         setUser(d.user ?? d);
//       })
//       .catch(() => {});
//   }, [pathname]);

//   async function handleLogout() {
//     await fetch("/api/v1/auth/logout", { method: "POST" });
//     setUser(null);
//     router.push("/login");
//     router.refresh();
//   }

//   function navClass(href: string) {
//     const active = pathname === href;
//     return `px-3 py-1.5 rounded-lg transition text-xs sm:text-sm font-medium whitespace-nowrap ${
//       active
//         ? "bg-[#0B2447] text-amber-300 font-semibold shadow-2xs"
//         : "text-slate-700 hover:text-[#0B2447] hover:bg-slate-100"
//     }`;
//   }

//   return (
//     <header className="bg-white/95 backdrop-blur border-b border-slate-200 sticky top-0 z-30 shadow-xs">
//       <div className="h-1.5 w-full bg-gradient-to-r from-[#0B2447] via-amber-400 to-[#0B2447]" />

//       <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
//         <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto">
//           <Link href="/" className="flex items-center gap-2.5 shrink-0">
//             <img
//               src="/logo-belio.jpeg"
//               alt="Logo Beli-o"
//               className="w-10 h-10 rounded-xl bg-white border border-slate-200 p-0.5 object-contain shadow-xs"
//             />
//             <div className="leading-tight">
//               <div className="flex items-center gap-1.5">
//                 <span className="font-extrabold text-base text-[#0B2447] tracking-tight">
//                   Beli-o
//                 </span>
//                 <span className="text-[10px] font-bold bg-amber-100 text-[#0B2447] px-1.5 py-0.5 rounded">
//                   UKWMS
//                 </span>
//               </div>
//               <span className="text-[10px] text-slate-500 font-semibold block">
//                 Fakultas Teknik · Campus Market
//               </span>
//             </div>
//           </Link>

//           <nav className="flex items-center gap-1 sm:gap-1.5">
//             <Link href="/" className={navClass("/")}>
//               Beranda
//             </Link>
//             <Link href="/catalog" className={navClass("/catalog")}>
//               Katalog
//             </Link>
//             {user?.role === "buyer" && (
//               <>
//                 <Link href="/cart" className={navClass("/cart")}>
//                   Keranjang
//                 </Link>
//                 <Link href="/orders" className={navClass("/orders")}>
//                   Pesanan
//                 </Link>
//               </>
//             )}
//             {user?.role === "seller" && (
//               <Link href="/seller" className={navClass("/seller")}>
//                 Dashboard Penjual
//               </Link>
//             )}
//             {user?.role === "admin" && (
//               <Link href="/admin" className={navClass("/admin")}>
//                 Panel Admin
//               </Link>
//             )}
//             {user && (
//               <Link href="/profile" className={navClass("/profile")}>
//                 Profil & Privasi
//               </Link>
//             )}
//           </nav>
//         </div>

//         <div className="flex items-center gap-2.5 text-xs shrink-0">
//           {user ? (
//             <>
//               <div className="hidden sm:flex items-center gap-2 bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-full">
//                 <span className="text-[11px] font-bold text-[#0B2447] uppercase">
//                   {roleLabel[user.role] || user.role}
//                 </span>
//                 <span className="text-slate-300">|</span>
//                 <span className="font-semibold text-slate-800 max-w-[130px] truncate">
//                   {user.name}
//                 </span>
//               </div>
//               <button
//                 type="button"
//                 onClick={handleLogout}
//                 className="border border-slate-300 hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-slate-700 px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer"
//               >
//                 Keluar
//               </button>
//             </>
//           ) : (
//             <div className="flex items-center gap-2">
//               <Link
//                 href="/login"
//                 className="text-[#0B2447] hover:bg-slate-100 font-semibold px-3 py-1.5 rounded-lg transition"
//               >
//                 Masuk
//               </Link>
//               <Link
//                 href="/register"
//                 className="bg-[#0B2447] hover:bg-[#13315C] text-amber-300 font-semibold px-3.5 py-1.5 rounded-lg shadow-2xs transition"
//               >
//                 Daftar
//               </Link>
//             </div>
//           )}
//         </div>
//       </div>
//     </header>
//   );
// }


"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useI18n } from "./I18nProvider";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeSwitcher } from "./ThemeSwitcher";

interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: "buyer" | "seller" | "admin";
}

export default function Navbar() {
  const { t } = useI18n();
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);

  useEffect(() => {
    fetch("/api/v1/auth/me", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setUser(data?.user ?? data ?? null))
      .catch(() => setUser(null));
  }, []);

  async function handleLogout() {
    await fetch("/api/v1/auth/logout", { method: "POST", credentials: "include" });
    setUser(null);
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-50 border-b border-amber-400/20 bg-[#0B2447] text-white shadow-sm dark:border-amber-400/30 dark:bg-slate-900">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2.5">
          <Image
            src="/logo-belio.jpeg"
            alt="Logo Beli-o"
            width={36}
            height={36}
            className="rounded-lg object-cover ring-1 ring-amber-400/50"
          />
          <span className="text-lg font-bold tracking-tight text-white">
            Beli-<span className="text-amber-400">o</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-5 text-sm font-medium text-slate-200 md:flex">
          <Link href="/" className="transition hover:text-amber-400">
            {t("nav.home")}
          </Link>
          <Link href="/catalog" className="transition hover:text-amber-400">
            {t("nav.catalog")}
          </Link>
          {user?.role === "buyer" && (
            <>
              <Link href="/cart" className="transition hover:text-amber-400">
                {t("nav.cart")}
              </Link>
              <Link href="/orders" className="transition hover:text-amber-400">
                {t("nav.orders")}
              </Link>
            </>
          )}
          {user?.role === "seller" && (
            <Link href="/seller" className="transition hover:text-amber-400">
              {t("nav.sellerDashboard")}
            </Link>
          )}
          {user?.role === "admin" && (
            <Link href="/admin" className="transition hover:text-amber-400">
              {t("nav.adminDashboard")}
            </Link>
          )}
          {user && (
            <Link href="/profile" className="transition hover:text-amber-400">
              {t("nav.profile")}
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2.5">
          <ThemeSwitcher />
          <LanguageSwitcher />
          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-amber-400/50 px-3 py-1.5 text-xs font-semibold text-amber-300 transition hover:bg-amber-400 hover:text-[#0B2447]"
            >
              {t("auth.logout")}
            </button>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg border border-slate-400/40 px-3 py-1.5 text-xs font-semibold text-white transition hover:border-amber-400 hover:text-amber-300"
              >
                {t("nav.login")}
              </Link>
              <Link
                href="/register"
                className="hidden rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-[#0B2447] transition hover:bg-amber-300 sm:inline-block"
              >
                {t("nav.register")}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}