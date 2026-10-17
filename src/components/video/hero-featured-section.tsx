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
}

export function HeroFeaturedSectionSkeleton() {
  return (
    <div className="w-full space-y-4 animate-pulse">
      {/* 1. Big Top Video Card Skeleton */}
      <div className="w-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 md:p-6 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-6 items-center">
          {/* Cột trái */}
          <div className="lg:col-span-5 flex flex-col justify-center space-y-6 my-auto">
            <div className="space-y-3">
              <div className="h-8 sm:h-10 bg-slate-200 dark:bg-slate-800 rounded-xl w-3/4" />
              <div className="h-8 sm:h-10 bg-slate-200 dark:bg-slate-800 rounded-xl w-1/2" />
              <div className="h-3.5 bg-slate-100 dark:bg-slate-800/60 rounded-md w-full mt-2" />
              <div className="h-3.5 bg-slate-100 dark:bg-slate-800/60 rounded-md w-4/5" />
            </div>

            <div className="space-y-4 pt-1">
              <div className="h-11 w-44 rounded-full bg-slate-200 dark:bg-slate-800" />
              <div className="flex items-center gap-3 pt-2">
                <div className="h-3 w-24 bg-slate-100 dark:bg-slate-800/60 rounded" />
                <div className="h-3 w-20 bg-slate-100 dark:bg-slate-800/60 rounded" />
                <div className="h-3 w-20 bg-slate-100 dark:bg-slate-800/60 rounded" />
              </div>
            </div>
          </div>

          {/* Cột phải: Video aspect-ratio Skeleton */}
          <div className="lg:col-span-7">
            <div className="relative w-full aspect-video rounded-2xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center">
              <div className="w-12 h-12 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>
          </div>
        </div>
      </div>

      {/* 2. 3 Video đề xuất Skeleton */}
      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between px-1">
          <div className="h-4 w-52 bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-3 w-32 bg-slate-100 dark:bg-slate-800/60 rounded" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <VideoCardSkeleton />
          <VideoCardSkeleton />
          <VideoCardSkeleton />
        </div>
      </div>
    </div>
  );
}

export function HeroFeaturedSection({
  heroVideo,
  recommendedVideos = [],
  isLoading,
}: HeroFeaturedSectionProps) {
  if (isLoading || !heroVideo) {
    return <HeroFeaturedSectionSkeleton />;
  }

  return (
    <div className="w-full space-y-4">
      {/* 1. Big Top Video Card (Layout theo ảnh tham khảo: Giới thiệu cốt lõi bên trái, Video & Phụ đề tiếng Nhật bên phải) */}
      <div className="w-full bg-white border border-slate-200/90 rounded-3xl p-5 md:p-6 shadow-sm hover:shadow-md transition-all">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-6 items-center">
          {/* Cột trái: Tính năng cốt lõi của dự án ("Hãy cùng học và xem") */}
          <div className="lg:col-span-5 flex flex-col justify-center space-y-6 my-auto">
            <div className="space-y-3">
              <h2 className="text-2xl sm:text-3xl xl:text-4xl font-extrabold text-[#2d3436] tracking-tight leading-[1.18]">
                Hãy cùng học <br className="hidden sm:inline" />
                và xem video <br className="hidden sm:inline" />
                <span className="text-[#5B8267]">tương tác!</span>
              </h2>

              <p className="text-xs sm:text-sm text-slate-500 font-normal leading-relaxed">
                Biến mỗi video thành bài học sống động. Chạm trực tiếp vào từng từ trên phụ đề để tra cứu ngữ cảnh tức thì, nghe lại câu và lưu nhanh vào Flashcard SRS.
              </p>
            </div>

            {/* CTA & Micro-features */}
            <div className="space-y-4 pt-1">
              <div>
                <Link
                  href={`/watch/${heroVideo.id}`}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1c3f24] hover:bg-[#255230] text-white text-xs sm:text-sm font-bold shadow-md shadow-[#1c3f24]/20 transition-all active:scale-95 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Bắt đầu xem bài học</span>
                </Link>
              </div>

              {/* 3 tính năng cốt lõi */}
              <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-500 font-medium pt-2 border-t border-slate-100">
                <span className="inline-flex items-center gap-1">
                  <span className="text-emerald-600 font-bold">✓</span> Tra từ trên phụ đề
                </span>
                <span className="text-slate-300">•</span>
                <span className="inline-flex items-center gap-1">
                  <span className="text-emerald-600 font-bold">✓</span> Replay ↺ 1 lần
                </span>
                <span className="text-slate-300">•</span>
                <span className="inline-flex items-center gap-1">
                  <span className="text-emerald-600 font-bold">✓</span> Ôn tập SM-2
                </span>
              </div>
            </div>
          </div>

          {/* Cột phải: Hình ảnh người dùng coi video và hiện các chữ Nhật Bản ở dưới */}
          <div className="lg:col-span-7">
            <Link
              href={`/watch/${heroVideo.id}`}
              className="relative block w-full aspect-video rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 shadow-md group cursor-pointer"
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
                <div className="w-12 h-12 rounded-full bg-white/95 text-slate-900 flex items-center justify-center shadow-xl group-hover:scale-110 group-hover:bg-white transition-all">
                  <Play className="w-6 h-6 fill-slate-900 translate-x-0.5" />
                </div>
              </div>

              {/* Mốc thời gian */}
              <div className="absolute top-3 right-3">
                <span className="px-2.5 py-1 rounded-md text-[10px] font-bold text-white bg-black/60 backdrop-blur-sm border border-white/10">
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
          </div>
        </div>
      </div>

      {/* 2. 3 Card video đề xuất dựa trên sở thích của người dùng (Sử dụng chuẩn VideoCard thư viện) */}
      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <h3 className="text-sm font-extrabold text-[#2d3436] tracking-tight">
              Video đề xuất dựa trên sở thích của bạn
            </h3>
          </div>
          <span className="text-xs font-semibold text-slate-400">
            Cá nhân hóa theo mục tiêu học
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {recommendedVideos.map((video) => (
            <VideoCard key={video.id} video={video} />
          ))}
        </div>
      </div>
    </div>
  );
}
