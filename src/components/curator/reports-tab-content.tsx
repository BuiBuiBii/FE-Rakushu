"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  RefreshCw,
  Download,
} from "lucide-react";
import { ReportFilterBar, CuratorFilterState } from "@/components/curator/report-filter-bar";
import { ReportList } from "@/components/curator/report-list";
import { curationApi } from "@/api/curation.api";
import { CuratorReportSummaryDto, PaginatedList } from "@/types/curation";
import { getApiErrorMessage } from "@/lib/api-error";

const DEFAULT_FILTER_STATE: CuratorFilterState = {
  searchQuery: "",
  targetType: "all",
  category: "all",
  status: "all",
};

interface ReportsTabContentProps {
  initialReportId?: string;
  onPendingCountChange?: (count: number) => void;
  onPromoteToDictionary?: (count: number) => void;
}

export const ReportsTabContent: React.FC<ReportsTabContentProps> = ({
  onPendingCountChange,
}) => {
  const router = useRouter();
  const [reportsData, setReportsData] = useState<PaginatedList<CuratorReportSummaryDto> | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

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
      const msg = getApiErrorMessage(err) || "Không thể tải danh sách báo cáo.";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReports(currentPage, filterState);
  }, [fetchReports, currentPage, filterState]);

  // Notify parent of pending reports count
  const pendingCount = useMemo(
    () => reportsData?.items.filter((r) => r.status === "Pending").length || 0,
    [reportsData]
  );

  useEffect(() => {
    onPendingCountChange?.(pendingCount);
  }, [pendingCount, onPendingCountChange]);

  const showToast = (msg: string) => {
    setFeedbackToast(msg);
    setTimeout(() => {
      setFeedbackToast(null);
    }, 4000);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchReports(currentPage, filterState);
    setIsRefreshing(false);
    showToast("Đã đồng bộ danh sách báo cáo mới nhất!");
  };

  const handleExportCsv = () => {
    showToast("Đang chuẩn bị tệp CSV báo cáo để tải về máy...");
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

  // Client-side search filtering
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
      {/* Toast Notification */}
      {feedbackToast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 bg-slate-900 text-white rounded-xl shadow-2xl border border-slate-700 animate-in fade-in slide-in-from-bottom-4">
          <div className="w-4 h-4 rounded-full bg-[#5B8267] flex items-center justify-center text-white shrink-0 text-xs">
            ✓
          </div>
          <span className="text-xs font-medium">{feedbackToast}</span>
        </div>
      )}

      {/* Main Content Card */}
      <div className="bg-white dark:bg-[#131c24] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
        {/* Header Actions Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Bảng Báo Cáo Nội Dung Của Học Viên
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tiếp nhận và thẩm định các báo cáo đã tích lũy đủ 3 lượt phản ánh từ học viên.
            </p>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              onClick={handleRefresh}
              disabled={isRefreshing || isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
              <span>Làm mới</span>
            </button>
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Xuất CSV</span>
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <ReportFilterBar
          filterState={filterState}
          onFilterChange={handleFilterChange}
        />

        {/* Report List */}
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
                  currentPage: reportsData.page,
                  totalPages: reportsData.totalPages,
                  totalCount: reportsData.totalCount,
                  hasPreviousPage: reportsData.hasPreviousPage,
                  hasNextPage: reportsData.hasNextPage,
                  onPageChange: (p) => setCurrentPage(p),
                }
              : undefined
          }
        />
      </div>
    </div>
  );
};
