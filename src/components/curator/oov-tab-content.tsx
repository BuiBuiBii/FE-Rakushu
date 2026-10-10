"use client";

/**
 * OovTabContent – reusable self-contained OOV queue management component.
 * Used by:
 *  - /curator/knowledge (embedded in Tab 1)
 */

import React, { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, Plus, CheckCircle2, ArrowLeft } from "lucide-react";
import { OovFilterBar } from "@/components/curator/oov-filter-bar";
import { OovBulkActions } from "@/components/curator/oov-bulk-actions";
import { OovQueueTable } from "@/components/curator/oov-queue-table";
import { OovManualModal } from "@/components/curator/oov-manual-modal";
import { OovContextDrawer } from "@/components/curator/oov-context-drawer";
import { OovCategoryView } from "@/components/curator/oov-category-view";
import {
  getStoredOovCandidates,
  updateStoredOovCandidate,
  saveStoredOovCandidates,
  INITIAL_OOV_CANDIDATES,
  INITIAL_OOV_METRICS,
} from "@/services/curator-mock-data";
import { INITIAL_CATEGORIES_DATA } from "@/services/curator-categories-data";
import type { OovCandidate, OovFilterState } from "@/types/curator";

interface OovTabContentProps {
  /** Auto-open review page for a given candidate id (deep-link). */
  initialCandidateId?: string;
  /** Called whenever the pending-review count changes so the parent can update KPI cards. */
  onPendingCountChange?: (count: number) => void;
  /** Called when candidates are approved/promoted to dictionary to sync dictionary count across tabs. */
  onPromoteToDictionary?: (count: number) => void;
}

export const OovTabContent: React.FC<OovTabContentProps> = ({
  initialCandidateId,
  onPendingCountChange,
  onPromoteToDictionary,
}) => {
  const router = useRouter();
  const [candidates, setCandidates] = useState<OovCandidate[]>(INITIAL_OOV_CANDIDATES);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  // ── Category-first Navigation State ─────────────────────────────────────────
  const [selectedCategoryCode, setSelectedCategoryCode] = useState<string | null>(null);
  const [categorySearchQuery, setCategorySearchQuery] = useState<string>("");

  // Load stored candidates on mount
  useEffect(() => {
    const list = getStoredOovCandidates();
    setCandidates(list);
  }, []);

  // Inspection Drawer State (Trang thẩm định ngữ cảnh video cũ)
  const [inspectedCandidate, setInspectedCandidate] = useState<OovCandidate | null>(null);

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

  // ── Deep-link: open inspection drawer for initialCandidateId ────────────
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

  // ── Find active category details ──────────────────────────────────
  const activeCategory = useMemo(() => {
    if (!selectedCategoryCode) return null;
    return (
      INITIAL_CATEGORIES_DATA.find((c) => c.code === selectedCategoryCode) ||
      INITIAL_CATEGORIES_DATA[0]
    );
  }, [selectedCategoryCode]);

  // ── Candidates filtered by active category ────────────────────────
  const currentCategoryCandidates = useMemo(() => {
    if (!selectedCategoryCode) {
      return candidates;
    }
    return candidates.filter(
      (c) => (c.categoryCode || "vlog") === selectedCategoryCode
    );
  }, [candidates, selectedCategoryCode]);

  // ── Counts ────────────────────────────────────────────────────────
  const statusCounts = useMemo(() => ({
    all:       currentCategoryCandidates.length,
    pending:   currentCategoryCandidates.filter((c) => c.status === "pending").length,
    in_review: currentCategoryCandidates.filter((c) => c.status === "in_review").length,
    approved:  currentCategoryCandidates.filter((c) => c.status === "approved").length,
    rejected:  currentCategoryCandidates.filter((c) => c.status === "rejected").length,
  }), [currentCategoryCandidates]);

  // ── Filtered & sorted list ────────────────────────────────────────
  const filteredCandidates = useMemo(() => {
    let result = currentCategoryCandidates.filter((item) => {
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
  }, [currentCategoryCandidates, filterState]);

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
    const updated = candidates.map((item) =>
      selectedIds.includes(item.id)
        ? { ...item, status: "approved" as const, curatedBy: "Trần Thị Bích", curatedAt: "Vừa xong" }
        : item
    );
    saveStoredOovCandidates(updated);
    setCandidates(updated);
    setSelectedIds([]);
    onPromoteToDictionary?.(count);
    showToast(`Đã phê duyệt nhanh ${count} mục từ mới vào cơ sở tri thức FTS5!`);
  };

  const handleRejectSelected = () => {
    const count = selectedIds.length;
    const updated = candidates.map((item) =>
      selectedIds.includes(item.id)
        ? {
            ...item,
            status: "rejected" as const,
            rejectionReason: "Lỗi nghe nhầm Whisper ASR (loại bỏ hàng loạt)",
            curatedBy: "Trần Thị Bích",
            curatedAt: "Vừa xong",
          }
        : item
    );
    saveStoredOovCandidates(updated);
    setCandidates(updated);
    setSelectedIds([]);
    showToast(`Đã loại bỏ ${count} mục từ do lỗi nhận diện âm thanh ASR.`);
  };

  const handleClearSelection = () => setSelectedIds([]);

  // Open inspection drawer
  const handleInspect = (candidate: OovCandidate) => {
    setInspectedCandidate(candidate);
  };

  // Drawer Decision 1: Lưu & Phê duyệt vào từ điển
  const handleSaveAndApprove = (updated: OovCandidate) => {
    const nextList = updateStoredOovCandidate(updated);
    setCandidates(nextList);
    setInspectedCandidate(null);
    onPromoteToDictionary?.(1);
    showToast(`Đã chuẩn hóa & phê duyệt từ「${updated.token}」vào từ điển chính thức!`);
  };

  // Drawer Decision 2: Từ chối (Lỗi Whisper ASR / không phù hợp)
  const handleReject = (id: string, reason: string) => {
    const target = candidates.find((c) => c.id === id);
    if (!target) return;
    const updated = {
      ...target,
      status: "rejected" as const,
      rejectionReason: reason,
      curatedBy: "Trần Thị Bích",
      curatedAt: "Vừa xong",
    };
    const nextList = updateStoredOovCandidate(updated);
    setCandidates(nextList);
    setInspectedCandidate(null);
    showToast(`Đã loại bỏ từ「${target.token}」(Lý do: ${reason}).`);
  };

  // Drawer Decision 3: Gộp biến thể vào từ gốc
  const handleMerge = (id: string, targetToken: string) => {
    const target = candidates.find((c) => c.id === id);
    if (!target) return;
    const updated = {
      ...target,
      status: "approved" as const,
      dictionaryForm: targetToken,
      nuanceNotes: `Đã gộp vào từ gốc: ${targetToken}`,
      curatedBy: "Trần Thị Bích",
      curatedAt: "Vừa xong",
    };
    const nextList = updateStoredOovCandidate(updated);
    setCandidates(nextList);
    setInspectedCandidate(null);
    onPromoteToDictionary?.(1);
    showToast(`Đã gộp biến thể「${target.token}」vào mục từ「${targetToken}」!`);
  };

  // Drawer Decision 4: Từ chối và chuyển sang thêm thủ công
  const handleRejectAndCreateManual = (candidate: OovCandidate, reason: string) => {
    handleReject(candidate.id, reason);
    handleOpenManualModal({
      token: candidate.token,
      sentenceJa: candidate.context.sentenceJa,
      sentenceVi: candidate.context.sentenceVi,
      videoTitle: candidate.videoTitle,
    });
  };

  // ── Manual modal ──────────────────────────────────────────────────
  const handleOpenManualModal = (prefill?: { token?: string; sentenceJa?: string; sentenceVi?: string; videoTitle?: string }) => {
    setManualPrefill(prefill || {});
    setIsManualModalOpen(true);
  };

  const handleSaveManualCandidate = (newCandidate: OovCandidate) => {
    const withCategory = {
      ...newCandidate,
      categoryCode: selectedCategoryCode || newCandidate.categoryCode || "vlog",
    };
    const nextList = updateStoredOovCandidate(withCategory);
    setCandidates(nextList);
    if (newCandidate.status === "approved") {
      onPromoteToDictionary?.(1);
    }
    showToast(`Đã nạp thành công từ mới「${newCandidate.token}」vào tri thức hệ thống!`);
  };

  // ── Refresh ───────────────────────────────────────────────────────
  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      const stored = getStoredOovCandidates();
      setCandidates(stored);
      setIsRefreshing(false);
      showToast("Đã đồng bộ lại hàng đợi từ vựng mới nhất.");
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

      {/* ══════════════════════════════════════════════════════════════════════════
          TẦNG 1: XẾP THEO THỂ LOẠI (CATEGORY OVERVIEW - TẦNG NGOÀI)
          ══════════════════════════════════════════════════════════════════════════ */}
      {selectedCategoryCode === null && (
        <div className="space-y-6">
          <OovCategoryView
            candidates={candidates}
            onSelectCategory={(catCode) => {
              setSelectedCategoryCode(catCode);
              setSelectedIds([]);
            }}
            searchQuery={categorySearchQuery}
            onSearchChange={setCategorySearchQuery}
          />
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════════
          TẦNG 2: DUYỆT TỪ BÊN TRONG 1 THỂ LOẠI (TẦNG TRONG)
          ══════════════════════════════════════════════════════════════════════════ */}
      {selectedCategoryCode !== null && (
        <div className="space-y-5 animate-in fade-in duration-200">
          {/* Navigation Bar: Quay lại Thể loại + Bộ chuyển thể loại nhanh */}
          <div className="p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategoryCode(null);
                  setSelectedIds([]);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Quay lại các Thể loại</span>
              </button>

              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">|</span>

              {activeCategory && (
                <div className="flex items-center gap-2">
                  <span
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-sm shadow-sm"
                    style={{
                      backgroundColor: `${activeCategory.badgeColor}22` || "#5B826722",
                    }}
                  >
                    {activeCategory.icon || "🏷️"}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      {activeCategory.nameVi}
                    </span>
                    <span className="text-xs font-japanese text-slate-400 font-medium">
                      ({activeCategory.nameJa})
                    </span>
                  </div>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/25">
                    {currentCategoryCandidates.length} từ
                  </span>
                </div>
              )}
            </div>

            {/* Quick Category Switcher Pills (Without 'Tất cả') */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider shrink-0 mr-1">
                Đổi thể loại:
              </span>
              {INITIAL_CATEGORIES_DATA.map((cat) => {
                const isCurrent = selectedCategoryCode === cat.code;
                const count = candidates.filter((c) => (c.categoryCode || "vlog") === cat.code).length;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategoryCode(cat.code);
                      setSelectedIds([]);
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                      isCurrent
                        ? "bg-[#5B8267] text-white shadow-sm font-semibold"
                        : "bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    <span>{cat.icon}</span>
                    <span>{cat.nameVi.split(" ")[0]}</span>
                    <span className={`text-[10px] px-1 rounded-full ${isCurrent ? "bg-white/20" : "bg-black/10 dark:bg-white/10"}`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {statusCounts.pending > 0
                  ? `${statusCounts.pending} từ đang chờ duyệt${statusCounts.in_review > 0 ? ` • ${statusCounts.in_review} đang xem xét` : ""}`
                  : "Không còn từ nào chờ duyệt trong mục này ✓"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenManualModal()}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold shadow transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Thêm từ thủ công
              </button>
              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131c24] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-[#5B8267]" : ""}`} />
                {isRefreshing ? "Đang đồng bộ..." : "Đồng bộ"}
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
            <OovBulkActions
              selectedCount={selectedIds.length}
              onApproveSelected={handleApproveSelected}
              onRejectSelected={handleRejectSelected}
              onClearSelection={handleClearSelection}
            />
          </div>

          {/* Table */}
          <OovQueueTable
            candidates={filteredCandidates}
            selectedIds={selectedIds}
            onToggleSelect={toggleSelectOne}
            onToggleSelectAll={toggleSelectAll}
            onInspect={handleInspect}
            isLoading={isRefreshing}
            onRetry={handleRefresh}
          />
        </div>
      )}

      {/* Trang thẩm định cũ (Modal Context Drawer) */}
      <OovContextDrawer
        isOpen={!!inspectedCandidate}
        candidate={inspectedCandidate}
        onClose={() => setInspectedCandidate(null)}
        onSaveAndApprove={handleSaveAndApprove}
        onReject={handleReject}
        onMerge={handleMerge}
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
