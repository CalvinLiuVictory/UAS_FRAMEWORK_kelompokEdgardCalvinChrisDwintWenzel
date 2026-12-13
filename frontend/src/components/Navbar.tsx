"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: "buyer" | "seller" | "admin";
};

const roleLabel: Record<string, string> = {
  buyer: "Pembeli",
  seller: "Penjual",
  admin: "Admin",
};

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<CurrentUser | null>(null);

  useEffect(() => {
    fetch("/api/v1/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        setUser(d.user ?? d);
      })
      .catch(() => {});
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/login");
    router.refresh();
  }

  function navClass(href: string) {
    const active = pathname === href;
    return `px-3 py-1.5 rounded-lg transition text-xs sm:text-sm font-medium whitespace-nowrap ${
      active
        ? "bg-[#0B2447] text-amber-300 font-semibold shadow-2xs"
        : "text-slate-700 hover:text-[#0B2447] hover:bg-slate-100"
    }`;
  }

  return (
    <header className="bg-white/95 backdrop-blur border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      {/* Top Institutional Accent Bar: Navy & Gold FT UKWMS */}
      <div className="h-1.5 w-full bg-gradient-to-r from-[#0B2447] via-amber-400 to-[#0B2447]" />

      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-[#0B2447] border-2 border-amber-400 text-amber-300 font-black text-sm flex items-center justify-center shadow-xs">
              FT
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-base text-[#0B2447] tracking-tight">
                  Beli-O
                </span>
                <span className="text-[10px] font-bold bg-amber-100 text-[#0B2447] px-1.5 py-0.5 rounded">
                  UKWMS
                </span>
              </div>
              <span className="text-[10px] text-slate-500 font-semibold block">
                Fakultas Teknik · Campus Market
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-1 sm:gap-1.5">
            <Link href="/" className={navClass("/")}>
              Beranda
            </Link>
            <Link href="/catalog" className={navClass("/catalog")}>
              Katalog
            </Link>
            {user?.role === "buyer" && (
              <>
                <Link href="/cart" className={navClass("/cart")}>
                  Keranjang
                </Link>
                <Link href="/orders" className={navClass("/orders")}>
                  Pesanan
                </Link>
              </>
            )}
            {user?.role === "seller" && (
              <Link href="/seller" className={navClass("/seller")}>
                Dashboard Penjual
              </Link>
            )}
            {user?.role === "admin" && (
              <Link href="/admin" className={navClass("/admin")}>
                Panel Admin
              </Link>
            )}
            {user && (
              <Link href="/profile" className={navClass("/profile")}>
                Profil & Privasi
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2.5 text-xs shrink-0">
          {user ? (
            <>
              <div className="hidden sm:flex items-center gap-2 bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-full">
                <span className="text-[11px] font-bold text-[#0B2447] uppercase">
                  {roleLabel[user.role] || user.role}
                </span>
                <span className="text-slate-300">|</span>
                <span className="font-semibold text-slate-800 max-w-[130px] truncate">
                  {user.name}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="border border-slate-300 hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-slate-700 px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer"
              >
                Keluar
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="text-[#0B2447] hover:bg-slate-100 font-semibold px-3 py-1.5 rounded-lg transition"
              >
                Masuk
              </Link>
              <Link
                href="/register"
                className="bg-[#0B2447] hover:bg-[#13315C] text-amber-300 font-semibold px-3.5 py-1.5 rounded-lg shadow-2xs transition"
              >
                Daftar
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}