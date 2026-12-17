"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Sparkles } from "lucide-react";
import { srsApi } from "@/api/srs.api";
import { mapSrsCardToSavedWord } from "@/lib/srs-mapper";
import {
  buildSrsWidgetSummary,
  selectSrsWidgetWords,
  type SrsWidgetWordTone,
} from "@/lib/video-library-srs-widget";
import { cn } from "@/lib/utils";
import type { SavedSrsWord } from "@/types/srs";
import type { SrsDashboardMetricsDto } from "@/types/srs-api";

interface SrsReviewCardProps {
  isLoading?: boolean;
}

const TONE_BADGE_CLASSES: Record<SrsWidgetWordTone, string> = {
  overdue:
    "bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/60",
  due_today:
    "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60",
  mastered:
    "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/60",
  learning:
    "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700",
};

export function SrsReviewCard({ isLoading: externalLoading }: SrsReviewCardProps) {
  const [metrics, setMetrics] = useState<SrsDashboardMetricsDto | null>(null);
  const [words, setWords] = useState<SavedSrsWord[]>([]);
  const [internalLoading, setInternalLoading] = useState<boolean>(true);

  const fetchSrsData = useCallback(async () => {
    try {
      setInternalLoading(true);
      const [metricsRes, itemsRes] = await Promise.allSettled([
        srsApi.getScheduleMetrics(),
        srsApi.getSavedItems({
          isActive: true,
          page: 1,
          pageSize: 20,
          sortBy: "due",
          sortOrder: "asc",
        }),
      ]);

      if (metricsRes.status === "fulfilled" && metricsRes.value) {
        setMetrics(metricsRes.value);
      }

      if (itemsRes.status === "fulfilled" && Array.isArray(itemsRes.value)) {
        setWords(itemsRes.value.map((item) => mapSrsCardToSavedWord(item)));
      }
    } finally {
      setInternalLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSrsData();
    const handleRefresh = () => {
      fetchSrsData();
    };
    window.addEventListener("srs_saved_items_changed", handleRefresh);
    return () => {
      window.removeEventListener("srs_saved_items_changed", handleRefresh);
    };
  }, [fetchSrsData]);

  const showSkeleton =
    externalLoading !== undefined ? externalLoading && internalLoading : internalLoading;

  const summary = useMemo(
    () => buildSrsWidgetSummary(metrics, words),
    [metrics, words]
  );

  const previewWords = useMemo(
    () => selectSrsWidgetWords(words, 4),
    [words]
  );

  const hasWords = summary.totalActiveWords > 0 || previewWords.length > 0;

  return (
    <div className="w-full h-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 md:p-6 shadow-sm flex flex-col gap-3.5 transition-all overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className="w-4 h-4 text-[#5B8267] dark:text-[#a3c4ad] shrink-0" />
          <h3 className="text-base font-extrabold text-[#2d3436] dark:text-white tracking-tight truncate">
            Ôn tập từ vựng SRS
          </h3>
          {!showSkeleton && hasWords && (
            <span
              className={cn(
                "text-[11px] font-bold px-2 py-0.5 rounded-full border shrink-0",
                summary.totalDueCount > 0
                  ? summary.overdueCount > 0
                    ? "bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/60"
                    : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60"
                  : "bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border-transparent dark:border-[#7da78c]/40"
              )}
            >
              {summary.totalDueCount > 0
                ? `${summary.totalDueCount} cần ôn`
                : "Đã xong hôm nay"}
            </span>
          )}
        </div>

        <Link
          href="/srs"
          className="py-1.5 px-3 sm:px-3.5 rounded-xl bg-[#5B8267] hover:bg-[#476952] text-white font-extrabold text-xs flex items-center gap-1.5 shadow-sm shadow-[#5B8267]/25 transition-all group shrink-0"
        >
          <span>{hasWords ? "Ôn tập ngay" : "Vào sổ tay"}</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>

      {/* Body */}
      {showSkeleton ? (
        <div className="space-y-3 animate-pulse">
          <div className="grid grid-cols-3 gap-2">
            {[1, 2, 3].map((i) => (
              <div
                key={`sk-m-${i}`}
                className="h-12 rounded-2xl bg-slate-100 dark:bg-slate-800/80"
              />
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={`sk-w-${i}`}
                className="h-14 rounded-2xl bg-slate-100 dark:bg-slate-800/80"
              />
            ))}
          </div>
        </div>
      ) : !hasWords ? (
        <div className="py-5 px-4 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col items-center justify-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#a3c4ad] flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Chưa có từ vựng trong sổ tay SRS
          </p>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 max-w-xs leading-relaxed">
            Lưu từ vựng khi xem video để hệ thống nhắc lịch ôn tập thông minh.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {/* Compact 3-Metric Strip */}
          <div className="grid grid-cols-3 gap-2">
            <div
              className={cn(
                "rounded-2xl border px-3 py-2 flex items-center justify-between gap-2",
                summary.overdueCount > 0
                  ? "bg-rose-50/70 dark:bg-rose-950/25 border-rose-200/80 dark:border-rose-800/50"
                  : "bg-slate-50/80 dark:bg-slate-800/40 border-slate-200/70 dark:border-slate-800"
              )}
            >
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Quá hạn
              </span>
              <span
                className={cn(
                  "text-sm font-black tabular-nums",
                  summary.overdueCount > 0
                    ? "text-rose-600 dark:text-rose-300"
                    : "text-slate-700 dark:text-slate-200"
                )}
              >
                {summary.overdueCount}
              </span>
            </div>

            <div
              className={cn(
                "rounded-2xl border px-3 py-2 flex items-center justify-between gap-2",
                summary.dueTodayCount > 0
                  ? "bg-amber-50/70 dark:bg-amber-950/25 border-amber-200/80 dark:border-amber-800/50"
                  : "bg-slate-50/80 dark:bg-slate-800/40 border-slate-200/70 dark:border-slate-800"
              )}
            >
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Hôm nay
              </span>
              <span
                className={cn(
                  "text-sm font-black tabular-nums",
                  summary.dueTodayCount > 0
                    ? "text-amber-700 dark:text-amber-300"
                    : "text-slate-700 dark:text-slate-200"
                )}
              >
                {summary.dueTodayCount}
              </span>
            </div>

            <div className="rounded-2xl border px-3 py-2 flex items-center justify-between gap-2 bg-[#5B8267]/5 dark:bg-[#5B8267]/15 border-[#5B8267]/25 dark:border-[#7da78c]/35">
              <span className="text-[11px] font-semibold text-[#476952] dark:text-[#b5dec0]">
                Đang học
              </span>
              <span className="text-sm font-black tabular-nums text-[#2d3436] dark:text-white">
                {summary.totalActiveWords}
              </span>
            </div>
          </div>

          {/* Real Vocabulary Preview Grid */}
          {previewWords.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {previewWords.map((item) => (
                <Link
                  key={item.id}
                  href={`/srs/detail/${item.id}`}
                  className="group rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 hover:border-[#5B8267]/50 dark:hover:border-[#7da78c]/60 px-3 py-2 transition-all flex flex-col gap-0.5 min-w-0"
                >
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <span className="text-sm font-black text-[#2d3436] dark:text-slate-100 font-japanese truncate group-hover:text-[#5B8267] dark:group-hover:text-[#a3c4ad] transition-colors">
                      {item.expression}
                    </span>
                    <span
                      className={cn(
                        "text-[10px] font-bold px-1.5 py-0.5 rounded-md border shrink-0",
                        TONE_BADGE_CLASSES[item.tone]
                      )}
                    >
                      {item.badgeLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {item.reading && item.reading !== item.expression
                      ? `${item.reading} · ${item.meaning}`
                      : item.meaning}
                  </p>
                </Link>
              ))}
            </div>
          )}

          {summary.totalActiveWords > previewWords.length && (
            <div className="flex justify-end">
              <Link
                href="/srs"
                className="text-[11px] font-bold text-[#5B8267] dark:text-[#a3c4ad] hover:underline inline-flex items-center gap-1"
              >
                <span>Xem tất cả {summary.totalActiveWords} từ trong sổ tay</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
