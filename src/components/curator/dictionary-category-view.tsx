"use client";

import React, { useMemo } from "react";
import {
  BookOpen,
  Search,
  Sparkles,
  ArrowRight,
  Layers,
  Table2,
  RefreshCw,
  Plus,
  Tag,
  Hash,
} from "lucide-react";
import type { CustomDictionaryEntry } from "@/types/curator";
import { INITIAL_CATEGORIES_DATA, type CategoryWithPolicies } from "@/services/curator-categories-data";

interface DictionaryCategoryViewProps {
  entries: CustomDictionaryEntry[];
  onSelectCategory: (categoryCode: string) => void;
  onViewAllWords: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onAddWord: () => void;
  onReindex: () => void;
  isReindexing?: boolean;
}

// Helper to determine category code for entries
export const getEntryCategoryCode = (entry: CustomDictionaryEntry): string => {
  if (entry.categoryCode) return entry.categoryCode;
  const t = (entry.tags || []).map((x) => x.toLowerCase());
  if (t.some((x) => x.includes("anime") || x.includes("otaku") || x.includes("idol"))) return "anime";
  if (t.some((x) => x.includes("gaming") || x.includes("net-slang") || x.includes("game"))) return "gaming";
  if (t.some((x) => x.includes("tin tức") || x.includes("xã hội") || x.includes("internet") || x.includes("news") || x.includes("kinh tế"))) return "news";
  if (t.some((x) => x.includes("business") || x.includes("thương mại") || x.includes("công sở") || x.includes("kính ngữ"))) return "business";
  if (t.some((x) => x.includes("culture") || x.includes("truyền thống") || x.includes("văn hóa") || x.includes("mỹ học") || x.includes("lãng mạn"))) return "culture";
  return "vlog";
};

export function DictionaryCategoryView({
  entries,
  onSelectCategory,
  onViewAllWords,
  searchQuery,
  onSearchChange,
  onAddWord,
  onReindex,
  isReindexing = false,
}: DictionaryCategoryViewProps) {
  // Aggregate stats & preview words per category
  const categoryStats = useMemo(() => {
    return INITIAL_CATEGORIES_DATA.map((cat) => {
      const catEntries = entries.filter(
        (e) => getEntryCategoryCode(e) === cat.code
      );

      const totalLookups = catEntries.reduce((acc, curr) => acc + (curr.lookupCount || 0), 0);
      const activeCount = catEntries.filter((e) => e.status === "active").length;

      // Extract up to 4 words with priority to highest lookups
      const previewWords = [...catEntries]
        .sort((a, b) => (b.lookupCount || 0) - (a.lookupCount || 0))
        .slice(0, 4);

      return {
        category: cat,
        entries: catEntries,
        totalCount: catEntries.length,
        activeCount,
        totalLookups,
        previewWords,
      };
    });
  }, [entries]);

  // Filter categories by search query (matches category name or contained words)
  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return categoryStats;
    const q = searchQuery.toLowerCase().trim();
    return categoryStats.filter((item) => {
      const matchNameVi = item.category.nameVi.toLowerCase().includes(q);
      const matchNameJa = item.category.nameJa.toLowerCase().includes(q);
      const matchCode = item.category.code.toLowerCase().includes(q);
      const matchWord = item.entries.some(
        (e) =>
          e.token.toLowerCase().includes(q) ||
          e.reading.toLowerCase().includes(q) ||
          e.vietnameseMeaning.toLowerCase().includes(q) ||
          e.tags.some((t) => t.toLowerCase().includes(q))
      );
      return matchNameVi || matchNameJa || matchCode || matchWord;
    });
  }, [categoryStats, searchQuery]);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* ── Top Bar: Search, Mode Switcher & Quick Actions ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm theo thể loại hoặc từ vựng đã thêm (Anime, 推し, チルい)..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs focus:outline-none focus:border-[#5B8267] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 transition-colors"
          />
        </div>

        {/* View Switcher Tabs & Actions */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <div className="flex items-center gap-1.5 shrink-0 bg-slate-100 dark:bg-[#0e161e] p-1 rounded-xl border border-slate-200/70 dark:border-slate-800/70">
            <button
              type="button"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#5B8267] text-white shadow-xs cursor-default"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Xếp theo thể loại ({categoryStats.length})</span>
            </button>

            <button
              type="button"
              onClick={onViewAllWords}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
              title="Xem danh sách toàn bộ từ vựng đã thêm"
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>Xem tất cả ({entries.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onReindex}
              disabled={isReindexing}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131c24] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors disabled:opacity-60 cursor-pointer min-h-[36px]"
              title="Tái tạo chỉ mục FTS5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isReindexing ? "animate-spin text-[#5B8267]" : ""}`} />
              <span className="hidden md:inline">{isReindexing ? "Re-index..." : "Re-index FTS5"}</span>
            </button>

            <button
              type="button"
              onClick={onAddWord}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer min-h-[36px]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm từ mới</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Grid Thẻ Thể Loại (Category Cards) ── */}
      {filteredCategories.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151f28] space-y-3">
          <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            Không tìm thấy thể loại hoặc từ vựng phù hợp với từ khóa &ldquo;{searchQuery}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => onSearchChange("")}
            className="text-xs text-[#5B8267] hover:underline font-semibold cursor-pointer"
          >
            Xóa tìm kiếm để xem tất cả thể loại
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCategories.map(({ category, entries: catEntries, totalCount, totalLookups, previewWords }) => (
            <div
              key={category.id}
              onClick={() => onSelectCategory(category.code)}
              className="group rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] p-5 shadow-xs hover:shadow-md hover:border-[#5B8267]/60 transition-all cursor-pointer flex flex-col justify-between space-y-4"
            >
              {/* Category Header */}
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0 border shadow-2xs transition-transform group-hover:scale-105"
                      style={{
                        backgroundColor: `${category.badgeColor}18`,
                        borderColor: `${category.badgeColor}35`,
                      }}
                    >
                      {category.icon}
                    </div>
                    <div>
                      <h3 className="font-japanese font-bold text-base text-slate-900 dark:text-white group-hover:text-[#5B8267] dark:group-hover:text-[#7ba989] transition-colors flex items-center gap-1.5">
                        <span>{category.nameJa}</span>
                      </h3>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {category.nameVi}
                      </p>
                    </div>
                  </div>

                  <span
                    className="inline-flex items-center gap-0.5 px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold text-white shadow-xs shrink-0"
                    style={{ backgroundColor: category.badgeColor }}
                  >
                    <Hash className="w-2.5 h-2.5" />
                    {category.code}
                  </span>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {category.description}
                </p>

                {/* Counters Row */}
                <div className="flex items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/80 text-[11px]">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7ba989] font-bold">
                    <BookOpen className="w-3 h-3" />
                    <span>{totalCount} từ đã nạp</span>
                  </span>

                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-mono">
                    <Sparkles className="w-3 h-3 text-amber-500" />
                    <span>{totalLookups.toLocaleString()} tra cứu</span>
                  </span>
                </div>
              </div>

              {/* Preview Words Section (Các từ đã thêm trong thể loại) */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                  Các từ đã thêm:
                </span>

                {previewWords.length === 0 ? (
                  <p className="text-xs italic text-slate-400 py-1">
                    Chưa có mục từ nào. Nhấp để thêm từ đầu tiên.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {previewWords.map((word) => (
                      <div
                        key={word.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/60 text-xs"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-japanese font-bold text-slate-900 dark:text-white shrink-0">
                            {word.token}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400 truncate">
                            ({word.reading})
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[150px] text-right">
                          {word.vietnameseMeaning}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Card CTA Footer */}
              <div className="pt-2 flex items-center justify-between text-xs font-bold text-[#5B8267] dark:text-[#7ba989] group-hover:translate-x-0.5 transition-transform">
                <span>Xem danh sách từ cùng thể loại ({totalCount})</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
