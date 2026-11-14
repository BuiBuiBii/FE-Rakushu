"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { Bookmark, Zap, ArrowRight } from "lucide-react";
import { SavedVocabularyItem } from "@/types/discovery";

interface SrsReviewCardProps {
  items?: SavedVocabularyItem[];
  isLoading?: boolean;
}

export function SrsReviewCard({ items = [], isLoading }: SrsReviewCardProps) {
  // Consolidate items into 1 row and duplicate for smooth continuous marquee
  const rowItems = useMemo(() => {
    if (!items || items.length === 0) return [];

    let list = [...items];
    while (list.length < 8) list = [...list, ...list];

    return [...list, ...list];
  }, [items]);

  return (
    <div className="w-full h-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 md:p-6 shadow-sm flex flex-col justify-between gap-4 transition-all overflow-hidden">
      {/* 1. Header: Ôn tập từ vựng SRS bên trái + Nút Review Now màu vàng ở góc trên bên phải */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 shrink-0">
          <Bookmark className="w-4 h-4 text-[#E8A33D] fill-[#E8A33D]" />
          <h3 className="text-base font-extrabold text-[#2d3436] dark:text-white tracking-tight">
            Ôn tập từ vựng SRS
          </h3>
        </div>

        <Link
          href="/srs"
          className="py-1.5 px-3 sm:px-3.5 rounded-xl bg-gradient-to-r from-[#E8A33D] to-amber-500 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 shadow-sm shadow-[#E8A33D]/25 transition-all group shrink-0"
        >
          <Zap className="w-3.5 h-3.5 fill-slate-950 stroke-1" />
          <span>Review Now</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>

      {/* 2. 1 Hàng thẻ từ vựng lướt mượt mà không bị cụt chữ (Right to Left) hoặc Skeleton */}
      <div className="relative w-full overflow-hidden my-auto py-1 [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)]">
        {isLoading ? (
          <div className="flex items-center gap-2.5 overflow-hidden animate-pulse">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={`sk-r1-${i}`}
                className="h-11 sm:h-12 w-20 sm:w-24 shrink-0 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/50 dark:border-slate-700/50"
              />
            ))}
          </div>
        ) : (
          rowItems.length > 0 && (
            <div className="flex items-center gap-2.5 animate-marquee hover:[animation-play-state:paused] cursor-grab active:cursor-grabbing">
              {rowItems.map((item, idx) => (
                <div
                  key={`r1-${item.id}-${idx}`}
                  className="h-11 sm:h-12 px-3.5 sm:px-4 min-w-[70px] shrink-0 rounded-xl bg-slate-50/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 hover:border-amber-400 hover:bg-amber-50/60 dark:hover:bg-amber-950/30 shadow-2xs hover:shadow-md transition-all flex items-center justify-center text-center group cursor-pointer"
                  title={`${item.word} 【${item.reading}】`}
                >
                  <p className="text-xs sm:text-sm font-black text-[#2d3436] dark:text-slate-100 font-japanese tracking-normal whitespace-nowrap group-hover:text-[#db8b21] transition-colors">
                    {item.word}
                  </p>
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}
