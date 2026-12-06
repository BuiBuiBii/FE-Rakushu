"use client";

import React from "react";
import {
  ShoppingCart,
  Users,
  CircleDollarSign,
  ArrowUpRight,
  ShieldCheck,
} from "lucide-react";

interface AnalyticsKpiRowProps {
  totalSubscribers?: number;
  subscribersChange?: number;
  lastMonthSubscribers?: number;
  newLearners?: number;
  learnersChange?: number;
  lastMonthLearners?: number;
  totalRevenue?: number;
  revenueChange?: number;
  lastMonthRevenue?: number;
  retentionRate?: number;
  churnRate?: number;
  isLoading?: boolean;
}

export function AnalyticsKpiRow({
  totalSubscribers = 0,
  subscribersChange = 0,
  lastMonthSubscribers = 0,
  newLearners = 0,
  learnersChange = 0,
  lastMonthLearners = 0,
  totalRevenue = 0,
  revenueChange = 0,
  lastMonthRevenue = 0,
  retentionRate = 94.6,
  churnRate = 2.1,
  isLoading = false,
}: AnalyticsKpiRowProps) {
  const formatVnd = (val: number) => {
    return new Intl.NumberFormat("vi-VN").format(val) + " ₫";
  };

  const renderChangeBadge = (
    change: number,
    isDarkBg = false
  ) => {
    const isPositive = change >= 0;
    const formatted = `${isPositive ? "+" : ""}${change.toFixed(1)}%`;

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
    <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-3 gap-4 sm:gap-5">
      {/* Card 1: Featured Primary Card with Brand Green Gradient */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#476b52] via-[#395843] to-[#294231] dark:from-[#3d5e47] dark:via-[#2f4b38] dark:to-[#223829] p-5 sm:p-6 text-white shadow-lg shadow-[#395843]/25 dark:shadow-black/40 border border-transparent dark:border-[#8fbf9e]/45 flex flex-col justify-between min-h-[160px] transition-transform hover:-translate-y-0.5">
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm font-semibold text-white/95">
            Học viên trả phí
          </span>
          <div className="w-10 h-10 rounded-full bg-white text-[#2f523a] flex items-center justify-center shadow-md">
            <ShoppingCart className="w-5 h-5" />
          </div>
        </div>

        <div className="my-2">
          {isLoading ? (
            <div className="h-9 w-32 bg-white/20 rounded-xl animate-pulse" />
          ) : (
            <div className="flex items-baseline gap-2.5">
              <span className="text-3xl sm:text-4xl font-black tracking-tight text-white">
                {totalSubscribers.toLocaleString("vi-VN")}
              </span>
              {renderChangeBadge(subscribersChange, true)}
            </div>
          )}
        </div>

        <div className="text-xs text-white/85 font-medium">
          Tháng trước: {lastMonthSubscribers.toLocaleString("vi-VN")} học viên
        </div>
      </div>

      {/* Card 2: New Learners */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between min-h-[160px] transition-transform hover:-translate-y-0.5">
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
            Học viên mới tháng này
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
              <span className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white">
                {newLearners.toLocaleString("vi-VN")}
              </span>
              {renderChangeBadge(learnersChange, false)}
            </div>
          )}
        </div>

        <div className="text-xs text-slate-400 dark:text-slate-500 font-medium">
          Tháng trước: {lastMonthLearners.toLocaleString("vi-VN")} tài khoản
        </div>
      </div>

      {/* Card 3: Total Revenue / MRR */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between min-h-[160px] transition-transform hover:-translate-y-0.5">
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
            Doanh thu định kỳ (MRR)
          </span>
          <div className="w-10 h-10 rounded-full bg-[#476b52] dark:bg-[#3d5e47] text-white flex items-center justify-center shadow-md shadow-[#395843]/20 dark:shadow-black/30 dark:ring-1 dark:ring-[#8fbf9e]/50">
            <CircleDollarSign className="w-5 h-5" />
          </div>
        </div>

        <div className="my-2">
          {isLoading ? (
            <div className="h-9 w-40 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
          ) : (
            <div className="flex items-baseline gap-2.5">
              <span className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                {formatVnd(totalRevenue)}
              </span>
              {renderChangeBadge(revenueChange, false)}
            </div>
          )}
        </div>

        <div className="text-xs text-slate-400 dark:text-slate-500 font-medium">
          Tháng trước: {formatVnd(lastMonthRevenue)}
        </div>
      </div>
    </div>
  );
}
