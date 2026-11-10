"use client";

import React from "react";
import {
  Clock,
  BookOpen,
  CheckCircle2,
  TrendingUp,
  Flame,
  Award,
} from "lucide-react";
import { WatchedVideoHistoryItem, formatTimeSeconds } from "@/services/watch-history-service";

interface HistoryStatsOverviewProps {
  items: WatchedVideoHistoryItem[];
}

export function HistoryStatsOverview({ items }: HistoryStatsOverviewProps) {
  const totalVideos = items.length;

  const totalEffectiveSeconds = items.reduce(
    (sum, item) => sum + (item.effectiveWatchDuration || 0),
    0
  );

  const totalPossibleSeconds = items.reduce(
    (sum, item) => sum + (item.duration || 0),
    0
  );

  const totalEncounteredUnits = items.reduce(
    (sum, item) => sum + (item.encounteredUnitsCount || 0),
    0
  );

  const totalAllUnits = items.reduce(
    (sum, item) => sum + (item.totalLearningUnitsCount || 0),
    0
  );

  const completedVideosCount = items.filter(
    (item) => item.watchCoveragePercent >= 95
  ).length;

  const avgAbsorptionRate =
    totalAllUnits > 0
      ? Math.round((totalEncounteredUnits / totalAllUnits) * 100)
      : 0;

  const hours = Math.floor(totalEffectiveSeconds / 3600);
  const minutes = Math.floor((totalEffectiveSeconds % 3600) / 60);
  const timeFormatted =
    hours > 0 ? `${hours} giờ ${minutes} phút` : `${minutes} phút`;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
      {/* ── 1. Tổng thời lượng học thực tế ── */}
      <div className="p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#121924] shadow-xs flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] flex items-center justify-center shrink-0">
          <Clock className="w-5 h-5" />
        </div>
        <div className="space-y-0.5 min-w-0">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
            Thời gian xem thực tế
          </span>
          <div className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white truncate">
            {timeFormatted}
          </div>
          <span className="text-[11px] text-slate-500 font-mono block truncate">
            Không tính đoạn tua nhảy cóc
          </span>
        </div>
      </div>

      {/* ── 2. Từ vựng & Ngữ pháp đã chạm ── */}
      <div className="p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#121924] shadow-xs flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
          <BookOpen className="w-5 h-5" />
        </div>
        <div className="space-y-0.5 min-w-0">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
            Từ vựng &amp; Ngữ pháp đã chạm
          </span>
          <div className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white truncate">
            {totalEncounteredUnits}{" "}
            <span className="text-xs font-normal text-slate-400">
              / {totalAllUnits} mục
            </span>
          </div>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold block truncate">
            Đã mở khóa {avgAbsorptionRate}% kiến thức
          </span>
        </div>
      </div>

      {/* ── 3. Tỷ lệ hấp thu từ vựng trung bình ── */}
      <div className="p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#121924] shadow-xs flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
          <TrendingUp className="w-5 h-5" />
        </div>
        <div className="space-y-0.5 min-w-0">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
            Tỷ lệ hấp thu trung bình
          </span>
          <div className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white truncate">
            {avgAbsorptionRate}%
          </div>
          <span className="text-[11px] text-slate-500 block truncate">
            &ldquo;Xem đến đâu - Chạm từ đến đó&rdquo;
          </span>
        </div>
      </div>

      {/* ── 4. Tổng video trong lịch sử ── */}
      <div className="p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#121924] shadow-xs flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
          <Award className="w-5 h-5" />
        </div>
        <div className="space-y-0.5 min-w-0">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
            Bài học đã tương tác
          </span>
          <div className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white truncate">
            {totalVideos}{" "}
            <span className="text-xs font-normal text-slate-400">video</span>
          </div>
          <span className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold block truncate">
            {completedVideosCount} video hoàn thành 100%
          </span>
        </div>
      </div>
    </div>
  );
}

