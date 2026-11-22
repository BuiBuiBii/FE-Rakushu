"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { learnerAnalyticsService } from "@/services/learner-analytics.service";
import {
  DailyReviewHeatmapPointDto,
  LearnerSrsAnalyticsDto,
} from "@/types/learner-analytics";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { cn } from "@/lib/utils";

interface SrsWorkloadCardProps {
  srsAnalytics: LearnerSrsAnalyticsDto;
  selectedForecastIndex?: number;
  onSelectForecastIndex?: (index: number) => void;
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

export function SrsWorkloadCard({
  srsAnalytics,
  selectedForecastIndex = 0,
  onSelectForecastIndex,
}: SrsWorkloadCardProps) {
  const { upcomingDueForecast, dailyReviewHeatmap } = srsAnalytics;

  const currentRealYear = useMemo(() => new Date().getFullYear(), []);
  const [selectedYear, setSelectedYear] = useState<number>(currentRealYear);
  const [heatmapByYear, setHeatmapByYear] = useState<Record<number, DailyReviewHeatmapPointDto[]>>({});
  const [isLoadingYear, setIsLoadingYear] = useState<boolean>(false);

  useEffect(() => {
    if (selectedYear === currentRealYear || selectedYear in heatmapByYear) {
      return;
    }

    let cancelled = false;
    setIsLoadingYear(true);

    learnerAnalyticsService
      .getSrsHeatmap(selectedYear)
      .then((res) => {
        if (!cancelled) {
          setHeatmapByYear((prev) => ({
            ...prev,
            [selectedYear]: res.dailyReviewHeatmap ?? [],
          }));
        }
      })
      .catch((err) => {
        console.error(`Failed to load SRS heatmap for year ${selectedYear}:`, err);
        if (!cancelled) {
          setHeatmapByYear((prev) => ({ ...prev, [selectedYear]: [] }));
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingYear(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedYear, currentRealYear, heatmapByYear]);

  const activeHeatmap = useMemo(
    () =>
      selectedYear === currentRealYear
        ? dailyReviewHeatmap
        : heatmapByYear[selectedYear] ?? [],
    [selectedYear, currentRealYear, dailyReviewHeatmap, heatmapByYear]
  );

  const [hoveredCell, setHoveredCell] = useState<{
    data: { date: string; reviewCount: number; successCount: number };
    x: number;
    y: number;
  } | null>(null);

  const forecastData = useMemo(
    () =>
      upcomingDueForecast.map((item, idx) => ({
        ...item,
        shortDate: idx === 0 ? "H.nay" : formatShortDate(item.date),
        isToday: idx === 0,
        isSelected: selectedForecastIndex === idx,
        index: idx,
      })),
    [upcomingDueForecast, selectedForecastIndex]
  );

  // Full-year GitHub-style heatmap (53 columns x 7 rows)
  const heatmapGrid = useMemo(() => {
    const year = selectedYear;
    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const startDate = new Date(year, 0, 1);
    const mondayOffset = (startDate.getDay() + 6) % 7; // Mon=0 .. Sun=6

    // Map existing review data by date string for fast O(1) lookup
    const reviewMap = new Map<string, DailyReviewHeatmapPointDto>();
    let totalReviewsYear = 0;
    let activeDaysYear = 0;

    for (const pt of activeHeatmap) {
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
  }, [activeHeatmap, selectedYear]);

  return (
    <section className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 flex flex-col gap-4 sm:gap-5 h-full">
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
        </div>

        <ChartContainer config={forecastChartConfig} className="h-[190px] w-full">
          <BarChart
            data={forecastData}
            margin={{ top: 8, right: 6, left: -18, bottom: 2 }}
          >
            <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-slate-300 dark:stroke-slate-700" />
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
            <Bar
              dataKey="dueCount"
              radius={[6, 6, 0, 0]}
              maxBarSize={32}
              className="cursor-pointer"
              onClick={(entry: any) => {
                if (entry && typeof entry.index === "number") {
                  onSelectForecastIndex?.(entry.index);
                }
              }}
            >
              {forecastData.map((entry, idx) => (
                <Cell
                  key={`due-${idx}`}
                  className="cursor-pointer transition-opacity hover:opacity-80"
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

          <div className="flex items-center gap-1 bg-white dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 shadow-2xs">
            {/* Nút quay lại năm trước */}
            <button
              type="button"
              onClick={() => setSelectedYear((y) => y - 1)}
              title={`Xem năm ${selectedYear - 1}`}
              className="p-1 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Badge năm */}
            <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-[#5B8267] text-white shadow-xs tabular-nums select-none inline-flex items-center gap-1">
              {selectedYear}
              {isLoadingYear && <Loader2 className="w-3 h-3 animate-spin" />}
            </span>

            {/* Nút tới năm tiếp theo (Disable nếu là năm hiện tại vì năm 2027 chưa tới) */}
            <button
              type="button"
              disabled={selectedYear >= currentRealYear}
              onClick={() => setSelectedYear((y) => y + 1)}
              title={
                selectedYear >= currentRealYear
                  ? `Năm ${selectedYear + 1} chưa tới`
                  : `Xem năm ${selectedYear + 1}`
              }
              className={cn(
                "p-1 rounded-lg transition-colors",
                selectedYear >= currentRealYear
                  ? "text-slate-300 dark:text-slate-600 cursor-not-allowed opacity-40"
                  : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700/60 cursor-pointer"
              )}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          className="overflow-x-auto pb-1"
          onScroll={() => setHoveredCell(null)}
        >
          <div
            className="flex flex-col w-full min-w-[700px]"
            onMouseLeave={() => setHoveredCell(null)}
          >
            {/* Month Labels Header (Jan, Feb, Mar, ...) */}
            <div className="flex items-center gap-2 mb-1.5 w-full">
              <div className="w-6 shrink-0" />
              <div
                className="grid gap-[3px] w-full"
                style={{ gridTemplateColumns: "repeat(53, minmax(11px, 1fr))" }}
              >
                {Array.from({ length: 53 }).map((_, colIdx) => {
                  const m = heatmapGrid.monthColumns.find((mc) => mc.col === colIdx);
                  return (
                    <div key={colIdx} className="relative h-3.5">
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
            <div className="flex items-start gap-2 w-full">
              {/* Day-of-week labels (Mon, Wed, Fri) */}
              <div className="w-6 shrink-0 grid grid-rows-7 gap-[3px] text-[9.5px] font-medium text-slate-400 dark:text-slate-500 select-none">
                {WEEKDAY_LABELS.map((lbl, idx) => (
                  <span key={idx} className="flex items-center h-full">
                    {lbl}
                  </span>
                ))}
              </div>

              {/* 53-column x 7-row Heatmap Grid */}
              <div
                className="grid grid-flow-col grid-rows-7 gap-[3px] w-full"
                style={{ gridTemplateColumns: "repeat(53, minmax(11px, 1fr))" }}
              >
                {heatmapGrid.cells.map((cell, idx) => {
                  if (cell.type === "pad") {
                    return <div key={`pad-${idx}`} className="w-full aspect-square" />;
                  }

                  if (cell.type === "future") {
                    return (
                      <div
                        key={`future-${idx}`}
                        className="w-full aspect-square rounded-[2px] bg-slate-100/50 dark:bg-[#161b22]/70 border border-slate-200/50 dark:border-slate-800/60"
                      />
                    );
                  }

                  const { data } = cell;

                  return (
                    <button
                      key={data.date}
                      type="button"
                      aria-label={`Ngày ${formatFullViDate(data.date)}: ${data.reviewCount} lượt ôn, ${data.successCount} lượt nhớ đúng`}
                      onMouseEnter={(e) => {
                        const r = e.currentTarget.getBoundingClientRect();
                        setHoveredCell({
                          data,
                          x: r.left + r.width / 2,
                          y: r.top,
                        });
                      }}
                      className={cn(
                        "w-full aspect-square rounded-[2px] border transition-colors focus:outline-none hover:ring-2 hover:ring-slate-900 dark:hover:ring-white",
                        getHeatmapCellClass(data.reviewCount)
                      )}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Floating Tooltip duy nhất mượt mà, phản hồi tức thì 0ms, không chặn hover */}
        {hoveredCell && (
          <div
            style={{
              position: "fixed",
              left: `${hoveredCell.x}px`,
              top: `${hoveredCell.y}px`,
              transform: "translate(-50%, -100%) translateY(-8px)",
            }}
            className="z-50 pointer-events-none rounded-lg bg-slate-900/95 dark:bg-slate-800 px-3 py-2 text-xs text-white shadow-xl border border-slate-700/80 transition-all duration-75 select-none"
          >
            <p className="font-bold text-[11px] text-slate-100">
              {formatFullViDate(hoveredCell.data.date)}
            </p>
            {hoveredCell.data.reviewCount === 0 ? (
              <p className="text-slate-400 text-[10.5px] mt-0.5">Chưa có lượt ôn tập</p>
            ) : (
              <div className="mt-0.5 space-y-0.5 tabular-nums text-[10.5px] text-slate-300">
                <p>
                  Tổng lượt ôn:{" "}
                  <span className="font-bold text-white">{hoveredCell.data.reviewCount}</span>
                </p>
                <p>
                  Nhớ đúng:{" "}
                  <span className="font-bold text-emerald-400">
                    {hoveredCell.data.successCount} (
                    {Math.round(
                      (hoveredCell.data.successCount / hoveredCell.data.reviewCount) * 100
                    )}
                    %)
                  </span>
                </p>
              </div>
            )}
          </div>
        )}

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
