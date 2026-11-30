"use client";

import React, { useMemo } from "react";
import { Cell, Pie, PieChart } from "recharts";
import { ChartConfig, ChartContainer } from "@/components/ui/chart";

export interface SrsHistoryDistributionSlice {
  key: string;
  name: string;
  value: number;
  fill: string;
}

interface SrsHistoryDistributionCardProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  centerLabel: string;
  chartConfig: ChartConfig;
  slices: SrsHistoryDistributionSlice[];
  isLoading: boolean;
}

const EMPTY_RING_SLICE: SrsHistoryDistributionSlice[] = [
  {
    key: "Empty",
    name: "Chưa có dữ liệu",
    value: 1,
    fill: "rgba(148, 163, 184, 0.25)",
  },
];

export function SrsHistoryDistributionCard({
  icon,
  title,
  subtitle,
  centerLabel,
  chartConfig,
  slices,
  isLoading,
}: SrsHistoryDistributionCardProps) {
  const total = useMemo(
    () => slices.reduce((sum, item) => sum + Math.max(0, item.value), 0),
    [slices]
  );

  const nonZeroSlices = useMemo(
    () => slices.filter((item) => item.value > 0),
    [slices]
  );

  const chartData = total > 0 ? nonZeroSlices : EMPTY_RING_SLICE;

  if (isLoading) {
    return (
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col justify-between h-full min-h-[175px] animate-pulse">
        <div className="flex items-center justify-between gap-2">
          <div className="h-4 w-36 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-20 rounded-full bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center pt-2">
          <div className="sm:col-span-5 h-[95px] w-[95px] mx-auto rounded-full bg-slate-100 dark:bg-slate-800" />
          <div className="sm:col-span-7 space-y-2">
            <div className="h-3 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-3 w-full rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-3 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-2.5 h-full">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-lg bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#a3c4ad] flex items-center justify-center shrink-0">
            {icon}
          </div>
          <div className="min-w-0">
            <h2 className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-slate-100 truncate">
              {title}
            </h2>
            <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
              {subtitle}
            </p>
          </div>
        </div>
      </div>

      {/* Donut Chart & Legend */}
      <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-3 pt-0.5">
        {/* Donut Chart with summed total in center */}
        <div className="sm:col-span-5 relative h-[100px] flex items-center justify-center">
          <ChartContainer config={chartConfig} className="h-full w-full pointer-events-none">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={30}
                outerRadius={46}
                paddingAngle={nonZeroSlices.length > 1 ? 3 : 0}
                strokeWidth={0}
              >
                {chartData.map((entry) => (
                  <Cell key={entry.key} fill={entry.fill} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-sm sm:text-base font-black tabular-nums text-slate-900 dark:text-white leading-none">
              {total}
            </span>
            <span className="text-[9px] font-semibold text-slate-400 mt-0.5">
              {centerLabel}
            </span>
          </div>
        </div>

        {/* Legend */}
        <div className="sm:col-span-7 space-y-1.5">
          {slices.map((item) => {
            const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
            return (
              <div
                key={item.key}
                className="flex items-center justify-between gap-1.5 text-[11px]"
              >
                <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: item.fill }}
                  />
                  <span>{item.name}</span>
                </span>
                <span className="tabular-nums font-bold text-slate-800 dark:text-slate-100">
                  {item.value}{" "}
                  <span className="font-normal text-slate-400">({pct}%)</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
