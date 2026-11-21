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
  TrendingUp,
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
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingItems, setIsLoadingItems] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Bộ lọc đồng bộ giữa Biểu đồ cột và Bảng từ vựng
  const [selectedLevel, setSelectedLevel] = useState<string>(initialLevel);
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState<string>("");

  // Phân trang
  const [page, setPage] = useState<number>(1);
  const pageSize = 10;

  // Nạp dữ liệu thống kê ma trận từ backend
  const fetchCoverage = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await srsApi.getCoverageStatistics();
      setCoverageData(data);
    } catch (err: any) {
      console.error("Lỗi tải thống kê độ phủ kiến thức:", err);
      setError("Không thể tải dữ liệu thống kê từ máy chủ. Đang sử dụng dữ liệu dự phòng.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Nạp danh sách từ vựng chi tiết từ backend theo bộ lọc
  const fetchItems = useCallback(async () => {
    setIsLoadingItems(true);
    try {
      const data = await srsApi.getSavedItems({
        level: selectedLevel !== "ALL" ? selectedLevel : undefined,
        knowledgeType: selectedType !== "ALL" ? selectedType : undefined,
        status: selectedStatus !== "ALL" ? selectedStatus : undefined,
        search: searchTerm.trim() !== "" ? searchTerm.trim() : undefined,
        sortBy: "interval",
        sortOrder: "desc",
      });
      setItems(data);
    } catch (err: any) {
      console.error("Lỗi tải danh sách từ vựng chi tiết:", err);
    } finally {
      setIsLoadingItems(false);
    }
  }, [selectedLevel, selectedType, selectedStatus, searchTerm]);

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
      {/* Top Navigation & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/statistics"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#5B8267] dark:hover:text-emerald-400 transition-colors mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại Thống kê tổng quan</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#2D3436] dark:text-white flex items-center gap-3">
            <span className="p-2 rounded-2xl bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400">
              <Layers className="w-6 h-6" />
            </span>
            <span>Chi tiết độ phủ kiến thức & Sổ từ cá nhân</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Theo dõi phân bổ và tỷ lệ làm chủ toàn diện theo ma trận 5 cấp độ JLPT & 5 phân loại kiến thức
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            fetchCoverage();
            fetchItems();
          }}
          disabled={isLoading || isLoadingItems}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/50 text-slate-700 dark:text-slate-200 transition-all cursor-pointer shadow-2xs self-start sm:self-auto shrink-0"
          title="Tải lại dữ liệu từ máy chủ"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading || isLoadingItems ? "animate-spin text-[#5B8267]" : ""}`} />
          <span>Làm mới</span>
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

      {/* KPI Cards Row (3 Thẻ chỉ số chuẩn DB - thiết kế tinh gọn) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-3.5">
        {/* KPI 1: Tổng từ đã lưu */}
        <div className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-3.5 sm:p-4 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">
              Đơn vị kiến thức đã lưu
            </p>
            <div className="text-xl sm:text-2xl font-black text-[#2D3436] dark:text-white tabular-nums leading-tight mt-0.5">
              {isLoading ? (
                <div className="h-6 w-14 rounded-lg bg-slate-200/80 dark:bg-slate-800 animate-pulse" />
              ) : (
                coverageData?.totalSaved ?? 0
              )}
            </div>
            <p className="text-[10.5px] text-slate-400 truncate mt-0.5">
              Từ vựng, ngữ pháp & thuật ngữ
            </p>
          </div>
        </div>

        {/* KPI 2: Số từ đã thành thạo */}
        <div className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-3.5 sm:p-4 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">
              Đã thành thạo bền vững
            </p>
            <div className="text-xl sm:text-2xl font-black text-[#5B8267] dark:text-emerald-400 tabular-nums leading-tight mt-0.5">
              {isLoading ? (
                <div className="h-6 w-14 rounded-lg bg-slate-200/80 dark:bg-slate-800 animate-pulse" />
              ) : (
                coverageData?.totalMastered ?? 0
              )}
            </div>
            <p className="text-[10.5px] text-slate-400 truncate mt-0.5">
              Chu kỳ ôn tập SM-2 ≥ 21 ngày
            </p>
          </div>
        </div>

        {/* KPI 3: Tỉ lệ độ phủ thành thạo */}
        <div className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-3.5 sm:p-4 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">
              Tỷ lệ thành thạo toàn diện
            </p>
            <div className="text-xl sm:text-2xl font-black text-[#2D3436] dark:text-white tabular-nums leading-tight mt-0.5">
              {isLoading ? (
                <div className="h-6 w-14 rounded-lg bg-slate-200/80 dark:bg-slate-800 animate-pulse" />
              ) : (
                `${coverageData?.overallMasteryRate ?? 0}%`
              )}
            </div>
            <p className="text-[10.5px] text-slate-400 truncate mt-0.5">
              Tỷ trọng đơn vị thành thạo trên tổng lưu
            </p>
          </div>
        </div>
      </div>

      {/* Biểu đồ Cột Phân Tầng Độ Phủ Kiến Thức (Lựa chọn chính thức) */}
      <CoverageStackedChart
        coverageData={coverageData}
        selectedLevel={selectedLevel}
        selectedType={selectedType}
        onSelectCell={handleSelectCell}
        onSelectLevelHeader={handleSelectLevelHeader}
        onSelectTypeHeader={handleSelectTypeHeader}
        onResetFilter={handleResetFilter}
      />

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
