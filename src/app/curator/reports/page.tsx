"use client";

import React, { useState, useEffect, useCallback, useMemo, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  RefreshCw,
  Home,
  ChevronRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
} from "lucide-react";
import toast from "react-hot-toast";
import { curationApi } from "@/api/curation.api";
import { CuratorReportSummaryDto, PaginatedList } from "@/types/curation";
import { ReportFilterBar, CuratorFilterState } from "@/components/curator/report-filter-bar";
import { ReportList } from "@/components/curator/report-list";
import { getApiErrorMessage } from "@/lib/api-error";

const DEFAULT_FILTER_STATE: CuratorFilterState = {
  searchQuery: "",
  targetType: "all",
  category: "all",
  status: "all",
};

function CuratorReportsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const acceptedParam = searchParams?.get("accepted") || null;
  const rejectedParam = searchParams?.get("rejected") || null;

  const [reportsData, setReportsData] = useState<PaginatedList<CuratorReportSummaryDto> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterState, setFilterState] = useState<CuratorFilterState>(DEFAULT_FILTER_STATE);
  const [currentPage, setCurrentPage] = useState(1);

  const fetchReports = useCallback(async (page: number, filters: CuratorFilterState) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await curationApi.getCuratorReports({
        status: filters.status === "all" ? undefined : filters.status,
        targetType: filters.targetType === "all" ? undefined : filters.targetType,
        category: filters.category === "all" ? undefined : filters.category,
        page,
        pageSize: 10,
      });
      setReportsData(data);
    } catch (err: unknown) {
      const msg = getApiErrorMessage(err) || "Không thể tải danh sách báo cáo. Vui lòng thử lại!";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReports(currentPage, filterState);
  }, [fetchReports, currentPage, filterState]);

  // Show toast when returning from detail page
  useEffect(() => {
    if (acceptedParam) {
      toast.success("✓ Đã tiếp thu & khắc phục thành công nội dung báo cáo!");
    } else if (rejectedParam) {
      toast("Đã lưu quyết định từ chối báo cáo.", { icon: "ℹ️" });
    }
  }, [acceptedParam, rejectedParam]);

  const handleRefresh = () => {
    fetchReports(currentPage, filterState);
  };

  const handleFilterChange = (newState: Partial<CuratorFilterState>) => {
    setFilterState((prev) => ({ ...prev, ...newState }));
    setCurrentPage(1);
  };

  const handleResetFilter = () => {
    setFilterState(DEFAULT_FILTER_STATE);
    setCurrentPage(1);
  };

  const handleInspectReport = (report: CuratorReportSummaryDto) => {
    const targetId = report.id || report.reportId;
    if (targetId) {
      router.push(`/curator/reports/${targetId}`);
    }
  };

  // Client-side search filtering on top of fetched items
  const displayedReports = useMemo(() => {
    if (!reportsData?.items) return [];
    if (!filterState.searchQuery.trim()) return reportsData.items;

    const q = filterState.searchQuery.toLowerCase();
    return reportsData.items.filter((item) => {
      const matchId = (item.id || item.reportId || "").toLowerCase().includes(q);
      const matchTitle = item.targetTitle?.toLowerCase().includes(q) || false;
      const matchCat = item.category.toLowerCase().includes(q);
      return matchId || matchTitle || matchCat;
    });
  }, [reportsData, filterState.searchQuery]);

  return (
    <div className="space-y-4">
      {/* Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap"
      >
        <Link
          href="/curator"
          className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors"
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>Curator</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          Báo cáo
        </span>
      </nav>

      {/* Khung Header chính: BẢNG BÁO CÁO CỦA HỌC VIÊN */}
      <div className="bg-white dark:bg-[#131c24] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 shadow-xs space-y-4 border-l-4 border-l-[#5B8267]">
        {/* Tiêu đề & Nút làm mới */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
          <div>
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-[#5B8267] dark:text-[#7ba989]">
              Trung Tâm Báo Cáo &amp; Kiểm Định Nội Dung
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tiếp nhận các báo cáo đã đủ ngưỡng tích lũy từ học viên để thẩm định và chỉnh sửa nội dung bài học.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-[#5B8267] dark:hover:text-[#7ba989] hover:bg-[#5B8267]/10 dark:hover:bg-[#5B8267]/10 transition-all cursor-pointer group disabled:opacity-50"
            title="Làm mới danh sách báo cáo"
          >
            <RefreshCw
              className={`w-4 h-4 ${
                isLoading ? "animate-spin" : "group-hover:rotate-180 transition-transform duration-300"
              }`}
            />
          </button>
        </div>

        {/* Khối Bộ lọc: TargetType + Category + Status + Search */}
        <ReportFilterBar
          filterState={filterState}
          onFilterChange={handleFilterChange}
        />

        {/* Bảng danh sách report */}
        <ReportList
          reports={displayedReports}
          onInspectReport={handleInspectReport}
          onResetFilter={handleResetFilter}
          isLoading={isLoading}
          error={error}
          onRetry={handleRefresh}
          pagination={
            reportsData
              ? {
                  currentPage: reportsData.pageNumber ?? reportsData.page ?? 1,
                  totalPages: reportsData.totalPages,
                  totalCount: reportsData.totalCount,
                  hasPreviousPage: reportsData.hasPreviousPage,
                  hasNextPage: reportsData.hasNextPage,
                  onPageChange: (newPage) => setCurrentPage(newPage),
                }
              : undefined
          }
        />
      </div>
    </div>
  );
}

export default function CuratorReportsPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full space-y-4 animate-pulse">
          <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/4" />
          <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
          <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        </div>
      }
    >
      <CuratorReportsContent />
    </Suspense>
  );
}
