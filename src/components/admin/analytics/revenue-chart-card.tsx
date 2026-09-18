"use client";

import React, { useState } from "react";
import { BarChart3, TrendingUp, Calendar, ArrowUpRight } from "lucide-react";
import { MonthlyRevenuePoint } from "@/types/admin-analytics";
import { cn } from "@/lib/utils";

interface RevenueChartCardProps {
  monthlyData: MonthlyRevenuePoint[];
}

export function RevenueChartCard({ monthlyData }: RevenueChartCardProps) {
  const [timeframe, setTimeframe] = useState<"3m" | "6m" | "12m">("12m");
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const displayData =
    timeframe === "3m"
      ? monthlyData.slice(-3)
      : timeframe === "6m"
      ? monthlyData.slice(-6)
      : monthlyData;

  const maxRevenue = Math.max(...displayData.map((d) => d.revenue), 1);
  const totalPeriodRevenue = displayData.reduce((acc, cur) => acc + cur.revenue, 0);
  const avgMonthlyRevenue = Math.round(totalPeriodRevenue / displayData.length);

  const formatVnd = (val: number) => {
    return new Intl.NumberFormat("vi-VN").format(val) + " ₫";
  };

  return (
    <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f2b] shadow-sm space-y-6">
      {/* Card Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-800 dark:text-white">
              Xu hướng doanh thu & Tăng trưởng thuê bao
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Biểu đồ doanh thu định kỳ thực tế theo các mốc thời gian
          </p>
        </div>

        {/* Timeframe selector */}
        <div className="flex items-center bg-slate-100 dark:bg-[#111923] p-1 rounded-xl border border-slate-200/80 dark:border-slate-800 self-start sm:self-auto">
          {(
            [
              { label: "3 tháng gần nhất", value: "3m" },
              { label: "6 tháng gần nhất", value: "6m" },
              { label: "12 tháng (Toàn bộ)", value: "12m" },
            ] as const
          ).map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setTimeframe(t.value)}
              className={cn(
                "px-3 py-1.5 text-xs font-semibold rounded-lg transition-all",
                timeframe === t.value
                  ? "bg-white dark:bg-[#1e2a3b] text-[#5B8267] dark:text-emerald-400 shadow-sm font-bold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-[#111923] border border-slate-100 dark:border-slate-800/80">
        <div>
          <span className="text-[11px] font-medium text-slate-400 block">
            Tổng doanh thu kỳ chọn
          </span>
          <span className="text-lg font-bold text-slate-900 dark:text-white font-mono mt-0.5 block">
            {formatVnd(totalPeriodRevenue)}
          </span>
        </div>
        <div>
          <span className="text-[11px] font-medium text-slate-400 block">
            Doanh thu trung bình / tháng
          </span>
          <span className="text-lg font-bold text-[#5B8267] dark:text-emerald-400 font-mono mt-0.5 block">
            {formatVnd(avgMonthlyRevenue)}
          </span>
        </div>
        <div>
          <span className="text-[11px] font-medium text-slate-400 block">
            Tháng đạt đỉnh cao nhất
          </span>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="text-lg font-bold text-slate-900 dark:text-white font-mono">
              {formatVnd(maxRevenue)}
            </span>
            <span className="inline-flex items-center text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.2 rounded">
              Đỉnh kỳ
            </span>
          </div>
        </div>
      </div>

      {/* Visual Bar Chart */}
      <div className="pt-4">
        <div className="h-60 flex items-end gap-2 sm:gap-4 px-2">
          {displayData.map((d, index) => {
            const heightPercent = Math.max(12, Math.round((d.revenue / maxRevenue) * 100));
            const isHovered = hoveredIndex === index;

            return (
              <div
                key={d.month}
                className="flex-1 flex flex-col items-center h-full justify-end group relative"
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
              >
                {/* Tooltip on hover */}
                {isHovered && (
                  <div className="absolute -top-20 z-20 bg-slate-900 text-white dark:bg-white dark:text-slate-900 p-2.5 rounded-xl shadow-xl border border-slate-700/50 text-xs pointer-events-none whitespace-nowrap animate-fadeIn">
                    <p className="font-bold text-emerald-400 dark:text-[#5B8267]">{d.month}</p>
                    <p className="font-mono mt-0.5">{formatVnd(d.revenue)}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      +{d.newSubscribers} mới • -{d.churnCount} hủy gói
                    </p>
                  </div>
                )}

                {/* Bar */}
                <div
                  className={cn(
                    "w-full rounded-t-xl transition-all duration-300 relative overflow-hidden cursor-pointer",
                    isHovered
                      ? "bg-gradient-to-t from-[#476852] to-[#5B8267] shadow-lg shadow-[#5B8267]/30"
                      : "bg-gradient-to-t from-[#5B8267]/80 to-emerald-500/90 hover:opacity-95"
                  )}
                  style={{ height: `${heightPercent}%` }}
                >
                  <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>

                {/* X-axis Label */}
                <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 mt-2 truncate w-full text-center">
                  {d.month}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

