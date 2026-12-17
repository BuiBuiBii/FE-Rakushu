"use client";

import React from "react";
import {
  ShoppingCart,
  Users,
  CircleDollarSign,
  ArrowUpRight,
} from "lucide-react";
import { AdminDashboardPeriod } from "@/types/admin-dashboard";
import {
  formatGrowthPercent,
  formatMetricOrDash,
  getAdminPeriodLabels,
} from "@/lib/analytics-formatters";

interface AnalyticsKpiRowProps {
  period: AdminDashboardPeriod;
  activePayingLearners?: number | null;
  periodPayingLearners?: number | null;
  periodSuccessfulTransactions?: number | null;
  totalSuccessfulTransactions?: number | null;
  periodNewLearners?: number | null;
  previousPeriodNewLearners?: number | null;
  newLearnersGrowthPercent?: number | null;
  totalLearners?: number | null;
  periodRevenueVnd?: number | null;
  previousPeriodRevenueVnd?: number | null;
  cumulativeRevenueVnd?: number | null;
  revenueGrowthPercent?: number | null;
  arpuVnd?: number | null;
  isLoading?: boolean;
}

const formatVnd = (val: number) => `${new Intl.NumberFormat("vi-VN").format(val)} ₫`;

export function AnalyticsKpiRow({
  period,
  activePayingLearners,
  periodPayingLearners,
  periodSuccessfulTransactions,
  totalSuccessfulTransactions,
  periodNewLearners,
  previousPeriodNewLearners,
  newLearnersGrowthPercent,
  totalLearners,
  periodRevenueVnd,
  previousPeriodRevenueVnd,
  cumulativeRevenueVnd,
  revenueGrowthPercent,
  arpuVnd,
  isLoading = false,
}: AnalyticsKpiRowProps) {
  const labels = getAdminPeriodLabels(period);

  const renderChangeBadge = (change: number | null | undefined, isDarkBg = false) => {
    if (change === null || change === undefined || !Number.isFinite(change)) {
      return (
        <span
          className={
            isDarkBg
              ? "inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white/15 text-white/90 border border-white/20"
              : "inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500 border border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
          }
          title="Chưa có dữ liệu kỳ trước để so sánh tăng trưởng"
        >
          —
        </span>
      );
    }

    const isPositive = change >= 0;
    const formatted = formatGrowthPercent(change);

    if (isDarkBg) {
      return (
        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-white/25 text-white border border-white/20 backdrop-blur-sm">
          <ArrowUpRight className={`w-3 h-3 ${!isPositive ? "rotate-90" : ""}`} />
          {formatted}
        </span>
      );
    }

    return (
      <span
        className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
          isPositive
            ? "bg-[#5B8267]/15 text-[#2f523a] border border-[#5B8267]/25 dark:bg-[#5B8267]/30 dark:text-[#c7ebd0] dark:border-[#8fbf9e]/55"
            : "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400"
        }`}
      >
        <ArrowUpRight className={`w-3 h-3 ${!isPositive ? "rotate-90" : ""}`} />
        {formatted}
      </span>
    );
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
      {/* Card 1: Active Paying Learners (Distinct UserId) */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#476b52] via-[#395843] to-[#294231] dark:from-[#3d5e47] dark:via-[#2f4b38] dark:to-[#223829] p-5 sm:p-6 text-white shadow-lg shadow-[#395843]/25 dark:shadow-black/40 border border-transparent dark:border-[#8fbf9e]/45 flex flex-col justify-between min-h-[164px] transition-transform hover:-translate-y-0.5">
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm font-semibold text-white/95">
            Học viên trả phí đang hiệu lực
          </span>
          <div className="w-10 h-10 rounded-full bg-white text-[#2f523a] flex items-center justify-center shadow-md">
            <ShoppingCart className="w-5 h-5" />
          </div>
        </div>

        <div className="my-2">
          {isLoading ? (
            <div className="h-9 w-32 bg-white/20 rounded-xl animate-pulse" />
          ) : (
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span className="text-3xl sm:text-4xl font-black tracking-tight text-white tabular-nums">
                {formatMetricOrDash(activePayingLearners)}
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/15 text-white/95">
                {formatMetricOrDash(periodPayingLearners)} trả phí {labels.currentLabel.toLowerCase()}
              </span>
            </div>
          )}
        </div>

        <div className="text-xs text-white/85 font-medium flex items-center justify-between gap-2">
          <span>
            Giao dịch thành công ({labels.currentLabel.toLowerCase()}):{" "}
            <strong className="text-white">{formatMetricOrDash(periodSuccessfulTransactions)}</strong>
          </span>
          <span className="text-white/75">
            Tổng: {formatMetricOrDash(totalSuccessfulTransactions)}
          </span>
        </div>
      </div>

      {/* Card 2: New Learners */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between min-h-[164px] transition-transform hover:-translate-y-0.5">
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
            Học viên mới ({labels.currentLabel.toLowerCase()})
          </span>
          <div className="w-10 h-10 rounded-full bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center shadow-sm">
            <Users className="w-5 h-5 text-white" />
          </div>
        </div>

        <div className="my-2">
          {isLoading ? (
            <div className="h-9 w-24 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
          ) : (
            <div className="flex items-baseline gap-2.5">
              <span className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white tabular-nums">
                {formatMetricOrDash(periodNewLearners)}
              </span>
              {renderChangeBadge(newLearnersGrowthPercent, false)}
            </div>
          )}
        </div>

        <div className="text-xs text-slate-400 dark:text-slate-500 font-medium flex items-center justify-between gap-2">
          <span>
            {labels.previousLabel}: {formatMetricOrDash(previousPeriodNewLearners)}
          </span>
          <span>Tổng: {formatMetricOrDash(totalLearners)}</span>
        </div>
      </div>

      {/* Card 3: Period Revenue + Cumulative Revenue + ARPU */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between min-h-[164px] transition-transform hover:-translate-y-0.5">
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
            {labels.revenueColumnLabel}
          </span>
          <div className="w-10 h-10 rounded-full bg-[#476b52] dark:bg-[#3d5e47] text-white flex items-center justify-center shadow-md shadow-[#395843]/20 dark:shadow-black/30 dark:ring-1 dark:ring-[#8fbf9e]/50">
            <CircleDollarSign className="w-5 h-5" />
          </div>
        </div>

        <div className="my-2">
          {isLoading ? (
            <div className="h-9 w-40 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
          ) : (
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white tabular-nums">
                {formatMetricOrDash(periodRevenueVnd, formatVnd)}
              </span>
              {renderChangeBadge(revenueGrowthPercent, false)}
            </div>
          )}
        </div>

        <div className="text-xs text-slate-400 dark:text-slate-500 font-medium flex flex-col gap-0.5">
          <div className="flex items-center justify-between gap-2">
            <span>
              {labels.previousLabel}: {formatMetricOrDash(previousPeriodRevenueVnd, formatVnd)}
            </span>
            <span>ARPU: {formatMetricOrDash(arpuVnd, formatVnd)}</span>
          </div>
          <span>
            Lũy kế toàn thời gian:{" "}
            <strong className="text-slate-600 dark:text-slate-300">
              {formatMetricOrDash(cumulativeRevenueVnd, formatVnd)}
            </strong>
          </span>
        </div>
      </div>
    </div>
  );
}
