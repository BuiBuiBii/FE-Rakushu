"use client";

import React from "react";

interface FlashcardProgressProps {
  currentIndex: number;
  totalCards: number;
  reviewedCount: number;
}

export function FlashcardProgress({
  currentIndex,
  totalCards,
  reviewedCount,
}: FlashcardProgressProps) {
  const percentage = Math.min(
    100,
    Math.round(((currentIndex + 1) / Math.max(1, totalCards)) * 100)
  );

  return (
    <div className="w-full bg-white rounded-2xl border border-slate-200/80 px-5 sm:px-8 py-3.5 shadow-sm flex items-center justify-between gap-4">
      {/* Left: Progress text */}
      <div className="text-xs sm:text-sm font-medium text-slate-600 whitespace-nowrap">
        Tiến trình ôn tập:{" "}
        <span className="font-bold text-sky-600">
          {currentIndex + 1} / {totalCards} thẻ
        </span>
      </div>

      {/* Center: Progress Bar */}
      <div className="w-32 sm:w-64 h-2 bg-slate-100 rounded-full overflow-hidden hidden sm:block">
        <div
          className="h-full bg-sky-500 rounded-full transition-all duration-300"
          style={{ width: `${percentage}%` }}
        />
      </div>

      {/* Right: Reviewed count */}
      <div className="text-xs sm:text-sm font-medium text-slate-500 whitespace-nowrap">
        Đã ôn: <span className="font-bold text-slate-700">{reviewedCount}</span>{" "}
        lần
      </div>
    </div>
  );
}

