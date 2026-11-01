"use client";

import React, { useState } from "react";
import { ChevronDown, TrendingUp } from "lucide-react";
import {
  MOCK_PERFORMANCE_OVERVIEW_COLUMNS,
  PerformanceBarData,
} from "@/services/admin-analytics-data";

export interface PerformanceOverviewChartProps {
  monthlyData?: PerformanceBarData[];
  isLoading?: boolean;
}

export function PerformanceOverviewChart({
  monthlyData,
  isLoading = false,
}: PerformanceOverviewChartProps) {
  const data = (monthlyData && monthlyData.length > 0)
    ? monthlyData
    : MOCK_PERFORMANCE_OVERVIEW_COLUMNS;

  // Find default selected month (highlighted or last item)
  const defaultSelected =
    data.find((d) => d.isHighlight)?.month || data[data.length - 1]?.month || "Aug";

  const [selectedMonth, setSelectedMonth] = useState<string>(defaultSelected);
  const [timeRange, setTimeRange] = useState<string>("Theo tháng");
  const [isRangeOpen, setIsRangeOpen] = useState<boolean>(false);

  // Update selectedMonth if data changes and current selectedMonth is not in list
  React.useEffect(() => {
    if (!data.some((d) => d.month === selectedMonth)) {
      const fallback =
        data.find((d) => d.isHighlight)?.month || data[data.length - 1]?.month;
      if (fallback) setSelectedMonth(fallback);
    }
  }, [data, selectedMonth]);

  const activeItem = data.find((d) => d.month === selectedMonth) || data[0];

  // Dynamic max for clean relative scaling
  const maxCapacity = Math.max(...data.map((d) => d.totalCapacity), 100);
  const maxRevenue = Math.max(...data.map((d) => d.revenueValue), 100);

  const yLabels = ["100%", "75%", "50%", "25%", "10%", "0%"];

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            Hiệu suất tăng trưởng
          </h2>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
            So sánh lượt đăng ký và doanh thu qua các chu kỳ
          </p>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setIsRangeOpen(!isRangeOpen)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-750 transition-colors"
          >
            <span>{timeRange}</span>
            <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isRangeOpen ? "rotate-180" : ""}`} />
          </button>

          {isRangeOpen && (
            <div className="absolute right-0 mt-1 w-32 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg py-1 z-20">
              {["Theo tuần", "Theo tháng", "Theo quý"].map((range) => (
                <button
                  key={range}
                  type="button"
                  onClick={() => {
                    setTimeRange(range);
                    setIsRangeOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  {range}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Chart Canvas Area */}
      <div className="relative pt-6 pb-2">
        {/* Horizontal grid lines */}
        <div className="absolute inset-x-0 top-6 bottom-8 flex flex-col justify-between pointer-events-none pl-9">
          {yLabels.map((lbl, idx) => (
            <div key={idx} className="w-full border-b border-dashed border-slate-100 dark:border-slate-800/60" />
          ))}
        </div>

        {/* Main Chart Body: Y-Axis + Bars */}
        <div className="relative flex items-end h-64 gap-2 sm:gap-3">
          {/* Y-Axis Labels */}
          <div className="flex flex-col justify-between h-full text-[11px] font-medium text-slate-400 dark:text-slate-500 pr-2 select-none w-8 text-right">
            {yLabels.map((lbl, idx) => (
              <span key={idx} className="leading-none">
                {lbl}
              </span>
            ))}
          </div>

          {/* Bars Container */}
          <div className="relative flex-1 grid grid-cols-8 gap-2 sm:gap-3 h-full items-end">
            {data.map((item) => {
              const isSelected = item.month === selectedMonth;
              // Dynamic Proportion calculation
              const outerHeightPercent = Math.min(
                100,
                Math.max(20, Math.round((item.totalCapacity / maxCapacity) * 80) + 15)
              );
              const innerHeightPercent = Math.min(
                100,
                Math.max(15, Math.round((item.revenueValue / maxRevenue) * 70) + 15)
              );

              return (
                <div
                  key={item.month}
                  onClick={() => setSelectedMonth(item.month)}
                  className="relative flex flex-col items-center h-full justify-end group cursor-pointer"
                >
                  {/* Floating Tooltip if selected */}
                  {isSelected && (
                    <div className="absolute -top-6 left-1/2 -translate-x-1/2 z-30 pointer-events-none animate-in fade-in zoom-in-95 duration-200">
                      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-700/80 p-3 min-w-[150px]">
                        <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                          Tháng {item.month} 2026
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 py-0.5">
                          <span className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" />
                            Đăng ký
                          </span>
                          <span className="font-bold text-slate-900 dark:text-white">
                            {item.salesVolume}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 py-0.5">
                          <span className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-[#5B8267]" />
                            Doanh thu
                          </span>
                          <span className="font-bold text-[#5B8267] dark:text-emerald-400">
                            {item.revenueText}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Outer Pillar (Soft background capsule) */}
                  <div
                    style={{ height: `${outerHeightPercent}%` }}
                    className="w-full max-w-[46px] rounded-2xl bg-slate-100/90 dark:bg-slate-800/40 relative flex items-end justify-center overflow-hidden transition-all duration-300 group-hover:bg-slate-200/80 dark:group-hover:bg-slate-800/80"
                  >
                    {/* Inner Metric Bar */}
                    <div
                      style={{ height: `${innerHeightPercent}%` }}
                      className={`w-full rounded-2xl transition-all duration-300 relative ${
                        isSelected
                          ? "bg-[#5B8267] shadow-md shadow-[#5B8267]/30"
                          : "bg-slate-200/90 dark:bg-slate-700/60 group-hover:bg-[#5B8267]/40"
                      }`}
                    >
                      {/* Diagonal stripe overlay if selected */}
                      {isSelected && (
                        <div
                          className="absolute inset-0 rounded-2xl opacity-40 pointer-events-none"
                          style={{
                            backgroundImage: `repeating-linear-gradient(
                              -45deg,
                              rgba(255, 255, 255, 0.4),
                              rgba(255, 255, 255, 0.4) 3px,
                              transparent 3px,
                              transparent 7px
                            )`,
                          }}
                        />
                      )}

                      {/* Small Indicator dot on top when active */}
                      {isSelected && (
                        <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-white border-2 border-[#5B8267] shadow" />
                      )}
                    </div>
                  </div>

                  {/* X-Axis Month Label */}
                  <span
                    className={`mt-3 text-xs font-semibold select-none transition-colors ${
                      isSelected
                        ? "text-[#5B8267] dark:text-emerald-400 font-bold"
                        : "text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300"
                    }`}
                  >
                    {item.month}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

