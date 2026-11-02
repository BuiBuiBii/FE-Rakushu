"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Shield,
  RefreshCw,
  Home,
  ChevronRight,
} from "lucide-react";
import { ReportFilterBar } from "@/components/curator/report-filter-bar";
import { ReportList } from "@/components/curator/report-list";
import { ReportInspectionModal } from "@/components/curator/report-inspection-modal";
import {
  MOCK_SUBTITLE_REPORTS,
  loadReportsFromStorage,
  saveReportsToStorage,
} from "@/services/curator-reports-mock-data";
import { SubtitleReport, ReportFilterState } from "@/types/curator";

const DEFAULT_FILTER_STATE: ReportFilterState = {
  searchQuery: "",
  category: "all",
  status: "all",
  priority: "all",
  targetSurface: "all",
  sortBy: "upvotes_desc",
};

function CuratorReportsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const acceptedParam = searchParams?.get("accepted") || null;
  const rejectedParam = searchParams?.get("rejected") || null;

  const [reports, setReports] = useState<SubtitleReport[]>(MOCK_SUBTITLE_REPORTS);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  // Filter state
  const [filterState, setFilterState] = useState<ReportFilterState>(DEFAULT_FILTER_STATE);

  // Selected report for inspection modal
  const [inspectedReport, setInspectedReport] = useState<SubtitleReport | null>(null);

  // Load latest reports from storage on mount
  useEffect(() => {
    const stored = loadReportsFromStorage();
    setReports(stored);
  }, []);

  // Show toast when returning from detail page
  useEffect(() => {
    if (acceptedParam) {
      showToast("✓ Đã tiếp thu & cập nhật thành công nội dung báo cáo!");
    } else if (rejectedParam) {
      showToast("Đã lưu quyết định từ chối báo cáo.");
    }
  }, [acceptedParam, rejectedParam]);

  const showToast = (msg: string) => {
    setFeedbackToast(msg);
    setTimeout(() => {
      setFeedbackToast(null);
    }, 4000);
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      const stored = loadReportsFromStorage();
      setReports(stored);
      showToast("Đã đồng bộ danh sách báo cáo mới nhất!");
    }, 500);
  };

  const handleFilterChange = (newState: Partial<ReportFilterState>) => {
    setFilterState((prev) => ({ ...prev, ...newState }));
  };

  const handleResetFilter = () => {
    setFilterState(DEFAULT_FILTER_STATE);
    showToast("Đã đặt lại bộ lọc về mặc định.");
  };

  const handleInspectReport = (report: SubtitleReport) => {
    router.push(`/curator/reports/${report.id}`);
  };

  // Handle Accept & Update Subtitle
  const handleAcceptReport = (updatedReport: SubtitleReport, _addToCustomDict?: boolean) => {
    const nextReports = reports.map((r) =>
      r.id === updatedReport.id ? updatedReport : r
    );
    setReports(nextReports);
    saveReportsToStorage(nextReports);
    setInspectedReport(null);
    showToast(`Đã xử lý xong báo cáo cho mục: ${updatedReport.targetToken}`);
  };

  // Handle Reject Report
  const handleRejectReport = (reportId: string, reason: string) => {
    const nextReports = reports.map((r) =>
      r.id === reportId
        ? {
            ...r,
            status: "rejected" as const,
            curatorNotes: reason,
            reviewedAt: new Date().toISOString(),
          }
        : r
    );
    setReports(nextReports);
    saveReportsToStorage(nextReports);
    setInspectedReport(null);
    showToast("Đã từ chối báo cáo. Ghi chú đã được lưu vào hệ thống.");
  };

  // Filter logic
  const filteredReports = useMemo(() => {
    let result = reports.filter((item) => {
      // 1. Search Query
      if (filterState.searchQuery.trim()) {
        const q = filterState.searchQuery.toLowerCase();
        const matchesId = item.id.toLowerCase().includes(q) || (item.ticketCode?.toLowerCase().includes(q) || false);
        const matchesToken = item.targetToken.toLowerCase().includes(q);
        const matchesDetail = item.targetDetail?.toLowerCase().includes(q) || false;
        const matchesReason = item.reportedReason.toLowerCase().includes(q);

        if (!matchesId && !matchesToken && !matchesDetail && !matchesReason) {
          return false;
        }
      }

      // 2. Status Filter
      if (filterState.status !== "all" && item.status !== filterState.status) {
        return false;
      }

      // 3. Target Surface Filter
      if (
        filterState.targetSurface &&
        filterState.targetSurface !== "all" &&
        item.targetSurface !== filterState.targetSurface
      ) {
        return false;
      }

      // 4. Category Filter
      if (filterState.category !== "all") {
        const matchesCatCode = item.errorCategoryCode === filterState.category;
        const matchesCatLegacy = item.reportCategory === filterState.category;
        if (!matchesCatCode && !matchesCatLegacy) {
          return false;
        }
      }

      return true;
    });

    // 5. Sorting
    result.sort((a, b) => {
      if (filterState.sortBy === "upvotes_desc") {
        return b.upvotesCount - a.upvotesCount;
      }
      if (filterState.sortBy === "date_desc") {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (filterState.sortBy === "date_asc") {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      return 0;
    });

    return result;
  }, [reports, filterState]);

  return (
    <div className="space-y-4">
      {/* Toast Notification */}
      {feedbackToast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 bg-slate-900 text-white rounded-xl shadow-2xl border border-slate-700/80 animate-in fade-in slide-in-from-bottom-4">
          <div className="w-4 h-4 rounded-full bg-[#5B8267] flex items-center justify-center text-white shrink-0 text-xs">
            ✓
          </div>
          <span className="text-xs font-medium">{feedbackToast}</span>
        </div>
      )}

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

      {/* Khung Header chính: TRUNG TÂM KIỂM DUYỆT NỘI DUNG (CURATOR WORKSPACE) */}
      <div className="bg-white dark:bg-[#131c24] border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-4">
        {/* Tiêu đề & Nút làm mới */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900 dark:text-white uppercase font-mono">
                TRUNG TÂM KIỂM DUYỆT NỘI DUNG (KHÔNG GIAN CURATOR)
              </h1>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                Tiếp nhận và xử lý các báo cáo phản ánh chất lượng nội dung học tập từ người học
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer group"
            title="Làm mới danh sách báo cáo"
          >
            <RefreshCw
              className={`w-4 h-4 ${
                isRefreshing ? "animate-spin" : "group-hover:rotate-180 transition-transform duration-300"
              }`}
            />
          </button>
        </div>

        {/* Khối Bộ lọc: Target + Category + Trạng thái */}
        <ReportFilterBar
          filterState={filterState}
          onFilterChange={handleFilterChange}
        />

        {/* Bảng danh sách report theo wireframe (Bề mặt -> Nội dung lỗi cụ thể) */}
        <ReportList
          reports={filteredReports}
          onInspectReport={handleInspectReport}
          onResetFilter={handleResetFilter}
        />
      </div>

      {/* Modal Thẩm định nhanh */}
      <ReportInspectionModal
        isOpen={!!inspectedReport}
        report={inspectedReport}
        onClose={() => setInspectedReport(null)}
        onAcceptReport={handleAcceptReport}
        onRejectReport={handleRejectReport}
      />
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
