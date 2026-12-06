"use client";

import React from "react";
import Link from "next/link";
import { Video, UploadCloud, Clock, Sparkles, ArrowUpRight, FileVideo, CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import { F1PersonalVideosDto, VideoProcessingStatus } from "@/types/learner-analytics";
import { cn } from "@/lib/utils";

interface F1PersonalVideosCardProps {
  personalVideos: F1PersonalVideosDto;
}

function formatMinutesDuration(totalSeconds: number): string {
  if (totalSeconds <= 0) return "0 phút";
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (secs === 0) return `${mins} phút`;
  return `${mins}p ${secs}s`;
}

function formatRelativeDate(isoDate: string): string {
  try {
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return isoDate;
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    return `${day}/${month}`;
  } catch {
    return isoDate;
  }
}

const STATUS_BADGE_MAP: Record<
  string,
  { label: string; className: string; icon: React.ReactNode }
> = {
  Ready: {
    label: "Sẵn sàng",
    className: "bg-emerald-50 dark:bg-emerald-950/60 text-[#476852] dark:text-emerald-300 border-[#5B8267]/25",
    icon: <CheckCircle2 className="w-3 h-3 text-[#5B8267]" />,
  },
  Processing: {
    label: "AI xử lý",
    className: "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-300/60",
    icon: <Loader2 className="w-3 h-3 text-amber-600 animate-spin" />,
  },
  Pending: {
    label: "Chờ duyệt",
    className: "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-300/60",
    icon: <Clock className="w-3 h-3 text-sky-600" />,
  },
  Reviewing: {
    label: "Kiểm duyệt",
    className: "bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-300/60",
    icon: <Clock className="w-3 h-3 text-purple-600" />,
  },
  Draft: {
    label: "Bản nháp",
    className: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200",
    icon: <Clock className="w-3 h-3 text-slate-500" />,
  },
  Rejected: {
    label: "Từ chối",
    className: "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300/60",
    icon: <AlertCircle className="w-3 h-3 text-rose-600" />,
  },
};

export function F1PersonalVideosCard({ personalVideos }: F1PersonalVideosCardProps) {
  const {
    totalUploaded,
    readyCount,
    processingCount,
    totalDurationSeconds,
    recentVideos = [],
    customSeriesCount = 0,
  } = personalVideos;

  const isEmpty = totalUploaded === 0 && recentVideos.length === 0;

  return (
    <section className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 flex flex-col justify-between gap-4 h-full">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#5B8267]/10 dark:bg-emerald-950/60 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Video className="w-3.5 h-3.5" />
              </span>
              <h2 className="text-base font-bold text-[#2D3436] dark:text-slate-100">
                Kho Video cá nhân tự nạp
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Video tự tải lên để AI phân tích bóc tách hội thoại (Phân hệ F1)
            </p>
          </div>

          <Link
            href="/library"
            className="text-xs font-semibold text-[#5B8267] hover:text-[#476852] dark:text-emerald-400 inline-flex items-center gap-0.5 shrink-0 transition-colors"
          >
            <span>Tải lên</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 3 Mini KPI Strip */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-[#0e161e]/60 border border-slate-200/70 dark:border-slate-800">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block truncate">
              Đã tải lên
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-base font-extrabold text-[#2D3436] dark:text-white tabular-nums">
                {totalUploaded}
              </span>
              <span className="text-[11px] text-slate-400">video</span>
            </div>
            {customSeriesCount > 0 && (
              <span className="text-[10px] text-slate-400 block mt-0.5 truncate">
                {customSeriesCount} bộ series
              </span>
            )}
          </div>

          <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-[#0e161e]/60 border border-slate-200/70 dark:border-slate-800">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block truncate">
              Tổng thời lượng
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-base font-extrabold text-[#2E90D9] dark:text-sky-400 tabular-nums">
                {formatMinutesDuration(totalDurationSeconds)}
              </span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5 truncate">
              tự học cá nhân
            </span>
          </div>

          <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-[#0e161e]/60 border border-slate-200/70 dark:border-slate-800">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block truncate">
              Trạng thái AI
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-base font-extrabold text-[#5B8267] dark:text-emerald-400 tabular-nums">
                {readyCount}
              </span>
              <span className="text-[11px] text-slate-400">sẵn sàng</span>
            </div>
            {processingCount > 0 ? (
              <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 inline-flex items-center gap-1 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                {processingCount} đang bóc tách
              </span>
            ) : (
              <span className="text-[10px] text-slate-400 block mt-0.5 truncate">
                Hoàn tất 100%
              </span>
            )}
          </div>
        </div>

        {/* Recent Videos Mini List */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            <span>Video nạp gần đây</span>
            <span>Trạng thái</span>
          </div>

          {isEmpty ? (
            <div className="py-6 flex flex-col items-center justify-center text-center px-4 space-y-2 rounded-xl bg-slate-50/60 dark:bg-[#0e161e]/40 border border-dashed border-slate-200 dark:border-slate-800">
              <UploadCloud className="w-6 h-6 text-slate-300 dark:text-slate-600" />
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Chưa có video cá nhân nào được nạp vào kho học liệu.
              </p>
              <Link
                href="/library"
                className="text-[11px] font-bold text-[#5B8267] hover:underline"
              >
                Tải lên video đầu tiên
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {recentVideos.slice(0, 3).map((video) => {
                const badge = STATUS_BADGE_MAP[video.status] ?? {
                  label: video.status,
                  className: "bg-slate-100 text-slate-600 border-slate-200",
                  icon: <Clock className="w-3 h-3 text-slate-400" />,
                };

                return (
                  <div
                    key={video.id}
                    className="p-2.5 rounded-xl bg-slate-50/70 dark:bg-[#0e161e]/50 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-bold text-[#2D3436] dark:text-slate-200 truncate">
                        {video.title}
                      </p>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400">
                        <span className="font-mono">{video.duration}</span>
                        <span>·</span>
                        <span className="truncate max-w-[120px]">{video.categoryName}</span>
                        <span>·</span>
                        <span>{formatRelativeDate(video.createdAt)}</span>
                      </div>
                    </div>

                    <span
                      className={cn(
                        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold border shrink-0",
                        badge.className
                      )}
                    >
                      {badge.icon}
                      <span>{badge.label}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Footer hint */}
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
        <span>Bóc tách Furigana, Bunsetsu & Token tự động</span>
        <span className="font-medium text-[#5B8267] dark:text-emerald-400">F1 AI Workspace</span>
      </div>
    </section>
  );
}
