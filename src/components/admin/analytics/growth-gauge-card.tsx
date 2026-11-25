"use client";

import React from "react";
import { ArrowUpRight, Target, Sparkles } from "lucide-react";
import { MOCK_GROWTH_GAUGE } from "@/services/admin-analytics-data";

export interface GrowthGaugeCardProps {
  percentage?: number;
  label?: string;
  totalSales?: string | number;
  salesChange?: string;
  totalRevenue?: string;
  revenueChange?: string;
  targetRevenue?: string;
  isLoading?: boolean;
}

export function GrowthGaugeCard({
  percentage = MOCK_GROWTH_GAUGE.percentage,
  label = MOCK_GROWTH_GAUGE.label,
  totalSales = MOCK_GROWTH_GAUGE.totalSales,
  salesChange = MOCK_GROWTH_GAUGE.salesChange,
  totalRevenue = MOCK_GROWTH_GAUGE.totalRevenue,
  revenueChange = MOCK_GROWTH_GAUGE.revenueChange,
  targetRevenue = "200.0M ₫",
  isLoading = false,
}: GrowthGaugeCardProps) {
  // Segmented semi-circle arc math
  const safePercentage = Math.min(100, Math.max(0, percentage));
  const totalTicks = 24;
  const activeCount = Math.round((safePercentage / 100) * totalTicks);

  const cx = 140;
  const cy = 135;
  const rInner = 80;
  const rOuter = 114;

  // Generate ticks spanning 180 degrees (from 180° down to 0°)
  const ticks = Array.from({ length: totalTicks }, (_, i) => {
    const angleDeg = 180 - (180 / (totalTicks - 1)) * i;
    const angleRad = (angleDeg * Math.PI) / 180;

    const x1 = cx + rInner * Math.cos(angleRad);
    const y1 = cy - rInner * Math.sin(angleRad);
    const x2 = cx + rOuter * Math.cos(angleRad);
    const y2 = cy - rOuter * Math.sin(angleRad);

    const isActive = i < activeCount;
    const ratio = i / Math.max(1, activeCount - 1);
    let color = "#E2E8F0"; // inactive fallback

    if (isActive) {
      if (ratio < 0.3) {
        color = "var(--gauge-stop-1)";
      } else if (ratio < 0.6) {
        color = "var(--gauge-stop-2)";
      } else if (ratio < 0.85) {
        color = "var(--gauge-stop-3)";
      } else {
        color = "var(--gauge-stop-4)";
      }
    }

    return {
      id: i,
      x1,
      y1,
      x2,
      y2,
      isActive,
      color,
    };
  });

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between h-full">
      {/* Card Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            Chỉ tiêu & Tăng trưởng
          </h2>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
            Tiến độ hoàn thành chỉ tiêu doanh thu tháng
          </p>
        </div>
        <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-transparent dark:border-[#7da78c]/45">
          <Target className="w-3.5 h-3.5" />
          <span>Tháng này</span>
        </div>
      </div>

      {/* Segmented Arc Gauge Display */}
      <div className="relative flex flex-col items-center justify-center my-3">
        <svg
          viewBox="0 0 280 155"
          className="w-full max-w-[260px] h-auto overflow-visible select-none [--gauge-stop-1:#5B8267] dark:[--gauge-stop-1:#5B8267] [--gauge-stop-2:#459368] dark:[--gauge-stop-2:#7da78c] [--gauge-stop-3:#6b9678] dark:[--gauge-stop-3:#a3c4ad] [--gauge-stop-4:#89b395] dark:[--gauge-stop-4:#b5dec0]"
        >
          {ticks.map((t) => (
            <line
              key={t.id}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={t.isActive ? t.color : "currentColor"}
              strokeWidth="6.5"
              strokeLinecap="round"
              className={!t.isActive ? "text-slate-100 dark:text-slate-800/80" : ""}
            />
          ))}
        </svg>

        {/* Center Percentage & Label */}
        <div className="absolute bottom-1 flex flex-col items-center justify-center pointer-events-none">
          {isLoading ? (
            <div className="h-9 w-20 bg-slate-200 dark:bg-slate-700 rounded-xl animate-pulse" />
          ) : (
            <div className="flex items-baseline gap-1">
              <span className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight tabular-nums">
                {safePercentage}%
              </span>
            </div>
          )}
          <span className="text-xs text-slate-400 dark:text-slate-500 font-medium mt-0.5">
            {label}
          </span>
          <div className="mt-1 flex items-center gap-1 text-[11px] text-[#5B8267] dark:text-[#b5dec0] font-semibold">
            <Sparkles className="w-3 h-3" />
            <span>Mục tiêu: {targetRevenue}</span>
          </div>
        </div>
      </div>

      {/* Two Internal Mini Cards */}
      <div className="grid grid-cols-2 gap-3 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
        {/* Mini Card 1: Number of Sales */}
        <div className="rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 p-3.5 flex flex-col justify-between">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Lượt kích hoạt
          </span>
          <div className="flex items-center justify-between mt-1.5">
            {isLoading ? (
              <div className="h-6 w-16 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
            ) : (
              <span className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight tabular-nums">
                {totalSales}
              </span>
            )}
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400">
              {salesChange}
              <ArrowUpRight className="w-2.5 h-2.5" />
            </span>
          </div>
        </div>

        {/* Mini Card 2: Total Revenue */}
        <div className="rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 p-3.5 flex flex-col justify-between">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Doanh thu lũy kế
          </span>
          <div className="flex items-center justify-between mt-1.5">
            {isLoading ? (
              <div className="h-6 w-20 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
            ) : (
              <span className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight tabular-nums">
                {totalRevenue}
              </span>
            )}
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border dark:border-[#7da78c]/45">
              {revenueChange}
              <ArrowUpRight className="w-2.5 h-2.5" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
