"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  Flame,
  BarChart3,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import { SrsMetricsDto } from "@/types/learner-analytics";
import {
  SrsMiniColumnChart,
  SrsRetentionGauge,
  SrsDonutChart,
  MiniBarItem,
} from "@/components/srs/srs-kpi-mini-charts";
import { cn } from "@/lib/utils";

interface SrsHeroKpisProps {
  metrics: SrsMetricsDto;
}

export function SrsHeroKpis({ metrics }: SrsHeroKpisProps) {
  const hasOverdue = metrics.overdueCount > 0 && metrics.totalDueCount > 0;
  const hasLeech = metrics.leechCount > 0;

  // Đánh giá tỷ lệ nhớ 30 ngày chuẩn SM-2
  const retentionStatus =
    metrics.trueRetentionRate >= 80
      ? "Rất tốt"
      : metrics.trueRetentionRate >= 50
      ? "Khá"
      : "Cần rèn";

  // Tỷ lệ phần trăm từ hay quên trên tổng số từ đang học
  const leechRate =
    metrics.totalActiveWords > 0
      ? ((metrics.leechCount / metrics.totalActiveWords) * 100).toFixed(1)
      : "0";

  // Dữ liệu so sánh Đang học vs Thuần thục cho biểu đồ cột mini
  const masteryComparisonBars: MiniBarItem[] = useMemo(() => {
    const learning = Math.max(0, metrics.totalActiveWords - metrics.masteredWordsCount);
    return [
      {
        label: "Đang học",
        count: learning,
        color: "#2E90D9",
        tooltip: `Đang học: ${learning} từ`,
      },
      {
        label: "Thuần thục",
        count: metrics.masteredWordsCount,
        color: "#5B8267",
        tooltip: `Thuần thục: ${metrics.masteredWordsCount} từ`,
      },
    ];
  }, [metrics.totalActiveWords, metrics.masteredWordsCount]);

  return (
    <section
      aria-label="Chỉ số SRS cốt lõi"
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
    >
      {/* Ô 1: Cần ôn tập (Đồng bộ thẻ 1 bên /srs) */}
      <div className="relative group min-w-0 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 p-4 flex flex-col justify-between gap-2.5 transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 hover:border-amber-300 dark:hover:border-amber-700">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Flame className="w-4 h-4 text-amber-600 dark:text-amber-400 fill-current shrink-0" />
            <span className="text-xs font-bold uppercase tracking-wide truncate text-amber-800 dark:text-amber-300">
              Cần ôn tập
            </span>
          </div>

          {metrics.totalDueCount > 0 && (
            <div className="shrink-0 flex flex-col items-end gap-1">
              {hasOverdue && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/80 whitespace-nowrap">
                  <span>Quá hạn: {metrics.overdueCount}</span>
                </span>
              )}
              {metrics.dueTodayCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 border border-amber-300/80 dark:border-amber-700 whitespace-nowrap">
                  <span>Hôm nay: {metrics.dueTodayCount}</span>
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-baseline gap-2 my-auto">
          <span className="text-3xl sm:text-[32px] font-black font-mono leading-none text-amber-900 dark:text-amber-200">
            {metrics.totalDueCount}
          </span>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            thẻ đến hạn
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-amber-200/60 dark:border-amber-800/50">
          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate leading-tight">
            {metrics.totalDueCount > 0
              ? hasOverdue
                ? `Có ${metrics.overdueCount} từ quá hạn, ${metrics.dueTodayCount} từ tới hạn`
                : `Có ${metrics.dueTodayCount} từ tới hạn hôm nay`
              : "Đã hoàn tất hôm nay"}
          </p>
          <Link
            href="/srs"
            className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-300 hover:text-amber-900 dark:hover:text-amber-100 transition-colors shrink-0"
          >
            <span>Ôn ngay</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {/* Ô 2: Tỉ lệ nhớ (30d) + Đồng hồ bán nguyệt (Đồng bộ thẻ 2 bên /srs) */}
      <div className="relative group min-w-0 rounded-2xl bg-sky-50/55 dark:bg-sky-950/20 border border-sky-200/80 dark:border-sky-800/60 p-4 flex items-stretch justify-between gap-2 transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 hover:border-sky-300 dark:hover:border-sky-600">
        <div className="min-w-0 flex-1 flex flex-col justify-between gap-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <BarChart3 className="w-4 h-4 text-[#2E90D9] dark:text-sky-400 shrink-0" />
            <span className="text-xs font-bold text-[#2E90D9] dark:text-sky-300 uppercase tracking-wide truncate">
              Tỉ lệ nhớ (30d)
            </span>
          </div>

          <div className="flex items-baseline gap-1.5 flex-wrap my-auto">
            <span className="text-3xl sm:text-[32px] font-black font-mono leading-none text-slate-900 dark:text-sky-100">
              {metrics.trueRetentionRate.toFixed(1)}%
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 dark:bg-sky-950/60 text-[#2E90D9] dark:text-sky-300 border border-sky-200 dark:border-sky-800">
              {retentionStatus}
            </span>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 leading-tight">
            {metrics.totalReviewsLast30Days > 0
              ? `Đúng ${metrics.successfulReviewsLast30Days}/${metrics.totalReviewsLast30Days} lượt ôn`
              : "Mục tiêu chuẩn > 80%"}
          </p>
        </div>

        <div className="w-[130px] sm:w-[145px] h-[86px] self-center shrink-0 flex items-center justify-center">
          <SrsRetentionGauge
            rate={metrics.trueRetentionRate}
            totalReviews={metrics.totalReviewsLast30Days}
            successfulReviews={metrics.successfulReviewsLast30Days}
          />
        </div>
      </div>

      {/* Ô 3: Từ hay quên (Leech) + Donut Chart (Đồng bộ thẻ 3 bên /srs) */}
      <Link
        href="/srs?filter=leech"
        className={cn(
          "relative group min-w-0 rounded-2xl border p-4 flex items-stretch justify-between gap-2 transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 cursor-pointer",
          hasLeech
            ? "bg-rose-50/60 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/60 hover:border-rose-300 dark:hover:border-rose-700"
            : "bg-slate-50/80 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
        )}
      >
        <div className="min-w-0 flex-1 flex flex-col justify-between gap-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <AlertTriangle
              className={cn(
                "w-4 h-4 shrink-0",
                hasLeech ? "text-rose-600 dark:text-rose-400" : "text-slate-400"
              )}
            />
            <span
              className={cn(
                "text-xs font-bold uppercase tracking-wide truncate",
                hasLeech ? "text-rose-700 dark:text-rose-300" : "text-slate-600 dark:text-slate-300"
              )}
            >
              Từ hay quên
            </span>
          </div>

          <div className="flex items-baseline gap-1.5 flex-wrap my-auto">
            <span
              className={cn(
                "text-3xl sm:text-[32px] font-black font-mono leading-none",
                hasLeech ? "text-rose-900 dark:text-rose-200" : "text-slate-900 dark:text-white"
              )}
            >
              {metrics.leechCount}
            </span>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              từ
            </span>
            {hasLeech ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white">
                Cảnh báo
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                Tối ưu
              </span>
            )}
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 leading-tight">
            Từ khó nhớ hoặc sai nhiều lần
          </p>
        </div>

        <div className="w-[88px] h-[88px] self-center shrink-0 flex items-center justify-center">
          <SrsDonutChart
            value={metrics.leechCount}
            total={metrics.totalActiveWords}
            activeColor="#e11d48"
            trackColorClass={
              hasLeech
                ? "stroke-rose-200/80 dark:stroke-rose-900/60"
                : "stroke-[#5B8267]/30 dark:stroke-slate-700/80"
            }
            centerLabel={`${leechRate}%`}
            centerSubLabel="tổng từ"
            tooltip={`${metrics.leechCount}/${metrics.totalActiveWords} từ hay quên`}
          />
        </div>
      </Link>

      {/* Ô 4: Thành thạo (Mastery) + 2 cột SVG (Đồng bộ thẻ 4 bên /srs) */}
      <Link
        href="/srs?filter=mastered"
        className="relative group min-w-0 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/60 p-4 flex items-stretch justify-between gap-2 transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 cursor-pointer hover:border-emerald-300 dark:hover:border-emerald-700"
      >
        <div className="min-w-0 flex-1 flex flex-col justify-between gap-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-[#5B8267] dark:text-emerald-400 shrink-0" />
            <span className="text-xs font-bold text-[#5B8267] dark:text-emerald-300 uppercase tracking-wide truncate">
              Thành thạo
            </span>
          </div>

          <div className="flex items-baseline gap-1.5 flex-wrap my-auto">
            <span className="text-3xl sm:text-[32px] font-black font-mono leading-none text-[#5B8267] dark:text-emerald-400">
              {metrics.masteryRate.toFixed(1)}%
            </span>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {metrics.masteredWordsCount} từ
            </span>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 leading-tight">
            Nhớ vững chu kỳ &gt; 21 ngày
          </p>
        </div>

        <div className="w-[130px] sm:w-[145px] h-[86px] self-end shrink-0 flex items-end justify-center">
          <SrsMiniColumnChart
            items={masteryComparisonBars}
            ariaLabel="So sánh số từ đang học và thành thạo"
          />
        </div>
      </Link>
    </section>
  );
}
