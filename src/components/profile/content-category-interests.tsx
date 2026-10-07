"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Edit3, Sparkles, TrendingUp, Tv, Clock, Check, ChevronRight } from "lucide-react";
import { GenreWatchStat } from "@/types/profile";
import { MOCK_GENRE_WATCH_STATS } from "@/services/profile-data";

interface ContentCategoryInterestsProps {
  stats?: GenreWatchStat[];
  onOpenEditModal?: () => void;
}

export const ContentCategoryInterests: React.FC<ContentCategoryInterestsProps> = ({
  stats = MOCK_GENRE_WATCH_STATS,
  onOpenEditModal,
}) => {
  const [selectedRank, setSelectedRank] = useState<number>(0);

  // Take the top 3 categories representing #1, #2, #3 as shown in the layout sketch
  const topCategories = stats.slice(0, 3);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-300 dark:border-slate-800 p-6 md:p-7 shadow-sm transition-all hover:shadow-md">
      {/* 1. Header Row: "content category" + [edit] matching the sketch */}
      <div className="flex items-center justify-between gap-4 mb-5 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center font-bold shadow-sm">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base md:text-lg font-black tracking-tight text-slate-900 dark:text-white uppercase">
                Sở thích nội dung
              </h3>
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                Sở thích đã chọn
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Các thể loại nội dung học tập theo sở thích cá nhân của bạn
            </p>
          </div>
        </div>

        {/* Edit Button matching sketch "[edit]" */}
        {onOpenEditModal ? (
          <button
            type="button"
            onClick={onOpenEditModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-amber-950/40 hover:border-[#E8A33D] text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-[#E8A33D] transition-all shadow-xs group"
          >
            <Edit3 className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#E8A33D] transition-colors" />
            <span>Chỉnh sửa</span>
          </button>
        ) : (
          <Link
            href="/profile/interests"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-amber-950/40 hover:border-[#E8A33D] text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-[#E8A33D] transition-all shadow-xs group"
          >
            <Edit3 className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#E8A33D] transition-colors" />
            <span>Chỉnh sửa</span>
          </Link>
        )}
      </div>

      {/* 2. Top 3 Categories: #1, #2, #3 matching sketch layout */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
        {topCategories.map((cat, index) => {
          const isSelected = selectedRank === index;

          const accentBorder =
            cat.accentColor === "matcha"
              ? "border-[#5B8267] hover:border-[#5B8267]"
              : cat.accentColor === "sky"
              ? "border-[#2E90D9] hover:border-[#2E90D9]"
              : "border-[#E8A33D] hover:border-[#E8A33D]";

          const barColor =
            cat.accentColor === "matcha"
              ? "bg-[#5B8267]"
              : cat.accentColor === "sky"
              ? "bg-[#2E90D9]"
              : "bg-[#E8A33D]";

          return (
            <div
              key={cat.id}
              onClick={() => setSelectedRank(index)}
              className="flex flex-col cursor-pointer group"
            >
              {/* Slot Tag: #1, #2, #3 matching sketch layout without priority labels */}
              <div className="flex items-center justify-between mb-1.5 px-1">
                <span className="text-xs font-black px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  #{index + 1}
                </span>
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  {cat.percentage}%
                </span>
              </div>

              {/* Box Content matching sketch container */}
              <div
                className={`flex-1 rounded-2xl p-4.5 border-2 transition-all duration-200 relative bg-slate-50/70 dark:bg-slate-800/50 flex flex-col justify-between ${
                  isSelected
                    ? `${accentBorder} bg-white dark:bg-slate-800 ring-2 ring-slate-400/20 shadow-md`
                    : "border-slate-200 dark:border-slate-700 hover:border-slate-300 hover:bg-white dark:hover:bg-slate-800"
                }`}
              >
                <div>
                  {/* Category Title + Japanese Name */}
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <h4 className="text-sm font-black text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                        {cat.name}
                      </h4>
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {cat.japaneseName}
                      </p>
                    </div>
                  </div>

                  {/* Topic Chips */}
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {cat.topics.map((t) => (
                      <span
                        key={t}
                        className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200/90 dark:border-slate-700/80 shadow-2xs"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Metrics Row: Hours & Videos */}
                <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
                  <div className="flex items-center gap-1 font-semibold">
                    <Clock className="w-3 h-3 text-slate-400" />
                    <span>{cat.timeFormatted}</span>
                  </div>
                  <div className="flex items-center gap-1 font-semibold">
                    <Tv className="w-3 h-3 text-slate-400" />
                    <span>{cat.videoCount} video</span>
                  </div>
                </div>
              </div>

              {/* Progress bar directly beneath the box matching the sketch */}
              <div className="mt-2 w-full h-2 rounded-full bg-slate-200/80 dark:bg-slate-700/70 overflow-hidden shadow-inner">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                  style={{ width: `${cat.percentage}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
