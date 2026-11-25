"use client";

import React, { useState, useMemo } from "react";
import { RefreshCw, Plus, Sparkles, BookOpen, CheckCircle2 } from "lucide-react";
import { DictionaryKpiCards } from "@/components/curator/dictionary-kpi-cards";
import { DictionaryFilterBar } from "@/components/curator/dictionary-filter-bar";
import { DictionaryEntriesList } from "@/components/curator/dictionary-entries-list";
import { DictionaryWordModal } from "@/components/curator/dictionary-word-modal";
import { DictionaryWordDetailModal } from "@/components/curator/dictionary-word-detail-modal";
import { INITIAL_DICTIONARY_METRICS, INITIAL_DICTIONARY_ENTRIES } from "@/services/curator-dictionary-mock-data";
import { CustomDictionaryEntry, DictionaryFilterState } from "@/types/curator";

export default function CuratorDictionaryPage() {
  const [entries, setEntries] = useState<CustomDictionaryEntry[]>(INITIAL_DICTIONARY_ENTRIES);
  const [metrics, setMetrics] = useState(INITIAL_DICTIONARY_METRICS);
  const [isReindexing, setIsReindexing] = useState(false);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<CustomDictionaryEntry | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedEntryForDetail, setSelectedEntryForDetail] = useState<CustomDictionaryEntry | null>(null);

  // Filter & view mode state
  const [viewMode, setViewMode] = useState<"card" | "table">("card");
  const [filterState, setFilterState] = useState<DictionaryFilterState>({
    searchQuery: "",
    selectedTag: "all",
    partOfSpeech: "all",
    knowledgeType: "all",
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
        const matchesAdditional = item.additionalMeanings?.some((m) => m.toLowerCase().includes(q));
        const matchesTags = item.tags.some((t) => t.toLowerCase().includes(q));
        if (!matchesToken && !matchesReading && !matchesRomaji && !matchesMeaning && !matchesAdditional && !matchesTags) {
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

      // 4. Knowledge Type Filter (Mẫu ngữ pháp / Từ vựng / Slang)
      if (filterState.knowledgeType && filterState.knowledgeType !== "all") {
        const itemType = item.knowledgeType || "slang";
        if (itemType !== filterState.knowledgeType) {
          return false;
        }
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

  const handleResetFilter = () => {
    setFilterState({
      searchQuery: "",
      selectedTag: "all",
      partOfSpeech: "all",
      sortBy: "lookups_desc",
    });
  };

  // Open modal to add new word
  const handleOpenAddModal = () => {
    setEditingEntry(null);
    setIsModalOpen(true);
  };

  // Open modal to edit existing word
  const handleOpenEditModal = (entry: CustomDictionaryEntry) => {
    setEditingEntry(entry);
    setIsModalOpen(true);
  };

  // Open modal to view word details
  const handleOpenDetailModal = (entry: CustomDictionaryEntry) => {
    setSelectedEntryForDetail(entry);
    setIsDetailModalOpen(true);
  };

  // Save handler for modal
  const handleSaveEntry = (savedEntry: CustomDictionaryEntry) => {
    if (editingEntry) {
      // Edit mode
      setEntries((prev) =>
        prev.map((item) => (item.id === savedEntry.id ? savedEntry : item))
      );
      showToast(`Đã cập nhật thành công mục từ 「${savedEntry.token}」!`);
    } else {
      // Create mode
      setEntries((prev) => [savedEntry, ...prev]);
      setMetrics((prev) => ({
        ...prev,
        totalEntries: prev.totalEntries + 1,
      }));
      showToast(`Đã thêm mới thành công mục từ 「${savedEntry.token}」 vào Kho từ điển!`);
    }
    setIsModalOpen(false);
    setEditingEntry(null);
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
          <div className="flex items-center gap-2 text-xs font-semibold text-[#5B8267] dark:text-[#b5dec0]">
            <span className="font-japanese tracking-normal">「追加辞書ナレッジベース」</span>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <span>Flow 2 &amp; Flow 4 Integration</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
            Kho từ điển &amp; Tri thức hệ thống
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
            onClick={handleOpenAddModal}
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

      {/* Phần 3: Danh sách từ điển hoàn chỉnh (Thẻ & Bảng) */}
      <DictionaryEntriesList
        entries={filteredEntries}
        viewMode={viewMode}
        onViewDetail={handleOpenDetailModal}
        onEdit={handleOpenEditModal}
        onToggleArchive={handleToggleArchive}
        isLoading={isReindexing}
        onRetry={handleReindexFts5}
        onResetFilter={handleResetFilter}
      />

      {/* Modal Xem chi tiết từ vựng */}
      <DictionaryWordDetailModal
        isOpen={isDetailModalOpen}
        entry={selectedEntryForDetail}
        onClose={() => {
          setIsDetailModalOpen(false);
          setSelectedEntryForDetail(null);
        }}
        onEdit={handleOpenEditModal}
      />

      {/* Phần 4: Modal Thêm từ mới thủ công & Chỉnh sửa mục từ */}
      <DictionaryWordModal
        isOpen={isModalOpen}
        initialData={editingEntry}
        onClose={() => {
          setIsModalOpen(false);
          setEditingEntry(null);
        }}
        onSave={handleSaveEntry}
      />
    </div>
  );
}
