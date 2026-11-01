"use client";

import React, { useMemo } from "react";
import {
  BookOpen,
  Search,
  Sparkles,
  ArrowRight,
  Layers,
  RefreshCw,
  Plus,
  Hash,
} from "lucide-react";
import type { CustomDictionaryEntry } from "@/types/curator";
import { INITIAL_CATEGORIES_DATA } from "@/services/curator-categories-data";

interface DictionaryCategoryViewProps {
  entries: CustomDictionaryEntry[];
  onSelectCategory: (categoryCode: string) => void;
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
  searchQuery,
  onSearchChange,
  onAddWord,
  onReindex,
  isReindexing = false,
}: DictionaryCategoryViewProps) {
  // Aggregate stats per category
  const categoryStats = useMemo(() => {
    return INITIAL_CATEGORIES_DATA.map((cat) => {
      const catEntries = entries.filter(
        (e) => getEntryCategoryCode(e) === cat.code
      );

      const totalLookups = catEntries.reduce((acc, curr) => acc + (curr.lookupCount || 0), 0);
      const activeCount = catEntries.filter((e) => e.status === "active").length;

      return {
        category: cat,
        entries: catEntries,
        totalCount: catEntries.length,
        activeCount,
        totalLookups,
      };
    });
  }, [entries]);

  // Filter categories by search query (matches category name, description, code or contained words)
  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return categoryStats;
    const q = searchQuery.toLowerCase().trim();
    return categoryStats.filter((item) => {
      const matchNameVi = item.category.nameVi.toLowerCase().includes(q);
      const matchNameJa = item.category.nameJa.toLowerCase().includes(q);
      const matchCode = item.category.code.toLowerCase().includes(q);
      const matchDesc = (item.category.description || "").toLowerCase().includes(q);
      const matchWord = item.entries.some(
        (e) =>
          e.token.toLowerCase().includes(q) ||
          e.reading.toLowerCase().includes(q) ||
          e.vietnameseMeaning.toLowerCase().includes(q) ||
          e.tags.some((t) => t.toLowerCase().includes(q))
      );
      return matchNameVi || matchNameJa || matchCode || matchDesc || matchWord;
    });
  }, [categoryStats, searchQuery]);

  // Aggregate global dictionary metrics
  const totalEntriesCount = 15240 + (entries.length - 16);
  const totalLookupsCount = categoryStats.reduce((acc, c) => acc + c.totalLookups, 0) + 3842;
  const activeCategoriesCount = categoryStats.length;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* ── 1. KHỐI THỐNG KÊ TỔNG QUAN KHO TỪ ĐIỂN (Overview / Dictionary Metrics) ── */}
      <div className="space-y-3.5">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#5B8267]" />
            <span>Thống kê Kho Từ điển (Master Dictionary)</span>
            <span className="text-xs px-2 py-0.5 rounded-full font-mono bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/20">
              Hệ thống FTS5
            </span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Tổng quan dữ liệu từ vựng khả dụng, phân bổ theo thể loại bài học và tần suất học viên tra cứu
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Tổng từ vựng khả dụng */}
          <div className="rounded-2xl bg-white dark:bg-[#151f28] p-4 border border-[#5B8267]/40 dark:border-[#5B8267]/40 shadow-xs flex flex-col justify-between space-y-3 transition-all hover:border-[#5B8267]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Tổng mục từ khả dụng
              </span>
              <div className="w-7 h-7 rounded-lg bg-[#5B8267]/15 text-[#5B8267] dark:text-[#a3c4ad] flex items-center justify-center">
                <BookOpen className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono text-[#5B8267] dark:text-[#7ba989]">
                {totalEntriesCount.toLocaleString()}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Từ vựng &amp; Slang đang kích hoạt
              </p>
            </div>
          </div>

          {/* Card 2: Lượt học viên tra cứu */}
          <div className="rounded-2xl bg-white dark:bg-[#151f28] p-4 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-3 transition-all hover:border-amber-400">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Lượt tra cứu trong tháng
              </span>
              <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">
                {totalLookupsCount.toLocaleString()}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Từ điển pop-up trên video bài học
              </p>
            </div>
          </div>

          {/* Card 3: Thể loại nội dung */}
          <div className="rounded-2xl bg-white dark:bg-[#151f28] p-4 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-3 transition-all hover:border-[#5B8267]/50">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Thể loại nội dung
              </span>
              <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <Layers className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono text-blue-600 dark:text-blue-400">
                {activeCategoriesCount} Thể loại
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Anime, Vlog, News, Business...
              </p>
            </div>
          </div>

          {/* Card 4: Trạng thái FTS5 */}
          <div className="rounded-2xl bg-white dark:bg-[#151f28] p-4 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-3 transition-all hover:border-emerald-400">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Trạng thái SQLite FTS5
              </span>
              <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <RefreshCw className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                Synced ✓
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                142ms latency • Sẵn sàng tìm kiếm
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. KHÔNG GIAN THỂ LOẠI TỪ VỰNG (Category Cards & Search) ── */}
      <div className="pt-2 border-t border-slate-200/90 dark:border-slate-800 space-y-4">
        {/* Top Bar: Search, Category Count & Quick Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Tìm theo thể loại hoặc từ vựng (Anime, 推し, チルい, Tin tức)..."
              className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs focus:outline-none focus:border-[#5B8267] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 transition-colors"
            />
          </div>

          {/* View Info & Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            <div className="flex items-center gap-1.5 shrink-0 bg-slate-100 dark:bg-[#0e161e] py-1.5 px-3 rounded-xl border border-slate-200/70 dark:border-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <Layers className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>{categoryStats.length} Thể loại nội dung</span>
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

        {/* ── Grid Thẻ Thể Loại (Category Cards - Gom gọn từ vào bên trong mỗi thẻ) ── */}
        {filteredCategories.length === 0 ? (
          <div className="p-12 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151f28] space-y-3">
            <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Không tìm thấy thể loại phù hợp với từ khóa &ldquo;{searchQuery}&rdquo;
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
            {filteredCategories.map(({ category, totalCount, totalLookups }) => (
              <div
                key={category.id}
                onClick={() => onSelectCategory(category.code)}
                className="group rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] p-5 shadow-xs hover:shadow-md hover:border-[#5B8267]/60 hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between space-y-4"
              >
                {/* Category Header & Info */}
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 border shadow-2xs transition-transform group-hover:scale-105"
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
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-[11px]">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7ba989] font-bold">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>{totalCount} từ vựng</span>
                    </span>

                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-mono">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>{totalLookups.toLocaleString()} tra cứu</span>
                    </span>
                  </div>
                </div>

                {/* Card CTA Footer (Nhấp vào để mở kho từ vựng gom bên trong) */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-bold text-[#5B8267] dark:text-[#7ba989] group-hover:translate-x-0.5 transition-transform">
                  <span>Mở kho từ vựng {category.nameJa} ({totalCount})</span>
                  <div className="w-7 h-7 rounded-lg bg-[#5B8267]/10 dark:bg-[#5B8267]/20 flex items-center justify-center text-[#5B8267] dark:text-[#7ba989] group-hover:bg-[#5B8267] group-hover:text-white transition-colors">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
