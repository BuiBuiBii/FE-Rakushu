"use client";

import React from "react";
import {
  ShoppingCart,
  Users,
  CircleDollarSign,
  ArrowUpRight,
} from "lucide-react";

export function AnalyticsKpiRow() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
      {/* Card 1: Featured Primary Card with Brand Green Gradient */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#5B8267] via-[#4d7258] to-[#3a5843] p-5 sm:p-6 text-white shadow-lg shadow-[#5B8267]/20 flex flex-col justify-between min-h-[160px] transition-transform hover:-translate-y-0.5">
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm font-medium text-white/80">
            Tổng lượt đăng ký
          </span>
          <div className="w-10 h-10 rounded-full bg-white text-[#5B8267] flex items-center justify-center shadow-md">
            <ShoppingCart className="w-5 h-5" />
          </div>
        </div>

        <div className="my-2">
          <div className="flex items-baseline gap-2.5">
            <span className="text-3xl sm:text-4xl font-black tracking-tight">
              2,500
            </span>
            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white/20 text-white backdrop-blur-sm">
              <ArrowUpRight className="w-3 h-3" />
              14.9%
            </span>
          </div>
        </div>

        <div className="text-xs text-white/70 font-medium">
          Tháng trước: 2,145
        </div>
      </div>

      {/* Card 2: New Learners / Customers */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between min-h-[160px] transition-transform hover:-translate-y-0.5">
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
            Học viên mới
          </span>
          <div className="w-10 h-10 rounded-full bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center shadow-sm">
            <Users className="w-5 h-5 text-white" />
          </div>
        </div>

        <div className="my-2">
          <div className="flex items-baseline gap-2.5">
            <span className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white">
              148
            </span>
            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#5B8267]/10 text-[#5B8267] dark:bg-emerald-950/40 dark:text-emerald-400">
              <ArrowUpRight className="w-3 h-3" />
              7.5%
            </span>
          </div>
        </div>

        <div className="text-xs text-slate-400 dark:text-slate-500 font-medium">
          Tháng trước: 112
        </div>
      </div>

      {/* Card 3: Total Revenue (MRR) */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between min-h-[160px] transition-transform hover:-translate-y-0.5">
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
            Tổng doanh thu (MRR)
          </span>
          <div className="w-10 h-10 rounded-full bg-[#5B8267] text-white flex items-center justify-center shadow-md shadow-[#5B8267]/20">
            <CircleDollarSign className="w-5 h-5" />
          </div>
        </div>

        <div className="my-2">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              84.500.000 ₫
            </span>
          </div>
        </div>

        <div className="text-xs text-slate-400 dark:text-slate-500 font-medium">
          Tháng trước: 74.000.000 ₫
        </div>
      </div>
    </div>
  );
}
