"use client";

import React from "react";
import { WatchInterval, HistoryLearningUnit, formatTimeSeconds } from "@/services/watch-history-service";
import { cn } from "@/lib/utils";

interface HistoryTimelineBarProps {
  duration: number; // in seconds
  intervals: WatchInterval[];
  learningUnits?: HistoryLearningUnit[];
  className?: string;
  onSelectUnit?: (unit: HistoryLearningUnit) => void;
}

export function HistoryTimelineBar({
  duration,
  intervals,
  className,
}: HistoryTimelineBarProps) {
  if (!duration || duration <= 0) return null;

  return (
    <div className={cn("relative w-full select-none", className)}>
      {/* ── 1. Visual Heatmap Track ── */}
      <div className="relative w-full h-3 sm:h-3.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden shadow-inner">
        {/* Render discrete watched intervals */}
        {intervals.map((iv, idx) => {
          const leftPercent = Math.max(0, Math.min(100, (iv.start / duration) * 100));
          const widthPercent = Math.max(0.5, Math.min(100 - leftPercent, ((iv.end - iv.start) / duration) * 100));

          return (
            <div
              key={`interval-${idx}`}
              className="absolute top-0 bottom-0 bg-[#5B8267] transition-all"
              style={{
                left: `${leftPercent}%`,
                width: `${widthPercent}%`,
              }}
              title={`Đã phát thực tế: ${formatTimeSeconds(iv.start)} → ${formatTimeSeconds(iv.end)}`}
            />
          );
        })}
      </div>
    </div>
  );
}

