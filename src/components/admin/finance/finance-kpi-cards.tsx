"use client";

import React from "react";
import { CircleDollarSign, TrendingDown } from "lucide-react";
import { FinanceSummaryDto } from "@/types/finance-analytics";
import { formatVnd } from "./finance-constants";
import { cn } from "@/lib/utils";

interface FinanceKpiCardsProps {
  summary: FinanceSummaryDto | null;
  isLoading: boolean;
}

interface CircleKpiTileProps {
  title: string;
  ringValue: string;
  subValue: string;
  footnote: string;
  valueColorClass?: string;
  showValue?: boolean;
  subValueClassName?: string;
  isLoading: boolean;
}

function CircleKpiTile({
  title,
  ringValue,
  subValue,
  footnote,
  valueColorClass,
  showValue = true,
  subValueClassName,
  isLoading,
}: CircleKpiTileProps) {
  return (
    <div className="min-w-0 p-3 sm:p-4 flex flex-col items-start justify-between gap-1.5">
      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
        {title}
      </span>

      {showValue && (isLoading ? (
        <div className="h-7 w-24 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
      ) : (
        <p className={`text-xl sm:text-2xl font-black tracking-tight tabular-nums whitespace-nowrap ${valueColorClass || "text-slate-950 dark:text-white"}`}>
          {ringValue}
        </p>
      ))}

      {isLoading ? (
        <div className="space-y-1.5 w-full flex flex-col items-start">
          <div className="h-4 w-24 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
          <div className="h-3 w-16 bg-slate-100 dark:bg-slate-800/70 rounded animate-pulse" />
        </div>
      ) : (
        <div className="space-y-0.5 min-w-0 w-full">
          {subValue && (
            <p className={cn("text-xs font-black text-slate-950 dark:text-white tabular-nums truncate", subValueClassName)}>
              {subValue}
            </p>
          )}
          <p className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 truncate">
            {footnote}
          </p>
        </div>
      )}
    </div>
  );
}

export function FinanceKpiCards({ summary, isLoading }: FinanceKpiCardsProps) {
  const totalRevenue = summary?.totalRevenue ?? 0;
  const totalExpenses = summary?.totalExpenses ?? 0;
  const netProfit = summary?.netProfit ?? 0;
  const profitMargin = summary?.profitMargin ?? 0;
  const completedPayments = summary?.completedPayments ?? 0;
  const usdRate = summary?.usdToVndRate ?? 0;

  const expenseRatio =
    totalRevenue > 0
      ? (totalExpenses / totalRevenue) * 100
      : totalExpenses > 0
        ? 100
        : 0;
  const isProfitPositive = netProfit >= 0;

  return (
    <div className="rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/80 dark:bg-[#111924] shadow-sm grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/90 dark:divide-slate-700/80">
      {/* 1. Tổng doanh thu */}
      <div className="min-w-0 p-3 sm:p-4 flex flex-col justify-between gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#395342] dark:text-[#b5dec0]">
            Tổng doanh thu
          </span>
          <div className="w-7 h-7 rounded-lg bg-[#5B8267] text-white flex items-center justify-center shadow-xs shrink-0">
            <CircleDollarSign className="w-4 h-4" />
          </div>
        </div>

        <div>
          {isLoading ? (
            <div className="h-9 w-36 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
          ) : (
            <p className="text-xl sm:text-2xl font-black text-slate-950 dark:text-white tracking-tight tabular-nums leading-tight">
              {formatVnd(totalRevenue)}
            </p>
          )}
        </div>

        <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
          {completedPayments.toLocaleString("vi-VN")} giao dịch hoàn tất
        </p>
      </div>

      {/* 2. Tổng chi phí */}
      <div className="min-w-0 p-3 sm:p-4 flex flex-col justify-between gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            Tổng chi phí
          </span>
          <div className="w-7 h-7 rounded-lg bg-amber-500/15 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 flex items-center justify-center shrink-0">
            <TrendingDown className="w-4 h-4" />
          </div>
        </div>

        <div>
          {isLoading ? (
            <div className="h-9 w-32 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
          ) : (
            <p className="text-xl sm:text-2xl font-black text-amber-700 dark:text-amber-300 tracking-tight tabular-nums leading-tight">
              {formatVnd(totalExpenses)}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
          <span>Chiếm {expenseRatio.toFixed(1)}% doanh thu</span>
          {usdRate > 0 && (
            <span className="text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
              1$ = {new Intl.NumberFormat("vi-VN").format(usdRate)} ₫
            </span>
          )}
        </div>
      </div>

      {/* 3. Lợi nhuận ròng */}
      <CircleKpiTile
        title="Lợi nhuận ròng"
        ringValue={formatVnd(netProfit)}
        subValue=""
        footnote={
          isProfitPositive ? "Hiệu quả dương" : "Chi phí vượt doanh thu"
        }
        valueColorClass={
          isProfitPositive
            ? "text-[#3d654a] dark:text-[#b5dec0]"
            : "text-rose-600 dark:text-rose-400"
        }
        isLoading={isLoading}
      />

    </div>
  );
}
