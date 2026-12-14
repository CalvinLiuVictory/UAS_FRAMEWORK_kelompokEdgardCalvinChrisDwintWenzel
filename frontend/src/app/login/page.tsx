"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";
import { BrandLogo } from "@/components/BrandLogo";

function extractAuthError(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object") return fallback;
  const obj = data as Record<string, unknown>;
  if (typeof obj.message === "string" && obj.message) return obj.message;
  if (typeof obj.detail === "string" && obj.detail) return obj.detail;
  if (typeof obj.error === "string" && obj.error) return obj.error;
  if (obj.error && typeof obj.error === "object") {
    const errObj = obj.error as Record<string, unknown>;
    if (typeof errObj.message === "string" && errObj.message) return errObj.message;
  }
  return fallback;
}

function getRedirectPathByRole(roleRaw: unknown): string {
  const role = String(roleRaw ?? "").toLowerCase();
  if (role === "admin") return "/admin";
  if (role === "seller") return "/seller";
  return "/catalog";
}

function LoginFormContent() {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const prefillEmail = searchParams.get("email");
    if (prefillEmail) setEmail(prefillEmail);
    if (searchParams.get("registered") === "1") {
      setSuccess(t("auth.registerSuccess"));
    }
  }, [searchParams, t]);

  function fillDemo(demoEmail: string) {
    setEmail(demoEmail);
    setPassword("Password123!");
    setError("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);

    const normalizedEmail = email.trim().toLowerCase();

    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: normalizedEmail, password }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(extractAuthError(data, t("common.errorGeneric")));
        return;
      }

      let resolvedRole =
        (data?.user as Record<string, unknown> | undefined)?.role ?? data?.role;

      if (!resolvedRole) {
        const meRes = await fetch("/api/v1/auth/me", { credentials: "include" });
        if (meRes.ok) {
          const meData = await meRes.json().catch(() => ({}));
          resolvedRole = meData?.user?.role ?? meData?.role;
        }
      }

      setSuccess(t("auth.loginSuccess"));
      window.dispatchEvent(new Event("belio-auth-changed"));
      window.location.assign(getRedirectPathByRole(resolvedRole));
    } catch {
      setError(t("common.errorGeneric"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-5">
          <BrandLogo size="lg" variant="auto" />
        </div>

        <h1 className="text-2xl font-bold text-[#0B2447] dark:text-amber-400">
          {t("auth.loginTitle")}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          {t("auth.loginSubtitle")}
        </p>

        {error && (
          <div className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-xs font-medium text-red-700 dark:bg-red-950/60 dark:text-red-300">
            {error}
          </div>
        )}
        {success && (
          <div className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {t("auth.emailLabel")}
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("auth.emailPlaceholder")}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0B2447] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-amber-400"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {t("auth.passwordLabel")}
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("auth.passwordPlaceholder")}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 pr-24 text-sm text-slate-900 focus:border-[#0B2447] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-amber-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-[#0B2447] dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-amber-400"
              >
                {showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#0B2447] py-2.5 text-sm font-bold text-amber-400 transition hover:bg-[#103160] disabled:opacity-60 dark:bg-amber-400 dark:text-[#0B2447] dark:hover:bg-amber-300"
          >
            {submitting ? t("common.loading") : t("nav.login")}
          </button>
        </form>

        <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
          <p className="mb-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {t("auth.demoQuickFill")}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => fillDemo("pembeli@kampus.ac.id")}
              className="rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-[#0B2447] hover:text-[#0B2447] dark:border-slate-700 dark:text-slate-200 dark:hover:border-amber-400 dark:hover:text-amber-400"
            >
              {t("auth.roleBuyer")}
            </button>
            <button
              type="button"
              onClick={() => fillDemo("penjual@kampus.ac.id")}
              className="rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-[#0B2447] hover:text-[#0B2447] dark:border-slate-700 dark:text-slate-200 dark:hover:border-amber-400 dark:hover:text-amber-400"
            >
              {t("auth.roleSeller")}
            </button>
            <button
              type="button"
              onClick={() => fillDemo("admin@kampus.ac.id")}
              className="rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-[#0B2447] hover:text-[#0B2447] dark:border-slate-700 dark:text-slate-200 dark:hover:border-amber-400 dark:hover:text-amber-400"
            >
              Admin
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-600 dark:text-slate-300">
          {t("auth.noAccount")}{" "}
          <Link
            href="/register"
            className="font-bold text-[#0B2447] hover:underline dark:text-amber-400"
          >
            {t("nav.register")}
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex min-h-[75vh] max-w-md items-center justify-center px-4 py-12 text-sm text-slate-500">
          Beli-o...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}