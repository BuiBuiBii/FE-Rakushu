"use client";

/**
 * DictionaryTabContent – reusable custom dictionary & knowledge base component.
 * Used by:
 *  - /curator/knowledge (embedded in Tab 2: "Kho từ điển bổ sung")
 *
 * Props:
 *  - onTotalEntriesChange?: (count: number) => void – parent KPI sync callback
 */

import React, { useState, useMemo, useEffect } from "react";
import { RefreshCw, Plus, CheckCircle2, ArrowLeft, Layers, Hash } from "lucide-react";
import { DictionaryFilterBar } from "@/components/curator/dictionary-filter-bar";
import { DictionaryEntriesList } from "@/components/curator/dictionary-entries-list";
import { DictionaryWordModal } from "@/components/curator/dictionary-word-modal";
import {
  DictionaryCategoryView,
  getEntryCategoryCode,
} from "@/components/curator/dictionary-category-view";
import { INITIAL_CATEGORIES_DATA } from "@/services/curator-categories-data";
import {
  INITIAL_DICTIONARY_METRICS,
  INITIAL_DICTIONARY_ENTRIES,
} from "@/services/curator-dictionary-mock-data";
import type { CustomDictionaryEntry, DictionaryFilterState } from "@/types/curator";

interface DictionaryTabContentProps {
  /** Called whenever the total entries count changes so parent can update KPI cards. */
  onTotalEntriesChange?: (count: number) => void;
}

export const DictionaryTabContent: React.FC<DictionaryTabContentProps> = ({
  onTotalEntriesChange,
}) => {
  const [entries, setEntries] = useState<CustomDictionaryEntry[]>(INITIAL_DICTIONARY_ENTRIES);
  const [isReindexing, setIsReindexing] = useState(false);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  // Category view state: null = Show category cards grid; string (e.g. "anime" or "all") = Show word list for that category
  const [selectedCategoryCode, setSelectedCategoryCode] = useState<string | null>(null);
  const [categorySearchQuery, setCategorySearchQuery] = useState("");

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<CustomDictionaryEntry | null>(null);

  // Filter & view mode state
  const [viewMode, setViewMode] = useState<"card" | "table">("card");
  const [filterState, setFilterState] = useState<DictionaryFilterState>({
    searchQuery: "",
    selectedTag: "all",
    partOfSpeech: "all",
    knowledgeType: "all",
    sortBy: "lookups_desc",
  });

  // ── Sync total entries count with parent KPI ──────────────────────
  const baseCount = 15240;
  const delta = entries.length - INITIAL_DICTIONARY_ENTRIES.length;
  const currentTotal = baseCount + delta;

  useEffect(() => {
    onTotalEntriesChange?.(currentTotal);
  }, [currentTotal, onTotalEntriesChange]);

  // ── Toast notification ────────────────────────────────────────────
  const showToast = (msg: string) => {
    setFeedbackToast(msg);
    setTimeout(() => {
      setFeedbackToast(null);
    }, 4000);
  };

  const handleFilterChange = (newState: Partial<DictionaryFilterState>) => {
    setFilterState((prev) => ({ ...prev, ...newState }));
  };

  // ── Current active category object ────────────────────────────────
  const currentCategory = useMemo(() => {
    if (!selectedCategoryCode || selectedCategoryCode === "all") return null;
    return INITIAL_CATEGORIES_DATA.find((c) => c.code === selectedCategoryCode) || null;
  }, [selectedCategoryCode]);

  // ── Entries scoped to the selected category ───────────────────────
  const scopedEntries = useMemo(() => {
    if (!selectedCategoryCode || selectedCategoryCode === "all") {
      return entries;
    }
    return entries.filter((e) => getEntryCategoryCode(e) === selectedCategoryCode);
  }, [entries, selectedCategoryCode]);

  // ── Dynamic tag counts (computed per active category view) ────────
  const tagCounts = useMemo(() => {
    const counts: Record<string, number> = { all: scopedEntries.length };
    scopedEntries.forEach((item) => {
      item.tags.forEach((tag) => {
        counts[tag] = (counts[tag] || 0) + 1;
      });
    });
    return counts;
  }, [scopedEntries]);

  // ── Full-text search, filter & sort logic ─────────────────────────
  const filteredEntries = useMemo(() => {
    let result = scopedEntries.filter((item) => {
      // 1. Search Query (FTS on token, reading, romaji, meaning, tags)
      if (filterState.searchQuery.trim()) {
        const q = filterState.searchQuery.toLowerCase();
        const matchesToken = item.token.toLowerCase().includes(q);
        const matchesReading = item.reading.toLowerCase().includes(q);
        const matchesRomaji = item.romaji.toLowerCase().includes(q);
        const matchesMeaning = item.vietnameseMeaning.toLowerCase().includes(q);
        const matchesAdditional = item.additionalMeanings?.some((m) =>
          m.toLowerCase().includes(q)
        );
        const matchesTags = item.tags.some((t) => t.toLowerCase().includes(q));
        if (
          !matchesToken &&
          !matchesReading &&
          !matchesRomaji &&
          !matchesMeaning &&
          !matchesAdditional &&
          !matchesTags
        ) {
          return false;
        }
      }

      // 2. Tag Filter
      if (
        filterState.selectedTag !== "all" &&
        !item.tags.includes(filterState.selectedTag)
      ) {
        return false;
      }

      // 3. POS Filter
      if (
        filterState.partOfSpeech !== "all" &&
        item.partOfSpeech !== filterState.partOfSpeech
      ) {
        return false;
      }

      // 4. Knowledge Type Filter
      if (filterState.knowledgeType && filterState.knowledgeType !== "all") {
        const itemType = item.knowledgeType || "slang";
        if (itemType !== filterState.knowledgeType) {
          return false;
        }
      }

      return true;
    });

    // 5. Sorting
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
  }, [scopedEntries, filterState]);

  // ── Re-index SQLite FTS5 action ───────────────────────────────────
  const handleReindexFts5 = () => {
    setIsReindexing(true);
    setTimeout(() => {
      setIsReindexing(false);
      showToast("Chỉ mục SQLite FTS5 đã được tái tạo và tối ưu hóa thành công (138ms)!");
    }, 800);
  };

  // ── Toggle archive status ─────────────────────────────────────────
  const handleToggleArchive = (id: string) => {
    const target = entries.find((e) => e.id === id);
    if (!target) return;
    const isNowArchived = target.status === "active";

    setEntries((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: isNowArchived ? "archived" : "active" }
          : item
      )
    );

    showToast(
      isNowArchived
        ? `Đã lưu trữ mục từ 「${target.token}」 (ẩn khỏi kết quả tra cứu của học viên).`
        : `Đã khôi phục hoạt động cho mục từ 「${target.token}」.`
    );
  };

  // ── Delete word action ────────────────────────────────────────────
  const handleDeleteEntry = (id: string) => {
    const target = entries.find((e) => e.id === id);
    setEntries((prev) => prev.filter((item) => item.id !== id));
    showToast(`Đã xóa vĩnh viễn mục từ 「${target?.token || ""}」 khỏi từ điển.`);
  };

  const handleResetFilter = () => {
    setFilterState({
      searchQuery: "",
      selectedTag: "all",
      partOfSpeech: "all",
      sortBy: "lookups_desc",
    });
  };

  // ── Open modals ───────────────────────────────────────────────────
  const handleOpenAddModal = () => {
    setEditingEntry(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (entry: CustomDictionaryEntry) => {
    setEditingEntry(entry);
    setIsModalOpen(true);
  };

  // ── Save word handler (add/edit) ──────────────────────────────────
  const handleSaveEntry = (savedEntry: CustomDictionaryEntry) => {
    if (editingEntry) {
      setEntries((prev) =>
        prev.map((item) => (item.id === savedEntry.id ? savedEntry : item))
      );
      showToast(`Đã cập nhật thành công mục từ 「${savedEntry.token}」!`);
    } else {
      setEntries((prev) => [savedEntry, ...prev]);
      showToast(`Đã thêm mới thành công mục từ 「${savedEntry.token}」 vào Kho từ điển!`);
    }
    setIsModalOpen(false);
    setEditingEntry(null);
  };

  return (
    <div className="space-y-5">
      {/* Toast Notification */}
      {feedbackToast && (
        <div className="fixed bottom-6 right-6 z-[70] flex items-center gap-2.5 px-4 py-3 bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-700/80 animate-in fade-in slide-in-from-bottom-4">
          <div className="w-5 h-5 rounded-full bg-[#5B8267] flex items-center justify-center text-white shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-semibold">{feedbackToast}</span>
        </div>
      )}

      {/* ── View Mode: Khi chưa chọn thể loại cụ thể -> Hiển thị dạng Thẻ Thể loại ── */}
      {selectedCategoryCode === null ? (
        <DictionaryCategoryView
          entries={entries}
          onSelectCategory={(categoryCode) => {
            setSelectedCategoryCode(categoryCode);
            handleResetFilter();
          }}
          onViewAllWords={() => {
            setSelectedCategoryCode("all");
            handleResetFilter();
          }}
          searchQuery={categorySearchQuery}
          onSearchChange={setCategorySearchQuery}
          onAddWord={handleOpenAddModal}
          onReindex={handleReindexFts5}
          isReindexing={isReindexing}
        />
      ) : (
        /* ── Khi đã nhấp vào xem thể loại: Hiển thị các từ cùng chung thể loại ── */
        <div className="space-y-5 animate-in fade-in duration-200">
          {/* Header Banner của Thể loại đang chọn */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-xs">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSelectedCategoryCode(null)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/80 transition-colors cursor-pointer shrink-0"
                title="Quay lại danh sách thẻ thể loại"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Các thể loại</span>
              </button>

              <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 shrink-0 hidden sm:block" />

              <div className="flex items-center gap-2.5 min-w-0">
                {currentCategory ? (
                  <>
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 border shadow-2xs"
                      style={{
                        backgroundColor: `${currentCategory.badgeColor}18`,
                        borderColor: `${currentCategory.badgeColor}35`,
                      }}
                    >
                      {currentCategory.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="font-japanese font-bold text-base text-slate-900 dark:text-white truncate">
                          {currentCategory.nameJa} • {currentCategory.nameVi}
                        </h2>
                        <span
                          className="hidden md:inline-flex items-center gap-0.5 px-2 py-0.5 rounded text-[10px] font-mono font-bold text-white shadow-2xs shrink-0"
                          style={{ backgroundColor: currentCategory.badgeColor }}
                        >
                          <Hash className="w-2.5 h-2.5" />
                          {currentCategory.code}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {scopedEntries.length} từ đã nạp trong thể loại này
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 bg-[#5B8267]/15 text-[#5B8267]">
                      <Layers className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="font-bold text-base text-slate-900 dark:text-white">
                        Tất cả các từ trong Kho từ điển
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {entries.length} mục từ đã thêm trong toàn hệ thống
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Quick switcher & Action buttons */}
            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0">
              <select
                value={selectedCategoryCode}
                onChange={(e) => setSelectedCategoryCode(e.target.value)}
                className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] cursor-pointer"
              >
                <option value="all">🌐 Tất cả thể loại ({entries.length})</option>
                {INITIAL_CATEGORIES_DATA.map((cat) => {
                  const count = entries.filter((e) => getEntryCategoryCode(e) === cat.code).length;
                  return (
                    <option key={cat.code} value={cat.code}>
                      {cat.icon} {cat.nameVi} ({count})
                    </option>
                  );
                })}
              </select>

              <button
                type="button"
                onClick={handleReindexFts5}
                disabled={isReindexing}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131c24] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors disabled:opacity-60 cursor-pointer h-9"
                title="Tái tạo chỉ mục FTS5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isReindexing ? "animate-spin text-[#5B8267]" : ""}`} />
                <span className="hidden md:inline">{isReindexing ? "Re-index..." : "Re-index"}</span>
              </button>

              <button
                type="button"
                onClick={handleOpenAddModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer h-9"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm từ mới</span>
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <DictionaryFilterBar
            filterState={filterState}
            onFilterChange={handleFilterChange}
            tagCounts={tagCounts}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            totalResults={filteredEntries.length}
          />

          {/* Entries List (Card View & Table View) */}
          <DictionaryEntriesList
            entries={filteredEntries}
            viewMode={viewMode}
            onEdit={handleOpenEditModal}
            onToggleArchive={handleToggleArchive}
            onDelete={handleDeleteEntry}
            isLoading={isReindexing}
            onRetry={handleReindexFts5}
            onResetFilter={handleResetFilter}
          />
        </div>
      )}

      {/* Add / Edit Word Modal */}
      <DictionaryWordModal
        isOpen={isModalOpen}
        initialData={editingEntry}
        defaultCategoryCode={selectedCategoryCode && selectedCategoryCode !== "all" ? selectedCategoryCode : "vlog"}
        onClose={() => {
          setIsModalOpen(false);
          setEditingEntry(null);
        }}
        onSave={handleSaveEntry}
        onDelete={handleDeleteEntry}
      />
    </div>
  );
};

export { INITIAL_DICTIONARY_METRICS, INITIAL_DICTIONARY_ENTRIES };
