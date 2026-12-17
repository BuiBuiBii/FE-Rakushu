"use client";

import React from "react";
import { CircleDollarSign, TrendingDown } from "lucide-react";
import { FinanceSummaryDto } from "@/types/finance-analytics";
import { formatVnd, formatVndShort } from "./finance-constants";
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
  progress: number;
  ringColor: string;
  valueColorClass?: string;
  isLoading: boolean;
}

function CircleKpiTile({
  title,
  ringValue,
  subValue,
  footnote,
  progress,
  ringColor,
  valueColorClass,
  isLoading,
}: CircleKpiTileProps) {
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, progress));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="rounded-2xl p-3 sm:p-3.5 bg-white dark:bg-[#111924] border border-slate-300/90 dark:border-slate-700/80 hover:border-slate-400 dark:hover:border-slate-600 shadow-sm flex flex-col items-center justify-between text-center gap-1.5 transition-all">
      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
        {title}
      </span>

      {isLoading ? (
        <div className="w-16 h-16 rounded-full border-4 border-slate-200 dark:border-slate-700 animate-pulse my-0.5" />
      ) : (
        <div className="relative w-[64px] h-[64px] flex items-center justify-center shrink-0">
          <svg
            className="w-full h-full -rotate-90"
            viewBox="0 0 76 76"
            aria-hidden="true"
          >
            <circle
              cx="38"
              cy="38"
              r={radius}
              fill="none"
              className="stroke-slate-200 dark:stroke-slate-800"
              strokeWidth="6"
            />
            <circle
              cx="38"
              cy="38"
              r={radius}
              fill="none"
              stroke={ringColor}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-500 ease-out"
            />
          </svg>
          <span
            className={cn(
              "absolute inset-0 flex items-center justify-center text-xs font-black tracking-tight tabular-nums px-1",
              valueColorClass || "text-slate-950 dark:text-white"
            )}
          >
            {ringValue}
          </span>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-1.5 w-full flex flex-col items-center">
          <div className="h-4 w-24 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
          <div className="h-3 w-16 bg-slate-100 dark:bg-slate-800/70 rounded animate-pulse" />
        </div>
      ) : (
        <div className="space-y-0.5 min-w-0 w-full">
          <p className="text-xs font-black text-slate-950 dark:text-white tabular-nums truncate">
            {subValue}
          </p>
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
      ? Math.min(100, (totalExpenses / totalRevenue) * 100)
      : totalExpenses > 0
        ? 100
        : 0;
  const isProfitPositive = netProfit >= 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
      {/* 1. Tổng doanh thu (Nổi bật số liệu, không circle graph) */}
      <div className="rounded-2xl p-3 sm:p-3.5 bg-gradient-to-br from-[#5B8267]/16 via-white to-white dark:from-[#5B8267]/28 dark:via-[#121c27] dark:to-[#101822] border border-[#5B8267]/50 dark:border-[#7da78c]/65 shadow-sm flex flex-col justify-between gap-2">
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

      {/* 2. Tổng chi phí (Nổi bật số liệu, không circle graph) */}
      <div className="rounded-2xl p-3 sm:p-3.5 bg-white dark:bg-[#111924] border border-slate-300/90 dark:border-slate-700/80 hover:border-slate-400 dark:hover:border-slate-600 shadow-sm flex flex-col justify-between gap-2">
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

      {/* 3. Lợi nhuận ròng (Circle graph) */}
      <CircleKpiTile
        title="Lợi nhuận ròng"
        ringValue={formatVndShort(netProfit).replace(" ₫", "")}
        subValue={formatVnd(netProfit)}
        footnote={
          isProfitPositive ? "Hiệu quả dương" : "Chi phí vượt doanh thu"
        }
        progress={
          isProfitPositive
            ? Math.min(100, Math.max(12, profitMargin))
            : Math.min(100, Math.abs(profitMargin))
        }
        ringColor={isProfitPositive ? "#7da78c" : "#f43f5e"}
        valueColorClass={
          isProfitPositive
            ? "text-[#3d654a] dark:text-[#b5dec0]"
            : "text-rose-600 dark:text-rose-400"
        }
        isLoading={isLoading}
      />

      {/* 4. Biên lợi nhuận (Circle graph) */}
      <CircleKpiTile
        title="Biên độ lợi nhuận"
        ringValue={`${profitMargin.toFixed(1)}%`}
        subValue={isProfitPositive ? "Lãi ròng ổn định" : "Biên lợi nhuận âm"}
        footnote={isProfitPositive ? "Tỷ suất sinh lời" : "Cần tối ưu chi phí"}
        progress={Math.min(100, Math.max(0, Math.abs(profitMargin)))}
        ringColor={profitMargin >= 0 ? "#2E90D9" : "#f43f5e"}
        valueColorClass={
          profitMargin >= 0
            ? "text-sky-700 dark:text-sky-300"
            : "text-rose-600 dark:text-rose-400"
        }
        isLoading={isLoading}
      />
    </div>
  );
}
