"use client";

import React from "react";
import Link from "next/link";
import { ChevronRight, Flame, Maximize2, Settings } from "lucide-react";

interface FlashcardTopbarProps {
  deckTitle?: string;
  totalCards?: number;
  completedCards?: number;
  streakDays?: number;
}

export const FlashcardTopbar: React.FC<FlashcardTopbarProps> = ({
  deckTitle = "Jujutsu Kaisen S01E02",
  streakDays = 14,
}) => {
  return (
    <header className="w-full bg-white dark:bg-slate-900 border-b border-slate-200/90 dark:border-slate-800 px-6 py-3 flex items-center justify-between gap-4 sticky top-0 z-30 shadow-2xs">
      {/* Left: Brand + Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <Link
          href="/video_library"
          className="flex items-center gap-2 group shrink-0"
        >
          <div className="w-8 h-8 rounded-lg bg-[#5B8267] text-white font-bold flex items-center justify-center text-base shadow-xs group-hover:bg-[#4d6f57] transition-colors">
            楽
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-slate-900 dark:text-white text-base tracking-tight">
              Rakushu
            </span>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase bg-[#5B8267]/10 text-[#5B8267] dark:bg-emerald-500/20 dark:text-emerald-400 border border-[#5B8267]/20">
              PRO
            </span>
          </div>
        </Link>

        <span className="text-slate-300 dark:text-slate-700 mx-1">|</span>

        {/* Breadcrumbs */}
        <div className="flex items-center gap-2 text-xs">
          <Link
            href="/srs"
            className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
          >
            Ôn tập SRS
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-bold">
            {deckTitle}
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium text-[11px] border border-slate-200 dark:border-slate-700">
            Immersion Mode
          </span>
        </div>
      </div>

      {/* Right: Streak & User controls */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <Link
          href="/srs"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors"
          title="Chọn lại danh sách từ vựng ôn tập"
        >
          <span>← Đổi danh sách từ</span>
        </Link>
        {/* Streak Pill */}
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-700 dark:text-amber-400 text-xs font-bold">
          <Flame className="w-4 h-4 fill-amber-500 text-amber-500" />
          <span>{streakDays} ngày</span>
        </div>

        {/* Settings */}
        <button
          type="button"
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
          title="Cài đặt"
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* Fullscreen */}
        <button
          type="button"
          onClick={() => {
            if (!document.fullscreenElement) {
              document.documentElement.requestFullscreen().catch(() => {});
            } else {
              document.exitFullscreen().catch(() => {});
            }
          }}
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
          title="Toàn màn hình"
        >
          <Maximize2 className="w-4 h-4" />
        </button>

        {/* User avatar JP */}
        <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center border border-slate-300 dark:border-slate-700">
          JP
        </div>
      </div>
    </header>
  );
};
