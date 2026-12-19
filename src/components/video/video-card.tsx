"use client";

import React, { useState } from "react";
import Link from "next/link";
import { VideoItem } from "@/types/discovery";
import { TagBadge } from "@/components/ui/badge";
import { CuratorVideoDetailModal } from "@/components/video/curator-video-detail-modal";
import { cn } from "@/lib/utils";

interface VideoCardProps {
  video?: VideoItem;
  isLoading?: boolean;
}

export function VideoCardSkeleton() {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-2.5 shadow-2xs animate-pulse">
      {/* 16:9 Thumbnail skeleton */}
      <div className="relative aspect-video w-full rounded-xl bg-slate-200 dark:bg-slate-800" />

      {/* Card Info skeleton */}
      <div className="pt-2.5 px-0.5 pb-1 flex flex-col gap-2">
        <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded-md w-4/5" />
        <div className="h-3 bg-slate-100 dark:bg-slate-800/60 rounded-md w-1/2" />
        <div className="h-5 bg-slate-100 dark:bg-slate-800/60 rounded-md w-16 mt-0.5" />
      </div>
    </div>
  );
}

export function VideoCard({ video, isLoading }: VideoCardProps) {
  const [isDetailOpen, setIsDetailOpen] = useState<boolean>(false);

  if (isLoading || !video) {
    return <VideoCardSkeleton />;
  }

  // Phân loại nguồn video:
  // - Video do Curator đăng: học viên click vào sẽ mở modal xem thông tin chi tiết trước rồi mới vào coi trực tiếp
  // - Thẻ nhóm đại diện cả series: click vào để xem toàn bộ chuỗi bài học
  // - Video cá nhân do learner tải lên: click vào để xem trực tiếp
  const isCuratorVideo = Boolean(video.isCurator);
  const isCuratorSeries = Boolean(video.isCurator && (video.seriesId || video.seriesSlug));
  const isSeriesGroup = Boolean(video.isSeriesGroup);
  const targetHref = isSeriesGroup
    ? `/series/${video.seriesId || video.seriesSlug}`
    : `/watch/${video.id}`;

  const handleClick = (e: React.MouseEvent) => {
    if (isCuratorVideo && !isSeriesGroup) {
      e.preventDefault();
      setIsDetailOpen(true);
    }
  };

  return (
    <>
      <Link
        href={targetHref}
        onClick={handleClick}
        className="group flex flex-col h-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-2.5 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-200 cursor-pointer"
      >
        {/* 16:9 Thumbnail with Duration / Episode Count Overlay */}
        <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
          <img
            src={video.thumbnail}
            alt={video.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />

          {/* Fit score badge on top-left of thumbnail (only when score is calculated) */}
          {video.comprehensibilityScore != null && (
            <div className="absolute top-2 left-2 z-10">
              <span className="px-2 py-0.5 rounded-md bg-[#5B8267]/95 text-white text-[10.5px] font-extrabold tracking-tight shadow-md backdrop-blur-xs">
                Phù hợp {video.comprehensibilityScore}%
              </span>
            </div>
          )}

          {/* Vocabulary stats badge on top-right of thumbnail (only when score is calculated) */}
          {video.knownWordsCount != null && video.newWordsCount != null && (
            <div className="absolute top-2 right-2 flex items-center gap-1.5 z-10">
              {video.knownRatio != null && (
                <span className="px-2 py-0.5 rounded-md bg-[#5B8267]/95 text-white text-[10.5px] font-extrabold tracking-tight shadow-md backdrop-blur-xs ring-1 ring-[#a3c4ad]/40">
                  Quen ~{Math.round(video.knownRatio * 100)}%
                </span>
              )}
              <span className="px-2 py-0.5 rounded-md bg-sky-600/95 text-white text-[10.5px] font-extrabold tracking-tight shadow-md backdrop-blur-xs">
                {video.newWordsCount} từ có thể chưa quen
              </span>
            </div>
          )}

          {/* Badge on bottom-right (Episode count for series group or video duration) */}
          {isSeriesGroup && video.episodeCount ? (
            <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/80 backdrop-blur-sm text-white text-[11px] font-mono font-medium flex items-center gap-1">
              <span>{video.episodeCount} video</span>
            </div>
          ) : video.duration ? (
            <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/80 backdrop-blur-sm text-white text-[11px] font-mono font-medium">
              {video.duration}
            </div>
          ) : null}
        </div>

        {/* Card Info */}
        <div className="pt-2.5 px-0.5 pb-1 flex flex-col gap-1.5 flex-1 justify-between">
          <div className="space-y-1">
            <h3
              className="text-sm font-bold text-[#2d3436] dark:text-slate-100 truncate group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors"
              title={video.title}
            >
              {video.title}
            </h3>

            {/* Subtitle: Chỉ hiển thị khi là chuỗi series hoặc có tên series */}
            {isSeriesGroup ? (
              <p className="text-xs text-[#5B8267] dark:text-[#7ba989] font-medium truncate flex items-center gap-1">
                <span>Chuỗi bài học • {video.episodeCount || 1} video</span>
              </p>
            ) : video.seriesName ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate flex items-center gap-1">
                <span className="text-slate-400 dark:text-slate-500 font-normal">Series:</span>
                <span
                  className={cn(
                    "font-semibold truncate",
                    isCuratorSeries
                      ? "text-[#5B8267] dark:text-[#7ba989]"
                      : "text-slate-700 dark:text-slate-200"
                  )}
                >
                  {video.seriesName}
                </span>
              </p>
            ) : null}
          </div>

          {/* Category tag */}
          <div className="pt-1 flex items-center justify-between gap-1 mt-auto">
            <TagBadge theme={video.tagTheme}>
              {video.tag}
            </TagBadge>
          </div>
        </div>
      </Link>

      {/* Modal xem thông tin chi tiết video Curator trước khi vào coi trực tiếp */}
      {isCuratorVideo && (
        <CuratorVideoDetailModal
          video={video}
          isOpen={isDetailOpen}
          onClose={() => setIsDetailOpen(false)}
        />
      )}
    </>
  );
}

