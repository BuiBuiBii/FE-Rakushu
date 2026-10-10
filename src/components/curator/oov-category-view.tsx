"use client";

import React, { useMemo } from "react";
import {
  Sparkles,
  ChevronRight,
  Search,
  CheckCircle2,
  Clock,
  ArrowRight,
  Layers,
  Table2,
  Tag,
  Film,
} from "lucide-react";
import type { OovCandidate } from "@/types/curator";
import { INITIAL_CATEGORIES_DATA } from "@/services/curator-categories-data";

interface OovCategoryViewProps {
  candidates: OovCandidate[];
  onSelectCategory: (categoryCode: string) => void;
  onViewAllWords: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

export function OovCategoryView({
  candidates,
  onSelectCategory,
  onViewAllWords,
  searchQuery,
  onSearchChange,
}: OovCategoryViewProps) {
  // Group candidates by categoryCode
  const categoryStats = useMemo(() => {
    return INITIAL_CATEGORIES_DATA.map((cat) => {
      const catCandidates = candidates.filter(
        (c) => (c.categoryCode || "vlog") === cat.code
      );
      const pendingCount = catCandidates.filter((c) => c.status === "pending").length;
      const approvedCount = catCandidates.filter((c) => c.status === "approved").length;
      const rejectedCount = catCandidates.filter((c) => c.status === "rejected").length;

      // Extract unique video count
      const uniqueVideos = new Set(catCandidates.map((c) => c.videoId)).size;

      // Top preview words (prioritize pending first, then approved)
      const previewWords = [...catCandidates]
        .sort((a, b) => (a.status === "pending" ? -1 : 1))
        .slice(0, 4);

      return {
        category: cat,
        candidates: catCandidates,
        pendingCount,
        approvedCount,
        rejectedCount,
        totalCount: catCandidates.length,
        uniqueVideos,
        previewWords,
      };
    });
  }, [candidates]);

  // Filter categories by search query
  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return categoryStats;
    const q = searchQuery.toLowerCase().trim();
    return categoryStats.filter((item) => {
      const matchNameVi = item.category.nameVi.toLowerCase().includes(q);
      const matchNameJa = item.category.nameJa.toLowerCase().includes(q);
      const matchCode = item.category.code.toLowerCase().includes(q);
      const matchWord = item.candidates.some(
        (c) =>
          c.token.toLowerCase().includes(q) ||
          c.reading.toLowerCase().includes(q) ||
          c.vietnameseMeaning.toLowerCase().includes(q)
      );
      return matchNameVi || matchNameJa || matchCode || matchWord;
    });
  }, [categoryStats, searchQuery]);

  const totalPendingAll = useMemo(
    () => candidates.filter((c) => c.status === "pending").length,
    [candidates]
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* ── Top Bar: Search, Category Stats & View Mode Switcher ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm theo tên thể loại hoặc từ slang (VD: Anime, エモい, チルい)..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-lg text-xs focus:outline-none focus:border-[#5B8267] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 transition-colors"
          />
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center gap-1.5 shrink-0 bg-slate-100 dark:bg-[#0e161e] p-1 rounded-lg border border-slate-200/70 dark:border-slate-800/70">
          <button
            type="button"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold bg-[#5B8267] text-white shadow-sm cursor-default"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Xếp theo thể loại ({categoryStats.length})</span>
          </button>

          <button
            type="button"
            onClick={onViewAllWords}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
            title="Xem danh sách bảng phẳng toàn bộ từ vựng"
          >
            <Table2 className="w-3.5 h-3.5" />
            <span>Xem tất cả ({candidates.length} từ)</span>
          </button>
        </div>
      </div>

      {/* ── Subtitle helper note ── */}
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
        <p className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#5B8267]" />
          <span>
            Chọn một <strong>thể loại</strong> bên dưới để vào xem và duyệt toàn bộ từ lóng/OOV được bóc tách từ thể loại đó:
          </span>
        </p>
        <span className="font-semibold text-amber-600 dark:text-amber-400">
          {totalPendingAll} từ đang chờ duyệt
        </span>
      </div>

      {/* ── Categories Grid ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredCategories.map(({ category, candidates: catWords, pendingCount, previewWords, uniqueVideos }) => {
          const hasPending = pendingCount > 0;

          return (
            <div
              key={category.id}
              onClick={() => onSelectCategory(category.code)}
              className="group p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm hover:shadow-md hover:border-[#5B8267]/60 dark:hover:border-[#5B8267]/60 transition-all flex flex-col justify-between cursor-pointer relative overflow-hidden"
            >
              {/* Top Accent Strip */}
              <div
                className="absolute top-0 left-0 right-0 h-1 transition-all group-hover:h-1.5"
                style={{ backgroundColor: category.badgeColor || "#5B8267" }}
              />

              <div className="space-y-3.5 pt-1">
                {/* Header: Icon, Names & Pending Badge */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0 shadow-sm border border-black/5 dark:border-white/10"
                      style={{
                        backgroundColor: `${category.badgeColor}18` || "#5B826718",
                      }}
                    >
                      <span>{category.icon || "🏷️"}</span>
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-[#5B8267] dark:group-hover:text-[#7da78c] transition-colors flex items-center gap-1.5">
                        <span>{category.nameVi}</span>
                      </h3>
                      <p className="text-[11px] font-japanese text-slate-400 dark:text-slate-500 font-medium mt-0.5">
                        {category.nameJa}
                      </p>
                    </div>
                  </div>

                  {/* Status Count Pill */}
                  {hasPending ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-400/30 shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                      <span>{pendingCount} chờ duyệt</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 shrink-0">
                      <CheckCircle2 className="w-3 h-3 text-[#5B8267]" />
                      <span>Đã chuẩn hóa</span>
                    </span>
                  )}
                </div>

                {/* Description */}
                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                  {category.description}
                </p>

                {/* Preview Words Inside This Category */}
                <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-[#0e161e]/80 border border-slate-200/70 dark:border-slate-800/70 space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <span>Từ mới &amp; Tiếng lóng trong thể loại:</span>
                    <span className="font-mono text-slate-500">{catWords.length} mục từ</span>
                  </div>

                  {previewWords.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {previewWords.map((w) => (
                        <div
                          key={w.id}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] border transition-all ${
                            w.status === "pending"
                              ? "bg-amber-50 dark:bg-amber-950/30 border-amber-200/80 dark:border-amber-800/80 text-amber-900 dark:text-amber-200 font-semibold"
                              : "bg-white dark:bg-[#151f28] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                          }`}
                          title={`${w.token} (${w.reading}): ${w.vietnameseMeaning}`}
                        >
                          <span className="font-japanese font-bold">{w.token}</span>
                          <span className="text-[10px] text-slate-400 font-normal truncate max-w-[80px]">
                            • {w.vietnameseMeaning}
                          </span>
                        </div>
                      ))}
                      {catWords.length > 4 && (
                        <span className="inline-flex items-center px-1.5 py-1 text-[10px] text-slate-400 font-medium">
                          +{catWords.length - 4} từ khác...
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic py-1">
                      Chưa phát hiện từ OOV mới trong thể loại này.
                    </p>
                  )}
                </div>
              </div>

              {/* Card Footer: Metadata & Primary Action Button */}
              <div className="pt-4 mt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <Film className="w-3.5 h-3.5" />
                    <span>{uniqueVideos} video</span>
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5" />
                    <span>{catWords.length} từ</span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectCategory(category.code);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white bg-[#5B8267] hover:bg-[#476852] active:scale-95 shadow-sm transition-all min-h-[38px] cursor-pointer"
                >
                  <span>Vào duyệt từ</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filteredCategories.length === 0 && (
        <div className="p-12 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white/50 dark:bg-[#151f28]/50 space-y-3">
          <Search className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            Không tìm thấy thể loại hoặc từ vựng nào khớp với &quot;{searchQuery}&quot;
          </p>
          <button
            type="button"
            onClick={() => onSearchChange("")}
            className="text-xs font-bold text-[#5B8267] hover:underline"
          >
            Xóa tìm kiếm để xem tất cả
          </button>
        </div>
      )}
    </div>
  );
}
