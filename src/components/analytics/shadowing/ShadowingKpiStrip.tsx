"use client";

import React from "react";
import Link from "next/link";
import {
  Mic,
  Clock,
  Target,
  ArrowLeft,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";
import { ShadowingAnalyticsDetailResponse } from "@/types/shadowing-analytics";
import { cn } from "@/lib/utils";

interface ShadowingKpiStripProps {
  data: ShadowingAnalyticsDetailResponse;
  backHref: string;
  periodFilter: React.ReactNode;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

function parseRecordedDuration(totalSeconds: number): { mins: number; secs: number } {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  return {
    mins: Math.floor(safe / 60),
    secs: safe % 60,
  };
}

export function ShadowingKpiStrip({
  data,
  backHref,
  periodFilter,
  onRefresh,
  isRefreshing = false,
}: ShadowingKpiStripProps) {
  const duration = parseRecordedDuration(data.totalRecordedSeconds);

  // Determine grade badge based on overall average matching F3 getScoreTier
  const getGradeBadge = (score: number) => {
    if (score >= 80) {
      return {
        label: "Đạt chuẩn (Pass)",
        className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
      };
    }
    if (score >= 60) {
      return {
        label: "Dưới 80đ (Khá)",
        className: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
      };
    }
    if (score >= 30) {
      return {
        label: "Dưới 60đ (Trung bình)",
        className: "bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/30",
      };
    }
    return {
      label: "Dưới 30đ (Cần cải thiện)",
      className: "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30",
    };
  };

  const assessedAttempts = data.assessedAttempts ?? data.completedAttempts;
  const hasScore = assessedAttempts > 0 && Number.isFinite(data.averageOverallScore);
  const gradeBadge = hasScore ? getGradeBadge(data.averageOverallScore) : {
    label: "Chưa có lượt được chấm",
    className: "border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400",
  };

  return (
    <div className="space-y-4">
      {/* Top Standard Breadcrumb Navigation & Action */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-200/80 dark:border-slate-800/80">
        <nav aria-label="Breadcrumb" className="py-0 shrink-0">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors group font-semibold"
            >
              <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform text-[#5B8267]" />
              <span>Quay lại Thống kê</span>
            </Link>
            <span className="text-slate-300 dark:text-slate-700">/</span>
            <span className="font-bold text-slate-900 dark:text-white">
              Lịch sử &amp; Tiến độ Shadowing
            </span>
          </div>
        </nav>

        {periodFilter}
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 hover:border-[#5B8267]/50 text-slate-700 dark:text-slate-200 transition-all cursor-pointer shadow-2xs shrink-0 disabled:opacity-50"
            title="Tải lại số liệu luyện nói"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-[#5B8267]" : "text-[#5B8267]"}`} />
            <span className="hidden sm:inline">
              {isRefreshing ? "Đang tải..." : "Làm mới"}
            </span>
          </button>
        )}
      </div>

      {/* 3 HERO STAT CARDS: GỌN GÀNG, ĐỒNG BỘ 100% & KHẮC PHỤC KHOẢNG TRỐNG THỪA */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* CARD 1: Tổng lượt luyện nói */}
        <div className="p-3 sm:px-3.5 sm:py-3 rounded-xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
              Tổng lượt luyện nói
            </span>
            <div className="w-6 h-6 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-500 dark:text-sky-400 flex items-center justify-center shrink-0">
              <Mic className="w-3 h-3" />
            </div>
          </div>

          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight">
              {data.totalAttempts}
            </span>
            <span className="text-[11.5px] font-semibold text-slate-500 dark:text-slate-400">lượt</span>
          </div>

          <div className="mt-1 h-5 flex items-center text-[11px] text-slate-500 dark:text-slate-400 truncate">
      <span>{assessedAttempts} lượt được chấm điểm</span>
          </div>
        </div>

        {/* CARD 2: Thời lượng thu âm thực tế */}
        <div className="p-3 sm:px-3.5 sm:py-3 rounded-xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
              Thời lượng thu âm thực tế
            </span>
            <div className="w-6 h-6 rounded-lg bg-[#5B8267]/15 border border-[#5B8267]/30 text-[#5B8267] dark:text-[#7ca889] flex items-center justify-center shrink-0">
              <Clock className="w-3 h-3" />
            </div>
          </div>

          <div className="mt-1 flex items-baseline gap-1 flex-wrap">
            {duration.mins > 0 && (
              <>
                <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight">
                  {duration.mins}
                </span>
                <span className="text-[11.5px] font-semibold text-slate-500 dark:text-slate-400">
                  phút
                </span>
              </>
            )}
            {(duration.secs > 0 || duration.mins === 0) && (
              <>
                <span
                  className={cn(
                    "text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight",
                    duration.mins > 0 && "ml-1"
                  )}
                >
                  {duration.secs}
                </span>
                <span className="text-[11.5px] font-semibold text-slate-500 dark:text-slate-400">
                  giây
                </span>
              </>
            )}
          </div>

          <div className="mt-1 h-5 flex items-center text-[11px] text-slate-500 dark:text-slate-400 truncate">
            <span>
              {data.completedLinesCount != null && data.skippedLinesCount != null
                ? `${data.completedLinesCount} câu đã thu · ${data.skippedLinesCount} câu bỏ qua`
                : "Tổng thời gian luyện nói"}
            </span>
          </div>
        </div>

        {/* CARD 3: Điểm phát âm trung bình */}
        <div className="p-3 sm:px-3.5 sm:py-3 rounded-xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
              Điểm phát âm trung bình
            </span>
            <div className="w-6 h-6 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Target className="w-3 h-3" />
            </div>
          </div>

          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-xl sm:text-2xl font-black text-[#5B8267] dark:text-[#7ca889] tabular-nums tracking-tight">
              {hasScore ? data.averageOverallScore.toFixed(1) : "—"}
            </span>
            <span className="text-[11.5px] font-semibold text-slate-500 dark:text-slate-400">/ 100đ</span>
          </div>

          <div className="mt-1 h-5 flex items-center truncate">
            <span
              className={cn(
                "inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold border leading-none",
                gradeBadge.className
              )}
            >
              {hasScore && <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />}
              <span>{gradeBadge.label}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
