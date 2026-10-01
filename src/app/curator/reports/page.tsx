"use client";

import React, { useState, useMemo } from "react";
import { RefreshCw, Download, Sparkles } from "lucide-react";
import { ReportKpiCards } from "@/components/curator/report-kpi-cards";
import { ReportFilterBar } from "@/components/curator/report-filter-bar";
import { ReportList } from "@/components/curator/report-list";
import { ReportInspectionModal } from "@/components/curator/report-inspection-modal";
import { MOCK_SUBTITLE_REPORTS, INITIAL_REPORT_METRICS } from "@/services/curator-reports-mock-data";
import { SubtitleReport, ReportMetrics, ReportFilterState } from "@/types/curator";

const PRIORITY_WEIGHT = {
  urgent: 4,
  high: 3,
  medium: 2,
  low: 1,
};

const DEFAULT_FILTER_STATE: ReportFilterState = {
  searchQuery: "",
  category: "all",
  status: "all",
  priority: "all",
  sortBy: "upvotes_desc",
};

export default function CuratorReportsPage() {
  const [reports, setReports] = useState<SubtitleReport[]>(MOCK_SUBTITLE_REPORTS);
  const [metrics, setMetrics] = useState<ReportMetrics>(INITIAL_REPORT_METRICS);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  // Filter state
  const [filterState, setFilterState] = useState<ReportFilterState>(DEFAULT_FILTER_STATE);

  // View mode: Thẻ (card) vs Bảng (table)
  const [viewMode, setViewMode] = useState<"card" | "table">("card");

  // Selected report for inspection modal (Part 4)
  const [inspectedReport, setInspectedReport] = useState<SubtitleReport | null>(null);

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
      setReports(MOCK_SUBTITLE_REPORTS);
      setMetrics(INITIAL_REPORT_METRICS);
      showToast("Đã đồng bộ danh sách báo cáo phụ đề mới nhất từ học viên!");
    }, 600);
  };

  const handleExportCsv = () => {
    showToast("Đang chuẩn bị tệp CSV báo cáo phụ đề để tải về máy...");
  };

  const handleFilterChange = (newState: Partial<ReportFilterState>) => {
    setFilterState((prev) => ({ ...prev, ...newState }));
  };

  const handleResetFilter = () => {
    setFilterState(DEFAULT_FILTER_STATE);
    showToast("Đã đặt lại toàn bộ bộ lọc về mặc định.");
  };

  const handleInspectReport = (report: SubtitleReport) => {
    setInspectedReport(report);
  };

  // Handle Accept & Update Subtitle (Part 4)
  const handleAcceptReport = (updatedReport: SubtitleReport, addToCustomDict: boolean) => {
    setReports((prev) =>
      prev.map((r) => (r.id === updatedReport.id ? updatedReport : r))
    );

    setMetrics((prev) => ({
      ...prev,
      pendingCount: Math.max(0, prev.pendingCount - 1),
      acceptedCount: prev.acceptedCount + 1,
    }));

    setInspectedReport(null);
    showToast(
      `Đã cập nhật phụ đề chuẩn cho từ 「${updatedReport.targetToken}」(Đã đồng bộ vào cơ sở dữ liệu subtitle_items)! ${
        addToCustomDict ? "Đồng thời nạp vào Kho từ điển." : ""
      }`
    );
  };

  // Handle Reject Report (Part 4)
  const handleRejectReport = (reportId: string, reason: string) => {
    setReports((prev) =>
      prev.map((r) =>
        r.id === reportId
          ? {
              ...r,
              status: "rejected",
              curatorNotes: reason,
              reviewedAt: new Date().toISOString(),
            }
          : r
      )
    );

    setMetrics((prev) => ({
      ...prev,
      pendingCount: Math.max(0, prev.pendingCount - 1),
      rejectedCount: prev.rejectedCount + 1,
    }));

    setInspectedReport(null);
    showToast("Đã từ chối phản ánh báo cáo. Lý do đã được lưu trữ vào hệ thống.");
  };

  // Status counts for status tabs
  const statusCounts = useMemo(() => {
    return {
      all: reports.length,
      pending: reports.filter((r) => r.status === "pending").length,
      accepted: reports.filter((r) => r.status === "accepted").length,
      rejected: reports.filter((r) => r.status === "rejected").length,
    };
  }, [reports]);

  // Category counts
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: reports.length };
    reports.forEach((item) => {
      counts[item.reportCategory] = (counts[item.reportCategory] || 0) + 1;
    });
    return counts;
  }, [reports]);

  // Filter & sort logic
  const filteredReports = useMemo(() => {
    let result = reports.filter((item) => {
      // 1. Search Query
      if (filterState.searchQuery.trim()) {
        const q = filterState.searchQuery.toLowerCase();
        const matchesToken = item.targetToken.toLowerCase().includes(q);
        const matchesVideo = item.videoTitle.toLowerCase().includes(q);
        const matchesReason = item.reportedReason.toLowerCase().includes(q);
        const matchesReporter = item.reporterName.toLowerCase().includes(q);
        const matchesOrigVn = item.originalSubtitleVn.toLowerCase().includes(q);
        const matchesSuggVn = item.suggestedCorrectionVn.toLowerCase().includes(q);

        if (
          !matchesToken &&
          !matchesVideo &&
          !matchesReason &&
          !matchesReporter &&
          !matchesOrigVn &&
          !matchesSuggVn
        ) {
          return false;
        }
      }

      // 2. Status Filter
      if (filterState.status !== "all" && item.status !== filterState.status) {
        return false;
      }

      // 3. Priority Filter
      if (filterState.priority !== "all" && item.priority !== filterState.priority) {
        return false;
      }

      // 4. Category Filter
      if (filterState.category !== "all" && item.reportCategory !== filterState.category) {
        return false;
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
      if (filterState.sortBy === "priority_desc") {
        return PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
      }
      if (filterState.sortBy === "date_asc") {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      return 0;
    });

    return result;
  }, [reports, filterState]);

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {feedbackToast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-700/80 animate-in fade-in slide-in-from-bottom-4">
          <div className="w-5 h-5 rounded-full bg-[#5B8267] flex items-center justify-center text-white shrink-0">
            ✓
          </div>
          <span className="text-xs font-semibold">{feedbackToast}</span>
        </div>
      )}

      {/* Page Header (Japanese Typography & Clean Minimalism) */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-2 border-b border-slate-200/60 dark:border-slate-800/60">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#5B8267] dark:text-[#7da78c]">
            <span className="font-japanese tracking-normal">「字幕修正報告センター」</span>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <span>Flow 4: Crowdsourced Quality Loop</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
            Trung tâm tiếp nhận báo cáo phụ đề
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-3xl">
            Tiếp nhận, kiểm tra timestamp video và chuẩn hóa các đề xuất sửa đổi phụ đề, lỗi dịch, lệch âm thanh hoặc ngữ pháp từ cộng đồng học viên Rakushu.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:border-[#2E90D9]/50 hover:bg-[#2E90D9]/5 hover:text-[#2E90D9] dark:hover:text-[#2E90D9] transition-colors shadow-sm group"
          >
            <Download className="w-4 h-4 text-slate-400 group-hover:text-[#2E90D9] transition-colors" />
            <span>Xuất CSV</span>
          </button>

          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#5B8267]/25 dark:border-[#5B8267]/35 bg-[#5B8267]/10 dark:bg-[#5B8267]/15 text-[#5B8267] dark:text-[#a3c4ad] text-xs font-semibold hover:bg-[#5B8267] hover:text-white dark:hover:bg-[#5B8267] dark:hover:text-white transition-all shadow-sm group"
          >
            <RefreshCw
              className={`w-4 h-4 ${isRefreshing ? "animate-spin" : "group-hover:rotate-180 transition-transform duration-300"}`}
            />
            <span>{isRefreshing ? "Đang đồng bộ..." : "Làm mới"}</span>
          </button>
        </div>
      </div>

      {/* Part 1: KPI Statistics Cards */}
      <ReportKpiCards metrics={metrics} />

      {/* Part 2: Multidimensional Filter Bar & Search */}
      <ReportFilterBar
        filterState={filterState}
        onFilterChange={handleFilterChange}
        statusCounts={statusCounts}
        categoryCounts={categoryCounts}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        totalResults={filteredReports.length}
      />

      {/* Part 3: Dual-mode Reports List (Card View & Table View) */}
      <ReportList
        reports={filteredReports}
        viewMode={viewMode}
        onInspectReport={handleInspectReport}
        onResetFilter={handleResetFilter}
      />

      {/* Part 4: Subtitle Inspection & Normalization Modal */}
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
