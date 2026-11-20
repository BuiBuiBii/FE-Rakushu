"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  BookOpen,
  X,
  ArrowRight,
} from "lucide-react";
import {
  KnowledgeUnitType,
} from "@/types/learner-analytics";
import {
  LEARNER_REAL_SAVED_WORDS,
} from "@/data/learner-knowledge-words";

interface KnowledgeItemsShowcaseCardProps {
  selectedLevel: string | "ALL";
  selectedType: KnowledgeUnitType | "ALL";
  selectedMastery?: "ALL" | "MASTERED" | "LEARNING";
  onSelectLevel: (level: string | "ALL") => void;
  onSelectType: (type: KnowledgeUnitType | "ALL") => void;
  onSelectMastery?: (mastery: "ALL" | "MASTERED" | "LEARNING") => void;
  onResetFilters: () => void;
}

const TYPE_NAMES: Record<KnowledgeUnitType, string> = {
  Word: "Từ vựng",
  Collocation: "Cụm từ",
  Grammar: "Ngữ pháp",
  Terminology: "Thuật ngữ",
  ProperNoun: "Danh từ riêng",
};

export function KnowledgeItemsShowcaseCard({
  selectedLevel,
  selectedType,
  onSelectLevel,
  onSelectType,
  onResetFilters,
}: KnowledgeItemsShowcaseCardProps) {
  // Lọc và sắp xếp theo top từ thành thạo cao nhất (intervalDays giảm dần)
  const top5Items = useMemo(() => {
    const list = LEARNER_REAL_SAVED_WORDS.filter((item) => {
      // 1. Lọc theo cấp độ
      if (selectedLevel !== "ALL" && item.levelCode !== selectedLevel) {
        return false;
      }
      // 2. Lọc theo loại kiến thức
      if (selectedType !== "ALL" && item.knowledgeType !== selectedType) {
        return false;
      }
      return true;
    });

    // Sắp xếp ưu tiên độ thành thạo cao nhất
    const sorted = [...list].sort((a, b) => {
      if (b.intervalDays !== a.intervalDays) {
        return b.intervalDays - a.intervalDays;
      }
      return b.repetitions - a.repetitions;
    });

    // Lấy đúng top 5 thẻ thành thạo
    return sorted.slice(0, 5);
  }, [selectedLevel, selectedType]);

  const hasFilter = selectedLevel !== "ALL" || selectedType !== "ALL";

  return (
    <section className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between gap-3.5 h-full">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div>
          <h2 className="text-base font-bold text-[#2D3436] dark:text-slate-100 flex items-center gap-2">
            Top 5 thẻ thành thạo
            {hasFilter && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-[#5B8267]/15 text-[#476852] dark:text-emerald-400">
                {selectedLevel !== "ALL" ? selectedLevel : ""}
                {selectedLevel !== "ALL" && selectedType !== "ALL" ? " · " : ""}
                {selectedType !== "ALL" ? TYPE_NAMES[selectedType] : ""}
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Xếp theo khoảng cách ghi nhớ cao nhất
          </p>
        </div>

        {hasFilter && (
          <button
            type="button"
            onClick={onResetFilters}
            className="text-[11px] font-bold text-[#5B8267] dark:text-emerald-400 hover:underline flex items-center gap-1 shrink-0"
            title="Đặt lại bộ lọc"
          >
            <X className="w-3 h-3" />
            <span>Tất cả</span>
          </button>
        )}
      </div>

      {/* Top 5 Cards Container - cố định chiều cao 62px mỗi thẻ để dù còn 4, 3 hay 2 thẻ cũng không bị phình to */}
      <div className="flex-1 flex flex-col gap-2 min-h-0 justify-start">
        {top5Items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-2 rounded-xl bg-slate-50/50 dark:bg-slate-900/30 border border-dashed border-slate-200 dark:border-slate-800">
            <BookOpen className="w-8 h-8 text-slate-300 dark:text-slate-600" />
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Chưa có đơn vị kiến thức nào ở danh mục này
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="text-[11px] font-bold text-[#5B8267] dark:text-emerald-400 hover:underline"
            >
              Xem tất cả cấp độ
            </button>
          </div>
        ) : (
          top5Items.map((item, idx) => (
            <div
              key={item.id}
              className="h-[62px] shrink-0 px-3 py-2 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 hover:border-[#5B8267]/40 dark:hover:border-[#5B8267]/50 transition-colors flex items-center justify-between gap-3 group"
            >
              {/* Rank & Word info */}
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10.5px] font-extrabold shrink-0 ${
                    idx === 0
                      ? "bg-amber-500/20 text-amber-700 dark:text-amber-300"
                      : idx === 1
                      ? "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                      : idx === 2
                      ? "bg-amber-700/15 text-amber-800 dark:text-amber-400"
                      : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                  }`}
                >
                  {idx + 1}
                </span>

                <div className="min-w-0">
                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span className="text-sm font-bold text-[#2D3436] dark:text-white group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 transition-colors leading-tight">
                      {item.expression}
                    </span>
                    {item.reading && item.reading !== item.expression && (
                      <span className="text-xs font-medium text-slate-400 font-sans leading-tight">
                        「{item.reading}」
                      </span>
                    )}
                  </div>
                  <p className="text-[11.5px] text-slate-600 dark:text-slate-300 line-clamp-1 mt-0.5">
                    {item.meaning}
                  </p>
                </div>
              </div>

              {/* Badges & SRS Retention */}
              <div className="flex flex-col items-end gap-1 shrink-0 tabular-nums">
                <div className="flex items-center gap-1">
                  <span className="px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    {item.levelCode}
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[9.5px] font-medium bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400">
                    {TYPE_NAMES[item.knowledgeType] || item.knowledgeType}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#5B8267] dark:text-emerald-400">
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                  <span>Thành thạo · {item.intervalDays}d</span>
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Nút đi vào detail xem thống kê tổng của phân độ phủ kiến thức */}
      <Link
        href={selectedLevel !== "ALL" ? `/statistics/coverage?level=${selectedLevel}` : "/statistics/coverage"}
        className="w-full py-2.5 px-4 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800/80 dark:hover:bg-slate-700 text-[#2D3436] dark:text-slate-100 border border-slate-200/80 dark:border-slate-700/80 transition-all flex items-center justify-center gap-2 group shadow-xs shrink-0 mt-auto"
      >
        <span>Xem thống kê chi tiết độ phủ kiến thức</span>
        <ArrowRight className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform" />
      </Link>
    </section>
  );
}
