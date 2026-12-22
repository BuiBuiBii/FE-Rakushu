"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  WatchInterval,
  HistoryLearningUnit,
  formatTimeSeconds,
} from "@/services/watch-history-service";
import { cn } from "@/lib/utils";

interface HistoryTimelineBarProps {
  videoId?: string;
  duration: number; // in seconds
  intervals: WatchInterval[];
  learningUnits?: HistoryLearningUnit[];
  className?: string;
  onSelectUnit?: (unit: HistoryLearningUnit) => void;
}

interface TimelineSegment {
  start: number;
  end: number;
  watched: boolean;
  leftPercent: number;
  widthPercent: number;
}

function buildTimelineSegments(
  duration: number,
  intervals: WatchInterval[]
): TimelineSegment[] {
  if (!duration || duration <= 0) return [];

  const normalized = intervals
    .map((iv) => ({
      start: Math.max(0, Math.min(duration, iv.start)),
      end: Math.max(0, Math.min(duration, iv.end)),
    }))
    .filter((iv) => iv.end > iv.start)
    .sort((a, b) => a.start - b.start);

  const merged: WatchInterval[] = [];
  for (const iv of normalized) {
    const prev = merged[merged.length - 1];
    if (prev && iv.start <= prev.end + 0.15) {
      prev.end = Math.max(prev.end, iv.end);
    } else {
      merged.push({ ...iv });
    }
  }

  const segments: TimelineSegment[] = [];
  let cursor = 0;

  for (const iv of merged) {
    if (iv.start - cursor >= 0.5) {
      segments.push({
        start: cursor,
        end: iv.start,
        watched: false,
        leftPercent: (cursor / duration) * 100,
        widthPercent: ((iv.start - cursor) / duration) * 100,
      });
    }
    segments.push({
      start: iv.start,
      end: iv.end,
      watched: true,
      leftPercent: (iv.start / duration) * 100,
      widthPercent: Math.max(0.5, ((iv.end - iv.start) / duration) * 100),
    });
    cursor = iv.end;
  }

  if (duration - cursor >= 0.5) {
    segments.push({
      start: cursor,
      end: duration,
      watched: false,
      leftPercent: (cursor / duration) * 100,
      widthPercent: ((duration - cursor) / duration) * 100,
    });
  }

  return segments;
}

function formatSegmentDuration(seconds: number): string {
  const rounded = Math.max(1, Math.round(seconds));
  if (rounded < 60) return `${rounded}s`;
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return secs > 0 ? `${mins}p${secs}s` : `${mins}p`;
}

export function HistoryTimelineBar({
  videoId,
  duration,
  intervals,
  className,
}: HistoryTimelineBarProps) {
  const router = useRouter();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const segments = useMemo(
    () => buildTimelineSegments(duration, intervals),
    [duration, intervals]
  );

  if (!duration || duration <= 0) return null;

  const hoveredSeg =
    hoveredIndex !== null && segments[hoveredIndex]
      ? segments[hoveredIndex]
      : null;

  const tooltipLeftPercent = hoveredSeg
    ? Math.max(
        10,
        Math.min(90, hoveredSeg.leftPercent + hoveredSeg.widthPercent / 2)
      )
    : 50;

  return (
    <div
      className={cn("relative w-full select-none", className)}
      onMouseLeave={() => setHoveredIndex(null)}
    >
      {/* Floating instant tooltip for hovered sub-segment */}
      {hoveredSeg && (
        <div
          style={{ left: `${tooltipLeftPercent}%` }}
          className="pointer-events-none absolute -top-9 z-30 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-white shadow-md border border-slate-700/80 flex items-center gap-1.5 animate-in fade-in zoom-in-95 duration-100"
        >
          <span
            className={cn(
              "w-2 h-2 rounded-full shrink-0",
              hoveredSeg.watched ? "bg-emerald-400" : "bg-slate-400"
            )}
          />
          <span className="text-slate-300">
            {hoveredSeg.watched ? "Đã xem" : "Chưa xem"}:
          </span>
          <span className="font-mono font-bold text-white">
            {formatTimeSeconds(hoveredSeg.start)} – {formatTimeSeconds(hoveredSeg.end)}
          </span>
          <span className="text-[10px] text-slate-400 font-mono">
            ({formatSegmentDuration(hoveredSeg.end - hoveredSeg.start)})
          </span>
        </div>
      )}

      {/* Visual Heatmap Track with interactive watched & unwatched segments */}
      <div className="relative w-full h-3 sm:h-3.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden shadow-inner">
        {segments.map((seg, idx) => {
          const isHovered = hoveredIndex === idx;
          return (
            <button
              key={`seg-${idx}-${seg.start}`}
              type="button"
              onMouseEnter={() => setHoveredIndex(idx)}
              onFocus={() => setHoveredIndex(idx)}
              onBlur={() => setHoveredIndex(null)}
              onClick={(e) => {
                if (!videoId) return;
                e.stopPropagation();
                router.push(`/watch/${videoId}?t=${Math.floor(seg.start)}`);
              }}
              style={{
                left: `${seg.leftPercent}%`,
                width: `${seg.widthPercent}%`,
              }}
              aria-label={`${seg.watched ? "Đã xem" : "Chưa xem"} từ ${formatTimeSeconds(seg.start)} đến ${formatTimeSeconds(seg.end)}`}
              className={cn(
                "absolute top-0 bottom-0 transition-all focus-visible:outline-none",
                videoId ? "cursor-pointer" : "cursor-default",
                seg.watched
                  ? isHovered
                    ? "bg-[#476952] brightness-110 z-10"
                    : "bg-[#5B8267]"
                  : isHovered
                  ? "bg-slate-300/90 dark:bg-slate-700/90 z-10"
                  : "bg-transparent"
              )}
            />
          );
        })}
      </div>
    </div>
  );
}
