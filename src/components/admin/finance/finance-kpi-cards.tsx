"use client";

import React from "react";
import { FinanceSummaryDto } from "@/types/finance-analytics";
import { formatVnd } from "./finance-constants";

interface FinanceKpiCardsProps {
  summary: FinanceSummaryDto | null;
  isLoading: boolean;
}

interface CircleKpiTileProps {
  title: string;
  ringValue: string;
  isLoading: boolean;
}

function CircleKpiTile({
  title,
  ringValue,
  isLoading,
}: CircleKpiTileProps) {
  return (
    <div className="min-w-0 p-3 sm:p-4 flex flex-col items-start justify-between gap-1.5">
      <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
        {title}
      </span>

      {isLoading ? (
        <div className="h-7 w-24 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
      ) : (
        <p className="text-base sm:text-lg font-black text-slate-950 dark:text-white tracking-tight tabular-nums whitespace-nowrap">
          {ringValue}
        </p>
      )}
    </div>
  );
}

export function FinanceKpiCards({ summary, isLoading }: FinanceKpiCardsProps) {
  const totalRevenue = summary?.totalRevenue ?? 0;
  const totalExpenses = summary?.totalExpenses ?? 0;
  const netProfit = summary?.netProfit ?? 0;

  return (
    <div className="rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/80 dark:bg-[#111924] shadow-sm grid grid-cols-1 sm:grid-cols-3">
      {/* 1. Tổng doanh thu */}
      <div className="min-w-0 p-3 sm:p-4 flex flex-col justify-between gap-2">
        <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
          Tổng doanh thu
        </span>

        <div>
          {isLoading ? (
            <div className="h-6 w-32 bg-slate-200 dark:bg-slate-800 rounded-lg animate-pulse" />
          ) : (
            <p className="text-base sm:text-lg font-black text-slate-950 dark:text-white tracking-tight tabular-nums leading-tight">
              {formatVnd(totalRevenue)}
            </p>
          )}
        </div>

      </div>

      {/* 2. Tổng chi phí */}
      <div className="min-w-0 p-3 sm:p-4 flex flex-col justify-between gap-2">
        <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
          Tổng chi phí
        </span>

        <div>
          {isLoading ? (
            <div className="h-6 w-32 bg-slate-200 dark:bg-slate-800 rounded-lg animate-pulse" />
          ) : (
            <p className="text-base sm:text-lg font-black text-slate-950 dark:text-white tracking-tight tabular-nums leading-tight">
              {formatVnd(totalExpenses)}
            </p>
          )}
        </div>

      </div>

      {/* 3. Lợi nhuận ròng */}
      <CircleKpiTile
        title="Lợi nhuận ròng"
        ringValue={formatVnd(netProfit)}
        isLoading={isLoading}
      />

    </div>
  );
}
