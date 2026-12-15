"use client";

import React from "react";
import {
  Film,
  Sparkles,
  HardDrive,
  Workflow,
} from "lucide-react";
import { AdminMaterialsKpiDto } from "@/types/admin-dashboard";
import { formatSecondsToTime } from "@/services/admin-materials.service";
import type { TranscriptionStats } from "@/services/materials-analytics";

interface MaterialsKpiRowProps {
  analyticsKpis?: AdminMaterialsKpiDto;
  transcription: TranscriptionStats | null | undefined;
}

export function MaterialsKpiRow({ analyticsKpis, transcription }: MaterialsKpiRowProps) {
  if (!analyticsKpis) {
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
            <div className="w-36 max-w-full h-3 bg-slate-100 dark:bg-slate-800/80 rounded" />
          </div>
        ))}
      </div>
    );
  }

  const {
    totalVideos, totalDurationSeconds, recentAddedCount, recentDaysWindow,
    formattedStorageSize, audioAssetCount, videoAndThumbnailCount,
  } = analyticsKpis;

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
              {totalVideos.toLocaleString("vi-VN")}
            </span>
            <span className="text-xs font-bold text-[#3d654a] dark:text-[#9ee0af]">
              video
            </span>
          </div>
        </div>

        <div className="text-[11px] text-slate-500 dark:text-slate-400">
          Tổng thời lượng:{" "}
          <strong className="text-slate-700 dark:text-slate-300 font-semibold">
            {totalVideos > 0 && totalDurationSeconds === 0 ? "Chưa ghi nhận" : formatSecondsToTime(totalDurationSeconds)}
          </strong>
        </div>
      </div>

      {/* Thẻ 2: Bài mới cập nhật (Tăng trưởng kho học liệu) */}
      <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/70 dark:border-[#84b393]/60 p-3.5 sm:p-4 shadow-2xs flex flex-col justify-between hover:border-[#5B8267]/50 dark:hover:border-[#9ee0af]/90 transition-all">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Bài mới thêm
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

        <div className="text-[11px] text-slate-500 dark:text-slate-400">
          Thêm trong {recentDaysWindow} ngày gần nhất
        </div>
      </div>

      {/* Thẻ 3: Dung lượng máy chủ Cloud */}
      <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/70 dark:border-[#84b393]/60 p-3.5 sm:p-4 shadow-2xs flex flex-col justify-between hover:border-[#5B8267]/50 dark:hover:border-[#9ee0af]/90 transition-all">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Dung lượng ghi nhận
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

        <div className="text-[11px] text-slate-500 dark:text-slate-400">
          {audioAssetCount} tệp âm thanh · {videoAndThumbnailCount} tệp video và ảnh
        </div>
      </div>

      {/* Thẻ 4: Tốc độ AI tạo phụ đề */}
      <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/70 dark:border-[#84b393]/60 p-3.5 sm:p-4 shadow-2xs flex flex-col justify-between hover:border-[#5B8267]/50 dark:hover:border-[#9ee0af]/90 transition-all">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Thời gian tạo phụ đề
          </span>
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#5B8267]/12 dark:bg-[#6fb082]/25 text-[#3d654a] dark:text-[#a8e6b8] border border-transparent dark:border-[#8fd1a0]/60 flex items-center justify-center shrink-0">
            <Workflow className="w-4 h-4" />
          </div>
        </div>

        <div className="my-1">
          <div className="flex flex-wrap items-baseline gap-x-1">
            {transcription?.averageSeconds != null ? (
              <>
                <span className="whitespace-nowrap text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums font-sans">
                  {transcription.averageSeconds.toLocaleString("vi-VN")} giây
                </span>
                <span className="text-xs font-bold text-[#3d654a] dark:text-[#9ee0af]">
                  / lần thành công
                </span>
              </>
            ) : (
              <span className="text-lg font-bold text-slate-600 dark:text-slate-300">
                {transcription === undefined ? "Đang tải…" : transcription === null
                  ? "Không tải được" : transcription.finished ? "Chưa thành công" : "Chưa có dữ liệu"}
              </span>
            )}
          </div>
        </div>
        <div className="text-[11px] text-slate-500 dark:text-slate-400">
          {transcription && (transcription.successRate !== null ? (
            <>
              Thành công{" "}
              <strong className="text-slate-700 dark:text-slate-300 font-semibold">
                {transcription.successRate.toLocaleString("vi-VN")}%
              </strong>{" "}
              ({transcription.successful}/{transcription.finished} tác vụ đã kết thúc)
            </>
          ) : "Chưa có tác vụ tạo phụ đề nào kết thúc")}
        </div>
      </div>
    </div>
  );
}
