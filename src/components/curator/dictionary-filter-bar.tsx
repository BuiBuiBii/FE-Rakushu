"use client";

import React from "react";
import { Search, X, SlidersHorizontal, ArrowUpDown, LayoutGrid, Table2 } from "lucide-react";
import { DictionaryFilterState, JapanesePartOfSpeech } from "@/types/curator";
import { cn } from "@/lib/utils";

interface DictionaryFilterBarProps {
  filterState: DictionaryFilterState;
  onFilterChange: (newState: Partial<DictionaryFilterState>) => void;
  tagCounts: Record<string, number>;
  viewMode: "card" | "table";
  onViewModeChange: (mode: "card" | "table") => void;
  totalResults: number;
}

const POS_FILTER_OPTIONS: { value: "all" | JapanesePartOfSpeech; label: string }[] = [
  { value: "all", label: "Mọi từ loại" },
  { value: "i_adjective", label: "Tính từ đuôi い" },
  { value: "na_adjective", label: "Tính từ đuôi な" },
  { value: "noun", label: "Danh từ" },
  { value: "godan_verb", label: "Động từ ngũ đoạn (Nhóm 1)" },
  { value: "ichidan_verb", label: "Động từ nhất đoạn (Nhóm 2)" },
  { value: "suru_verb", label: "Động từ nhóm 3" },
  { value: "adverb", label: "Phó từ" },
  { value: "interjection", label: "Thán từ" },
  { value: "slang_phrase", label: "Cụm lóng" },
];

export function DictionaryFilterBar({
  filterState,
  onFilterChange,
  tagCounts,
  viewMode,
  onViewModeChange,
  totalResults,
}: DictionaryFilterBarProps) {
  // Available tags extracted dynamically
  const availableTags = ["all", ...Object.keys(tagCounts).filter((t) => t !== "all")];

  return (
    <div className="flex flex-col gap-3.5 bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-4 transition-colors">
      {/* Top row: Search input + POS dropdown + Sort dropdown + View switcher */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {/* Search Bar */}
        <div className="relative flex-1 min-w-[260px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500 pointer-events-none" />
          <input
            type="text"
            value={filterState.searchQuery}
            onChange={(e) => onFilterChange({ searchQuery: e.target.value })}
            placeholder="Tra cứu theo Kanji, Hiragana, Romaji hoặc nghĩa tiếng Việt..."
            className="w-full h-11 pl-10 pr-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267] transition-all"
          />
          {filterState.searchQuery && (
            <button
              onClick={() => onFilterChange({ searchQuery: "" })}
              aria-label="Xóa nội dung tìm kiếm"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Dropdowns & View Switcher */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* POS Filter */}
          <div className="relative flex items-center">
            <SlidersHorizontal className="absolute left-3 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            <select
              value={filterState.partOfSpeech}
              onChange={(e) =>
                onFilterChange({
                  partOfSpeech: e.target.value as "all" | JapanesePartOfSpeech,
                })
              }
              aria-label="Lọc theo từ loại"
              className="h-11 pl-8 pr-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267] appearance-none cursor-pointer transition-colors"
            >
              {POS_FILTER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <div className="absolute right-3 pointer-events-none text-slate-400 text-[10px]">
              ▼
            </div>
          </div>

          {/* Sort By Dropdown */}
          <div className="relative flex items-center">
            <ArrowUpDown className="absolute left-3 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            <select
              value={filterState.sortBy}
              onChange={(e) =>
                onFilterChange({
                  sortBy: e.target.value as DictionaryFilterState["sortBy"],
                })
              }
              aria-label="Sắp xếp danh sách tri thức"
              className="h-11 pl-8 pr-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267] appearance-none cursor-pointer transition-colors"
            >
              <option value="lookups_desc">Lượt tra cứu nhiều nhất</option>
              <option value="date_desc">Mới nạp vào từ điển</option>
              <option value="alpha_asc">Thứ tự A - Z</option>
            </select>
            <div className="absolute right-3 pointer-events-none text-slate-400 text-[10px]">
              ▼
            </div>
          </div>

          {/* View Mode Toggle: Thẻ ⊞ vs Bảng ☰ */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200/60 dark:border-slate-700/60">
            <button
              onClick={() => onViewModeChange("card")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 min-h-[34px]",
                viewMode === "card"
                  ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-[#a3c4ad] shadow-sm font-bold"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              )}
              title="Chế độ Thẻ (Trực quan & Hiện đại)"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Dạng Thẻ</span>
            </button>

            <button
              onClick={() => onViewModeChange("table")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 min-h-[34px]",
                viewMode === "table"
                  ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-[#a3c4ad] shadow-sm font-bold"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              )}
              title="Chế độ Bảng (Danh sách chi tiết)"
            >
              <Table2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Dạng Bảng</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom row: Topic Tag Filter Pill Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 border-t border-slate-100 dark:border-slate-800/80">
        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1 shrink-0 hidden sm:inline">
          Chủ đề:
        </span>
        {availableTags.map((tag) => {
          const isActive = filterState.selectedTag === tag;
          const label = tag === "all" ? "Tất cả chủ đề" : tag;
          const count = tagCounts[tag] || 0;

          return (
            <button
              key={tag}
              onClick={() => onFilterChange({ selectedTag: tag })}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-150 min-h-[36px]",
                isActive
                  ? "bg-[#5B8267] text-white shadow-sm shadow-[#5B8267]/20"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              <span>{label}</span>
              <span
                className={cn(
                  "px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none",
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
