"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  RefreshCw,
  Sparkles,
  CheckCircle2,
  Plus,
  ArrowLeft,
  Layers,
  Tag,
  ChevronRight,
  Filter,
} from "lucide-react";
import { OovKpiCards } from "@/components/curator/oov-kpi-cards";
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
import { OovCandidate, OovFilterState, OovMetrics } from "@/types/curator";

function OovQueueContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get("category");

  const [candidates, setCandidates] = useState<OovCandidate[]>(INITIAL_OOV_CANDIDATES);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  // ── Category Navigation State ───────────────────────────────────────────────
  // selectedCategoryCode: null = overview grid, "anime" / "vlog" / ... = detail view
  const [selectedCategoryCode, setSelectedCategoryCode] = useState<string | null>(
    categoryParam || null
  );
  const [categorySearchQuery, setCategorySearchQuery] = useState<string>("");

  // Sync with URL query parameter
  useEffect(() => {
    if (categoryParam) {
      setSelectedCategoryCode(categoryParam);
    } else {
      setSelectedCategoryCode(null);
    }
  }, [categoryParam]);

  // Load stored candidates on mount
  useEffect(() => {
    const list = getStoredOovCandidates();
    setCandidates(list);
  }, []);

  // Inspection Drawer State (Trang thẩm định ngữ cảnh video cũ)
  const [inspectedCandidate, setInspectedCandidate] = useState<OovCandidate | null>(null);

  // Manual word creation modal state (Flow 4)
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [manualPrefill, setManualPrefill] = useState<{
    token?: string;
    sentenceJa?: string;
    sentenceVi?: string;
    videoTitle?: string;
  }>({});

  // Filter state for words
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

  // Find active category details
  const activeCategory = useMemo(() => {
    if (!selectedCategoryCode) return null;
    return (
      INITIAL_CATEGORIES_DATA.find((c) => c.code === selectedCategoryCode) ||
      INITIAL_CATEGORIES_DATA[0]
    );
  }, [selectedCategoryCode]);

  // Candidates filtered by active category
  const currentCategoryCandidates = useMemo(() => {
    if (!selectedCategoryCode) {
      return candidates;
    }
    return candidates.filter(
      (c) => (c.categoryCode || "vlog") === selectedCategoryCode
    );
  }, [candidates, selectedCategoryCode]);

  // Status counts for filter tabs
  const statusCounts = useMemo(() => {
    return {
      all: currentCategoryCandidates.length,
      pending: currentCategoryCandidates.filter((c) => c.status === "pending").length,
      in_review: currentCategoryCandidates.filter((c) => c.status === "in_review").length,
      approved: currentCategoryCandidates.filter((c) => c.status === "approved").length,
      rejected: currentCategoryCandidates.filter((c) => c.status === "rejected").length,
    };
  }, [currentCategoryCandidates]);

  // Dynamic metrics updated as curator approves/rejects
  const currentMetrics: OovMetrics = useMemo(() => {
    const list = currentCategoryCandidates;
    const pendingCount = list.filter((c) => c.status === "pending").length;
    const approvedCount = list.filter((c) => c.status === "approved").length;
    const rejectedCount = list.filter((c) => c.status === "rejected").length;
    const totalJudged = approvedCount + rejectedCount;
    const precision =
      totalJudged > 0 ? Math.round((approvedCount / totalJudged) * 1000) / 10 : 91.5;

    return {
      totalPending: pendingCount,
      aiPrecisionRate: precision,
      approvedThisWeek: INITIAL_OOV_METRICS.approvedThisWeek + (approvedCount - 1),
      asrArtifactsFiltered: INITIAL_OOV_METRICS.asrArtifactsFiltered + (rejectedCount - 1),
    };
  }, [currentCategoryCandidates]);

  // Filter & sort logic for words list
  const filteredCandidates = useMemo(() => {
    let result = currentCategoryCandidates.filter((item) => {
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
      return 0;
    });

    return result;
  }, [currentCategoryCandidates, filterState]);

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

  const handleClearSelection = () => {
    setSelectedIds([]);
  };

  // Bulk actions handlers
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
    showToast(`Đã phê duyệt nhanh ${count} mục từ mới vào cơ sở tri thức FTS5!`);
  };

  const handleRejectSelected = () => {
    const count = selectedIds.length;
    const updated = candidates.map((item) =>
      selectedIds.includes(item.id)
        ? {
            ...item,
            status: "rejected" as const,
            rejectionReason: "Từ chối hàng loạt (lỗi Whisper ASR / không phù hợp)",
            curatedBy: "Trần Thị Bích",
            curatedAt: "Vừa xong",
          }
        : item
    );
    saveStoredOovCandidates(updated);
    setCandidates(updated);
    setSelectedIds([]);
    showToast(`Đã loại bỏ ${count} mục từ không đạt chuẩn.`);
  };

  // Open inspection drawer
  const handleInspect = (candidate: OovCandidate) => {
    setInspectedCandidate(candidate);
  };

  // Drawer Decision 1: Lưu & Phê duyệt vào từ điển
  const handleSaveAndApprove = (updated: OovCandidate) => {
    const nextList = updateStoredOovCandidate(updated);
    setCandidates(nextList);
    setInspectedCandidate(null);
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
    const withCategory = {
      ...newCandidate,
      categoryCode: selectedCategoryCode || newCandidate.categoryCode || "vlog",
    };
    const nextList = updateStoredOovCandidate(withCategory);
    setCandidates(nextList);
    showToast(`Đã nạp thành công từ mới「${newCandidate.token}」vào tri thức hệ thống!`);
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      const stored = getStoredOovCandidates();
      setCandidates(stored);
      setIsRefreshing(false);
      showToast("Đã đồng bộ lại hàng đợi từ vựng mới nhất.");
    }, 500);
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

      {/* ── Page Header ── */}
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
            Thẩm định và chuẩn hóa các ứng viên từ vựng ngoài từ điển (Out-of-Vocabulary) do Whisper và GiNZA phát hiện theo từng thể loại nội dung.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => handleOpenManualModal()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold shadow-md shadow-[#5B8267]/25 transition-all min-h-[44px] cursor-pointer"
            title="Thêm thủ công từ mới phát hiện trong video"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm từ thủ công</span>
          </button>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131c24] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-all min-h-[44px] shadow-sm disabled:opacity-60 cursor-pointer"
            title="Làm mới hàng đợi từ mới"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-[#5B8267]" : ""}`} />
            <span>{isRefreshing ? "Đang đồng bộ..." : "Đồng bộ hàng đợi"}</span>
          </button>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════════
          TẦNG 1: XẾP THEO THỂ LOẠI (CATEGORY OVERVIEW GRID)
          ══════════════════════════════════════════════════════════════════════════ */}
      {selectedCategoryCode === null && (
        <div className="space-y-6">
          {/* KPI Stats Overview toàn cục */}
          <OovKpiCards metrics={currentMetrics} />

          {/* Lưới các Thẻ Thể Loại (Category Cards Grid) */}
          <OovCategoryView
            candidates={candidates}
            onSelectCategory={(catCode) => {
              setSelectedCategoryCode(catCode);
              setSelectedIds([]);
              router.push(`/curator/oov-queue?category=${catCode}`);
            }}
            searchQuery={categorySearchQuery}
            onSearchChange={setCategorySearchQuery}
          />
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════════
          TẦNG 2: DUYỆT TỪ BÊN TRONG 1 THỂ LOẠI (CATEGORY DETAIL)
          ══════════════════════════════════════════════════════════════════════════ */}
      {selectedCategoryCode !== null && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Navigation Bar: Quay lại Thể loại + Bộ chuyển thể loại nhanh */}
          <div className="p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              {/* Back button to Category Grid */}
              <button
                type="button"
                onClick={() => {
                  setSelectedCategoryCode(null);
                  setSelectedIds([]);
                  router.push("/curator/oov-queue");
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Quay lại các Thể loại</span>
              </button>

              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">|</span>

              {/* Active Category Title Pill */}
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
                      router.push(`/curator/oov-queue?category=${cat.code}`);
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

          {/* Phần 1: KPI Stats Overview (Cập nhật riêng cho thể loại hiện tại) */}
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

          {/* Phần 3: Bảng/Thẻ dữ liệu hàng đợi duyệt từ (Không có thanh trượt ngang) */}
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

      {/* Trang thẩm định cũ (Modal Context Drawer thẩm định chi tiết & ra quyết định) */}
      <OovContextDrawer
        isOpen={!!inspectedCandidate}
        candidate={inspectedCandidate}
        onClose={() => setInspectedCandidate(null)}
        onSaveAndApprove={handleSaveAndApprove}
        onReject={handleReject}
        onMerge={handleMerge}
        onRejectAndCreateManual={handleRejectAndCreateManual}
      />

      {/* Phần 4: Modal thêm từ vựng thủ công (Flow 4 Manual Fallback) */}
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

export default function OovQueuePage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-slate-400 space-y-3">
          <div className="w-8 h-8 rounded-full border-2 border-[#5B8267] border-t-transparent animate-spin mx-auto" />
          <p>Đang tải hàng đợi duyệt từ mới...</p>
        </div>
      }
    >
      <OovQueueContent />
    </Suspense>
  );
}
