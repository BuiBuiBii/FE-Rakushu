"use client";

import React from "react";
import Link from "next/link";
import { Play, Sparkles } from "lucide-react";
import { HeroVideoData, VideoItem } from "@/types/discovery";
import { VideoCard, VideoCardSkeleton } from "@/components/video/video-card";
import { cn } from "@/lib/utils";

interface HeroFeaturedSectionProps {
  heroVideo?: HeroVideoData;
  recommendedVideos?: VideoItem[];
  isLoading?: boolean;
  part?: "all" | "hero" | "recommended";
}

export function HeroFeaturedSectionSkeleton({
  part = "all",
}: {
  part?: "all" | "hero" | "recommended";
}) {
  return (
    <div className="w-full space-y-4 animate-pulse">
      {/* 1. Big Top Video Card Skeleton */}
      {(part === "all" || part === "hero") && (
        <div className="w-full h-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 md:p-6 shadow-sm flex flex-col justify-between gap-5">
          <div className="relative w-full aspect-[16/9.5] min-h-[320px] sm:min-h-[380px] lg:min-h-[420px] xl:min-h-[460px] rounded-2xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center">
            <div className="w-14 h-14 rounded-full bg-slate-300 dark:bg-slate-700" />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-1">
            <div className="space-y-2 flex-1">
              <div className="h-6 w-52 bg-slate-200 dark:bg-slate-800 rounded-lg" />
              <div className="h-3.5 w-full max-w-md bg-slate-100 dark:bg-slate-800/60 rounded" />
            </div>
            <div className="flex flex-col gap-2 shrink-0 sm:w-44">
              <div className="h-10 rounded-full bg-slate-200 dark:bg-slate-800" />
              <div className="h-10 rounded-full bg-slate-100 dark:bg-slate-800/60" />
            </div>
          </div>
        </div>
      )}

      {/* 2. 3 Video đề xuất Skeleton */}
      {(part === "all" || part === "recommended") && (
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between px-1">
            <div className="h-4 w-52 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-3 w-16 bg-slate-100 dark:bg-slate-800/60 rounded" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <VideoCardSkeleton />
            <VideoCardSkeleton />
            <VideoCardSkeleton />
          </div>
        </div>
      )}
    </div>
  );
}

export function HeroFeaturedSection({
  heroVideo,
  recommendedVideos = [],
  isLoading,
  part = "all",
}: HeroFeaturedSectionProps) {
  if (isLoading) {
    return <HeroFeaturedSectionSkeleton part={part} />;
  }

  const renderHeroCard = () => {
    if (!heroVideo) {
      return (
        <div className="w-full h-full min-h-[320px] bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col items-center justify-center text-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] flex items-center justify-center">
            <Sparkles className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h4 className="text-base font-bold text-slate-800 dark:text-slate-200">
              Chưa có video bài học nào
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
              Kho video hiện tại chưa có video tuyển chọn hoặc bài học nào được phát hành.
            </p>
          </div>
        </div>
      );
    }
    return (
      <div className="w-full h-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 md:p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4 sm:gap-5">
        {/* Khung video với phụ đề ở góc dưới (Video to hơn và nổi bật hơn) */}
        <Link
          href={`/watch/${heroVideo.id}`}
          className="relative block w-full aspect-[16/9.5] min-h-[320px] sm:min-h-[380px] lg:min-h-[420px] xl:min-h-[460px] rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md group cursor-pointer"
        >
          {/* Ảnh Video Thumbnail */}
          <img
            src={heroVideo.thumbnail}
            alt={heroVideo.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />

          {/* Gradient bóng đổ nhẹ */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent pointer-events-none" />

          {/* Nút Play trung tâm */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-14 h-14 rounded-full bg-white/95 text-slate-900 flex items-center justify-center shadow-xl group-hover:scale-110 group-hover:bg-white transition-all">
              <Play className="w-6 h-6 fill-slate-900 translate-x-0.5" />
            </div>
          </div>

          {/* Mốc thời gian */}
          <div className="absolute top-3 right-3">
            <span className="px-2.5 py-1 rounded-md text-[10px] sm:text-xs font-bold text-white bg-black/60 backdrop-blur-sm border border-white/10 font-mono">
              {heroVideo.currentTimestamp} / {heroVideo.duration}
            </span>
          </div>

          {/* Phụ đề tiếng Nhật hiện lên ở dưới video */}
          <div className="absolute inset-x-3 bottom-3 p-2.5 sm:p-3 rounded-xl bg-neutral-900/90 backdrop-blur-md border border-white/15 text-white shadow-xl">
            <div className="flex flex-wrap items-end justify-center gap-x-1.5 gap-y-1 font-japanese furigana-line leading-relaxed text-center">
              {heroVideo.subtitles.map((token, idx) => (
                <span key={idx} className="inline-block">
                  {token.reading ? (
                    <ruby
                      className={cn(
                        "text-xs sm:text-sm font-bold",
                        token.isHighlighted
                          ? "text-emerald-300 font-extrabold underline decoration-2 decoration-emerald-400 underline-offset-4"
                          : "text-white"
                      )}
                    >
                      {token.surface}
                      <rt className="text-[9px] text-slate-300 font-medium select-none">
                        {token.reading}
                      </rt>
                    </ruby>
                  ) : (
                    <span
                      className={cn(
                        "text-xs sm:text-sm font-bold",
                        token.isHighlighted
                          ? "text-emerald-300 font-extrabold underline decoration-2 decoration-emerald-400 underline-offset-4"
                          : "text-white"
                      )}
                    >
                      {token.surface}
                    </span>
                  )}
                </span>
              ))}
            </div>

            {heroVideo.subtitleTranslation && (
              <p className="text-[10px] sm:text-[11px] text-slate-300 font-normal text-center mt-1 truncate">
                {heroVideo.subtitleTranslation}
              </p>
            )}
          </div>
        </Link>

        {/* Thông tin cốt lõi & Các nút hành động nằm dưới video */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-1">
          <div className="space-y-1 max-w-md">
            <h2 className="text-xl sm:text-2xl font-black text-[#2d3436] dark:text-white tracking-tight">
              Hãy cùng học <span className="text-[#5B8267]">tương tác!</span>
            </h2>

            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-normal leading-relaxed">
              {heroVideo.description ||
                "Biến mỗi video thành bài học sống động. Chạm trực tiếp vào từng từ trên phụ đề để tra cứu ngữ cảnh tức thì, nghe lại câu và lưu nhanh vào Flashcard SRS."}
            </p>
          </div>

          <div className="flex flex-col gap-2 shrink-0 sm:min-w-[180px]">
            <Link
              href={`/watch/${heroVideo.id}`}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#1c3f24] hover:bg-[#255230] text-white text-xs sm:text-sm font-bold shadow-sm transition-all active:scale-95 cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current shrink-0" />
              <span>Bắt đầu xem bài học</span>
            </Link>

            <Link
              href="/upload"
              className="w-full inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-bold transition-all active:scale-95 cursor-pointer whitespace-nowrap shadow-xs"
            >
              <span>Import video</span>
            </Link>
          </div>
        </div>
      </div>
    );
  };

  const renderRecommendedSection = () => !recommendedVideos || recommendedVideos.length === 0 ? null : (
    <div className="space-y-3 pt-1">
      <div className="flex items-center justify-between px-1">
        <h3 className="text-sm font-extrabold text-[#2d3436] dark:text-white tracking-tight">
          Video đề xuất dựa trên sở thích của bạn
        </h3>
        <Link
          href="/video_library"
          className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
        >
          Xem tất cả
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {recommendedVideos.map((video) => (
          <VideoCard key={video.id} video={video} />
        ))}
      </div>
    </div>
  );

  if (part === "hero") {
    return renderHeroCard();
  }

  if (part === "recommended") {
    return renderRecommendedSection();
  }

  return (
    <div className="w-full space-y-4">
      {renderHeroCard()}
      {renderRecommendedSection()}
    </div>
  );
}
