"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { learnerAnalyticsService } from "@/services/learner-analytics.service";
import { DailyReviewHeatmapPointDto } from "@/types/learner-analytics";
import { cn } from "@/lib/utils";

interface SrsReviewHeatmapCardProps {
  className?: string;
}

type HeatmapCell =
  | { type: "pad" }
  | { type: "future"; date: string }
  | { type: "data"; data: DailyReviewHeatmapPointDto };

const WEEKDAY_LABELS = ["Mon", "", "Wed", "", "Fri", "", ""];
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const COMPACT_MIN_WEEKS = 28;
const COMPACT_MAX_WEEKS = 34;
const COMPACT_LEAD_WEEKS = 2;
const COMPACT_MAX_CELL_PX = 16;
const COMPACT_CELL_GAP_PX = 3;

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

export function SrsReviewHeatmapCard({ className }: SrsReviewHeatmapCardProps) {
  const currentRealYear = useMemo(() => new Date().getFullYear(), []);
  const [selectedYear, setSelectedYear] = useState<number>(currentRealYear);
  const [heatmapByYear, setHeatmapByYear] = useState<Record<number, DailyReviewHeatmapPointDto[]>>({});
  const [isLoadingYear, setIsLoadingYear] = useState<boolean>(true);
  const [heatmapError, setHeatmapError] = useState<boolean>(false);
  const [retryKey, setRetryKey] = useState<number>(0);
  const [showFullYear, setShowFullYear] = useState<boolean>(false);

  const [hoveredCell, setHoveredCell] = useState<{
    data: DailyReviewHeatmapPointDto;
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    if (selectedYear in heatmapByYear) {
      setIsLoadingYear(false);
      setHeatmapError(false);
      return;
    }

    let cancelled = false;
    setIsLoadingYear(true);
    setHeatmapError(false);

    learnerAnalyticsService
      .getSrsHeatmap(selectedYear)
      .then((res) => {
        if (!cancelled) {
          setHeatmapByYear((prev) => ({
            ...prev,
            [selectedYear]: res.dailyReviewHeatmap ?? [],
          }));
          setHeatmapError(false);
        }
      })
      .catch((err) => {
        console.error(`Failed to load SRS heatmap for year ${selectedYear}:`, err);
        if (!cancelled) {
          setHeatmapError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingYear(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedYear, retryKey]);

  const activeHeatmap = useMemo(
    () => heatmapByYear[selectedYear] ?? [],
    [heatmapByYear, selectedYear]
  );

  const heatmapGrid = useMemo(() => {
    const year = selectedYear;
    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
      now.getDate()
    ).padStart(2, "0")}`;
    const startDate = new Date(year, 0, 1);
    const mondayOffset = (startDate.getDay() + 6) % 7; // Mon=0 .. Sun=6

    const reviewMap = new Map<string, DailyReviewHeatmapPointDto>();
    let totalReviewsYear = 0;
    let totalSuccessYear = 0;
    let activeDaysYear = 0;

    for (const pt of activeHeatmap) {
      reviewMap.set(pt.date, pt);
      if (pt.date.startsWith(`${year}`) && pt.date <= todayIso) {
        totalReviewsYear += pt.reviewCount;
        totalSuccessYear += pt.successCount;
        if (pt.reviewCount > 0) activeDaysYear += 1;
      }
    }

    const fullCells: HeatmapCell[] = [];
    for (let i = 0; i < mondayOffset; i++) {
      fullCells.push({ type: "pad" });
    }

    let todayCellIndex = -1;
    const cur = new Date(year, 0, 1);
    while (cur.getFullYear() === year) {
      const yyyy = cur.getFullYear();
      const mm = String(cur.getMonth() + 1).padStart(2, "0");
      const dd = String(cur.getDate()).padStart(2, "0");
      const dateStr = `${yyyy}-${mm}-${dd}`;

      if (dateStr === todayIso) {
        todayCellIndex = fullCells.length;
      }

      if (dateStr > todayIso) {
        fullCells.push({ type: "future", date: dateStr });
      } else {
        const pt = reviewMap.get(dateStr) ?? {
          date: dateStr,
          reviewCount: 0,
          successCount: 0,
        };
        fullCells.push({ type: "data", data: pt });
      }

      cur.setDate(cur.getDate() + 1);
    }

    const remainder = fullCells.length % 7;
    const tailOffset = remainder === 0 ? 0 : 7 - remainder;
    for (let i = 0; i < tailOffset; i++) {
      fullCells.push({ type: "future", date: "" });
    }

    const totalWeeks = Math.ceil(fullCells.length / 7);
    const columns: HeatmapCell[][] = [];
    let firstActiveCol = -1;
    let lastActiveCol = -1;

    for (let col = 0; col < totalWeeks; col++) {
      const colCells = fullCells.slice(col * 7, col * 7 + 7);
      columns.push(colCells);
      const hasActivity = colCells.some(
        (c) => c.type === "data" && c.data.reviewCount > 0
      );
      if (hasActivity) {
        if (firstActiveCol === -1) firstActiveCol = col;
        lastActiveCol = col;
      }
    }

    const todayCol =
      todayCellIndex >= 0
        ? Math.floor(todayCellIndex / 7)
        : totalWeeks - 1;

    let startCol = 0;
    let endCol = totalWeeks - 1;

    if (!showFullYear) {
      if (firstActiveCol !== -1) {
        endCol =
          year === currentRealYear
            ? Math.min(totalWeeks - 1, Math.max(lastActiveCol, todayCol) + 1)
            : Math.min(totalWeeks - 1, lastActiveCol + 1);
        startCol = Math.max(0, firstActiveCol - COMPACT_LEAD_WEEKS);

        const span = endCol - startCol + 1;
        if (span < COMPACT_MIN_WEEKS) {
          const needed = COMPACT_MIN_WEEKS - span;
          const expandLeft = Math.min(startCol, needed);
          startCol -= expandLeft;
          const remaining = needed - expandLeft;
          if (remaining > 0) {
            endCol = Math.min(totalWeeks - 1, endCol + remaining);
          }
        } else if (span > COMPACT_MAX_WEEKS) {
          startCol = Math.max(0, endCol - COMPACT_MAX_WEEKS + 1);
        }
      } else {
        const targetEnd =
          year === currentRealYear
            ? Math.min(totalWeeks - 1, todayCol + 1)
            : totalWeeks - 1;
        endCol = targetEnd;
        startCol = Math.max(0, endCol - (COMPACT_MIN_WEEKS - 1));
      }
    }

    const visibleColumns = columns.slice(startCol, endCol + 1);
    const visibleCells = visibleColumns.flat();
    const visibleWeekCount = visibleColumns.length;

    const monthColumns: Array<{ label: string; col: number }> = [];
    let lastMonth = -1;
    let lastLabelCol = -3;

    visibleColumns.forEach((colCells, colIdx) => {
      const firstValidCell = colCells.find(
        (c): c is { type: "data"; data: DailyReviewHeatmapPointDto } | { type: "future"; date: string } =>
          (c.type === "data" && Boolean(c.data.date)) ||
          (c.type === "future" && Boolean(c.date))
      );
      if (!firstValidCell) return;

      const iso = firstValidCell.type === "data" ? firstValidCell.data.date : firstValidCell.date;
      const monthNum = parseInt(iso.slice(5, 7), 10) - 1;
      if (Number.isNaN(monthNum) || monthNum < 0 || monthNum > 11) return;

      const dayOneCell = colCells.find(
        (c): c is { type: "data"; data: DailyReviewHeatmapPointDto } | { type: "future"; date: string } => {
          const d = c.type === "data" ? c.data.date : c.type === "future" ? c.date : "";
          return d.endsWith("-01");
        }
      );

      const resolvedMonth = dayOneCell
        ? parseInt(
            (dayOneCell.type === "data" ? dayOneCell.data.date : dayOneCell.date).slice(5, 7),
            10
          ) - 1
        : monthNum;

      if (resolvedMonth !== lastMonth && colIdx - lastLabelCol >= 2) {
        monthColumns.push({ label: MONTH_NAMES[resolvedMonth], col: colIdx });
        lastMonth = resolvedMonth;
        lastLabelCol = colIdx;
      } else if (resolvedMonth !== lastMonth) {
        lastMonth = resolvedMonth;
      }
    });

    const accuracyPercent =
      totalReviewsYear > 0
        ? Math.round((totalSuccessYear / totalReviewsYear) * 100)
        : null;

    return {
      year,
      visibleCells,
      visibleWeekCount,
      monthColumns,
      totalReviewsYear,
      activeDaysYear,
      accuracyPercent,
    };
  }, [activeHeatmap, selectedYear, currentRealYear, showFullYear]);

  const compactGridMaxWidth =
    heatmapGrid.visibleWeekCount * (COMPACT_MAX_CELL_PX + COMPACT_CELL_GAP_PX) + 30;

  return (
    <section
      className={cn(
        "rounded-3xl bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 p-3.5 shadow-xs flex flex-col justify-between gap-2 h-full",
        className
      )}
    >
      {/* 1. Compact Header + 1-Line Inline Stats + Year Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-lg bg-[#5B8267]/15 text-[#5B8267] dark:bg-emerald-500/20 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CalendarDays className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
              <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white tracking-tight leading-tight shrink-0">
                Nhịp độ ôn tập SRS
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums flex flex-wrap items-center gap-x-1.5">
                <span>
                  <strong className="font-bold text-slate-800 dark:text-slate-100">
                    {heatmapGrid.totalReviewsYear.toLocaleString("vi-VN")}
                  </strong>{" "}
                  lượt ôn
                </span>
                <span className="text-slate-300 dark:text-slate-700">·</span>
                <span>
                  <strong className="font-bold text-[#5B8267] dark:text-emerald-400">
                    {heatmapGrid.activeDaysYear}
                  </strong>{" "}
                  ngày hoạt động
                </span>
                {heatmapGrid.accuracyPercent !== null && (
                  <>
                    <span className="text-slate-300 dark:text-slate-700">·</span>
                    <span>
                      <strong className="font-bold text-emerald-600 dark:text-emerald-400">
                        {heatmapGrid.accuracyPercent}%
                      </strong>{" "}
                      nhớ đúng
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowFullYear((prev) => !prev)}
            className="px-2 py-0.5 rounded-lg text-[10.5px] font-bold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:border-[#5B8267]/60 hover:text-[#5B8267] dark:hover:text-emerald-400 transition-colors cursor-pointer"
            title={
              showFullYear
                ? "Thu gọn về vùng hoạt động gần đây"
                : "Mở rộng xem đủ 52 tuần của năm"
            }
          >
            {showFullYear ? "Thu gọn" : "Cả năm"}
          </button>

          <div className="flex items-center gap-0.5 bg-slate-50 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200/80 dark:border-slate-700/80">
            <button
              type="button"
              onClick={() => setSelectedYear((y) => y - 1)}
              title={`Xem năm ${selectedYear - 1}`}
              className="p-0.5 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-white dark:hover:bg-slate-700/60 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#5B8267] text-white shadow-2xs tabular-nums select-none inline-flex items-center gap-1">
              {selectedYear}
              {isLoadingYear && <Loader2 className="w-2.5 h-2.5 animate-spin" />}
            </span>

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
                "p-0.5 rounded-md transition-colors",
                selectedYear >= currentRealYear
                  ? "text-slate-300 dark:text-slate-600 cursor-not-allowed opacity-40"
                  : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-white dark:hover:bg-slate-700/60 cursor-pointer"
              )}
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 2. Tight Heatmap Grid (Zero bloated padding around 4 edges) */}
      <div className="rounded-xl bg-[#F8FAFC]/90 dark:bg-[#0d1520] border border-slate-200/80 dark:border-slate-800/90 px-2.5 py-2">
        {heatmapError ? (
          <div className="py-8 flex flex-col items-center justify-center gap-3 text-center">
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
              Chưa tải được lịch ôn tập
            </p>
            <button
              type="button"
              onClick={() => setRetryKey((value) => value + 1)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#5B8267] text-white text-xs font-bold hover:bg-[#4a6b54] transition-colors"
            >
              Thử lại
            </button>
          </div>
        ) : isLoadingYear && activeHeatmap.length === 0 ? (
          <div className="py-8 flex flex-col items-center justify-center gap-1.5 text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin text-[#5B8267]" />
            <span className="text-[11px]">Đang tải nhịp độ ôn tập năm {selectedYear}...</span>
          </div>
        ) : (
          <div
            className="overflow-x-auto"
            onScroll={() => setHoveredCell(null)}
          >
            <div
              className={cn(
                "flex flex-col w-full mx-auto",
                showFullYear ? "min-w-[600px]" : "min-w-[400px]"
              )}
              style={showFullYear ? undefined : { maxWidth: `${compactGridMaxWidth}px` }}
              onMouseLeave={() => setHoveredCell(null)}
            >
              {/* Month Labels Header */}
              <div className="flex items-center gap-1.5 mb-1 w-full">
                <div className="w-5 shrink-0" />
                <div
                  className="grid gap-[3px] w-full"
                  style={{
                    gridTemplateColumns: `repeat(${heatmapGrid.visibleWeekCount}, minmax(${
                      showFullYear ? "8px" : "10px"
                    }, 1fr))`,
                  }}
                >
                  {Array.from({ length: heatmapGrid.visibleWeekCount }).map((_, colIdx) => {
                    const m = heatmapGrid.monthColumns.find((mc) => mc.col === colIdx);
                    return (
                      <div key={colIdx} className="relative h-3.5">
                        {m && (
                          <span className="absolute left-0 top-0 whitespace-nowrap text-[9.5px] font-semibold text-slate-500 dark:text-slate-400">
                            {m.label}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Weekday labels + Grid */}
              <div className="flex items-stretch gap-1.5 w-full">
                <div className="w-5 shrink-0 grid grid-rows-7 gap-[3px] text-[9px] font-medium text-slate-400 dark:text-slate-500 select-none">
                  {WEEKDAY_LABELS.map((lbl, idx) => (
                    <span key={idx} className="flex items-center h-full">
                      {lbl}
                    </span>
                  ))}
                </div>

                <div
                  className="grid grid-flow-col grid-rows-7 gap-[3px] w-full"
                  style={{
                    gridTemplateColumns: `repeat(${heatmapGrid.visibleWeekCount}, minmax(${
                      showFullYear ? "8px" : "10px"
                    }, 1fr))`,
                  }}
                >
                  {heatmapGrid.visibleCells.map((cell, idx) => {
                    const cellRadius = showFullYear ? "rounded-[2px]" : "rounded-[2.5px]";

                    if (cell.type === "pad") {
                      return <div key={`pad-${idx}`} className="w-full aspect-square" />;
                    }

                    if (cell.type === "future") {
                      return (
                        <div
                          key={`future-${idx}`}
                          className={cn(
                            "w-full aspect-square bg-slate-100/50 dark:bg-[#161b22]/70 border border-slate-200/50 dark:border-slate-800/60",
                            cellRadius
                          )}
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
                          "w-full aspect-square border transition-colors focus:outline-none hover:ring-2 hover:ring-slate-900 dark:hover:ring-white cursor-pointer",
                          cellRadius,
                          getHeatmapCellClass(data.reviewCount)
                        )}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 3. Floating Hover Tooltip */}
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

      {/* 4. Compact Footer Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-slate-500 dark:text-slate-400">
        <span>Ghi nhận hoạt động ôn tập thẻ SRS theo thời gian thực</span>

        <div className="flex items-center gap-1.5 text-[10px] text-slate-400 dark:text-slate-500">
          <span>Ít</span>
          <span className="w-2.5 h-2.5 rounded-[2px] bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700" />
          <span className="w-2.5 h-2.5 rounded-[2px] bg-[#d4e5d9] dark:bg-[#273d2f]" />
          <span className="w-2.5 h-2.5 rounded-[2px] bg-[#97be9f] dark:bg-[#3a6149]" />
          <span className="w-2.5 h-2.5 rounded-[2px] bg-[#5B8267] dark:bg-[#4e8560]" />
          <span className="w-2.5 h-2.5 rounded-[2px] bg-[#395342] dark:bg-[#6fb885]" />
          <span>Nhiều</span>
        </div>
      </div>
    </section>
  );
}
