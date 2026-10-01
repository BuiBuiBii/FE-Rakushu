"use client";

import React, { useState, useMemo } from "react";
import { RefreshCw, Sparkles, CheckCircle2, Plus } from "lucide-react";
import { OovKpiCards } from "@/components/curator/oov-kpi-cards";
import { OovFilterBar } from "@/components/curator/oov-filter-bar";
import { OovBulkActions } from "@/components/curator/oov-bulk-actions";
import { OovQueueTable } from "@/components/curator/oov-queue-table";
import { OovContextDrawer } from "@/components/curator/oov-context-drawer";
import { OovManualModal } from "@/components/curator/oov-manual-modal";
import { INITIAL_OOV_CANDIDATES, INITIAL_OOV_METRICS } from "@/services/curator-mock-data";
import { OovCandidate, OovFilterState, OovMetrics } from "@/types/curator";

export default function OovQueuePage() {
  const [candidates, setCandidates] = useState<OovCandidate[]>(INITIAL_OOV_CANDIDATES);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [inspectedCandidate, setInspectedCandidate] = useState<OovCandidate | null>(null);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  // Manual word creation modal state (Flow 4)
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [manualPrefill, setManualPrefill] = useState<{
    token?: string;
    sentenceJa?: string;
    sentenceVi?: string;
    videoTitle?: string;
  }>({});

  // Filter state
  const [filterState, setFilterState] = useState<OovFilterState>({
    searchQuery: "",
    status: "all",
    confidence: "all",
    sortBy: "date_desc",
  });

  const showToast = (message: string) => {
    setFeedbackToast(message);
    setTimeout(() => {
      setFeedbackToast(null);
    }, 4000);
  };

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
    const count = selectedIds.length;
    setCandidates((prev) =>
      prev.map((item) =>
        selectedIds.includes(item.id)
          ? { ...item, status: "approved", curatedBy: "Trần Thị Bích", curatedAt: "Vừa xong" }
          : item
      )
    );
    setSelectedIds([]);
    showToast(`Đã phê duyệt nhanh ${count} mục từ mới vào cơ sở tri thức FTS5!`);
  };

  const handleRejectSelected = () => {
    const count = selectedIds.length;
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
    showToast(`Đã loại bỏ ${count} mục từ do lỗi nhận diện âm thanh ASR.`);
  };

  const handleClearSelection = () => {
    setSelectedIds([]);
  };

  // Quick single actions
  const handleQuickApprove = (id: string) => {
    const target = candidates.find((c) => c.id === id);
    setCandidates((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: "approved", curatedBy: "Trần Thị Bích", curatedAt: "Vừa xong" }
          : item
      )
    );
    showToast(`Đã duyệt mục từ 「${target?.token || ""}」 vào từ điển!`);
  };

  const handleQuickReject = (id: string) => {
    const target = candidates.find((c) => c.id === id);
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
    showToast(`Đã đánh dấu loại bỏ 「${target?.token || ""}」.`);
  };

  const handleInspect = (candidate: OovCandidate) => {
    setInspectedCandidate(candidate);
  };

  // Drawer handlers
  const handleDrawerSaveAndApprove = (updated: OovCandidate) => {
    setCandidates((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
    setInspectedCandidate(null);
    showToast(`Đã chuẩn hóa và nạp thành công từ 「${updated.token}」 vào hệ thống!`);
  };

  const handleDrawerReject = (id: string, reason: string) => {
    const target = candidates.find((c) => c.id === id);
    setCandidates((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: "rejected",
              rejectionReason: reason,
              curatedBy: "Trần Thị Bích",
              curatedAt: "Vừa xong",
            }
          : item
      )
    );
    setInspectedCandidate(null);
    showToast(`Đã từ chối từ 「${target?.token || ""}」 (Lý do: ${reason}).`);
  };

  const handleDrawerMerge = (id: string, targetToken: string) => {
    const source = candidates.find((c) => c.id === id);
    setCandidates((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: "approved",
              nuanceNotes: `(Đã gộp vào từ gốc: ${targetToken}) - ${item.nuanceNotes || ""}`,
              curatedBy: "Trần Thị Bích",
              curatedAt: "Vừa xong",
            }
          : item
      )
    );
    setInspectedCandidate(null);
    showToast(`Đã gộp biến thể 「${source?.token || ""}」 vào mục từ gốc 「${targetToken}」.`);
  };

  const handleOpenManualModal = (prefill?: {
    token?: string;
    sentenceJa?: string;
    sentenceVi?: string;
    videoTitle?: string;
  }) => {
    setManualPrefill(prefill || {});
    setIsManualModalOpen(true);
  };

  const handleSaveManualCandidate = (newCandidate: OovCandidate) => {
    setCandidates((prev) => [newCandidate, ...prev]);
    showToast(`Đã nạp thành công từ mới「${newCandidate.token}」vào tri thức hệ thống!`);
  };

  const handleRejectAndCreateManual = (candidate: OovCandidate, reason: string) => {
    handleDrawerReject(candidate.id, reason);
    handleOpenManualModal({
      token: candidate.token,
      sentenceJa: candidate.context.sentenceJa,
      sentenceVi: candidate.context.sentenceVi,
      videoTitle: candidate.videoTitle,
    });
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      showToast("Đã đồng bộ lại hàng đợi từ vựng mới nhất.");
    }, 600);
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {feedbackToast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-700/80 animate-in fade-in slide-in-from-bottom-4">
          <div className="w-5 h-5 rounded-full bg-[#5B8267] flex items-center justify-center text-white shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-semibold">{feedbackToast}</span>
        </div>
      )}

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
            type="button"
            onClick={() => handleOpenManualModal()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold shadow-md shadow-[#5B8267]/25 transition-all min-h-[44px]"
            title="Thêm thủ công từ mới phát hiện trong video"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm từ thủ công</span>
          </button>

          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131c24] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-all min-h-[44px] shadow-sm disabled:opacity-60"
            title="Làm mới hàng đợi từ mới"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-[#5B8267]" : ""}`} />
            <span>{isRefreshing ? "Đang đồng bộ..." : "Đồng bộ hàng đợi"}</span>
          </button>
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

      {/* Phần 4: Drawer Thẩm định ngữ cảnh & Chỉnh sửa hình thái từ vựng */}
      <OovContextDrawer
        isOpen={!!inspectedCandidate}
        candidate={inspectedCandidate}
        onClose={() => setInspectedCandidate(null)}
        onSaveAndApprove={handleDrawerSaveAndApprove}
        onReject={handleDrawerReject}
        onMerge={handleDrawerMerge}
        onRejectAndCreateManual={handleRejectAndCreateManual}
      />

      {/* Phần 5: Modal thêm từ vựng thủ công (Flow 4 Manual Fallback) */}
      <OovManualModal
        isOpen={isManualModalOpen}
        initialToken={manualPrefill.token}
        initialContextJa={manualPrefill.sentenceJa}
        initialContextVi={manualPrefill.sentenceVi}
        initialVideoTitle={manualPrefill.videoTitle}
        onClose={() => setIsManualModalOpen(false)}
        onSubmit={handleSaveManualCandidate}
      />
    </div>
  );
}
