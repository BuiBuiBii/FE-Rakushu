"use client";

import React from "react";
import Link from "next/link";
import {
  Clock,
  Play,
  CheckCircle2,
  ArrowRight,
  Tv,
  Check,
} from "lucide-react";
import { RecentlyWatchedVideo } from "@/types/profile";

interface RecentlyWatchedVideosProps {
  videos: RecentlyWatchedVideo[];
  totalImmersionHours: number;
  isLoading?: boolean;
}

export const RecentlyWatchedVideosSkeleton: React.FC = () => {
  return (
    <section className="space-y-4 animate-pulse">
      {/* 1. Header skeleton */}
      <div className="flex items-end justify-between">
        <div className="space-y-1">
          <div className="h-6 w-48 bg-slate-200 dark:bg-slate-700 rounded-lg" />
          <div className="h-3.5 w-36 bg-slate-100 dark:bg-slate-800 rounded-md" />
        </div>
        <div className="h-4 w-16 bg-slate-100 dark:bg-slate-800 rounded" />
      </div>

      {/* 2. Video Grid skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-3 shadow-xs space-y-2.5"
          >
            <div className="w-full aspect-video rounded-xl bg-slate-200 dark:bg-slate-700" />
            <div className="h-4 w-3/4 bg-slate-200 dark:bg-slate-700 rounded" />
            <div className="h-3 w-1/2 bg-slate-100 dark:bg-slate-800 rounded" />
          </div>
        ))}
      </div>
    </section>
  );
};

export const RecentlyWatchedVideos: React.FC<RecentlyWatchedVideosProps> = ({
  videos,
  totalImmersionHours,
  isLoading = false,
}) => {
  if (isLoading) {
    return <RecentlyWatchedVideosSkeleton />;
  }
  return (
    <section className="space-y-4">
      {/* 1. Header with stats and link */}
      <div className="flex items-end justify-between">
        <div className="space-y-0.5">
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
            Video đã xem gần đây
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            Tổng thời gian immersion:{" "}
            <span className="font-bold text-slate-700 dark:text-slate-200">
              {totalImmersionHours} giờ
            </span>
          </p>
        </div>

        <Link
          href="/video_library"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B8267] dark:text-emerald-400 hover:underline transition-colors"
        >
          <span>Xem tất cả</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* 2. Video Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {videos.map((video) => {
          return (
            <Link
              key={video.id}
              href={video.videoHref || "/watch/demo"}
              className="group bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-3 shadow-xs hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                {/* Thumbnail Frame */}
                <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-slate-950 mb-2.5 border border-slate-200/60 dark:border-slate-800">
                  <img
                    src={video.thumbnail}
                    alt={video.title}
                    className="w-full h-full object-cover group-hover:scale-104 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors" />

                  {/* Play overlay on hover */}
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="w-10 h-10 rounded-full bg-[#5B8267] text-white flex items-center justify-center shadow-lg">
                      <Play className="w-4 h-4 fill-white ml-0.5" />
                    </div>
                  </div>

                  {/* Duration badge */}
                  <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-black/75 text-white backdrop-blur-xs">
                    {video.duration}
                  </span>
                </div>

                {/* Tags row */}
                <div className="flex items-center gap-1.5 mb-1.5">
                  {video.tags.map((tag, idx) => {
                    const tagStyle =
                      tag.variant === "vlog" || tag.variant === "news"
                        ? "bg-[#2E90D9]/10 text-[#1d70ab] dark:text-[#2E90D9] border-[#2E90D9]/30"
                        : tag.variant === "culture"
                        ? "bg-[#E8A33D]/10 text-[#9A5C05] dark:text-[#E8A33D] border-[#E8A33D]/30"
                        : "bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 border-[#5B8267]/30";

                    return (
                      <span
                        key={idx}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${tagStyle}`}
                      >
                        {tag.label}
                      </span>
                    );
                  })}
                </div>

                {/* Video Title */}
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 transition-colors">
                  {video.title}
                </h3>
              </div>

              {/* Progress or Completion state */}
              <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                {video.isCompleted ? (
                  <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                    <span>Hoàn thành</span>
                    <span className="w-4 h-4 rounded-full bg-[#5B8267] text-white flex items-center justify-center">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  </div>
                ) : video.progressPercent && video.progressPercent > 0 ? (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                      <span>Đã xem {video.progressPercent}%</span>
                    </div>
                    <div className="w-full h-1 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-[#5B8267] rounded-full transition-all"
                        style={{ width: `${video.progressPercent}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
                    <span>Chưa xem</span>
                    <div className="w-12 h-1 rounded-full bg-slate-100 dark:bg-slate-800" />
                  </div>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
};
