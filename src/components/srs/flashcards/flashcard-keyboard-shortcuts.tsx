"use client";

import React from "react";

export const FlashcardKeyboardShortcuts: React.FC = () => {
  return (
    <footer className="w-full bg-white dark:bg-slate-900 border-t border-slate-200/90 dark:border-slate-800 px-6 py-2.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 select-none sticky bottom-0 z-20">
      {/* Left: Keyboard shortcuts */}
      <div className="flex items-center gap-6 overflow-x-auto scrollbar-none">
        <div className="flex items-center gap-1.5 shrink-0">
          <kbd className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-200 shadow-2xs">
            Phím cách
          </kbd>
          <span className="text-slate-600 dark:text-slate-400">Phát / Dừng lại</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <kbd className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-200 shadow-2xs">
            R
          </kbd>
          <span className="text-slate-600 dark:text-slate-400">Lặp câu</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <kbd className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-200 shadow-2xs">
            ← / →
          </kbd>
          <span className="text-slate-600 dark:text-slate-400">Chuyển thẻ từ vựng</span>
        </div>
      </div>

      {/* Right: Sync Status */}
      <div className="flex items-center gap-2 shrink-0">
        <span className="w-2 h-2 rounded-full bg-[#5B8267] animate-pulse" />
        <span className="text-xs text-slate-600 dark:text-slate-400">
          Rakushu Sync:{" "}
          <span className="text-[#5B8267] dark:text-emerald-400 font-medium">
            Đồng bộ thời gian thực
          </span>
        </span>
      </div>
    </footer>
  );
};
