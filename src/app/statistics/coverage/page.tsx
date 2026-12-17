"use client";

import React, { useState, useEffect, useCallback, useRef, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  Layers,
  AlertTriangle,
  BarChart3,
  X,
  Filter,
} from "lucide-react";
import { srsApi } from "@/api/srs.api";
import { SrsCoverageStatisticsDto, SrsItemDto } from "@/types/srs-api";
import { CoverageStackedChart } from "@/components/analytics/coverage-stacked-chart";
import { CoverageVocabularyTable } from "@/components/analytics/coverage-vocabulary-table";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";

const KNOWLEDGE_TYPE_LABELS: Record<string, string> = {
  Word: "Từ vựng",
  Collocation: "Cụm từ",
  Grammar: "Ngữ pháp",
  Terminology: "Thuật ngữ",
  ProperNoun: "Tên riêng",
};

function KnowledgeCoverageContent() {
  const searchParams = useSearchParams();
  const initialLevel = searchParams.get("level") || "ALL";

  const [coverageData, setCoverageData] = useState<SrsCoverageStatisticsDto | null>(null);
  const [items, setItems] = useState<SrsItemDto[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingItems, setIsLoadingItems] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [itemsError, setItemsError] = useState<string | null>(null);
  const coverageSeqRef = useRef<number>(0);
  const itemsSeqRef = useRef<number>(0);

  // Bộ lọc đồng bộ giữa Biểu đồ cột và Bảng từ vựng
  const [selectedLevel, setSelectedLevel] = useState<string>(initialLevel);
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");

  // Phân trang (Server-side pagination)
  const [page, setPage] = useState<number>(1);
  const pageSize = 10;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Nạp dữ liệu thống kê ma trận từ backend
  const fetchCoverage = useCallback(async (): Promise<boolean> => {
    const seq = ++coverageSeqRef.current;
    setIsLoading(true);
    setError(null);
    try {
      const data = await srsApi.getCoverageStatistics();
      if (seq !== coverageSeqRef.current) return false;
      setCoverageData(data);
      return true;
    } catch (err: any) {
      if (seq !== coverageSeqRef.current) return false;
      console.error("Lỗi tải thống kê độ phủ kiến thức:", err);
      setError("Không tải được dữ liệu thống kê từ máy chủ. Vui lòng thử lại.");
      return false;
    } finally {
      if (seq === coverageSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  // Nạp danh sách từ vựng chi tiết phân trang thực (server-side filtering & pagination)
  const fetchItems = useCallback(async (): Promise<boolean> => {
    const seq = ++itemsSeqRef.current;
    setIsLoadingItems(true);
    setItemsError(null);
    try {
      const res = await srsApi.getSavedItemsPaged({
        jlptLevel: selectedLevel !== "ALL" ? selectedLevel : undefined,
        knowledgeType: selectedType !== "ALL" ? selectedType : undefined,
        status: selectedStatus !== "ALL" ? selectedStatus : undefined,
        search: debouncedSearch !== "" ? debouncedSearch : undefined,
        sortBy: "interval",
        sortOrder: "desc",
        page,
        pageSize,
      });
      if (seq !== itemsSeqRef.current) return false;
      setItems(res.items);
      setTotalCount(res.totalCount);
      setTotalPages(Math.max(1, res.totalPages));
      return true;
    } catch (err: any) {
      if (seq !== itemsSeqRef.current) return false;
      console.error("Lỗi tải danh sách từ vựng chi tiết:", err);
      setItems([]);
      setTotalCount(0);
      setTotalPages(1);
      setItemsError("Không tải được dữ liệu danh sách từ vựng. Vui lòng thử lại.");
      return false;
    } finally {
      if (seq === itemsSeqRef.current) {
        setIsLoadingItems(false);
      }
    }
  }, [selectedLevel, selectedType, selectedStatus, debouncedSearch, page, pageSize]);

  const handleManualRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const [covOk, itemsOk] = await Promise.all([fetchCoverage(), fetchItems()]);
      if (covOk && itemsOk) {
        toast.success("Đã làm mới thống kê độ phủ kiến thức.");
      } else if (covOk && !itemsOk) {
        toast.error("Không thể tải lại danh sách từ vựng. Vui lòng thử lại.");
      }
    } finally {
      setIsRefreshing(false);
    }
  }, [fetchCoverage, fetchItems]);

  useEffect(() => {
    fetchCoverage();
  }, [fetchCoverage]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  // State quản lý Toast Popup nổi thông báo chọn lọc danh mục (giống SRS: Framer Motion trượt từ trên xuống, 3s, chống spam)
  interface FilterToastState {
    id: number;
    message: string;
    isReset?: boolean;
    level?: string;
  }
  const [activeFilterToast, setActiveFilterToast] = useState<FilterToastState | null>(null);
  const filterToastTimerRef = useRef<NodeJS.Timeout | null>(null);
  const filterToastCounterRef = useRef<number>(0);
  const [isMounted, setIsMounted] = useState<boolean>(false);

  useEffect(() => {
    setIsMounted(true);
    return () => {
      if (filterToastTimerRef.current) {
        clearTimeout(filterToastTimerRef.current);
      }
    };
  }, []);

  const showFilterToast = useCallback((message: string, isReset = false, level?: string) => {
    if (filterToastTimerRef.current) {
      clearTimeout(filterToastTimerRef.current);
      filterToastTimerRef.current = null;
    }

    filterToastCounterRef.current += 1;
    const toastId = filterToastCounterRef.current;

    setActiveFilterToast({
      id: toastId,
      message,
      isReset,
      level,
    });

    filterToastTimerRef.current = setTimeout(() => {
      setActiveFilterToast(null);
      filterToastTimerRef.current = null;
    }, 3000);
  }, []);

  // Handler khi click vào 1 ô ma trận
  const handleSelectCell = (level: string, type: string) => {
    const typeLabel = KNOWLEDGE_TYPE_LABELS[type] || type;
    if (selectedLevel === level && selectedType === type) {
      // Bấm lại đúng ô đang chọn -> đặt lại về Tất cả
      setSelectedLevel("ALL");
      setSelectedType("ALL");
      showFilterToast("Đã xóa bộ lọc, hiển thị tất cả từ vựng", true);
    } else {
      setSelectedLevel(level);
      setSelectedType(type);
      showFilterToast(`Đang lọc danh sách: Cấp độ ${level} • Phân loại: ${typeLabel}`, false, level);
    }
    setPage(1);
  };

  const handleSelectLevelHeader = (lvl: string) => {
    if (selectedLevel === lvl && selectedType === "ALL") {
      setSelectedLevel("ALL");
      showFilterToast("Đã xóa bộ lọc, hiển thị tất cả cấp độ", true);
    } else {
      setSelectedLevel(lvl);
      setSelectedType("ALL");
      showFilterToast(`Đang lọc danh sách: Cấp độ ${lvl}`, false, lvl);
    }
    setPage(1);
  };

  const handleSelectTypeHeader = (t: string) => {
    const typeLabel = KNOWLEDGE_TYPE_LABELS[t] || t;
    if (selectedType === t && selectedLevel === "ALL") {
      setSelectedType("ALL");
      showFilterToast("Đã xóa bộ lọc, hiển thị tất cả phân loại", true);
    } else {
      setSelectedType(t);
      setSelectedLevel("ALL");
      showFilterToast(`Đang lọc danh sách: Phân loại: ${typeLabel}`, false);
    }
    setPage(1);
  };

  const handleResetFilter = () => {
    setSelectedLevel("ALL");
    setSelectedType("ALL");
    setSelectedStatus("ALL");
    setSearchTerm("");
    setPage(1);
    showFilterToast("Đã xóa toàn bộ bộ lọc danh sách", true);
  };

  return (
    <div className="w-full space-y-5 pb-12 pt-1 text-[#2D3436] dark:text-slate-100">
      {/* Top Standard Breadcrumb Navigation & Action */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-200/80 dark:border-slate-800/80">
        <nav aria-label="Breadcrumb" className="py-0 shrink-0">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Link
              href="/statistics"
              className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors group font-semibold"
            >
              <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform text-[#5B8267]" />
              <span>Quay lại Thống kê</span>
            </Link>
            <span className="text-slate-300 dark:text-slate-700">/</span>
            <span className="font-bold text-slate-900 dark:text-white">
              Độ phủ kiến thức &amp; Sổ từ cá nhân
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/12 text-[#5B8267] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] border border-[#5B8267]/25">
              Từ trước đến nay
            </span>
            {(coverageData?.unclassifiedSaved ?? 0) > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                Chưa phân cấp JLPT: {coverageData?.unclassifiedSaved} mục ({coverageData?.unclassifiedMastered ?? 0} thành thạo)
              </span>
            )}
          </div>
        </nav>

        <button
          type="button"
          onClick={handleManualRefresh}
          disabled={isRefreshing || isLoading || isLoadingItems}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/50 text-slate-700 dark:text-slate-200 transition-all cursor-pointer shadow-2xs shrink-0 disabled:opacity-50"
          title="Tải lại dữ liệu từ máy chủ"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${
              isRefreshing || isLoading || isLoadingItems ? "animate-spin text-[#5B8267]" : "text-[#5B8267]"
            }`}
          />
          <span>
            {isRefreshing || isLoading || isLoadingItems ? "Đang tải..." : "Làm mới"}
          </span>
        </button>
      </div>

      {/* Error Banner with Retry */}
      {error && (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 flex items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-300 animate-in fade-in">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={fetchCoverage}
            className="px-3 py-1 rounded-lg bg-amber-600 text-white font-bold hover:bg-amber-700 transition-colors shrink-0 cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Biểu đồ Cột Phân Tầng Độ Phủ Kiến Thức (Lựa chọn chính thức) */}
      <div
        className={cn(
          "transition-opacity duration-200",
          isRefreshing && "opacity-60 pointer-events-none"
        )}
      >
        {isLoading && !coverageData ? (
          <div className="h-72 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 animate-pulse" />
        ) : (
          <CoverageStackedChart
            coverageData={coverageData}
            selectedLevel={selectedLevel}
            selectedType={selectedType}
            onSelectCell={handleSelectCell}
            onSelectLevelHeader={handleSelectLevelHeader}
            onSelectTypeHeader={handleSelectTypeHeader}
            onResetFilter={handleResetFilter}
          />
        )}
      </div>

      {itemsError && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-900/60 p-4 flex items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-300">
          <span>{itemsError}</span>
          <button
            type="button"
            onClick={fetchItems}
            className="font-bold underline cursor-pointer shrink-0"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Bảng Danh sách từ vựng chi tiết & Drill-down */}
      <CoverageVocabularyTable
        items={items}
        isLoading={isLoadingItems}
        selectedLevel={selectedLevel}
        selectedType={selectedType}
        selectedStatus={selectedStatus}
        searchTerm={searchTerm}
        page={page}
        pageSize={pageSize}
        totalCount={totalCount}
        totalPages={totalPages}
        serverPaginated
        onPageChange={setPage}
        onLevelChange={(lvl) => {
          setSelectedLevel(lvl);
          setPage(1);
          if (lvl !== "ALL") {
            showFilterToast(`Đang lọc danh sách: Cấp độ ${lvl}`, false, lvl);
          } else {
            showFilterToast("Đã hiển thị tất cả cấp độ", true);
          }
        }}
        onTypeChange={(t) => {
          setSelectedType(t);
          setPage(1);
          if (t !== "ALL") {
            const typeLabel = KNOWLEDGE_TYPE_LABELS[t] || t;
            showFilterToast(`Đang lọc danh sách: Phân loại: ${typeLabel}`, false);
          } else {
            showFilterToast("Đã hiển thị tất cả phân loại", true);
          }
        }}
        onStatusChange={(s) => {
          setSelectedStatus(s);
          setPage(1);
          if (s === "Mastered") {
            showFilterToast("Đang lọc danh sách: Thành thạo (≥ 21 ngày)", false);
          } else if (s === "Saved") {
            showFilterToast("Đang lọc danh sách: Đã lưu (Chưa đạt thành thạo)", false);
          } else {
            showFilterToast("Đang lọc danh sách: Tất cả trạng thái", true);
          }
        }}
        onSearchChange={(q) => {
          setSearchTerm(q);
          setPage(1);
        }}
        onResetFilters={handleResetFilter}
      />

      {/* ── Popup Thông Báo Chọn Lọc Danh Mục Nổi (Giống bên SRS: Framer Motion trượt từ trên xuống, thu lại lên trên, 3s, chống spam) ── */}
      {isMounted &&
        typeof window !== "undefined" &&
        createPortal(
          <div className="fixed top-5 sm:top-6 left-0 right-0 z-[999999] pointer-events-none flex justify-center px-4">
            <AnimatePresence mode="wait">
              {activeFilterToast && (
                <motion.div
                  key={`coverage-filter-toast-${activeFilterToast.id}`}
                  initial={{ opacity: 0, y: -40, scale: 0.92 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{
                    opacity: 0,
                    y: -40,
                    scale: 0.92,
                    transition: { duration: 0.16, ease: "easeInOut" },
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 420,
                    damping: 26,
                    mass: 0.8,
                  }}
                  className={cn(
                    "inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full border text-sm font-bold shadow-2xl pointer-events-auto select-none",
                    "bg-white/98 text-slate-800 border-slate-200/90 shadow-slate-900/15",
                    "dark:bg-[#151f28]/98 dark:text-slate-100 dark:border-slate-700/90 dark:shadow-black/70",
                    "backdrop-blur-md ring-1 ring-black/5 dark:ring-white/5",
                    activeFilterToast.isReset
                      ? "border-slate-300 dark:border-slate-700 shadow-slate-500/10"
                      : "border-[#5B8267] dark:border-emerald-500/80 shadow-emerald-500/15 dark:shadow-emerald-950/40"
                  )}
                >
                  {/* Icon */}
                  {activeFilterToast.isReset ? (
                    <Layers className="w-4.5 h-4.5 text-slate-500 dark:text-slate-400 shrink-0" />
                  ) : activeFilterToast.level ? (
                    <span className="w-5 h-5 rounded-full bg-[#5B8267] text-white flex items-center justify-center text-[10px] font-black shrink-0">
                      {activeFilterToast.level}
                    </span>
                  ) : (
                    <CheckCircle2 className="w-4.5 h-4.5 text-[#5B8267] dark:text-emerald-400 shrink-0" />
                  )}

                  {/* Nội dung thông báo */}
                  <span className="tracking-wide">{activeFilterToast.message}</span>

                  {/* Nút X tắt nhanh */}
                  <button
                    type="button"
                    onClick={() => setActiveFilterToast(null)}
                    className="ml-1 p-0.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Đóng thông báo"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>,
          document.body
        )}
    </div>
  );
}

function KnowledgeCoverageSkeleton() {
  return (
    <div className="w-full space-y-5 pb-12 pt-1 animate-pulse">
      <div className="h-4 w-44 rounded bg-slate-200/80 dark:bg-slate-800" />
      <div className="h-8 w-96 rounded-xl bg-slate-200/80 dark:bg-slate-800" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-3.5">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-20 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-3.5"
          />
        ))}
      </div>
      <div className="h-64 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5" />
      <div className="h-96 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5" />
    </div>
  );
}

export default function KnowledgeCoveragePage() {
  return (
    <Suspense fallback={<KnowledgeCoverageSkeleton />}>
      <KnowledgeCoverageContent />
    </Suspense>
  );
}
