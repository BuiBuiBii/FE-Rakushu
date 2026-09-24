"use client";

import React, { useState, useMemo } from "react";
import { RefreshCw, Sparkles, CheckCircle2, SlidersHorizontal, ListChecks } from "lucide-react";
import { OovKpiCards } from "@/components/curator/oov-kpi-cards";
import { OovFilterBar } from "@/components/curator/oov-filter-bar";
import { OovBulkActions } from "@/components/curator/oov-bulk-actions";
import { INITIAL_OOV_CANDIDATES, INITIAL_OOV_METRICS } from "@/services/curator-mock-data";
import { OovCandidate, OovFilterState } from "@/types/curator";

export default function OovQueuePage() {
  const [candidates, setCandidates] = useState<OovCandidate[]>(INITIAL_OOV_CANDIDATES);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filter state
  const [filterState, setFilterState] = useState<OovFilterState>({
    searchQuery: "",
    status: "all",
    confidence: "all",
    sortBy: "date_desc",
  });

  const handleFilterChange = (newState: Partial<OovFilterState>) => {
    setFilterState((prev) => ({ ...prev, ...newState }));
  };

  // Status counts for filter tabs
  const statusCounts = useMemo(() => {
    return {
      all: candidates.length,
      pending: candidates.filter((c) => c.status === "pending").length,
      in_review: candidates.filter((c) => c.status === "in_review").length,
      approved: candidates.filter((c) => c.status === "approved").length,
      rejected: candidates.filter((c) => c.status === "rejected").length,
    };
  }, [candidates]);

  // Filter & sort logic
  const filteredCandidates = useMemo(() => {
    let result = candidates.filter((item) => {
      // 1. Text search
      if (filterState.searchQuery.trim()) {
        const query = filterState.searchQuery.toLowerCase();
        const matchesToken = item.token.toLowerCase().includes(query);
        const matchesReading = item.reading.toLowerCase().includes(query);
        const matchesRomaji = item.romaji.toLowerCase().includes(query);
        const matchesMeaning = item.vietnameseMeaning.toLowerCase().includes(query);
        const matchesVideo = item.videoTitle.toLowerCase().includes(query);
        if (!matchesToken && !matchesReading && !matchesRomaji && !matchesMeaning && !matchesVideo) {
          return false;
        }
      }

      // 2. Status filter
      if (filterState.status !== "all" && item.status !== filterState.status) {
        return false;
      }

      // 3. Confidence filter
      if (filterState.confidence !== "all" && item.confidenceLevel !== filterState.confidence) {
        return false;
      }

      return true;
    });

    // 4. Sorting
    result.sort((a, b) => {
      if (filterState.sortBy === "confidence_desc") {
        return b.confidenceScore - a.confidenceScore;
      }
      if (filterState.sortBy === "frequency_desc") {
        return b.occurrences - a.occurrences;
      }
      return 0; // default order
    });

    return result;
  }, [candidates, filterState]);

  // Bulk actions handlers
  const handleApproveSelected = () => {
    setCandidates((prev) =>
      prev.map((item) =>
        selectedIds.includes(item.id)
          ? { ...item, status: "approved", curatedBy: "Trần Thị Bích", curatedAt: "Vừa xong" }
          : item
      )
    );
    setSelectedIds([]);
  };

  const handleRejectSelected = () => {
    setCandidates((prev) =>
      prev.map((item) =>
        selectedIds.includes(item.id)
          ? {
              ...item,
              status: "rejected",
              rejectionReason: "Lỗi nghe nhầm Whisper ASR (loại bỏ hàng loạt)",
              curatedBy: "Trần Thị Bích",
              curatedAt: "Vừa xong",
            }
          : item
      )
    );
    setSelectedIds([]);
  };

  const handleClearSelection = () => {
    setSelectedIds([]);
  };

  // Toggle selection for testing bulk actions in Part 2
  const toggleSelectAll = () => {
    if (selectedIds.length === filteredCandidates.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredCandidates.map((c) => c.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 600);
  };

  return (
    <div className="space-y-6">
      {/* Page Header (Japanese Typography & Clean Minimalism) */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-2 border-b border-slate-200/60 dark:border-slate-800/60">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#5B8267] dark:text-[#7da78c]">
            <span className="font-japanese tracking-normal">「新語・スラング審査キュー」</span>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <span>Flow 4: OOV Adaptation</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
            Hàng đợi duyệt từ mới &amp; Tiếng lóng
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-3xl">
            Thẩm định và chuẩn hóa các ứng viên từ vựng ngoài từ điển (Out-of-Vocabulary) do Whisper và GiNZA phát hiện trong video trước khi nạp vào Knowledge Base.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131c24] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-all min-h-[44px] shadow-sm disabled:opacity-60"
            title="Làm mới hàng đợi từ mới"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-[#5B8267]" : ""}`} />
            <span>{isRefreshing ? "Đang đồng bộ..." : "Đồng bộ hàng đợi"}</span>
          </button>

          <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/20 text-[#5B8267] dark:text-[#a3c4ad] text-xs font-semibold min-h-[44px]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Auto-Detect Active</span>
          </div>
        </div>
      </div>

      {/* Phần 1: KPI Stats Overview */}
      <OovKpiCards metrics={INITIAL_OOV_METRICS} />

      {/* Phần 2: Thanh công cụ tìm kiếm, Bộ lọc & Thao tác hàng loạt */}
      <div className="space-y-3">
        <OovFilterBar
          filterState={filterState}
          onFilterChange={handleFilterChange}
          statusCounts={statusCounts}
        />

        {/* Bulk Action Bar (Hiển thị khi có dòng được chọn) */}
        <OovBulkActions
          selectedCount={selectedIds.length}
          onApproveSelected={handleApproveSelected}
          onRejectSelected={handleRejectSelected}
          onClearSelection={handleClearSelection}
        />
      </div>

      {/* Preview Phần 2 kết nối với Mock Data (Kiểm tra tương tác trước khi sang Phần 3) */}
      <div className="bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#5B8267]" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              Kết quả bộ lọc ({filteredCandidates.length} từ vựng phù hợp)
            </h3>
          </div>
          <button
            onClick={toggleSelectAll}
            className="text-xs font-semibold text-[#5B8267] hover:underline"
          >
            {selectedIds.length === filteredCandidates.length && filteredCandidates.length > 0
              ? "Bỏ chọn tất cả"
              : `Chọn tất cả (${filteredCandidates.length})`}
          </button>
        </div>

        {/* Quick interactive test chips for Part 2 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredCandidates.map((item) => {
            const isSelected = selectedIds.includes(item.id);

            return (
              <div
                key={item.id}
                onClick={() => toggleSelectOne(item.id)}
                className={`p-3 rounded-xl border cursor-pointer transition-all ${
                  isSelected
                    ? "border-[#5B8267] bg-[#5B8267]/10 dark:bg-[#5B8267]/15 ring-1 ring-[#5B8267]"
                    : "border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-900/40"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-japanese font-bold text-base text-slate-900 dark:text-white">
                        {item.token}
                      </span>
                      <span className="text-[11px] font-japanese text-slate-400">
                        ({item.reading})
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 truncate mt-1">
                      {item.vietnameseMeaning}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => {}}
                    className="w-4 h-4 rounded text-[#5B8267] focus:ring-[#5B8267] mt-1 shrink-0 cursor-pointer"
                  />
                </div>
                <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-200/50 dark:border-slate-800 text-[10px]">
                  <span className="text-slate-400 truncate max-w-[140px]">
                    {item.videoTitle}
                  </span>
                  <span
                    className={`font-bold px-1.5 py-0.5 rounded-full ${
                      item.confidenceScore >= 0.85
                        ? "bg-[#5B8267]/15 text-[#5B8267]"
                        : item.confidenceScore >= 0.6
                        ? "bg-amber-500/15 text-[#E8A33D]"
                        : "bg-rose-500/15 text-rose-500"
                    }`}
                  >
                    AI: {Math.round(item.confidenceScore * 100)}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {filteredCandidates.length === 0 && (
          <div className="text-center py-8 text-xs text-slate-400">
            Không tìm thấy từ vựng nào khớp với bộ lọc hiện tại.
          </div>
        )}
      </div>

      {/* Thông báo tiến độ tiếp theo */}
      <div className="p-6 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700/80 bg-slate-50/50 dark:bg-[#0e161e]/40 text-center space-y-2">
        <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#5B8267]/15 text-[#5B8267]">
          <CheckCircle2 className="w-4 h-4" />
        </div>
        <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">
          [Phần 2 Đã Sẵn Sàng] Bạn có thể thử gõ tìm kiếm, đổi tab trạng thái, lọc độ tin cậy và tick chọn từ để trải nghiệm thanh Thao tác hàng loạt (Bulk Actions).
        </h4>
      </div>
    </div>
  );
}
