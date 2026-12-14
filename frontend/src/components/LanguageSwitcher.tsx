"use client";

import { useI18n } from "./I18nProvider";

export function LanguageSwitcher() {
  const { locale, setLocale } = useI18n();

  return (
    <div
      role="group"
      aria-label="Pilihan Bahasa / Language Switcher"
      className="inline-flex items-center rounded-lg border border-amber-400/40 bg-[#0B2447] p-0.5 text-xs font-semibold"
    >
      <button
        type="button"
        onClick={() => setLocale("id")}
        aria-pressed={locale === "id"}
        className={`rounded-md px-2.5 py-1 transition ${
          locale === "id"
            ? "bg-amber-400 text-[#0B2447]"
            : "text-slate-200 hover:text-white"
        }`}
      >
        ID
      </button>
      <button
        type="button"
        onClick={() => setLocale("en")}
        aria-pressed={locale === "en"}
        className={`rounded-md px-2.5 py-1 transition ${
          locale === "en"
            ? "bg-amber-400 text-[#0B2447]"
            : "text-slate-200 hover:text-white"
        }`}
      >
        EN
      </button>
    </div>
  );
}