"use client";

import React from "react";
import Link from "next/link";
import { BookOpen, CheckCircle2, Clock, Play, Trash2 } from "lucide-react";
import {
  formatTimeSeconds,
  WatchedVideoHistoryItem,
} from "@/services/watch-history-service";
import { HistoryTimelineBar } from "@/components/history/history-timeline-bar";
import { cn } from "@/lib/utils";

interface WatchedVideoHistoryRowProps {
  item: WatchedVideoHistoryItem;
  index: number;
  onOpenUnitsModal: (video: WatchedVideoHistoryItem) => void;
  onDeleteItem?: (videoId: string, title: string, e: React.MouseEvent) => void;
}

export function WatchedVideoHistoryRow({
  item,
  index,
  onOpenUnitsModal,
  onDeleteItem,
}: WatchedVideoHistoryRowProps) {
  const isCompleted = item.watchCoveragePercent >= 90;
  const watchHref = isCompleted
    ? `/watch/${item.videoId}`
    : `/watch/${item.videoId}?t=${Math.floor(item.lastPosition || 0)}`;

  return (
    <div className="relative rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#151f28] p-4 sm:p-5 shadow-xs hover:shadow-md hover:border-[#5B8267]/50 transition-all flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-5 group cursor-pointer">
      {/* Stretched link cho phép click vào toàn bộ ô video (hỗ trợ cả Ctrl/Middle-click mở tab mới) */}
      <Link
        href={watchHref}
        aria-label={
          isCompleted
            ? `Xem lại video đã hoàn thành: ${item.title}`
            : `Học tiếp video: ${item.title}`
        }
        className="absolute inset-0 z-0 rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B8267]"
      />

      {/* ── Left: Video Thumbnail with Duration & Coverage badges ── */}
      <div className="relative z-0 pointer-events-none w-full lg:w-72 aspect-video rounded-2xl overflow-hidden bg-slate-900 shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.thumbnail}
          alt={item.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />

        {/* Episode index badge */}
        <div className="absolute top-2 left-2">
          <span className="px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-md text-white text-[10px] font-bold">
            Tập #{index + 1}
          </span>
        </div>

        {/* Duration badge */}
        <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/80 font-mono text-[10px] text-white backdrop-blur-xs font-bold">
          {item.durationFormatted}
        </div>

        {/* Coverage Pill on bottom left */}
        <div className="absolute bottom-2 left-2">
          <span
            className={cn(
              "px-2 py-0.5 rounded-md text-[10px] font-bold backdrop-blur-xs shadow-xs",
              isCompleted
                ? "bg-[#5B8267] text-white ring-1 ring-[#a3c4ad]/45"
                : item.watchCoveragePercent >= 80
                ? "bg-[#5B8267] text-white"
                : "bg-slate-900/90 text-amber-300 border border-amber-500/30"
            )}
          >
            {item.watchCoveragePercent >= 100
              ? "Đã xem 100%"
              : isCompleted
              ? `Đã hoàn thành (${item.watchCoveragePercent}%)`
              : `Đã phát ${item.watchCoveragePercent}%`}
          </span>
        </div>
      </div>

      {/* ── Middle: Metadata & Visual Timeline Heatmap ── */}
      <div className="relative z-0 pointer-events-none flex-1 min-w-0 space-y-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap text-xs text-slate-400">
            {item.seriesTitle && (
              <span className="font-semibold text-[#5B8267] dark:text-[#7ba989] truncate max-w-[200px]">
                {item.seriesTitle}
              </span>
            )}
            {item.categoryName && (
              <>
                {item.seriesTitle && <span>•</span>}
                <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {item.categoryName}
                </span>
              </>
            )}
            {(item.seriesTitle || item.categoryName) && <span>•</span>}
            <span className="font-mono text-[11px] text-slate-500">
              {item.lastWatchedAtFormatted}
            </span>
          </div>

          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug group-hover:text-[#5B8267] transition-colors">
            {item.title}
          </h3>

          {item.japaneseTitle && (
            <p className="text-xs font-japanese text-slate-500 dark:text-slate-400 truncate">
              {item.japaneseTitle}
            </p>
          )}
        </div>

        {/* ── Visual Timeline Heatmap (Continuous Playback Intervals) ── */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative z-10 pointer-events-auto p-3 rounded-2xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/70 dark:border-slate-800 space-y-2"
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-200 text-[11.5px] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Dải thời gian phát thực tế:</span>
            </span>
            <span className="font-mono text-[11px] text-slate-500">
              {formatTimeSeconds(item.effectiveWatchDuration)} / {item.durationFormatted}
            </span>
          </div>

          <HistoryTimelineBar
            videoId={item.videoId}
            duration={item.duration}
            intervals={item.watchedIntervals}
            learningUnits={item.learningUnits}
            onSelectUnit={() => onOpenUnitsModal(item)}
          />
        </div>

        {/* Numerical Chips */}
        <div className="flex items-center gap-3 flex-wrap text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
            <BookOpen className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#a3c4ad]" />
            <span>
              Từ vựng đã chạm:{" "}
              <strong className="text-[#5B8267] dark:text-[#b5dec0]">
                {item.encounteredUnitsCount} / {item.totalLearningUnitsCount}
              </strong>{" "}
              ({item.absorptionRatePercent}%)
            </span>
          </span>
        </div>
      </div>

      {/* ── Right: Action Buttons ── */}
      <div className="relative z-10 flex flex-row lg:flex-col items-center lg:items-end justify-between lg:justify-center gap-2.5 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-800 shrink-0">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenUnitsModal(item);
          }}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#5B8267]/30 hover:border-[#5B8267] bg-[#5B8267]/10 hover:bg-[#5B8267]/20 text-[#5B8267] dark:text-[#7ba989] text-xs font-bold transition-all shadow-2xs cursor-pointer w-full sm:w-auto"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>
            Xem từ vựng ({item.encounteredUnitsCount}/{item.totalLearningUnitsCount})
          </span>
        </button>

        {isCompleted ? (
          <Link
            href={watchHref}
            onClick={(e) => e.stopPropagation()}
            title="Video đã hoàn thành — bấm để xem lại từ đầu"
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl border border-emerald-300/80 dark:border-emerald-700/70 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-xs font-bold transition-all shadow-2xs cursor-pointer w-full sm:w-auto"
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Đã hoàn thành</span>
          </Link>
        ) : (
          <Link
            href={watchHref}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold transition-all shadow-xs cursor-pointer w-full sm:w-auto"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Học tiếp ({formatTimeSeconds(item.lastPosition || 0)})</span>
          </Link>
        )}

        {onDeleteItem && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDeleteItem(item.videoId, item.title, e);
            }}
            className="p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
            title="Xóa video này khỏi lịch sử xem"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
