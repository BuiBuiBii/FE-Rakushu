"use client";

import React, { useState, useMemo } from "react";
import { RefreshCw, Plus, Sparkles, BookOpen, CheckCircle2, Eye, Flame, Video } from "lucide-react";
import { DictionaryKpiCards } from "@/components/curator/dictionary-kpi-cards";
import { DictionaryFilterBar } from "@/components/curator/dictionary-filter-bar";
import { INITIAL_DICTIONARY_METRICS, INITIAL_DICTIONARY_ENTRIES } from "@/services/curator-dictionary-mock-data";
import { CustomDictionaryEntry, DictionaryFilterState } from "@/types/curator";

export default function CuratorDictionaryPage() {
  const [entries, setEntries] = useState<CustomDictionaryEntry[]>(INITIAL_DICTIONARY_ENTRIES);
  const [metrics, setMetrics] = useState(INITIAL_DICTIONARY_METRICS);
  const [isReindexing, setIsReindexing] = useState(false);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  // Filter & view mode state
  const [viewMode, setViewMode] = useState<"card" | "table">("card");
  const [filterState, setFilterState] = useState<DictionaryFilterState>({
    searchQuery: "",
    selectedTag: "all",
    partOfSpeech: "all",
    sortBy: "lookups_desc",
  });

  const showToast = (msg: string) => {
    setFeedbackToast(msg);
    setTimeout(() => {
      setFeedbackToast(null);
    }, 4000);
  };

  const handleFilterChange = (newState: Partial<DictionaryFilterState>) => {
    setFilterState((prev) => ({ ...prev, ...newState }));
  };

  // Calculate tag counts dynamically
  const tagCounts = useMemo(() => {
    const counts: Record<string, number> = { all: entries.length };
    entries.forEach((item) => {
      item.tags.forEach((tag) => {
        counts[tag] = (counts[tag] || 0) + 1;
      });
    });
    return counts;
  }, [entries]);

  // Filter & sort logic
  const filteredEntries = useMemo(() => {
    let result = entries.filter((item) => {
      // 1. Search Query
      if (filterState.searchQuery.trim()) {
        const q = filterState.searchQuery.toLowerCase();
        const matchesToken = item.token.toLowerCase().includes(q);
        const matchesReading = item.reading.toLowerCase().includes(q);
        const matchesRomaji = item.romaji.toLowerCase().includes(q);
        const matchesMeaning = item.vietnameseMeaning.toLowerCase().includes(q);
        const matchesTags = item.tags.some((t) => t.toLowerCase().includes(q));
        if (!matchesToken && !matchesReading && !matchesRomaji && !matchesMeaning && !matchesTags) {
          return false;
        }
      }

      // 2. Tag Filter
      if (filterState.selectedTag !== "all" && !item.tags.includes(filterState.selectedTag)) {
        return false;
      }

      // 3. POS Filter
      if (filterState.partOfSpeech !== "all" && item.partOfSpeech !== filterState.partOfSpeech) {
        return false;
      }

      return true;
    });

    // 4. Sorting
    result.sort((a, b) => {
      if (filterState.sortBy === "lookups_desc") {
        return b.lookupCount - a.lookupCount;
      }
      if (filterState.sortBy === "date_desc") {
        return new Date(b.curatedAt).getTime() - new Date(a.curatedAt).getTime();
      }
      if (filterState.sortBy === "alpha_asc") {
        return a.romaji.localeCompare(b.romaji);
      }
      return 0;
    });

    return result;
  }, [entries, filterState]);

  const handleReindexFts5 = () => {
    setIsReindexing(true);
    setTimeout(() => {
      setIsReindexing(false);
      setMetrics((prev) => ({ ...prev, fts5LatencyMs: 138 }));
      showToast("Chỉ mục SQLite FTS5 đã được tái tạo và tối ưu hóa thành công (138ms)!");
    }, 800);
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {feedbackToast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-700/80 animate-in fade-in slide-in-from-bottom-4">
          <div className="w-5 h-5 rounded-full bg-[#5B8267] flex items-center justify-center text-white shrink-0">
            ✓
          </div>
          <span className="text-xs font-semibold">{feedbackToast}</span>
        </div>
      )}

      {/* Page Header (Japanese Typography & Clean Minimalism) */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-2 border-b border-slate-200/60 dark:border-slate-800/60">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#5B8267] dark:text-[#7da78c]">
            <span className="font-japanese tracking-normal">「追加辞書ナレッジベース」</span>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <span>Flow 2 &amp; Flow 4 Integration</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
            Kho từ điển bổ sung &amp; Tri thức hệ thống
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-3xl">
            Quản lý, tra cứu và chuẩn hóa các mục từ mới, tiếng lóng hiện đại đã được Curator phê duyệt, tự động đồng bộ vào SQLite FTS5 để học viên tra cứu tức thì (&lt; 200ms) trên video.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={handleReindexFts5}
            disabled={isReindexing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131c24] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-all min-h-[44px] shadow-sm disabled:opacity-60"
            title="Đồng bộ và tái tạo chỉ mục tìm kiếm toàn văn SQLite FTS5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isReindexing ? "animate-spin text-[#5B8267]" : ""}`} />
            <span>{isReindexing ? "Đang Re-index FTS5..." : "Re-index FTS5"}</span>
          </button>

          <button
            onClick={() => showToast("Chức năng Thêm từ thủ công sẽ được tích hợp ở Phần 4!")}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold shadow-md shadow-[#5B8267]/25 transition-all min-h-[44px]"
            title="Chủ động nạp thêm từ lóng/từ mới vào hệ thống"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm từ mới</span>
          </button>
        </div>
      </div>

      {/* Phần 1: KPI Stats Overview (Kho tri thức từ điển) */}
      <DictionaryKpiCards metrics={metrics} />

      {/* Phần 2: Thanh tìm kiếm, Bộ lọc từ loại, Sắp xếp theo Lượt tra cứu, Dải tag & View Switcher */}
      <DictionaryFilterBar
        filterState={filterState}
        onFilterChange={handleFilterChange}
        tagCounts={tagCounts}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        totalResults={filteredEntries.length}
      />

      {/* Interactive Preview Grid for Part 2 */}
      <div className="bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#5B8267]" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              Kết quả tra cứu ({filteredEntries.length} mục từ phù hợp)
            </h3>
          </div>
          <span className="text-xs text-slate-400">
            Sắp xếp theo: <strong>{filterState.sortBy === "lookups_desc" ? "Lượt tra nhiều nhất" : filterState.sortBy === "date_desc" ? "Mới nạp" : "A - Z"}</strong>
          </span>
        </div>

        {/* Quick interactive test chips for Part 2 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredEntries.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-[#5B8267]/50 bg-slate-50/50 dark:bg-slate-900/40 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-japanese font-black text-xl text-slate-900 dark:text-white">
                        {item.token}
                      </span>
                      <span className="font-japanese text-xs font-semibold text-slate-500 dark:text-slate-400">
                        【{item.reading}】
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono block">
                      {item.romaji}
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7da78c] border border-[#5B8267]/25 shrink-0">
                    <Flame className="w-3 h-3 text-amber-500 fill-amber-500" />
                    {item.lookupCount} lượt tra
                  </span>
                </div>

                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-2 line-clamp-2">
                  {item.vietnameseMeaning}
                </p>

                <div className="flex items-center gap-1.5 flex-wrap mt-2.5">
                  {item.tags.map((t) => (
                    <span
                      key={t}
                      className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200/60 dark:border-slate-700"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-200/50 dark:border-slate-800 text-[11px] text-slate-400">
                <span>Duyệt bởi: {item.curatedBy}</span>
                <span>{item.curatedAt}</span>
              </div>
            </div>
          ))}
        </div>

        {filteredEntries.length === 0 && (
          <div className="text-center py-8 text-xs text-slate-400">
            Không tìm thấy mục từ nào khớp với bộ lọc tra cứu.
          </div>
        )}
      </div>

      {/* Thông báo tiến độ tiếp theo */}
      <div className="p-6 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700/80 bg-slate-50/50 dark:bg-[#0e161e]/40 text-center space-y-2">
        <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#5B8267]/15 text-[#5B8267]">
          <CheckCircle2 className="w-4 h-4" />
        </div>
        <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">
          [Phần 2 Đã Sẵn Sàng] Bạn có thể thử gõ tìm kiếm từ vựng, bấm chuyển các tab chủ đề (Slang, Anime, Otaku...), thay đổi bộ lọc từ loại và thứ tự sắp xếp để kiểm tra khả năng tra cứu tức thì.
        </h4>
      </div>
    </div>
  );
}
