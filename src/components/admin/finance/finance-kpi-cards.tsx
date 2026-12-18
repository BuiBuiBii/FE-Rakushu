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
    <div>
      <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider font-semibold block">
        {title}
      </span>

      {isLoading ? (
        <div className="h-7 w-24 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
      ) : (
        <p className="text-sm font-bold text-slate-800 dark:text-slate-200 tabular-nums whitespace-nowrap">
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
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/60">
      {/* 1. Tổng doanh thu */}
      <div>
        <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider font-semibold block">
          Tổng doanh thu
        </span>

        <div>
          {isLoading ? (
            <div className="h-6 w-32 bg-slate-200 dark:bg-slate-800 rounded-lg animate-pulse" />
          ) : (
            <p className="text-sm font-black text-slate-900 dark:text-white tabular-nums">
              {formatVnd(totalRevenue)}
            </p>
          )}
        </div>

      </div>

      {/* 2. Tổng chi phí */}
      <div>
        <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider font-semibold block">
          Tổng chi phí
        </span>

        <div>
          {isLoading ? (
            <div className="h-6 w-32 bg-slate-200 dark:bg-slate-800 rounded-lg animate-pulse" />
          ) : (
            <p className="text-sm font-black text-[#5B8267] dark:text-[#b5dec0] tabular-nums">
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
