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
        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white/20 text-white backdrop-blur-sm">
          <ArrowUpRight className={`w-3 h-3 ${!isPositive ? "rotate-90" : ""}`} />
          {formatted}
        </span>
      );
    }

    return (
      <span
        className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
          isPositive
            ? "bg-[#5B8267]/10 text-[#5B8267] dark:bg-emerald-950/40 dark:text-emerald-400"
            : "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400"
        }`}
      >
        <ArrowUpRight className={`w-3 h-3 ${!isPositive ? "rotate-90" : ""}`} />
        {formatted}
      </span>
    );
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
      {/* Card 1: Featured Primary Card with Brand Green Gradient */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#5B8267] via-[#4d7258] to-[#3a5843] p-5 sm:p-6 text-white shadow-lg shadow-[#5B8267]/20 flex flex-col justify-between min-h-[160px] transition-transform hover:-translate-y-0.5">
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm font-medium text-white/80">
            Học viên trả phí
          </span>
          <div className="w-10 h-10 rounded-full bg-white text-[#5B8267] flex items-center justify-center shadow-md">
            <ShoppingCart className="w-5 h-5" />
          </div>
        </div>

        <div className="my-2">
          {isLoading ? (
            <div className="h-9 w-32 bg-white/20 rounded-xl animate-pulse" />
          ) : (
            <div className="flex items-baseline gap-2.5">
              <span className="text-3xl sm:text-4xl font-black tracking-tight">
                {totalSubscribers.toLocaleString("vi-VN")}
              </span>
              {renderChangeBadge(subscribersChange, true)}
            </div>
          )}
        </div>

        <div className="text-xs text-white/70 font-medium">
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
          <div className="w-10 h-10 rounded-full bg-[#5B8267] text-white flex items-center justify-center shadow-md shadow-[#5B8267]/20">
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

      {/* Card 4: Retention & Churn Rate */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between min-h-[160px] transition-transform hover:-translate-y-0.5">
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
            Tỷ lệ gia hạn & Duy trì
          </span>
          <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-950/40 text-[#2E90D9] flex items-center justify-center shadow-sm">
            <ShieldCheck className="w-5 h-5 text-[#2E90D9]" />
          </div>
        </div>

        <div className="my-2">
          {isLoading ? (
            <div className="h-9 w-28 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
          ) : (
            <div className="flex items-baseline gap-2.5">
              <span className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white">
                {retentionRate.toFixed(1)}%
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/10 text-[#5B8267] dark:bg-emerald-950/40 dark:text-emerald-400">
                Top EdTech
              </span>
            </div>
          )}
        </div>

        <div className="text-xs text-slate-400 dark:text-slate-500 font-medium flex items-center justify-between">
          <span>Churn rời bỏ: <strong className="text-slate-700 dark:text-slate-300 font-bold">{churnRate.toFixed(1)}%</strong></span>
          <span className="text-emerald-600 dark:text-emerald-400 text-[11px] font-semibold">Tối ưu</span>
        </div>
      </div>
    </div>
  );
}
