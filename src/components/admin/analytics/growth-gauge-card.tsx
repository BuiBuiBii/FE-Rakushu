"use client";

import React from "react";
import { MoreHorizontal, ArrowUpRight } from "lucide-react";
import { MOCK_GROWTH_GAUGE } from "@/services/admin-analytics-data";

export interface GrowthGaugeCardProps {
  percentage?: number;
  label?: string;
  totalSales?: string | number;
  salesChange?: string;
  totalRevenue?: string;
  revenueChange?: string;
  isLoading?: boolean;
}

export function GrowthGaugeCard({
  percentage = MOCK_GROWTH_GAUGE.percentage,
  label = MOCK_GROWTH_GAUGE.label,
  totalSales = MOCK_GROWTH_GAUGE.totalSales,
  salesChange = MOCK_GROWTH_GAUGE.salesChange,
  totalRevenue = MOCK_GROWTH_GAUGE.totalRevenue,
  revenueChange = MOCK_GROWTH_GAUGE.revenueChange,
  isLoading = false,
}: GrowthGaugeCardProps) {
  // Segmented semi-circle arc math
  const safePercentage = Math.min(100, Math.max(0, percentage));
  const totalTicks = 22;
  const activeCount = Math.round((safePercentage / 100) * totalTicks);

  const cx = 140;
  const cy = 135;
  const rInner = 82;
  const rOuter = 115;

  // Generate ticks spanning 180 degrees (from 180° down to 0°)
  const ticks = Array.from({ length: totalTicks }, (_, i) => {
    const angleDeg = 180 - (180 / (totalTicks - 1)) * i;
    const angleRad = (angleDeg * Math.PI) / 180;

    const x1 = cx + rInner * Math.cos(angleRad);
    const y1 = cy - rInner * Math.sin(angleRad);
    const x2 = cx + rOuter * Math.cos(angleRad);
    const y2 = cy - rOuter * Math.sin(angleRad);

    const isActive = i < activeCount;
    // Color progression from dark green to bright emerald/mint
    const ratio = i / Math.max(1, activeCount - 1);
    let color = "#E2E8F0"; // inactive fallback

    if (isActive) {
      if (ratio < 0.35) {
        color = "#5B8267"; // deep green
      } else if (ratio < 0.7) {
        color = "#459368"; // vibrant forest emerald
      } else if (ratio < 0.9) {
        color = "#34D399"; // bright emerald
      } else {
        color = "#6EE7B7"; // soft mint green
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
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between">
      {/* Card Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
          Tổng quan mục tiêu
        </h2>
        <button
          type="button"
          aria-label="More options"
          className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>
      </div>

      {/* Segmented Arc Gauge Display */}
      <div className="relative flex flex-col items-center justify-center my-3">
        <svg
          viewBox="0 0 280 160"
          className="w-full max-w-[260px] h-auto overflow-visible select-none"
        >
          {ticks.map((t) => (
            <line
              key={t.id}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={t.isActive ? t.color : "currentColor"}
              strokeWidth="7"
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
            <span className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
              {percentage}%
            </span>
          )}
          <span className="text-xs text-slate-400 dark:text-slate-500 font-medium mt-0.5">
            {label}
          </span>
        </div>
      </div>

      {/* Two Internal Mini Cards */}
      <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
        {/* Mini Card 1: Number of Sales */}
        <div className="rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 p-3.5 flex flex-col justify-between">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Lượt đăng ký
          </span>
          <div className="flex items-center justify-between mt-1.5">
            {isLoading ? (
              <div className="h-6 w-16 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
            ) : (
              <span className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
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
            Tổng doanh thu
          </span>
          <div className="flex items-center justify-between mt-1.5">
            {isLoading ? (
              <div className="h-6 w-20 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
            ) : (
              <span className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
                {totalRevenue}
              </span>
            )}
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-900 text-white dark:bg-slate-700">
              {revenueChange}
              <ArrowUpRight className="w-2.5 h-2.5" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

