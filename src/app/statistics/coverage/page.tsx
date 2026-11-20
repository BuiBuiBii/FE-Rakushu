"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Sparkles,
  TrendingUp,
  RefreshCw,
  Layers,
  AlertTriangle,
  LayoutGrid,
  BarChart3,
  ListFilter,
  Compass,
  Grid,
} from "lucide-react";
import { srsApi } from "@/api/srs.api";
import { SrsCoverageStatisticsDto, SrsItemDto } from "@/types/srs-api";
import { CoverageMatrixHeatmap } from "@/components/analytics/coverage-matrix-heatmap";
import { CoverageLevelCards } from "@/components/analytics/coverage-level-cards";
import { CoverageStackedChart } from "@/components/analytics/coverage-stacked-chart";
import { CoverageAccordionView } from "@/components/analytics/coverage-accordion-view";
import { CoverageRoadmapView } from "@/components/analytics/coverage-roadmap-view";
import { CoverageVocabularyTable } from "@/components/analytics/coverage-vocabulary-table";

type CoverageViewMode = "cards" | "chart" | "accordion" | "roadmap" | "matrix";

function KnowledgeCoverageContent() {
  const searchParams = useSearchParams();
  const initialLevel = searchParams.get("level") || "ALL";

  const [coverageData, setCoverageData] = useState<SrsCoverageStatisticsDto | null>(null);
  const [items, setItems] = useState<SrsItemDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingItems, setIsLoadingItems] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Bộ lọc đồng bộ giữa Ma trận 5x5 và Bảng từ vựng
  const [selectedLevel, setSelectedLevel] = useState<string>(initialLevel);
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState<string>("");

  // Chế độ hiển thị trực quan độ phủ: "cards" | "chart" | "accordion" | "roadmap" | "matrix"
  const [viewMode, setViewMode] = useState<CoverageViewMode>("cards");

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

  // Handler khi click vào 1 ô ma trận
  const handleSelectCell = (level: string, type: string) => {
    if (selectedLevel === level && selectedType === type) {
      // Bấm lại đúng ô đang chọn -> đặt lại về Tất cả
      setSelectedLevel("ALL");
      setSelectedType("ALL");
    } else {
      setSelectedLevel(level);
      setSelectedType(type);
    }
    setPage(1);
  };

  const handleResetFilter = () => {
    setSelectedLevel("ALL");
    setSelectedType("ALL");
    setSelectedStatus("ALL");
    setSearchTerm("");
    setPage(1);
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
              Tỷ trọng đơn vị thuộc trên tổng lưu
            </p>
          </div>
        </div>
      </div>

      {/* Thanh chuyển đổi phương thức hiển thị độ phủ (4 Phương án mới + Ma trận gốc) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3 sm:p-3.5 shadow-xs">
        <div>
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#5B8267] dark:text-emerald-400" />
            <span>Phương thức hiển thị độ phủ kiến thức:</span>
          </span>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Chọn cách nhìn phù hợp nhất: Thẻ cấp độ, Biểu đồ cột, Danh mục gập mở, Lộ trình hoặc Ma trận 5×5
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 self-start md:self-auto overflow-x-auto max-w-full gap-1">
          <button
            type="button"
            onClick={() => setViewMode("cards")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              viewMode === "cards"
                ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-emerald-400 shadow-xs"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>1. Thẻ Cấp độ</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("chart")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              viewMode === "chart"
                ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-emerald-400 shadow-xs"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>2. Biểu đồ Cột</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("accordion")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              viewMode === "accordion"
                ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-emerald-400 shadow-xs"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <ListFilter className="w-3.5 h-3.5" />
            <span>3. Danh mục Gập</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("roadmap")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              viewMode === "roadmap"
                ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-emerald-400 shadow-xs"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>4. Lộ trình Mở khóa</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("matrix")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              viewMode === "matrix"
                ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-emerald-400 shadow-xs"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span>5. Ma trận 5×5</span>
          </button>
        </div>
      </div>

      {/* Hiển thị phân hệ tương ứng theo tab đang chọn */}
      {viewMode === "cards" && (
        <CoverageLevelCards
          coverageData={coverageData}
          selectedLevel={selectedLevel}
          selectedType={selectedType}
          onSelectCell={handleSelectCell}
          onSelectLevelHeader={(lvl) => {
            setSelectedLevel((curr) => (curr === lvl ? "ALL" : lvl));
            setPage(1);
          }}
          onSelectTypeHeader={(t) => {
            setSelectedType((curr) => (curr === t ? "ALL" : t));
            setPage(1);
          }}
          onResetFilter={handleResetFilter}
        />
      )}

      {viewMode === "chart" && (
        <CoverageStackedChart
          coverageData={coverageData}
          selectedLevel={selectedLevel}
          selectedType={selectedType}
          onSelectCell={handleSelectCell}
          onSelectLevelHeader={(lvl) => {
            setSelectedLevel((curr) => (curr === lvl ? "ALL" : lvl));
            setPage(1);
          }}
          onSelectTypeHeader={(t) => {
            setSelectedType((curr) => (curr === t ? "ALL" : t));
            setPage(1);
          }}
          onResetFilter={handleResetFilter}
        />
      )}

      {viewMode === "accordion" && (
        <CoverageAccordionView
          coverageData={coverageData}
          selectedLevel={selectedLevel}
          selectedType={selectedType}
          onSelectCell={handleSelectCell}
          onSelectLevelHeader={(lvl) => {
            setSelectedLevel((curr) => (curr === lvl ? "ALL" : lvl));
            setPage(1);
          }}
          onSelectTypeHeader={(t) => {
            setSelectedType((curr) => (curr === t ? "ALL" : t));
            setPage(1);
          }}
          onResetFilter={handleResetFilter}
        />
      )}

      {viewMode === "roadmap" && (
        <CoverageRoadmapView
          coverageData={coverageData}
          selectedLevel={selectedLevel}
          selectedType={selectedType}
          onSelectCell={handleSelectCell}
          onSelectLevelHeader={(lvl) => {
            setSelectedLevel((curr) => (curr === lvl ? "ALL" : lvl));
            setPage(1);
          }}
          onSelectTypeHeader={(t) => {
            setSelectedType((curr) => (curr === t ? "ALL" : t));
            setPage(1);
          }}
          onResetFilter={handleResetFilter}
        />
      )}

      {viewMode === "matrix" && (
        <CoverageMatrixHeatmap
          coverageData={coverageData}
          selectedLevel={selectedLevel}
          selectedType={selectedType}
          onSelectCell={handleSelectCell}
          onSelectLevelHeader={(lvl) => {
            setSelectedLevel((curr) => (curr === lvl ? "ALL" : lvl));
            setPage(1);
          }}
          onSelectTypeHeader={(t) => {
            setSelectedType((curr) => (curr === t ? "ALL" : t));
            setPage(1);
          }}
          onResetFilter={handleResetFilter}
        />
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
        onPageChange={setPage}
        onLevelChange={(lvl) => {
          setSelectedLevel(lvl);
          setPage(1);
        }}
        onTypeChange={(t) => {
          setSelectedType(t);
          setPage(1);
        }}
        onStatusChange={(s) => {
          setSelectedStatus(s);
          setPage(1);
        }}
        onSearchChange={(q) => {
          setSearchTerm(q);
          setPage(1);
        }}
        onResetFilters={handleResetFilter}
      />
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
