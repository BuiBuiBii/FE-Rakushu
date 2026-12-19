"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  formatKnownRatioLabel,
  formatNewWordsLabel,
  getDifficultyMeta,
} from "@/lib/recommendation-labels";
import {
  FolderKanban,
  Play,
  X,
  ChevronRight,
  ArrowRight,
} from "lucide-react";
import { LearnerVideoItem } from "@/types/video-api";
import { KrashenVideoRecommendationDto } from "@/types/video-tracking";
import { cn } from "@/lib/utils";
import { getYouTubeThumbnailUrl } from "@/lib/youtube";

const FALLBACK_THUMBNAIL =
  "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=400&auto=format&fit=crop";

interface BelowSubtitleRecommendationsProps {
  seriesName?: string;
  seriesId?: string;
  categoryName?: string;
  currentVideoId: string;
  seriesVideos: LearnerVideoItem[];
  categoryVideos: LearnerVideoItem[];
  recommendedItems?: KrashenVideoRecommendationDto[];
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
  const rawThumb = video.thumbnail || thumbAsset?.storageKey || video.series?.thumbnailKey || "";
  if (rawThumb.startsWith("http://") || rawThumb.startsWith("https://") || rawThumb.startsWith("blob:")) {
    return rawThumb;
  }
  if (rawThumb) {
    const youtubeThumb = video.sourceUrl ? getYouTubeThumbnailUrl(video.sourceUrl) : "";
    if (youtubeThumb) return youtubeThumb;
    const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
    return `${baseUrl}/${rawThumb.replace(/^\/+/, "")}`;
  }
  return FALLBACK_THUMBNAIL;
}

export function BelowSubtitleRecommendations({
  seriesName,
  seriesId,
  categoryName,
  currentVideoId,
  seriesVideos,
  categoryVideos,
  recommendedItems = [],
  isVisible,
  isDismissed,
  onDismiss,
  onReopen,
}: BelowSubtitleRecommendationsProps) {
  const hasSeries = Boolean(seriesId && seriesVideos && seriesVideos.length > 1);
  const displayedKrashen = (recommendedItems || []).slice(0, 4);
  // Giới hạn tối đa 4 video đề xuất
  const displayedRecommended = (categoryVideos || []).slice(0, 4);
  const hasKrashen = displayedKrashen.length > 0;
  const hasCategory = hasKrashen || displayedRecommended.length > 0;

  const [activeTab, setActiveTab] = useState<"series" | "category">(
    hasSeries ? "series" : "category"
  );
  const userPickedTabRef = useRef(false);

  useEffect(() => {
    if (hasSeries && !userPickedTabRef.current) {
      setActiveTab("series");
    }
  }, [hasSeries]);

  if (!isVisible || (!hasSeries && !hasCategory)) {
    return null;
  }

  // Sắp xếp các video trong chuỗi bài học
  const sortedSeriesVideos = [...seriesVideos].sort((a, b) => {
    if (typeof a.sortOrder === "number" && typeof b.sortOrder === "number") {
      return a.sortOrder - b.sortOrder;
    }
    return (a.title || "").localeCompare(b.title || "");
  });

  const currentIndex = sortedSeriesVideos.findIndex((v) => v.id === currentVideoId);
  const nextVideo =
    currentIndex >= 0 && currentIndex < sortedSeriesVideos.length - 1
      ? sortedSeriesVideos[currentIndex + 1]
      : null;

  // Cửa sổ trượt lấy tối đa 3 tập bắt đầu từ tập hiện tại (Ví dụ: Tập 1 -> Tập 1, 2, 3; Tập 2 -> Tập 2, 3, 4)
  const windowStart = currentIndex >= 0 ? currentIndex : 0;
  const displayedSeriesVideos = sortedSeriesVideos.slice(windowStart, windowStart + 3);

  // Nếu người dùng đã bấm thu gọn/đóng
  if (isDismissed) {
    return (
      <div className="w-full mt-2 animate-in fade-in duration-300">
        <button
          type="button"
          onClick={onReopen}
          className="w-full py-2.5 px-4 rounded-2xl bg-white dark:bg-[#121a24] border border-[#5B8267]/30 hover:border-[#5B8267] text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-between shadow-xs hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#5B8267] animate-pulse" />
            <span className="font-bold text-[#5B8267] dark:text-[#7ba989]">
              Gợi ý bài học tiếp theo
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              Nhấn để xem các bài học đề xuất
            </span>
          </div>
          <span className="text-[11px] font-bold text-[#5B8267] group-hover:translate-x-0.5 transition-transform flex items-center gap-1">
            <span>Mở đề xuất</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="w-full mt-3 pb-3 animate-in fade-in slide-in-from-bottom-3 duration-500">
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#121a24] p-4 sm:p-5 shadow-sm space-y-4">
        {/* Header với Tabs chuyển đổi & Nút thu gọn (Đã bỏ badge đã xem 90%) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="space-y-0.5">
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              Khám phá các nội dung học tiếp theo
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Gợi ý bài học phù hợp với tiến độ và sở thích của bạn
            </p>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            {/* Tabs switcher nếu có cả Series và Video đề xuất */}
            {hasSeries && hasCategory && (
              <div className="flex items-center bg-slate-100 dark:bg-slate-800/80 p-0.5 rounded-xl text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    userPickedTabRef.current = true;
                    setActiveTab("series");
                  }}
                  className={cn(
                    "px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer",
                    activeTab === "series"
                      ? "bg-white dark:bg-[#1a2533] text-[#5B8267] dark:text-[#7ba989] shadow-xs font-bold"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  )}
                >
                  <FolderKanban className="w-3.5 h-3.5" />
                  <span>Trong chuỗi</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    userPickedTabRef.current = true;
                    setActiveTab("category");
                  }}
                  className={cn(
                    "px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer",
                    activeTab === "category"
                      ? "bg-white dark:bg-[#1a2533] text-[#5B8267] dark:text-[#7ba989] shadow-xs font-bold"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  )}
                >
                  <span>Video đề xuất</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onDismiss}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Thu gọn đề xuất"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ── TAB 1: Video trong cùng chuỗi bài học (Series) ── */}
        {activeTab === "series" && hasSeries && (
          <div className="space-y-3.5">
            {/* Highlight tập kế tiếp */}
            {nextVideo && (
              <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row items-center gap-4 hover:border-[#5B8267]/50 transition-colors">
                <div className="relative w-full sm:w-64 aspect-video rounded-xl overflow-hidden bg-slate-800 shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getThumbnailUrl(nextVideo)}
                    alt={nextVideo.title}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = FALLBACK_THUMBNAIL;
                    }}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#5B8267] text-[10px] font-bold text-white shadow-xs">
                    Tập {currentIndex + 2}
                  </div>
                  <div className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 font-mono text-[10px] text-white">
                    {formatDuration(nextVideo.duration)}
                  </div>
                </div>

                <div className="flex-1 min-w-0 space-y-2 w-full">
                  <div>
                    <span className="text-[10.5px] font-bold text-[#5B8267] dark:text-[#7ba989] uppercase tracking-wider block">
                      TẬP TIẾP THEO TRONG CHUỖI
                    </span>
                    <h4
                      className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug"
                      title={nextVideo.title}
                    >
                      {nextVideo.title}
                    </h4>
                  </div>

                  <Link
                    href={`/watch/${nextVideo.id}`}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold transition-all shadow-xs active:scale-95 cursor-pointer w-full sm:w-auto"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Học tiếp bài này</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}

            {/* Danh sách tối đa 3 tập trong chuỗi theo cửa sổ trượt */}
            {displayedSeriesVideos.length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Các bài học trong chuỗi ({displayedSeriesVideos.length}/{sortedSeriesVideos.length} bài)
                  </span>
                  {seriesId && (
                    <Link
                      href={`/series/${seriesId}`}
                      className="text-[#5B8267] dark:text-[#7ba989] font-bold hover:underline inline-flex items-center gap-1 text-[11px]"
                    >
                      <span>Xem toàn bộ chuỗi</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {displayedSeriesVideos.map((item) => {
                    const isCurrent = item.id === currentVideoId;
                    const episodeNumber =
                      sortedSeriesVideos.findIndex((v) => v.id === item.id) + 1;
                    return (
                      <Link
                        key={item.id}
                        href={isCurrent ? "#" : `/watch/${item.id}`}
                        onClick={(e) => {
                          if (isCurrent) e.preventDefault();
                        }}
                        className={cn(
                          "p-2.5 rounded-xl border flex flex-col gap-2 transition-all text-left",
                          isCurrent
                            ? "bg-[#5B8267]/10 border-[#5B8267]/40 ring-1 ring-[#5B8267]/30 opacity-90 cursor-default"
                            : "bg-slate-50 dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800 hover:border-[#5B8267]/40 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 cursor-pointer"
                        )}
                      >
                        <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-slate-800 shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={getThumbnailUrl(item)}
                            alt={item.title}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = FALLBACK_THUMBNAIL;
                            }}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 font-mono text-[10px] text-white">
                            {formatDuration(item.duration)}
                          </div>
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1 text-[10.5px] text-slate-400">
                            <span className="font-semibold text-slate-600 dark:text-slate-300">
                              Tập {episodeNumber}
                            </span>
                            {isCurrent && (
                              <span className="text-[#5B8267] dark:text-[#7ba989] font-bold">
                                • Đang xem
                              </span>
                            )}
                          </div>
                          <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 line-clamp-2 leading-snug">
                            {item.title}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── TAB 2: Video đề xuất theo năng lực hiện tại (Case 3 API) / Fallback đa thể loại ── */}
        {(activeTab === "category" || !hasSeries) && hasCategory && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {hasKrashen
                  ? "Gợi ý video theo năng lực hiện tại của bạn"
                  : "Gợi ý bài học hấp dẫn dành cho bạn"}
              </span>
              <span className="text-[11px] text-slate-400">
                {hasKrashen ? displayedKrashen.length : displayedRecommended.length} video đề xuất
              </span>
            </div>

            {hasKrashen ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {displayedKrashen.map((rec) => {
                  const matchedFallback =
                    seriesVideos.find((v) => v.id === rec.videoId) ||
                    categoryVideos.find((v) => v.id === rec.videoId);
                  const thumb =
                    rec.thumbnailUrl ||
                    (matchedFallback ? getThumbnailUrl(matchedFallback) : null) ||
                    "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=400&auto=format&fit=crop";
                  return (
                    <Link
                      key={rec.videoId}
                      href={`/watch/${rec.videoId}`}
                      title={rec.recommendationReason}
                      className="group rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3 hover:border-[#5B8267]/50 hover:shadow-sm transition-all flex flex-col justify-between"
                    >
                      <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-slate-800 mb-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={thumb}
                          alt={rec.title}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = FALLBACK_THUMBNAIL;
                          }}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        {rec.comprehensibilityScore != null && (
                          <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#5B8267]/95 text-white text-[11px] font-bold backdrop-blur-xs shadow-xs">
                            Phù hợp {rec.comprehensibilityScore}%
                          </div>
                        )}
                        <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/80 font-mono text-[11px] text-white">
                          {rec.durationFormatted}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <h5
                          className="text-sm font-bold text-slate-800 dark:text-slate-200 line-clamp-2 group-hover:text-[#5B8267] transition-colors leading-snug"
                          title={rec.title}
                        >
                          {rec.title}
                        </h5>
                        {rec.knownRatio != null &&
                          rec.knownVocabularyCount != null &&
                          rec.totalVocabularyCount != null && (
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {formatKnownRatioLabel(rec.knownRatio)} ({rec.knownVocabularyCount}/{rec.totalVocabularyCount} từ)
                            </div>
                          )}
                        <div className="pt-0.5 flex items-center gap-1.5 flex-wrap">
                          <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7ba989] truncate max-w-full">
                            {rec.categoryName || "Tuyển chọn"}
                          </span>
                          {rec.difficultyLabel && (
                            <span
                              className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                                getDifficultyMeta(rec.difficultyLabel).pillClass
                              }`}
                            >
                              {getDifficultyMeta(rec.difficultyLabel).label}
                            </span>
                          )}
                          {rec.newVocabularyCount != null && (
                            <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-medium bg-sky-500/10 text-sky-700 dark:text-sky-300">
                              {formatNewWordsLabel(rec.newVocabularyCount)}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {displayedRecommended.map((item) => (
                  <Link
                    key={item.id}
                    href={`/watch/${item.id}`}
                    className="group rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3 hover:border-[#5B8267]/50 hover:shadow-sm transition-all flex flex-col justify-between"
                  >
                    <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-slate-800 mb-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={getThumbnailUrl(item)}
                        alt={item.title}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = FALLBACK_THUMBNAIL;
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/80 font-mono text-[11px] text-white">
                        {formatDuration(item.duration)}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <h5
                        className="text-sm font-bold text-slate-800 dark:text-slate-200 line-clamp-2 group-hover:text-[#5B8267] transition-colors leading-snug"
                        title={item.title}
                      >
                        {item.title}
                      </h5>
                      <div className="pt-0.5">
                        <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7ba989] truncate max-w-full">
                          {item.contentCategory?.name || "Tuyển chọn"}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

