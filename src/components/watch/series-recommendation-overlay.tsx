"use client";

import React from "react";
import Link from "next/link";
import {
  FolderKanban,
  Play,
  X,
  ChevronRight,
  ArrowRight,
  Sparkles,
  Clock,
  CheckCircle2,
} from "lucide-react";
import { LearnerVideoItem } from "@/types/video-api";
import { cn } from "@/lib/utils";

interface SeriesRecommendationOverlayProps {
  seriesName?: string;
  seriesId?: string;
  currentVideoId: string;
  seriesVideos: LearnerVideoItem[];
  isVisible: boolean;
  isDismissed: boolean;
  onDismiss: () => void;
  onReopen: () => void;
}

function formatDuration(dur?: string): string {
  if (!dur) return "05:00";
  const str = String(dur).trim();
  if (str.includes(":") || str.includes("m") || str.includes("s")) return str;
  const num = Number(dur);
  if (!isNaN(num) && num > 0) {
    const mins = Math.floor(num / 60);
    const secs = Math.floor(num % 60);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return "05:00";
}

function getThumbnailUrl(video: LearnerVideoItem): string {
  const thumbAsset = video.mediaAssets?.find(
    (a) =>
      a.mediaType?.toLowerCase() === "thumbnail" ||
      a.contentType?.toLowerCase().startsWith("image/")
  );
  const rawThumb = thumbAsset?.storageKey || video.series?.thumbnailKey || "";
  if (rawThumb.startsWith("http://") || rawThumb.startsWith("https://") || rawThumb.startsWith("blob:")) {
    return rawThumb;
  }
  if (rawThumb) {
    const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
    return `${baseUrl}/${rawThumb.replace(/^\/+/, "")}`;
  }
  return "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=400&auto=format&fit=crop";
}

export function SeriesRecommendationOverlay({
  seriesName,
  seriesId,
  currentVideoId,
  seriesVideos,
  isVisible,
  isDismissed,
  onDismiss,
  onReopen,
}: SeriesRecommendationOverlayProps) {
  if (!seriesVideos || seriesVideos.length <= 1) {
    return null;
  }

  // Sắp xếp các video theo thứ tự hiển thị hoặc tiêu đề
  const sortedVideos = [...seriesVideos].sort((a, b) => {
    if (typeof a.sortOrder === "number" && typeof b.sortOrder === "number") {
      return a.sortOrder - b.sortOrder;
    }
    return (a.title || "").localeCompare(b.title || "");
  });

  const currentIndex = sortedVideos.findIndex((v) => v.id === currentVideoId);
  const nextVideo =
    currentIndex >= 0 && currentIndex < sortedVideos.length - 1
      ? sortedVideos[currentIndex + 1]
      : null;

  const otherVideos = sortedVideos.filter((v) => v.id !== currentVideoId);

  // Nếu người dùng đã bấm đóng tạm thời nhưng vẫn đang ở mốc >= 90%
  if (isDismissed && isVisible) {
    return (
      <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-35 animate-in fade-in duration-200">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onReopen();
          }}
          className="px-3 py-1.5 rounded-full bg-black/80 hover:bg-black text-white text-xs font-semibold backdrop-blur-md border border-white/20 flex items-center gap-1.5 shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer"
          title="Mở lại danh sách bài học tiếp theo trong series"
        >
          <FolderKanban className="w-3.5 h-3.5 text-[#5B8267]" />
          <span>Bài học trong series ({otherVideos.length})</span>
        </button>
      </div>
    );
  }

  if (!isVisible) {
    return null;
  }

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="absolute inset-0 z-35 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in zoom-in-95 duration-300"
    >
      <div className="relative w-full max-w-xl bg-slate-900/95 dark:bg-[#121922]/95 border border-white/15 rounded-2xl shadow-2xl p-4 sm:p-5 flex flex-col gap-3.5 text-white max-h-[92%] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-[#5B8267]/20 text-[#5B8267] flex items-center justify-center shrink-0">
              <FolderKanban className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider truncate">
                Chuỗi bài học • {seriesName || "Tuyển chọn"}
              </p>
              <h3 className="text-sm sm:text-base font-extrabold text-white truncate">
                {nextVideo ? "Bài học tiếp theo dành cho bạn" : "Các bài học khác trong chuỗi"}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            className="p-1.5 rounded-xl hover:bg-white/10 text-white/70 hover:text-white transition-colors cursor-pointer shrink-0"
            title="Đóng gợi ý để tiếp tục xem"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Highlight Next Video */}
        {nextVideo && (
          <div className="rounded-xl bg-white/5 border border-white/10 hover:border-emerald-500/40 p-3 flex flex-col sm:flex-row items-center gap-3.5 transition-all">
            <div className="relative w-full sm:w-44 aspect-video rounded-lg overflow-hidden bg-slate-800 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={getThumbnailUrl(nextVideo)}
                alt={nextVideo.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-emerald-600/90 text-[10px] font-bold text-white shadow-xs">
                Tập {currentIndex + 2}
              </div>
              <div className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 font-mono text-[10px] text-white">
                {formatDuration(nextVideo.duration)}
              </div>
            </div>

            <div className="flex-1 min-w-0 space-y-2 w-full">
              <div>
                <span className="text-[10px] font-semibold text-emerald-400 block mb-0.5">
                  TIẾP THEO
                </span>
                <h4
                  className="text-xs sm:text-sm font-bold text-white line-clamp-2 leading-snug"
                  title={nextVideo.title}
                >
                  {nextVideo.title}
                </h4>
              </div>

              <Link
                href={`/watch/${nextVideo.id}`}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer w-full sm:w-auto"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Học tiếp bài này</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}

        {/* Other Lessons in Series List */}
        {otherVideos.length > 1 && (
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span className="font-semibold text-white/90">
                Tất cả bài học trong series ({sortedVideos.length} bài)
              </span>
              {seriesId && (
                <Link
                  href={`/series/${seriesId}`}
                  className="text-emerald-400 hover:underline inline-flex items-center gap-1 text-[11px] font-semibold"
                >
                  <span>Xem chi tiết chuỗi</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
              {sortedVideos.map((item, idx) => {
                const isCurrent = item.id === currentVideoId;
                return (
                  <Link
                    key={item.id}
                    href={isCurrent ? "#" : `/watch/${item.id}`}
                    onClick={(e) => {
                      if (isCurrent) e.preventDefault();
                    }}
                    className={cn(
                      "p-2 rounded-xl border flex items-center gap-2.5 transition-all text-left",
                      isCurrent
                        ? "bg-emerald-500/10 border-emerald-500/40 opacity-70 cursor-default"
                        : "bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20 cursor-pointer"
                    )}
                  >
                    <div className="relative w-16 aspect-video rounded-md overflow-hidden bg-slate-800 shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={getThumbnailUrl(item)}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1 text-[10px] text-slate-400">
                        <span>Tập {idx + 1}</span>
                        {isCurrent && (
                          <span className="text-emerald-400 font-bold">• Đang xem</span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-white truncate line-clamp-1">
                        {item.title}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer actions */}
        <div className="flex items-center justify-between border-t border-white/10 pt-2 text-xs">
          <button
            type="button"
            onClick={onDismiss}
            className="text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            Tiếp tục xem tập hiện tại
          </button>

          {seriesId && (
            <Link
              href={`/series/${seriesId}`}
              className="text-emerald-400 hover:text-emerald-300 font-semibold inline-flex items-center gap-1"
            >
              <span>Xem trang chuỗi bài học</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

