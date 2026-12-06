"use client";

import React from "react";
import {
  Film,
  Sparkles,
  HardDrive,
  Workflow,
} from "lucide-react";
import { AdminMaterialsKpiDto } from "@/types/admin-dashboard";
import { MacroResourceKpis } from "@/services/admin-materials.service";
import { cn } from "@/lib/utils";

interface MaterialsKpiRowProps {
  analyticsKpis?: AdminMaterialsKpiDto | null;
  kpis?: MacroResourceKpis | null;
  isLoading: boolean;
}

export function MaterialsKpiRow({
  analyticsKpis,
  kpis,
  isLoading,
}: MaterialsKpiRowProps) {
  const hasData = Boolean(analyticsKpis || kpis);

  if (isLoading || !hasData) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/70 dark:border-[#84b393]/60 p-3.5 sm:p-4 shadow-2xs flex flex-col justify-between animate-pulse min-h-[92px]"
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

  const totalVideoCount =
    analyticsKpis?.totalVideos ??
    (kpis ? kpis.curatedCount + kpis.learnerContributionCount : 0);
  const totalHours = analyticsKpis?.totalHours ?? kpis?.totalHours ?? 0;
  const totalMinutes = analyticsKpis?.totalMinutes ?? kpis?.totalMinutes ?? 0;
  const recentAddedCount = analyticsKpis?.recentAddedCount ?? kpis?.recentAddedCount ?? 0;
  const recentDaysWindow = analyticsKpis?.recentDaysWindow ?? kpis?.recentDaysWindow ?? 7;
  const formattedStorageSize =
    analyticsKpis?.formattedStorageSize ?? kpis?.formattedStorageSize ?? "0 MB";
  const audioAssetCount = analyticsKpis?.audioAssetCount ?? kpis?.audioAssetCount ?? 0;
  const videoAndThumbnailCount =
    analyticsKpis?.videoAndThumbnailCount ?? kpis?.videoAndThumbnailCount ?? 0;
  const aiAvgProcessingSeconds =
    analyticsKpis?.aiAvgProcessingSeconds ?? kpis?.avgProcessingSeconds ?? 0;
  const aiSuccessRate = analyticsKpis?.aiSuccessRate ?? kpis?.aiSuccessRate ?? 0;
  const aiTotalJobs = analyticsKpis?.aiTotalJobs ?? kpis?.totalJobs ?? 0;
  const aiSuccessfulJobs = analyticsKpis?.aiSuccessfulJobs ?? kpis?.successfulJobs ?? 0;
  const hasJobLogs = analyticsKpis ? analyticsKpis.hasJobLogs : aiTotalJobs > 0;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {/* Thẻ 1: Tổng số bài học (Màu rêu gốc chuẩn tương phản cao) */}
      <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/70 dark:border-[#84b393]/60 p-3.5 sm:p-4 shadow-2xs flex flex-col justify-between hover:border-[#5B8267]/50 dark:hover:border-[#9ee0af]/90 transition-all">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Tổng số bài học
          </span>
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#5B8267]/12 dark:bg-[#6fb082]/25 text-[#3d654a] dark:text-[#a8e6b8] border border-transparent dark:border-[#8fd1a0]/60 flex items-center justify-center shrink-0">
            <Film className="w-4 h-4" />
          </div>
        </div>

        <div className="my-1">
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight font-sans">
              {totalVideoCount.toLocaleString("vi-VN")}
            </span>
            <span className="text-xs font-bold text-[#3d654a] dark:text-[#9ee0af]">
              video
            </span>
          </div>
        </div>

        <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
          Tổng thời lượng: <strong className="text-slate-700 dark:text-slate-300 font-semibold">{totalHours}h {totalMinutes}m</strong>
        </div>
      </div>

      {/* Thẻ 2: Bài mới cập nhật (Tăng trưởng kho học liệu) */}
      <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/70 dark:border-[#84b393]/60 p-3.5 sm:p-4 shadow-2xs flex flex-col justify-between hover:border-[#5B8267]/50 dark:hover:border-[#9ee0af]/90 transition-all">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Bài mới cập nhật
          </span>
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#5B8267]/12 dark:bg-[#6fb082]/25 text-[#3d654a] dark:text-[#a8e6b8] border border-transparent dark:border-[#8fd1a0]/60 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
        </div>

        <div className="my-1">
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight font-sans">
              +{recentAddedCount.toLocaleString("vi-VN")}
            </span>
            <span className="text-xs font-bold text-[#3d654a] dark:text-[#9ee0af]">
              bài mới
            </span>
          </div>
        </div>

        <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
          Tải lên trong {recentDaysWindow} ngày gần nhất
        </div>
      </div>

      {/* Thẻ 3: Dung lượng máy chủ Cloud */}
      <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/70 dark:border-[#84b393]/60 p-3.5 sm:p-4 shadow-2xs flex flex-col justify-between hover:border-[#5B8267]/50 dark:hover:border-[#9ee0af]/90 transition-all">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Dung lượng máy chủ
          </span>
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#5B8267]/12 dark:bg-[#6fb082]/25 text-[#3d654a] dark:text-[#a8e6b8] border border-transparent dark:border-[#8fd1a0]/60 flex items-center justify-center shrink-0">
            <HardDrive className="w-4 h-4" />
          </div>
        </div>

        <div className="my-1">
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight font-sans">
              {formattedStorageSize}
            </span>
          </div>
        </div>

        <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
          {audioAssetCount} audio · {videoAndThumbnailCount} video &amp; thumb
        </div>
      </div>

      {/* Thẻ 4: Tốc độ AI tạo phụ đề */}
      <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/70 dark:border-[#84b393]/60 p-3.5 sm:p-4 shadow-2xs flex flex-col justify-between hover:border-[#5B8267]/50 dark:hover:border-[#9ee0af]/90 transition-all">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Tốc độ AI tạo phụ đề
          </span>
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#5B8267]/12 dark:bg-[#6fb082]/25 text-[#3d654a] dark:text-[#a8e6b8] border border-transparent dark:border-[#8fd1a0]/60 flex items-center justify-center shrink-0">
            <Workflow className="w-4 h-4" />
          </div>
        </div>

        <div className="my-1">
          <div className="flex items-baseline gap-1">
            {hasJobLogs ? (
              <>
                <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight font-sans">
                  ~{aiAvgProcessingSeconds}s
                </span>
                <span className="text-xs font-bold text-[#3d654a] dark:text-[#9ee0af]">
                  / mỗi bài
                </span>
              </>
            ) : (
              <span className="text-lg sm:text-xl font-bold text-slate-500 dark:text-slate-400 font-sans">
                Chưa có dữ liệu
              </span>
            )}
          </div>
        </div>

        <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
          {hasJobLogs ? (
            <>
              Tỷ lệ thành công:{" "}
              <strong className="text-slate-700 dark:text-slate-300 font-semibold">
                {aiSuccessRate}%
              </strong>{" "}
              ({aiSuccessfulJobs}/{aiTotalJobs} tác vụ)
            </>
          ) : (
            <span>Chưa ghi nhận tác vụ xử lý video nào</span>
          )}
        </div>
      </div>
    </div>
  );
}
