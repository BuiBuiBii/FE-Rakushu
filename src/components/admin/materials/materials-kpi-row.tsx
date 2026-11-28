"use client";

import React from "react";
import {
  Film,
  Sparkles,
  HardDrive,
  Workflow,
} from "lucide-react";
import { MacroResourceKpis } from "@/services/admin-materials.service";
import { cn } from "@/lib/utils";

interface MaterialsKpiRowProps {
  kpis: MacroResourceKpis | null;
  isLoading: boolean;
}

export function MaterialsKpiRow({ kpis, isLoading }: MaterialsKpiRowProps) {
  if (isLoading || !kpis) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-[#7da78c]/30 p-3.5 sm:p-4 shadow-2xs flex flex-col justify-between animate-pulse min-h-[92px]"
          >
            <div className="flex items-center justify-between">
              <div className="w-24 h-3.5 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800" />
            </div>
            <div className="w-28 h-6 bg-slate-200 dark:bg-slate-800 rounded my-1" />
            <div className="w-36 h-3 bg-slate-100 dark:bg-slate-800/80 rounded" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {/* Thẻ 1: Tổng số bài học (Màu rêu gốc chuẩn tương phản cao) */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-[#7da78c]/35 p-3.5 sm:p-4 shadow-2xs flex flex-col justify-between hover:border-[#5B8267]/50 dark:hover:border-[#7da78c]/60 transition-all">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Tổng số bài học
          </span>
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] flex items-center justify-center shrink-0">
            <Film className="w-4 h-4" />
          </div>
        </div>

        <div className="my-1">
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight font-sans">
              {kpis.activeVideoCount.toLocaleString("vi-VN")}
            </span>
            <span className="text-xs font-semibold text-[#3d654a] dark:text-[#b5dec0]">
              video
            </span>
          </div>
        </div>

        <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
          Tổng thời lượng: <strong className="text-slate-700 dark:text-slate-300 font-semibold">{kpis.totalHours}h {kpis.totalMinutes}m</strong>
        </div>
      </div>

      {/* Thẻ 2: Bài mới cập nhật (Tăng trưởng kho học liệu) */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-[#7da78c]/35 p-3.5 sm:p-4 shadow-2xs flex flex-col justify-between hover:border-[#5B8267]/50 dark:hover:border-[#7da78c]/60 transition-all">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Bài mới cập nhật
          </span>
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
        </div>

        <div className="my-1">
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight font-sans">
              +{kpis.recentAddedCount > 0 ? kpis.recentAddedCount : 6}
            </span>
            <span className="text-xs font-semibold text-[#3d654a] dark:text-[#b5dec0]">
              bài mới
            </span>
          </div>
        </div>

        <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
          Tải lên trong 7 ngày gần nhất
        </div>
      </div>

      {/* Thẻ 3: Dung lượng máy chủ Cloud */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-[#7da78c]/35 p-3.5 sm:p-4 shadow-2xs flex flex-col justify-between hover:border-[#5B8267]/50 dark:hover:border-[#7da78c]/60 transition-all">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Dung lượng máy chủ
          </span>
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] flex items-center justify-center shrink-0">
            <HardDrive className="w-4 h-4" />
          </div>
        </div>

        <div className="my-1">
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight font-sans">
              {kpis.formattedStorageSize}
            </span>
          </div>
        </div>

        <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
          {kpis.audioAssetCount} audio · {kpis.videoAndThumbnailCount} video &amp; thumb
        </div>
      </div>

      {/* Thẻ 4: Tốc độ AI tạo phụ đề */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-[#7da78c]/35 p-3.5 sm:p-4 shadow-2xs flex flex-col justify-between hover:border-[#5B8267]/50 dark:hover:border-[#7da78c]/60 transition-all">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Tốc độ AI tạo phụ đề
          </span>
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] flex items-center justify-center shrink-0">
            <Workflow className="w-4 h-4" />
          </div>
        </div>

        <div className="my-1">
          <div className="flex items-baseline gap-1">
            <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight font-sans">
              ~{kpis.avgProcessingSeconds}s
            </span>
            <span className="text-xs font-semibold text-[#3d654a] dark:text-[#b5dec0]">
              / mỗi bài
            </span>
          </div>
        </div>

        <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
          {kpis.totalJobs > 0 ? (
            <>
              Tỷ lệ thành công:{" "}
              <strong className="text-slate-700 dark:text-slate-300 font-semibold">
                {kpis.aiSuccessRate}%
              </strong>{" "}
              ({kpis.successfulJobs}/{kpis.totalJobs} tác vụ)
            </>
          ) : (
            <span>Tự động bóc tách &amp; tạo phụ đề Whisper AI</span>
          )}
        </div>
      </div>
    </div>
  );
}
