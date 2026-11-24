"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, History, Layers } from "lucide-react";
import { WatchedVideoHistoryItem } from "@/services/watch-history-service";
import { WatchedVideoHistoryRow } from "@/components/history/watched-video-history-row";
import { formatTotalWatchDuration } from "@/lib/watch-history-mapper";

interface RecentlyWatchedVideosProps {
  videos: WatchedVideoHistoryItem[];
  totalEffectiveSeconds: number;
  isLoading?: boolean;
  onOpenUnitsModal: (video: WatchedVideoHistoryItem) => void;
  onDeleteItem?: (videoId: string, title: string, e: React.MouseEvent) => void;
}

export const RecentlyWatchedVideosSkeleton: React.FC = () => {
  return (
    <section className="space-y-4 animate-pulse">
      {/* Header skeleton */}
      <div className="flex items-end justify-between">
        <div className="space-y-1.5">
          <div className="h-6 w-48 bg-slate-200 dark:bg-slate-700 rounded-lg" />
          <div className="h-3.5 w-44 bg-slate-100 dark:bg-slate-800 rounded-md" />
        </div>
        <div className="h-4 w-20 bg-slate-100 dark:bg-slate-800 rounded" />
      </div>

      {/* Horizontal row list skeleton */}
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#121924] p-4 sm:p-5 flex flex-col lg:flex-row gap-5"
          >
            <div className="w-full lg:w-72 aspect-video rounded-2xl bg-slate-200 dark:bg-slate-800 shrink-0" />
            <div className="flex-1 space-y-3 py-1">
              <div className="h-3.5 w-48 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-5 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-14 w-full rounded-2xl bg-slate-100 dark:bg-slate-800/70" />
              <div className="h-3.5 w-40 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
            <div className="w-full lg:w-44 flex flex-row lg:flex-col justify-center gap-2.5 shrink-0">
              <div className="h-10 flex-1 lg:flex-none rounded-xl bg-slate-200 dark:bg-slate-800" />
              <div className="h-10 flex-1 lg:flex-none rounded-xl bg-slate-200 dark:bg-slate-800" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export const RecentlyWatchedVideos: React.FC<RecentlyWatchedVideosProps> = ({
  videos,
  totalEffectiveSeconds,
  isLoading = false,
  onOpenUnitsModal,
  onDeleteItem,
}) => {
  if (isLoading) {
    return <RecentlyWatchedVideosSkeleton />;
  }

  const visibleVideos = videos.slice(0, 4);

  return (
    <section className="space-y-4">
      {/* 1. Header with real total watch time & link to /history */}
      <div className="flex items-end justify-between gap-3">
        <div className="space-y-0.5">
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
            Video đã xem gần đây
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            Tổng thời gian xem thực tế:{" "}
            <span className="font-bold text-slate-700 dark:text-slate-200">
              {formatTotalWatchDuration(totalEffectiveSeconds)}
            </span>
          </p>
        </div>

        <Link
          href="/history"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B8267] dark:text-emerald-400 hover:underline transition-colors shrink-0"
        >
          <span>Xem tất cả</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* 2. Real Horizontal Watch History List */}
      {visibleVideos.length === 0 ? (
        <div className="p-10 rounded-3xl bg-white dark:bg-[#121924] border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-3">
          <History className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              Chưa có video nào được xem gần đây
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Hãy mở một video bài học trong Kho Video để bắt đầu theo dõi tiến độ xem thực tế và từ vựng đã chạm.
            </p>
          </div>
          <div className="pt-1">
            <Link
              href="/video_library"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#5B8267] text-white text-xs font-bold hover:bg-[#4a6b54] transition-colors shadow-xs"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Khám phá Kho Video</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleVideos.map((item, idx) => (
            <WatchedVideoHistoryRow
              key={item.videoId}
              item={item}
              index={idx}
              onOpenUnitsModal={onOpenUnitsModal}
              onDeleteItem={onDeleteItem}
            />
          ))}
        </div>
      )}
    </section>
  );
};
