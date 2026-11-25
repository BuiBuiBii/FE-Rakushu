"use client";

/**
 * OovTabContent – reusable self-contained OOV queue management component.
 * Used by:
 *  - /curator/oov-queue     (standalone page)
 *  - /curator/knowledge     (embedded in Tab 1)
 *
 * Props:
 *  - initialCandidateId?: string  – deep-link: auto-open inspector drawer for this id
 *  - onPendingCountChange?: (n: number) => void  – parent KPI sync callback
 */

import React, { useState, useMemo, useEffect } from "react";
import {
  RefreshCw,
  Plus,
  CheckCircle2,
  BarChart3,
  Clock,
  Sparkles,
  XCircle,
} from "lucide-react";
import { OovFilterBar } from "@/components/curator/oov-filter-bar";
import { OovQueueTable } from "@/components/curator/oov-queue-table";
import { OovContextDrawer } from "@/components/curator/oov-context-drawer";
import { OovManualModal } from "@/components/curator/oov-manual-modal";
import {
  INITIAL_OOV_CANDIDATES,
  INITIAL_OOV_METRICS,
  getStoredOovCandidates,
  saveStoredOovCandidates,
} from "@/services/curator-mock-data";
import type { OovCandidate, OovFilterState } from "@/types/curator";

interface OovTabContentProps {
  /** Auto-open the inspector drawer for a given candidate id (deep-link). */
  initialCandidateId?: string;
  /** Called whenever the pending-review count changes so the parent can update KPI cards. */
  onPendingCountChange?: (count: number) => void;
  /** Called when candidates are approved/promoted to dictionary to sync dictionary count across tabs. */
  onPromoteToDictionary?: (count: number) => void;
  /** Called when entering or exiting the in-page OOV Curation Studio to toggle parent headers/tabs/KPIs. */
  onStudioActiveChange?: (isActive: boolean) => void;
}

export const OovTabContent: React.FC<OovTabContentProps> = ({
  initialCandidateId,
  onPendingCountChange,
  onPromoteToDictionary,
  onStudioActiveChange,
}) => {
  const [candidates, setCandidates] = useState<OovCandidate[]>(() => {
    return getStoredOovCandidates();
  });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [inspectedCandidate, setInspectedCandidate] = useState<OovCandidate | null>(null);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  // Notify parent that full studio is not hijacking the view
  useEffect(() => {
    onStudioActiveChange?.(false);
  }, [onStudioActiveChange]);

  // ── Sync with storage and cross-window events ─────────────────────
  useEffect(() => {
    const handleSync = () => {
      setCandidates(getStoredOovCandidates());
    };
    window.addEventListener("focus", handleSync);
    window.addEventListener("rakushu:oov-updated", handleSync);
    return () => {
      window.removeEventListener("focus", handleSync);
      window.removeEventListener("rakushu:oov-updated", handleSync);
    };
  }, []);

  useEffect(() => {
    saveStoredOovCandidates(candidates);
  }, [candidates]);

  // Manual word creation modal state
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

  // ── Deep-link: auto-open drawer for initialCandidateId ────────────
  useEffect(() => {
    if (!initialCandidateId) return;
    const match = candidates.find((c) => c.id === initialCandidateId);
    if (match) {
      setInspectedCandidate(match);
    }
  }, [initialCandidateId, candidates]);

  // ── Notify parent of pending count ────────────────────────────────
  const pendingCount = useMemo(
    () => candidates.filter((c) => c.status === "pending").length,
    [candidates]
  );

  useEffect(() => {
    onPendingCountChange?.(pendingCount);
  }, [pendingCount, onPendingCountChange]);

  // ── Toast ─────────────────────────────────────────────────────────
  const showToast = (message: string) => {
    setFeedbackToast(message);
    setTimeout(() => setFeedbackToast(null), 4000);
  };

  // ── Filter change ─────────────────────────────────────────────────
  const handleFilterChange = (newState: Partial<OovFilterState>) => {
    setFilterState((prev) => ({ ...prev, ...newState }));
  };

  // ── Counts ────────────────────────────────────────────────────────
  const statusCounts = useMemo(() => ({
    all:       candidates.length,
    pending:   candidates.filter((c) => c.status === "pending").length,
    in_review: candidates.filter((c) => c.status === "in_review").length,
    approved:  candidates.filter((c) => c.status === "approved").length,
    rejected:  candidates.filter((c) => c.status === "rejected").length,
  }), [candidates]);

  // Urgent count: pending candidates with confidence >= 0.85 or occurrences >= 10
  const urgentCount = useMemo(
    () => candidates.filter((c) => c.status === "pending" && (c.confidenceScore >= 0.85 || c.occurrences >= 10)).length,
    [candidates]
  );

  // Month-to-date stats
  const approvedMonthCount = useMemo(
    () => candidates.filter((c) => c.status === "approved").length + 78,
    [candidates]
  );

  const rejectedMonthCount = useMemo(
    () => candidates.filter((c) => c.status === "rejected").length + 11,
    [candidates]
  );

  const completionRate = Math.round(
    (approvedMonthCount / (approvedMonthCount + rejectedMonthCount + (statusCounts.pending || 1))) * 100
  );

  // ── Filtered & sorted list ────────────────────────────────────────
  const filteredCandidates = useMemo(() => {
    let result = candidates.filter((item) => {
      if (filterState.searchQuery.trim()) {
        const q = filterState.searchQuery.toLowerCase();
        const hit =
          item.token.toLowerCase().includes(q) ||
          item.reading.toLowerCase().includes(q) ||
          item.romaji.toLowerCase().includes(q) ||
          item.vietnameseMeaning.toLowerCase().includes(q) ||
          item.videoTitle.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (filterState.status !== "all" && item.status !== filterState.status) return false;
      if (filterState.confidence !== "all" && item.confidenceLevel !== filterState.confidence) return false;
      return true;
    });
    result.sort((a, b) => {
      if (filterState.sortBy === "confidence_desc") return b.confidenceScore - a.confidenceScore;
      if (filterState.sortBy === "frequency_desc")  return b.occurrences - a.occurrences;
      return 0;
    });
    return result;
  }, [candidates, filterState]);

  // ── Selection ─────────────────────────────────────────────────────
  const toggleSelectAll = () => {
    setSelectedIds(
      selectedIds.length === filteredCandidates.length ? [] : filteredCandidates.map((c) => c.id)
    );
  };
  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]);
  };

  // ── Bulk actions ──────────────────────────────────────────────────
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
    onPromoteToDictionary?.(count);
    showToast(`Đã phê duyệt nhanh ${count} mục từ mới vào cơ sở tri thức FTS5!`);
  };

  const handleRejectSelected = () => {
    const count = selectedIds.length;
    setCandidates((prev) =>
      prev.map((item) =>
        selectedIds.includes(item.id)
          ? { ...item, status: "rejected", rejectionReason: "Lỗi nghe nhầm Whisper ASR (loại bỏ hàng loạt)", curatedBy: "Trần Thị Bích", curatedAt: "Vừa xong" }
          : item
      )
    );
    setSelectedIds([]);
    showToast(`Đã loại bỏ ${count} mục từ do lỗi nhận diện âm thanh ASR.`);
  };

  const handleClearSelection = () => setSelectedIds([]);

  // ── Single actions ────────────────────────────────────────────────
  const handleQuickApprove = (id: string) => {
    const target = candidates.find((c) => c.id === id);
    setCandidates((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: "approved", curatedBy: "Trần Thị Bích", curatedAt: "Vừa xong" } : item
      )
    );
    onPromoteToDictionary?.(1);
    showToast(`Đã duyệt mục từ 「${target?.token || ""}」 vào từ điển!`);
  };

  const handleQuickReject = (id: string) => {
    const target = candidates.find((c) => c.id === id);
    setCandidates((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: "rejected", rejectionReason: "Lỗi Whisper ASR (loại bỏ trực tiếp)", curatedBy: "Trần Thị Bích", curatedAt: "Vừa xong" }
          : item
      )
    );
    showToast(`Đã đánh dấu loại bỏ 「${target?.token || ""}」.`);
  };

  const handleInspect = (candidate: OovCandidate) => setInspectedCandidate(candidate);

  // ── Drawer handlers ───────────────────────────────────────────────
  const handleDrawerSaveAndApprove = (updated: OovCandidate) => {
    setCandidates((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    setInspectedCandidate(null);
    onPromoteToDictionary?.(1);
    showToast(`Đã chuẩn hóa và nạp thành công từ 「${updated.token}」 vào hệ thống!`);
  };

  const handleDrawerReject = (id: string, reason: string) => {
    const target = candidates.find((c) => c.id === id);
    setCandidates((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: "rejected", rejectionReason: reason, curatedBy: "Trần Thị Bích", curatedAt: "Vừa xong" }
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
          ? { ...item, status: "approved", nuanceNotes: `(Đã gộp vào từ gốc: ${targetToken}) - ${item.nuanceNotes || ""}`, curatedBy: "Trần Thị Bích", curatedAt: "Vừa xong" }
          : item
      )
    );
    setInspectedCandidate(null);
    showToast(`Đã gộp biến thể 「${source?.token || ""}」 vào mục từ gốc 「${targetToken}」.`);
  };

  // ── Manual modal ──────────────────────────────────────────────────
  const handleOpenManualModal = (prefill?: { token?: string; sentenceJa?: string; sentenceVi?: string; videoTitle?: string }) => {
    setManualPrefill(prefill || {});
    setIsManualModalOpen(true);
  };

  const handleSaveManualCandidate = (newCandidate: OovCandidate) => {
    const withCategory = {
      ...newCandidate,
      categoryCode: newCandidate.categoryCode || "vlog",
    };
    setCandidates((prev) => [withCategory, ...prev]);
    if (newCandidate.status === "approved") {
      onPromoteToDictionary?.(1);
    }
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

  // ── Refresh ───────────────────────────────────────────────────────
  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setCandidates(getStoredOovCandidates());
      setIsRefreshing(false);
      showToast("Đã đồng bộ lại hàng đợi từ vựng mới nhất từ hệ thống video.");
    }, 500);
  };

  // ── Render ────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      {/* Toast */}
      {feedbackToast && (
        <div className="fixed bottom-6 right-6 z-[70] flex items-center gap-2.5 px-4 py-3 bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-700/80">
          <div className="w-5 h-5 rounded-full bg-[#5B8267] flex items-center justify-center text-white shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-semibold">{feedbackToast}</span>
        </div>
      )}

      {/* ── 1. KHỐI THỐNG KÊ TỔNG QUAN OOV (Overview / Curation Metrics) ── */}
      <div className="space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#5B8267]" />
              <span>Thống kê Thẩm định Từ mới OOV</span>
              <span className="text-xs px-2 py-0.5 rounded-full font-mono bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45">
                Tháng này
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Theo dõi khối lượng từ vựng trích xuất từ ASR, tỷ lệ nâng cấp nạp từ điển và từ rác bị loại bỏ
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs bg-slate-50 dark:bg-[#131c24] px-3 py-1.5 rounded-xl border border-slate-200/80 dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400">Tiến độ tháng:</span>
            <div className="w-24 bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
              <div
                className="bg-[#5B8267] h-full rounded-full transition-all"
                style={{ width: `${completionRate}%` }}
              />
            </div>
            <span className="font-mono font-bold text-[#5B8267]">{completionRate}%</span>
          </div>
        </div>

        {/* 4 Cards Thống kê OOV */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Chờ thẩm định */}
          <div className="rounded-2xl bg-white dark:bg-[#151f28] p-4 border border-amber-300/60 dark:border-amber-700/50 shadow-xs flex flex-col justify-between space-y-3 transition-all hover:border-amber-400">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Chờ thẩm định (Pending)
              </span>
              <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">
                {statusCounts.pending}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {statusCounts.in_review > 0
                  ? `${statusCounts.in_review} từ đang mở xem xét`
                  : "Khối lượng đang chờ xử lý"}
              </p>
            </div>
          </div>

          {/* Card 2: Ưu tiên gấp / AI tin cậy cao */}
          <div className="rounded-2xl bg-white dark:bg-[#151f28] p-4 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-3 transition-all hover:border-[#5B8267]/50">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Ưu tiên gấp (High AI)
              </span>
              <div className="w-7 h-7 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono text-purple-600 dark:text-purple-400">
                {urgentCount}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                AI tin cậy ≥ 85% hoặc xuất hiện nhiều
              </p>
            </div>
          </div>

          {/* Card 3: Đã nâng cấp vào từ điển */}
          <div className="rounded-2xl bg-white dark:bg-[#151f28] p-4 border border-[#5B8267]/40 dark:border-[#5B8267]/40 shadow-xs flex flex-col justify-between space-y-3 transition-all hover:border-[#5B8267]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Đã nạp vào từ điển (Enhanced)
              </span>
              <div className="w-7 h-7 rounded-lg bg-[#5B8267]/15 text-[#5B8267] dark:text-[#a3c4ad] flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono text-[#5B8267] dark:text-[#b5dec0]">
                {approvedMonthCount}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Nạp thành công vào Master Dictionary
              </p>
            </div>
          </div>

          {/* Card 4: Đã loại bỏ / Bác bỏ */}
          <div className="rounded-2xl bg-white dark:bg-[#151f28] p-4 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-3 transition-all hover:border-rose-400">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Đã loại bỏ (Discarded)
              </span>
              <div className="w-7 h-7 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                <XCircle className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono text-slate-700 dark:text-slate-300">
                {rejectedMonthCount}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Từ rác, lỗi ASR hoặc không đạt chuẩn
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. KHÔNG GIAN LÀM VIỆC THẨM ĐỊNH (Curation Workspace & Details) ── */}
      <div className="pt-2 border-t border-slate-200/90 dark:border-slate-800 space-y-4">
        {/* Workspace Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-[#5B8267]" />
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              Không gian xử lý danh sách hàng đợi (Details Workspace)
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131c24] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-[#5B8267]" : ""}`} />
              {isRefreshing ? "Đang đồng bộ..." : "Đồng bộ từ video"}
            </button>
          </div>
        </div>

        {/* Filter bar */}
        <div className="space-y-2">
          <OovFilterBar
            filterState={filterState}
            onFilterChange={handleFilterChange}
            statusCounts={statusCounts}
          />
        </div>

        {/* Table & Cards (Mỗi từ hiển thị một thẻ thoáng đãng) */}
        <OovQueueTable
          candidates={filteredCandidates}
          onInspect={handleInspect}
          onQuickApprove={handleQuickApprove}
          onQuickReject={handleQuickReject}
          isLoading={isRefreshing}
          onRetry={handleRefresh}
        />
      </div>

      {/* Context drawer */}
      <OovContextDrawer
        isOpen={!!inspectedCandidate}
        candidate={inspectedCandidate}
        onClose={() => setInspectedCandidate(null)}
        onSaveAndApprove={handleDrawerSaveAndApprove}
        onReject={handleDrawerReject}
        onMerge={handleDrawerMerge}
        onRejectAndCreateManual={handleRejectAndCreateManual}
      />

      {/* Manual modal */}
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
};

// Keep INITIAL_OOV_METRICS accessible to consumers that need the baseline value
export { INITIAL_OOV_METRICS };
