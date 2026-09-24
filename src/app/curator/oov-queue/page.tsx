"use client";

import React, { useState, useMemo } from "react";
import { RefreshCw, Sparkles, CheckCircle2, ListChecks } from "lucide-react";
import { OovKpiCards } from "@/components/curator/oov-kpi-cards";
import { OovFilterBar } from "@/components/curator/oov-filter-bar";
import { OovBulkActions } from "@/components/curator/oov-bulk-actions";
import { OovQueueTable } from "@/components/curator/oov-queue-table";
import { INITIAL_OOV_CANDIDATES, INITIAL_OOV_METRICS } from "@/services/curator-mock-data";
import { OovCandidate, OovFilterState, OovMetrics } from "@/types/curator";

export default function OovQueuePage() {
  const [candidates, setCandidates] = useState<OovCandidate[]>(INITIAL_OOV_CANDIDATES);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [inspectedCandidate, setInspectedCandidate] = useState<OovCandidate | null>(null);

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

  // Dynamic metrics updated as curator approves/rejects
  const currentMetrics: OovMetrics = useMemo(() => {
    const pendingCount = candidates.filter((c) => c.status === "pending").length;
    const approvedCount = candidates.filter((c) => c.status === "approved").length;
    const rejectedCount = candidates.filter((c) => c.status === "rejected").length;
    const totalJudged = approvedCount + rejectedCount;
    const precision =
      totalJudged > 0 ? Math.round((approvedCount / totalJudged) * 1000) / 10 : 89.4;

    return {
      totalPending: pendingCount,
      aiPrecisionRate: precision,
      approvedThisWeek: INITIAL_OOV_METRICS.approvedThisWeek + (approvedCount - 1),
      asrArtifactsFiltered: INITIAL_OOV_METRICS.asrArtifactsFiltered + (rejectedCount - 1),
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

  // Selection handlers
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

  // Quick single actions
  const handleQuickApprove = (id: string) => {
    setCandidates((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: "approved", curatedBy: "Trần Thị Bích", curatedAt: "Vừa xong" }
          : item
      )
    );
  };

  const handleQuickReject = (id: string) => {
    setCandidates((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: "rejected",
              rejectionReason: "Lỗi Whisper ASR (loại bỏ trực tiếp)",
              curatedBy: "Trần Thị Bích",
              curatedAt: "Vừa xong",
            }
          : item
      )
    );
  };

  const handleInspect = (candidate: OovCandidate) => {
    setInspectedCandidate(candidate);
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

      {/* Phần 1: KPI Stats Overview (Cập nhật động theo thao tác duyệt) */}
      <OovKpiCards metrics={currentMetrics} />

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

      {/* Phần 3: Bảng dữ liệu hàng đợi duyệt từ (OOV Queue Table) */}
      <OovQueueTable
        candidates={filteredCandidates}
        selectedIds={selectedIds}
        onToggleSelect={toggleSelectOne}
        onToggleSelectAll={toggleSelectAll}
        onInspect={handleInspect}
        onQuickApprove={handleQuickApprove}
        onQuickReject={handleQuickReject}
        isLoading={isRefreshing}
        onRetry={handleRefresh}
      />

      {/* Banner thông báo đã chọn từ để chuẩn bị mở Drawer ở Phần 4 */}
      {inspectedCandidate && (
        <div className="p-4 rounded-2xl bg-[#5B8267]/10 dark:bg-[#5B8267]/15 border border-[#5B8267]/30 flex items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-3">
            <span className="font-japanese font-bold text-lg text-slate-900 dark:text-white">
              {inspectedCandidate.token}
            </span>
            <span className="text-xs text-slate-600 dark:text-slate-300">
              Đang chuẩn bị thẩm định ngữ cảnh từ video: <strong>{inspectedCandidate.videoTitle}</strong>
            </span>
          </div>
          <button
            onClick={() => setInspectedCandidate(null)}
            className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Thông báo tiến độ tiếp theo */}
      <div className="p-6 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700/80 bg-slate-50/50 dark:bg-[#0e161e]/40 text-center space-y-2">
        <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#5B8267]/15 text-[#5B8267]">
          <CheckCircle2 className="w-4 h-4" />
        </div>
        <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">
          [Phần 3 Đã Hoàn Tất] Bảng hàng đợi chuẩn CJK typography, đầy đủ các cột thông tin, tương tác duyệt nhanh/từ chối trực tiếp và 3 trạng thái bất đồng bộ.
        </h4>
      </div>
    </div>
  );
}
