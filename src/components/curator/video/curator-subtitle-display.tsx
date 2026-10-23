"use client";

import React from "react";
import { SubtitleCue, CharacterSpeaker } from "./types";
import { cn } from "@/lib/utils";
import { Bookmark } from "lucide-react";

interface CuratorSubtitleDisplayProps {
  currentCue: SubtitleCue | null;
  speaker?: CharacterSpeaker;
  className?: string;
}

export function CuratorSubtitleDisplay({
  currentCue,
  speaker,
  className,
}: CuratorSubtitleDisplayProps) {
  if (!currentCue) {
    return (
      <div className={cn("w-full flex flex-col items-center select-none py-2", className)}>
        <div className="w-full rounded-2xl px-6 py-4 text-center shadow-[0_8px_30px_rgba(0,0,0,0.3)] bg-slate-900/85 dark:bg-[#121920]/90 backdrop-blur-xl border border-slate-700/60 max-w-3xl">
          <p className="text-slate-400 text-sm font-medium italic">
            [Khoảng lặng âm thanh / Không có phụ đề ở mốc này]
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("w-full flex flex-col items-center gap-1.5 select-none py-1", className)}>
      {/* Active Subtitle Furigana Pill (Learner style: Dark glassmorphic, large furigana font) */}
      <div
        className={cn(
          "w-full rounded-2xl px-6 py-3.5 sm:py-4 text-center shadow-[0_8px_30px_rgba(0,0,0,0.3)] transition-all duration-300",
          "bg-slate-900/90 dark:bg-[#121920]/95 backdrop-blur-xl border border-slate-700/60 max-w-3xl relative"
        )}
      >
        {/* Speaker indicator & Learning unit badge */}
        {(speaker || currentCue.isLearningUnit) && (
          <div className="flex items-center justify-between gap-2 mb-1.5 px-1 text-[11px]">
            {speaker ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-300">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: speaker.badgeColor || "#5B8267" }}
                />
                <span>{speaker.name}</span>
                {speaker.japaneseName && (
                  <span className="text-slate-400 font-japanese text-[10px]">
                    ({speaker.japaneseName})
                  </span>
                )}
              </span>
            ) : (
              <span />
            )}

            {currentCue.isLearningUnit && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                <Bookmark className="w-3 h-3 fill-emerald-400 text-emerald-400" />
                <span>Đơn vị học tập</span>
              </span>
            )}
          </div>
        )}

        {/* Japanese Furigana text line */}
        <div
          className="font-japanese text-xl sm:text-2xl font-bold tracking-normal inline-block text-center leading-[2.6] text-white/95 [&_ruby]:font-japanese [&_rt]:text-[11px] sm:[&_rt]:text-[12px] [&_rt]:font-semibold [&_rt]:text-emerald-300 [&_rt]:leading-none [&_rt]:pb-0.5 [&_rt]:select-none"
          dangerouslySetInnerHTML={{
            __html: currentCue.furiganaHtml || currentCue.japaneseText || "",
          }}
        />
      </div>

      {/* Vietnamese Translation Text (Learner style) */}
      <p className="text-sm sm:text-base font-medium transition-colors duration-300 text-center max-w-2xl px-4 mt-0.5 text-slate-700 dark:text-slate-200 leading-snug">
        {currentCue.vietnameseMeaning}
      </p>
    </div>
  );
}
