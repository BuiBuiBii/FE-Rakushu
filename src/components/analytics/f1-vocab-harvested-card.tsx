"use client";

import React, { useMemo } from "react";
import { BookOpen, Sparkles, TrendingUp, Layers } from "lucide-react";
import { F1VocabularyHarvestedDto } from "@/types/learner-analytics";
import { cn } from "@/lib/utils";

interface F1VocabHarvestedCardProps {
  vocabularyHarvested: F1VocabularyHarvestedDto;
}

const DEFAULT_CATEGORY_COLORS = [
  "#2E90D9", // Sky
  "#5B8267", // Matcha
  "#E8A33D", // Amber
  "#0D9488", // Teal
  "#8B5CF6", // Purple
  "#EC4899", // Pink
];

export function F1VocabHarvestedCard({
  vocabularyHarvested,
}: F1VocabHarvestedCardProps) {
  const {
    totalWordsFromVideo,
    percentageOfTotalSavedWords,
    byCategory = [],
  } = vocabularyHarvested;

  const maxWordCount = useMemo(() => {
    if (byCategory.length === 0) return 1;
    return Math.max(...byCategory.map((c) => c.wordCount), 1);
  }, [byCategory]);

  return (
    <section className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 flex flex-col justify-between gap-4 h-full">
      <div className="space-y-4">
        {/* Header */}
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-[#2E90D9]/10 dark:bg-sky-950/60 text-[#2E90D9] dark:text-sky-400 flex items-center justify-center shrink-0">
              <BookOpen className="w-3.5 h-3.5" />
            </span>
            <h2 className="text-base font-bold text-[#2D3436] dark:text-slate-100">
              Vốn từ tích lũy từ Video
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Từ vựng & ngữ pháp lưu trực tiếp từ ngữ cảnh hội thoại Video
          </p>
        </div>

        {/* Hero Indicator Box */}
        <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
              Từ vựng nhặt từ Video
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-2xl font-extrabold text-[#2D3436] dark:text-white tabular-nums">
                {totalWordsFromVideo}
              </span>
              <span className="text-xs font-semibold text-slate-400">từ vựng</span>
            </div>
          </div>

          <div className="text-right">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold bg-[#2E90D9]/10 text-[#2E90D9] dark:bg-sky-950/60 dark:text-sky-300 border border-[#2E90D9]/25 tabular-nums">
              <TrendingUp className="w-3 h-3" />
              {percentageOfTotalSavedWords.toFixed(1)}%
            </span>
            <span className="text-[10px] text-slate-400 block mt-1">
              trên tổng sổ tay SRS
            </span>
          </div>
        </div>

        {/* Horizontal Category Bars */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            <span>Top chủ đề Video tích lũy nhiều từ nhất</span>
            <span>Số từ</span>
          </div>

          {byCategory.length === 0 ? (
            <div className="py-6 flex flex-col items-center justify-center text-center px-4 rounded-xl bg-slate-50/60 dark:bg-slate-900/40 border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-400">
              Chưa có dữ liệu từ vựng theo chủ đề video.
            </div>
          ) : (
            <div className="space-y-3">
              {byCategory.map((cat, idx) => {
                const barColor =
                  cat.themeColor && cat.themeColor !== "#FF5733"
                    ? cat.themeColor
                    : DEFAULT_CATEGORY_COLORS[idx % DEFAULT_CATEGORY_COLORS.length];
                const widthPercent = Math.max(
                  8,
                  Math.round((cat.wordCount / maxWordCount) * 100)
                );
                const shareInHarvest =
                  totalWordsFromVideo > 0
                    ? Math.round((cat.wordCount / totalWordsFromVideo) * 100)
                    : 0;

                return (
                  <div key={cat.categoryName} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#2D3436] dark:text-slate-200 truncate max-w-[200px]">
                        {cat.categoryName}
                      </span>
                      <div className="flex items-center gap-1.5 tabular-nums">
                        <span className="font-bold text-[#2D3436] dark:text-slate-100">
                          {cat.wordCount} từ
                        </span>
                        <span className="text-[11px] text-slate-400">
                          ({shareInHarvest}%)
                        </span>
                      </div>
                    </div>

                    {/* Progress Track */}
                    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${widthPercent}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Footer Insight */}
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
        <span>Gắn liền ngữ cảnh câu thoại thực tế</span>
        <span className="font-medium text-[#2E90D9] dark:text-sky-400">Context Retention</span>
      </div>
    </section>
  );
}
