"use client";

import { useTheme } from "./ThemeProvider";
import { useI18n } from "./I18nProvider";

export function ThemeSwitcher() {
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={t("theme.toggleAria")}
      aria-pressed={isDark}
      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-[#0B2447] px-2.5 py-1.5 text-xs font-semibold text-slate-100 transition hover:border-amber-400 hover:text-amber-300"
    >
      {isDark ? (
        <>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            className="h-3.5 w-3.5 text-amber-400"
          >
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
          </svg>
          <span>{t("theme.light")}</span>
        </>
      ) : (
        <>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            className="h-3.5 w-3.5 text-amber-400"
          >
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
          </svg>
          <span>{t("theme.dark")}</span>
        </>
      )}
    </button>
  );
}