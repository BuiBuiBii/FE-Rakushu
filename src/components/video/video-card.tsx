"use client";

import React from "react";
import Link from "next/link";
import { VideoItem } from "@/types/discovery";
import { TagBadge } from "@/components/ui/badge";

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
  if (isLoading || !video) {
    return <VideoCardSkeleton />;
  }

  return (
    <Link
      href={`/watch/${video.id}`}
      className="group block bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-2.5 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-200"
    >
      {/* 16:9 Thumbnail with Duration Overlay (from videos.duration) */}
      <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800">
        <img
          src={video.thumbnail}
          alt={video.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />

        {/* Duration badge on bottom-right (videos.duration) */}
        {video.duration && (
          <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/80 backdrop-blur-sm text-white text-[11px] font-mono font-medium">
            {video.duration}
          </div>
        )}
      </div>

      {/* Card Info */}
      <div className="pt-2.5 px-0.5 pb-1 flex flex-col gap-1.5">
        <h3
          className="text-sm font-bold text-[#2d3436] dark:text-slate-100 truncate group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors"
          title={video.title}
        >
          {video.title}
        </h3>

        {/* Series affiliation (videos.series_id -> series.name) */}
        {video.seriesName ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate flex items-center gap-1">
            <span className="text-slate-400 dark:text-slate-500 font-normal">Series:</span>
            <span className="font-semibold text-slate-700 dark:text-slate-200">{video.seriesName}</span>
          </p>
        ) : (
          <p className="text-xs text-slate-400 dark:text-slate-500 font-medium">Video bài học</p>
        )}

        {/* Category tag (content_categories.name) */}
        <div className="pt-0.5">
          <TagBadge theme={video.tagTheme}>
            {video.tag}
          </TagBadge>
        </div>
      </div>
    </Link>
  );
}

