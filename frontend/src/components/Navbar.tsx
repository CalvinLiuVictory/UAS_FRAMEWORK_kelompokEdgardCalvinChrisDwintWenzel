"use client";

import Link from "next/link";
import { useEffect, useState, useCallback } from "react";
import { useI18n } from "./I18nProvider";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeSwitcher } from "./ThemeSwitcher";
import { BrandLogo } from "./BrandLogo";

interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: "buyer" | "seller" | "admin" | "BUYER" | "SELLER" | "ADMIN";
}

export function Navbar() {
  const { t } = useI18n();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchCurrentUser = useCallback(() => {
    fetch("/api/v1/auth/me", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const resolved = data?.user ?? (data?.id ? data : null);
        setUser(resolved);
      })
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchCurrentUser();
    window.addEventListener("belio-auth-changed", fetchCurrentUser);
    return () => window.removeEventListener("belio-auth-changed", fetchCurrentUser);
  }, [fetchCurrentUser]);

  async function handleLogout() {
    await fetch("/api/v1/auth/logout", {
      method: "POST",
      credentials: "include",
    });
    setUser(null);
    window.dispatchEvent(new Event("belio-auth-changed"));
    window.location.assign("/login");
  }

  const normalizedRole = user?.role ? user.role.toLowerCase() : null;

  return (
    <header className="sticky top-0 z-40 border-b border-amber-400/30 bg-[#0B2447] text-white shadow-sm">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center">
          <BrandLogo size="md" variant="light" />
        </Link>

        <nav className="flex flex-wrap items-center gap-4 text-sm font-medium text-slate-200">
          <Link href="/" className="transition hover:text-amber-400">
            {t("nav.home")}
          </Link>
          <Link href="/catalog" className="transition hover:text-amber-400">
            {t("nav.catalog")}
          </Link>

          {normalizedRole === "buyer" && (
            <>
              <Link href="/cart" className="transition hover:text-amber-400">
                {t("nav.cart")}
              </Link>
              <Link href="/orders" className="transition hover:text-amber-400">
                {t("nav.orders")}
              </Link>
            </>
          )}

          {normalizedRole === "seller" && (
            <Link href="/seller" className="transition hover:text-amber-400">
              {t("nav.sellerDashboard")}
            </Link>
          )}

          {normalizedRole === "admin" && (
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

          {!loading && !user && (
            <>
              <Link
                href="/login"
                className="rounded-lg border border-amber-400/60 px-3 py-1.5 text-xs font-semibold text-amber-300 transition hover:bg-amber-400/10"
              >
                {t("nav.login")}
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-[#0B2447] transition hover:bg-amber-300"
              >
                {t("nav.register")}
              </Link>
            </>
          )}

          {!loading && user && (
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-amber-400/60 px-3 py-1.5 text-xs font-semibold text-amber-300 transition hover:bg-amber-400/10"
            >
              {t("auth.logout")}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;