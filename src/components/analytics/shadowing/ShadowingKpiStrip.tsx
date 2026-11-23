"use client";

import React from "react";
import Link from "next/link";
import {
  Mic,
  Clock,
  Target,
  MessageSquare,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import { ShadowingAnalyticsDetailResponse } from "@/types/shadowing-analytics";
import { cn } from "@/lib/utils";

interface ShadowingKpiStripProps {
  data: ShadowingAnalyticsDetailResponse;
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
}: ShadowingKpiStripProps) {
  const cancelledAttempts = Math.max(0, data.totalAttempts - data.completedAttempts);
  const duration = parseRecordedDuration(data.totalRecordedSeconds);
  const completedLines = data.completedLinesCount ?? 0;
  const skippedLines = data.skippedLinesCount ?? 0;
  const hasLineActivity =
    typeof data.completedLinesCount === "number" || typeof data.skippedLinesCount === "number"
      ? completedLines + skippedLines > 0
      : data.totalAttempts > 0;
  const completionRate = hasLineActivity
    ? Math.max(0, Math.min(100, Math.round((100 - data.skipRatePercentage) * 10) / 10))
    : 0;

  // Determine grade badge based on overall average matching F3 getScoreTier
  const getGradeBadge = (score: number) => {
    if (score >= 80) {
      return {
        label: "Đạt chuẩn (Pass)",
        className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
      };
    }
    if (score >= 60) {
      return {
        label: "Dưới 80đ (Khá)",
        className: "bg-amber-500/15 text-amber-400 border-amber-500/30",
      };
    }
    if (score >= 30) {
      return {
        label: "Dưới 60đ (Trung bình)",
        className: "bg-orange-500/15 text-orange-400 border-orange-500/30",
      };
    }
    return {
      label: "Dưới 30đ (Cần cải thiện)",
      className: "bg-rose-500/15 text-rose-400 border-rose-500/30",
    };
  };

  const gradeBadge = getGradeBadge(data.averageOverallScore);

  return (
    <div className="space-y-4">
      {/* BREADCRUMB: ĐỒNG BỘ GÓC TRÊN BÊN TRÁI */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        <Link
          href="/statistics"
          className="inline-flex items-center gap-1.5 font-medium hover:text-slate-900 dark:hover:text-slate-100 transition-colors py-1 group cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform text-[#5B8267]" />
          <span>Quay lại Dashboard</span>
        </Link>
      </nav>

      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-1">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#5B8267]/15 border border-[#5B8267]/30 flex items-center justify-center text-[#5B8267] dark:text-[#7ca889] shrink-0">
            <Mic className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Tiến độ Luyện nói &amp; Lịch sử Shadowing
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Tổng hợp thành tích luyện phát âm, đối chiếu ngữ điệu bản xứ và toàn bộ lịch sử thu âm
            </p>
          </div>
        </div>
      </div>

      {/* 4 HERO STAT CARDS: GỌN GÀNG, ĐỒNG BỘ 100% & KHẮC PHỤC KHOẢNG TRỐNG THỪA */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* CARD 1: Tổng số bài đã luyện */}
        <div className="p-3 sm:px-3.5 sm:py-3 rounded-xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
              Tổng số bài đã luyện
            </span>
            <div className="w-6 h-6 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-500 dark:text-sky-400 flex items-center justify-center shrink-0">
              <Mic className="w-3 h-3" />
            </div>
          </div>

          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight">
              {data.totalAttempts}
            </span>
            <span className="text-[11.5px] font-semibold text-slate-500 dark:text-slate-400">bài</span>
          </div>

          <div className="mt-1 h-5 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
              {data.completedAttempts} hoàn thành
            </span>
            <span>·</span>
            <span className="text-slate-400 dark:text-slate-500">
              {cancelledAttempts} bài hủy
            </span>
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
            <span>Tổng thời gian luyện nói</span>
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
              {data.averageOverallScore.toFixed(1)}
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
              <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
              <span>{gradeBadge.label}</span>
            </span>
          </div>
        </div>

        {/* CARD 4: Tỷ lệ hoàn thành câu thoại */}
        <div className="p-3 sm:px-3.5 sm:py-3 rounded-xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
              Tỷ lệ hoàn thành câu thoại
            </span>
            <div className="w-6 h-6 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-500 dark:text-amber-400 flex items-center justify-center shrink-0">
              <MessageSquare className="w-3 h-3" />
            </div>
          </div>

          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight">
              {completionRate.toFixed(1)}%
            </span>
          </div>

          <div className="mt-1 h-5 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
            <span className="text-slate-700 dark:text-slate-300 font-medium">
              {completedLines} câu đã đọc
            </span>
            <span>·</span>
            <span className="text-rose-500 dark:text-rose-400 font-medium">
              {skippedLines} câu bỏ qua
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
