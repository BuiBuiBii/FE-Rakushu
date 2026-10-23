"use client";

import React from "react";
import { HelpCircle } from "lucide-react";

export function KeyboardShortcutGuide() {
  return (
    <div className="rounded-xl bg-slate-100 dark:bg-[#121920] border border-slate-200 dark:border-slate-800/60 p-3 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between flex-wrap gap-2">
      <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
        <HelpCircle className="w-3.5 h-3.5 text-[#5B8267]" />
        Phím tắt trình phát:
      </span>
      <div className="flex items-center gap-3 text-[11px] font-mono flex-wrap">
        <span>
          <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border">Space</kbd>{" "}
          Phát/Dừng
        </span>
        <span>
          <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border">J</kbd>/
          <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border">L</kbd> Tua
          ±5s
        </span>
        <span>
          <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border">R</kbd> Lặp
          câu 1x
        </span>
        <span>
          <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border">↑</kbd>/
          <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border">↓</kbd> Âm
          lượng
        </span>
      </div>
    </div>
  );
}
