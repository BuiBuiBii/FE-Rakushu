"use client";

import React, { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";
import { LearnerSrsAnalyticsDto } from "@/types/learner-analytics";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface SrsWorkloadCardProps {
  srsAnalytics: LearnerSrsAnalyticsDto;
}

const forecastChartConfig: ChartConfig = {
  dueCount: {
    label: "Thẻ đến hạn",
    color: "#5B8267",
  },
};

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}`;
}

function formatFullViDate(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function getHeatmapCellClass(reviewCount: number): string {
  if (reviewCount <= 0) {
    return "bg-slate-100 dark:bg-slate-800/80 border-slate-200/70 dark:border-slate-700/60";
  }
  if (reviewCount <= 15) {
    return "bg-[#d4e5d9] dark:bg-[#273d2f] border-[#bdd6c4] dark:border-[#32513e]";
  }
  if (reviewCount <= 30) {
    return "bg-[#97be9f] dark:bg-[#3a6149] border-[#83af8c] dark:border-[#477559]";
  }
  if (reviewCount <= 45) {
    return "bg-[#5B8267] dark:bg-[#4e8560] border-[#4d7058] dark:border-[#5f9c73]";
  }
  return "bg-[#395342] dark:bg-[#6fb885] border-[#2f4337] dark:border-[#84ca98]";
}

const WEEKDAY_LABELS = ["Mon", "", "Wed", "", "Fri", "", ""];

export function SrsWorkloadCard({ srsAnalytics }: SrsWorkloadCardProps) {
  const { upcomingDueForecast, dailyReviewHeatmap } = srsAnalytics;

  const forecastData = useMemo(
    () =>
      upcomingDueForecast.map((item, idx) => ({
        ...item,
        shortDate: idx === 0 ? "H.nay" : formatShortDate(item.date),
        isToday: idx === 0,
      })),
    [upcomingDueForecast]
  );

  const totalNext14Days = useMemo(
    () => upcomingDueForecast.reduce((sum, d) => sum + d.dueCount, 0),
    [upcomingDueForecast]
  );

  // Full-year GitHub-style heatmap (53 columns x 7 rows)
  const heatmapGrid = useMemo(() => {
    const year = 2026;
    const todayIso = new Date().toISOString().split("T")[0];
    const startDate = new Date(year, 0, 1);
    const mondayOffset = (startDate.getDay() + 6) % 7; // Mon=0 .. Sun=6

    // Map existing review data by date string for fast O(1) lookup
    const reviewMap = new Map<string, (typeof dailyReviewHeatmap)[number]>();
    let totalReviewsYear = 0;
    let activeDaysYear = 0;

    for (const pt of dailyReviewHeatmap) {
      reviewMap.set(pt.date, pt);
      if (pt.date.startsWith(`${year}`) && pt.date <= todayIso) {
        totalReviewsYear += pt.reviewCount;
        if (pt.reviewCount > 0) activeDaysYear += 1;
      }
    }

    type HeatmapCell =
      | { type: "pad" }
      | { type: "future"; date: string }
      | { type: "data"; data: (typeof dailyReviewHeatmap)[number] };

    const cells: HeatmapCell[] = [];

    // 1. Padding before Jan 1
    for (let i = 0; i < mondayOffset; i++) {
      cells.push({ type: "pad" });
    }

    // 2. All 365 days of the year (Jan 1 to Dec 31)
    const cur = new Date(year, 0, 1);
    while (cur.getFullYear() === year) {
      const yyyy = cur.getFullYear();
      const mm = String(cur.getMonth() + 1).padStart(2, "0");
      const dd = String(cur.getDate()).padStart(2, "0");
      const dateStr = `${yyyy}-${mm}-${dd}`;

      if (dateStr > todayIso) {
        cells.push({ type: "future", date: dateStr });
      } else {
        const pt = reviewMap.get(dateStr) ?? {
          date: dateStr,
          reviewCount: 0,
          successCount: 0,
        };
        cells.push({ type: "data", data: pt });
      }

      cur.setDate(cur.getDate() + 1);
    }

    // 3. Tail padding to complete the 53rd week to Sunday
    const remainder = cells.length % 7;
    const tailOffset = remainder === 0 ? 0 : 7 - remainder;
    for (let i = 0; i < tailOffset; i++) {
      cells.push({ type: "future", date: "" });
    }

    // Month column index mapping (Jan, Feb, ..., Dec)
    const monthColumns: Array<{ monthIndex: number; label: string; col: number }> = [];
    for (let m = 0; m < 12; m++) {
      const d = new Date(year, m, 1);
      const diffDays = Math.floor((d.getTime() - startDate.getTime()) / 86400000);
      const col = Math.floor((mondayOffset + diffDays) / 7);
      const label = d.toLocaleString("en-US", { month: "short" });
      monthColumns.push({ monthIndex: m, label, col });
    }

    return {
      cells,
      monthColumns,
      totalReviewsYear,
      activeDaysYear,
      year,
    };
  }, [dailyReviewHeatmap]);

  return (
    <section className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 flex flex-col gap-6 h-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-[#2D3436] dark:text-slate-100">
            Dự báo & Nhịp độ ôn tập SRS
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Dự báo khối lượng thẻ đến hạn 14 ngày tới và lịch sử nhịp độ ôn tập thực tế
          </p>
        </div>
      </div>

      {/* 1. 14-day Upcoming Due Forecast Vertical Bar Chart */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Dự báo thẻ đến hạn 14 ngày tới
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Tổng dự kiến:{" "}
            <strong className="text-[#2D3436] dark:text-slate-100">
              {totalNext14Days} thẻ
            </strong>
          </span>
        </div>

        <ChartContainer config={forecastChartConfig} className="h-[190px] w-full">
          <BarChart
            data={forecastData}
            margin={{ top: 8, right: 6, left: -18, bottom: 2 }}
          >
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="shortDate"
              tickLine={false}
              axisLine={false}
              interval={0}
              tick={{ fontSize: 11 }}
              dy={4}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
              tick={{ fontSize: 11 }}
            />
            <ChartTooltip
              cursor={{ fill: "rgba(91, 130, 103, 0.08)" }}
              content={
                <ChartTooltipContent
                  labelFormatter={(_, payload) => {
                    const row = payload?.[0]?.payload as { date?: string } | undefined;
                    return row?.date ? `Ngày ${formatFullViDate(row.date)}` : "";
                  }}
                  valueFormatter={(val) => `${val} thẻ`}
                />
              }
            />
            <Bar dataKey="dueCount" radius={[6, 6, 0, 0]} maxBarSize={32}>
              {forecastData.map((entry, idx) => (
                <Cell
                  key={`due-${idx}`}
                  fill={
                    entry.isToday
                      ? "#2E90D9"
                      : entry.dueCount >= 30
                      ? "#E8A33D"
                      : "#5B8267"
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ChartContainer>
      </div>

      <div className="border-t border-slate-100 dark:border-slate-800/90" />

      {/* 3. GitHub-style Calendar Heatmap (Đóng khung trọn vẹn 52 tuần / 365 ngày) */}
      <div className="rounded-xl bg-[#F8FAFC]/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#2D3436] dark:text-slate-100">
              {heatmapGrid.totalReviewsYear.toLocaleString("vi-VN")} lượt ôn tập trong năm {heatmapGrid.year}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              Đạt {heatmapGrid.activeDaysYear} ngày hoạt động · Cập nhật theo thời gian thực
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="px-3 py-1 rounded-xl text-xs font-bold bg-[#5B8267] text-white shadow-xs">
              {heatmapGrid.year}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="inline-flex flex-col min-w-max">
            {/* Month Labels Header (Jan, Feb, Mar, ...) */}
            <div className="flex items-center gap-2 mb-1.5">
              <div className="w-6 shrink-0" />
              <div className="grid grid-flow-col auto-cols-[11px] gap-[3px]">
                {Array.from({ length: 53 }).map((_, colIdx) => {
                  const m = heatmapGrid.monthColumns.find((mc) => mc.col === colIdx);
                  return (
                    <div key={colIdx} className="w-[11px] relative h-3.5">
                      {m && (
                        <span className="absolute left-0 top-0 whitespace-nowrap text-[10px] font-medium text-slate-400 dark:text-slate-500">
                          {m.label}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Grid with Weekdays on left */}
            <div className="inline-flex items-start gap-2">
              {/* Day-of-week labels (Mon, Wed, Fri) */}
              <div className="w-6 shrink-0 grid grid-rows-7 gap-[3px] text-[9.5px] font-medium text-slate-400 dark:text-slate-500 select-none">
                {WEEKDAY_LABELS.map((lbl, idx) => (
                  <span key={idx} className="h-[11px] leading-[11px]">
                    {lbl}
                  </span>
                ))}
              </div>

              {/* 53-column x 7-row Heatmap Grid */}
              <div className="grid grid-flow-col grid-rows-7 auto-cols-[11px] gap-[3px]">
                {heatmapGrid.cells.map((cell, idx) => {
                  if (cell.type === "pad") {
                    return <div key={`pad-${idx}`} className="w-[11px] h-[11px]" />;
                  }

                  if (cell.type === "future") {
                    return (
                      <div
                        key={`future-${idx}`}
                        className="w-[11px] h-[11px] rounded-[2px] bg-slate-100/50 dark:bg-[#161b22]/70 border border-slate-200/50 dark:border-slate-800/60"
                      />
                    );
                  }

                  const { data } = cell;
                  const rate =
                    data.reviewCount > 0
                      ? Math.round((data.successCount / data.reviewCount) * 100)
                      : 0;

                  return (
                    <Tooltip key={data.date}>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          aria-label={`Ngày ${formatFullViDate(data.date)}: ${data.reviewCount} lượt ôn, ${data.successCount} lượt nhớ đúng`}
                          className={cn(
                            "w-[11px] h-[11px] rounded-[2px] border transition-transform hover:scale-125 focus:outline-none focus:ring-2 focus:ring-[#5B8267]",
                            getHeatmapCellClass(data.reviewCount)
                          )}
                        />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="font-bold">{formatFullViDate(data.date)}</p>
                        {data.reviewCount === 0 ? (
                          <p className="text-slate-300 mt-0.5">Chưa có lượt ôn tập</p>
                        ) : (
                          <div className="mt-0.5 space-y-0.5 tabular-nums text-slate-200">
                            <p>
                              Tổng lượt ôn:{" "}
                              <span className="font-bold text-white">{data.reviewCount}</span>
                            </p>
                            <p>
                              Nhớ đúng:{" "}
                              <span className="font-bold text-emerald-300">
                                {data.successCount} ({rate}%)
                              </span>
                            </p>
                          </div>
                        )}
                      </TooltipContent>
                    </Tooltip>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Footer info & Color scale legend (giống GitHub) */}
        <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="text-[10.5px]">
            Ghi nhận hoạt động ôn tập thẻ SRS theo thời gian thực
          </span>

          <div className="flex items-center gap-1.5 text-[10.5px] text-slate-400 dark:text-slate-500">
            <span>Ít</span>
            <span className="w-2.5 h-2.5 rounded-[2px] bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700" />
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[#d4e5d9] dark:bg-[#273d2f]" />
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[#97be9f] dark:bg-[#3a6149]" />
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[#5B8267] dark:bg-[#4e8560]" />
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[#395342] dark:bg-[#6fb885]" />
            <span>Nhiều</span>
          </div>
        </div>
      </div>
    </section>
  );
}
