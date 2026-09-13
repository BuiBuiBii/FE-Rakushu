"use client";

import React from "react";
import Link from "next/link";
import { Bookmark, Zap, ArrowRight } from "lucide-react";
import { SavedVocabularyItem } from "@/types/discovery";

interface SrsReviewCardProps {
  items: SavedVocabularyItem[];
  reviewCount?: number;
}

export function SrsReviewCard({
  items,
  reviewCount = 3,
}: SrsReviewCardProps) {
  return (
    <div className="w-full bg-white border border-slate-200/90 rounded-3xl p-5 md:p-6 shadow-sm flex flex-col justify-between transition-all">
      <div className="space-y-3.5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-[#E8A33D] fill-[#E8A33D]" />
            <h3 className="text-base font-extrabold text-[#2d3436] tracking-tight">
              Các items đã lưu gần đây
            </h3>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            {reviewCount} từ cần ôn
          </span>
        </div>

        {/* 3 Saved Items List */}
        <div className="space-y-2.5">
          {items.map((item) => (
            <div
              key={item.id}
              className="p-3 rounded-2xl bg-slate-50/80 border border-slate-100 hover:border-slate-200 hover:bg-slate-50 transition-all"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-sm font-extrabold text-[#2d3436]">
                    {item.word}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">
                    【{item.reading}】
                  </span>
                </div>
                <span className="text-[10px] font-semibold text-slate-400 bg-white px-2 py-0.5 rounded-md border border-slate-200 shrink-0">
                  {item.timestamp}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-normal mt-1 leading-snug">
                {item.meaning}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Action Button & SM-2 Note */}
      <div className="pt-4 space-y-2">
        <Link
          href="/srs/quiz"
          className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-[#E8A33D] to-amber-500 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-xs md:text-sm flex items-center justify-center gap-2 shadow-md shadow-[#E8A33D]/25 transition-all group"
        >
          <Zap className="w-4 h-4 fill-slate-950 stroke-1" />
          <span>Review Now (Ôn tập SRS Quiz ngay)</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </Link>

        <p className="text-[11px] text-slate-400 text-center font-medium flex items-center justify-center gap-1">
          <span className="text-amber-500">⚡</span>
          <span>Tính điểm Spaced Repetition (SM-2) tự động</span>
        </p>
      </div>
    </div>
  );
}

