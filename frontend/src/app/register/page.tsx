"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";
import { BrandLogo } from "@/components/BrandLogo";

function extractAuthError(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object") return fallback;
  const obj = data as Record<string, unknown>;
  if (typeof obj.error === "string" && obj.error) return obj.error;
  if (typeof obj.message === "string" && obj.message) return obj.message;
  if (typeof obj.detail === "string" && obj.detail) return obj.detail;
  if (obj.error && typeof obj.error === "object") {
    const errObj = obj.error as Record<string, unknown>;
    if (typeof errObj.message === "string" && errObj.message) return errObj.message;
  }
  return fallback;
}

export default function RegisterPage() {
  const { t, locale } = useI18n();
  const router = useRouter();
  const isEn = locale === "en";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<"buyer" | "seller">("buyer");
  const [privacyAgreed, setPrivacyAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const normalizedEmail = email.trim().toLowerCase();
  const isSellerDomainInvalid =
    role === "seller" &&
    normalizedEmail.length > 0 &&
    !normalizedEmail.endsWith("@kampus.ac.id");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (name.trim().length < 2) {
      setError(
        isEn
          ? "Please enter your full name (minimum 2 characters)."
          : "Nama lengkap wajib diisi minimal 2 karakter."
      );
      return;
    }

    if (role === "seller" && !normalizedEmail.endsWith("@kampus.ac.id")) {
      setError(t("auth.sellerEmailError"));
      return;
    }

    if (password.length < 8) {
      setError(t("auth.passwordTooShort"));
      return;
    }

    if (!privacyAgreed) {
      setError(
        isEn
          ? "You must agree to the privacy policy before registering."
          : "Anda wajib menyetujui kebijakan privasi sebelum mendaftar."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          name: name.trim(),
          email: normalizedEmail,
          password,
          role,
          privacy_consent: true,
          privacyConsent: true,
          agreed_privacy: true,
          agreedPrivacy: true,
          privacy_agreed: true,
          privacyAgreed: true,
          privacy_accepted: true,
          privacyAccepted: true,
          accept_privacy: true,
          agree_privacy: true,
          privacy_policy: true,
          terms_accepted: true,
          consent: true,
          agreed: true,
          persetujuan_privasi: true,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(extractAuthError(data, t("common.errorGeneric")));
        return;
      }

      const token =
        data?.verify_token ??
        data?.verifyToken ??
        data?.verification_token ??
        data?.verificationToken ??
        data?.token ??
        (data?.data as Record<string, unknown> | undefined)?.verify_token;

      if (typeof token === "string" && token.trim() !== "") {
        await fetch(`/api/v1/auth/verify?token=${encodeURIComponent(token.trim())}`, {
          credentials: "include",
        }).catch(() => null);
      }

      setSuccess(t("auth.registerSuccess"));
      setTimeout(() => {
        router.push(
          `/login?registered=1&email=${encodeURIComponent(normalizedEmail)}`
        );
      }, 900);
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
          {t("auth.registerTitle")}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          {t("auth.registerSubtitle")}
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
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {t("auth.roleLabel")}
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setRole("buyer");
                  setError("");
                }}
                className={`rounded-xl border p-3 text-left transition ${
                  role === "buyer"
                    ? "border-[#0B2447] bg-[#0B2447] text-amber-400 dark:border-amber-400 dark:bg-amber-400 dark:text-[#0B2447]"
                    : "border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                }`}
              >
                <div className="text-xs font-bold">{t("auth.roleBuyer")}</div>
                <div
                  className={`mt-0.5 text-[11px] leading-snug ${
                    role === "buyer"
                      ? "text-amber-200/90 dark:text-[#0B2447]/80"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {t("auth.roleBuyerDesc")}
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRole("seller");
                  setError("");
                }}
                className={`rounded-xl border p-3 text-left transition ${
                  role === "seller"
                    ? "border-[#0B2447] bg-[#0B2447] text-amber-400 dark:border-amber-400 dark:bg-amber-400 dark:text-[#0B2447]"
                    : "border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                }`}
              >
                <div className="text-xs font-bold">{t("auth.roleSeller")}</div>
                <div
                  className={`mt-0.5 text-[11px] leading-snug ${
                    role === "seller"
                      ? "text-amber-200/90 dark:text-[#0B2447]/80"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {t("auth.roleSellerDesc")}
                </div>
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {t("auth.nameLabel")}
            </label>
            <input
              type="text"
              required
              minLength={2}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("auth.namePlaceholder")}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0B2447] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-amber-400"
            />
          </div>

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
              placeholder={
                role === "seller" ? "nama@kampus.ac.id" : "nama@gmail.com / nama@kampus.ac.id"
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0B2447] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-amber-400"
            />
            <p
              className={`mt-1.5 text-xs ${
                isSellerDomainInvalid
                  ? "font-semibold text-red-600 dark:text-red-400"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              {role === "seller" ? t("auth.sellerEmailRule") : t("auth.buyerEmailHint")}
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {t("auth.passwordLabel")}
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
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

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-300">
            <input
              type="checkbox"
              required
              checked={privacyAgreed}
              onChange={(e) => {
                setPrivacyAgreed(e.target.checked);
                if (e.target.checked) setError("");
              }}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#0B2447] dark:accent-amber-400"
            />
            <span className="leading-relaxed">
              {isEn
                ? "I agree to the Privacy Policy and Terms of Use of the Beli-o campus marketplace."
                : "Saya menyetujui Kebijakan Privasi dan Ketentuan Penggunaan ekosistem marketplace kampus Beli-o."}
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting || isSellerDomainInvalid}
            className="w-full rounded-xl bg-amber-400 py-2.5 text-sm font-bold text-[#0B2447] transition hover:bg-amber-300 disabled:opacity-50"
          >
            {submitting ? t("common.loading") : t("nav.register")}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-600 dark:text-slate-300">
          {t("auth.hasAccount")}{" "}
          <Link
            href="/login"
            className="font-bold text-[#0B2447] hover:underline dark:text-amber-400"
          >
            {t("nav.login")}
          </Link>
        </p>
      </div>
    </div>
  );
}