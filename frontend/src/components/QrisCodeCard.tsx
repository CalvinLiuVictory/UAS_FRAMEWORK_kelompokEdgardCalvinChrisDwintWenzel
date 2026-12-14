"use client";

import { useMemo } from "react";
import { useI18n } from "./I18nProvider";
import { formatCurrencyIdr } from "@/lib/i18n";

interface QrisCodeCardProps {
  totalAmount: number;
  referenceId?: string;
}

const GRID_SIZE = 25;

function isFinderModule(r: number, c: number): boolean | null {
  const corners = [
    [0, 0],
    [0, GRID_SIZE - 7],
    [GRID_SIZE - 7, 0],
  ];
  for (const [sr, sc] of corners) {
    const dr = r - sr;
    const dc = c - sc;
    if (dr >= 0 && dr < 7 && dc >= 0 && dc < 7) {
      if (dr === 0 || dr === 6 || dc === 0 || dc === 6) return true;
      if (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4) return true;
      return false;
    }
  }
  if (
    (r < 8 && c === 7) ||
    (r === 7 && c < 8) ||
    (r < 8 && c === GRID_SIZE - 8) ||
    (r === 7 && c >= GRID_SIZE - 8) ||
    (r >= GRID_SIZE - 8 && c === 7) ||
    (r === GRID_SIZE - 8 && c < 8)
  ) {
    return false;
  }
  return null;
}

function buildQrMatrix(seedText: string): boolean[][] {
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const matrix: boolean[][] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < GRID_SIZE; c++) {
      const finder = isFinderModule(r, c);
      if (finder !== null) {
        row.push(finder);
        continue;
      }
      if (r === 6 || c === 6) {
        row.push((r + c) % 2 === 0);
        continue;
      }
      const val = ((hash >>> ((r + c) % 24)) ^ (r * 31 + c * 17)) & 3;
      row.push(val === 0 || val === 3);
    }
    matrix.push(row);
  }
  return matrix;
}

export function QrisCodeCard({ totalAmount, referenceId = "BELIO-UKWMS" }: QrisCodeCardProps) {
  const { t, locale } = useI18n();
  const matrix = useMemo(
    () => buildQrMatrix(`${referenceId}:${totalAmount}`),
    [referenceId, totalAmount]
  );

  return (
    <div className="rounded-xl border border-amber-400/50 bg-slate-50 p-4 text-center dark:border-amber-400/40 dark:bg-slate-800/80">
      <div className="mb-2 flex items-center justify-center gap-2">
        <span className="rounded bg-[#0B2447] px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-amber-400">
          QRIS
        </span>
        <span className="text-xs font-bold text-[#0B2447] dark:text-amber-300">
          {t("cart.qrisTitle")}
        </span>
      </div>

      <p className="mb-3 text-[11px] text-slate-600 dark:text-slate-300">
        {t("cart.qrisSubtitle")}
      </p>

      <div className="mx-auto inline-block rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <svg
          width={168}
          height={168}
          viewBox={`0 0 ${GRID_SIZE + 2} ${GRID_SIZE + 2}`}
          role="img"
          aria-label={t("cart.qrisTitle")}
          className="block"
        >
          <rect x={0} y={0} width={GRID_SIZE + 2} height={GRID_SIZE + 2} fill="#ffffff" />
          {matrix.map((row, r) =>
            row.map((cell, c) =>
              cell ? (
                <rect
                  key={`${r}-${c}`}
                  x={c + 1}
                  y={r + 1}
                  width={1}
                  height={1}
                  fill="#0B2447"
                />
              ) : null
            )
          )}
        </svg>
      </div>

      <p className="mt-2.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
        {t("cart.qrisMerchant")}
      </p>
      <p className="mt-1 text-xs font-extrabold text-amber-600 dark:text-amber-400">
        {t("cart.qrisAmountLabel")}: {formatCurrencyIdr(totalAmount, locale)}
      </p>
      <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
        {t("cart.qrisScanNote")}
      </p>
    </div>
  );
}