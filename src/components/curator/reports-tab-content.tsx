"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  RefreshCw,
  Download,
  CheckCircle2,
  MessageSquareQuote,
  AlertTriangle,
  Clock,
  Sparkles,
} from "lucide-react";
import { ReportFilterBar } from "@/components/curator/report-filter-bar";
import { ReportList } from "@/components/curator/report-list";
import { ReportInspectionModal } from "@/components/curator/report-inspection-modal";
import { MOCK_SUBTITLE_REPORTS } from "@/services/curator-reports-mock-data";
import type { SubtitleReport, ReportFilterState } from "@/types/curator";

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

interface ReportsTabContentProps {
  initialReportId?: string;
  onPendingCountChange?: (count: number) => void;
  onPromoteToDictionary?: (count: number) => void;
}

export const ReportsTabContent: React.FC<ReportsTabContentProps> = ({
  initialReportId,
  onPendingCountChange,
  onPromoteToDictionary,
}) => {
  const [reports, setReports] = useState<SubtitleReport[]>(MOCK_SUBTITLE_REPORTS);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  // Filter state
  const [filterState, setFilterState] = useState<ReportFilterState>(DEFAULT_FILTER_STATE);

  // View mode: Thẻ (card) vs Bảng (table)
  const [viewMode, setViewMode] = useState<"card" | "table">("card");

  // Selected report for inspection modal
  const [inspectedReport, setInspectedReport] = useState<SubtitleReport | null>(null);

  // Auto-inspect if initialReportId is supplied (deep-link)
  useEffect(() => {
    if (!initialReportId) return;
    const match = reports.find((r) => r.id === initialReportId);
    if (match) setInspectedReport(match);
  }, [initialReportId, reports]);

  // Notify parent of pending reports count
  const pendingCount = useMemo(
    () => reports.filter((r) => r.status === "pending").length,
    [reports]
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

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      setReports(MOCK_SUBTITLE_REPORTS);
      showToast("Đã đồng bộ danh sách báo cáo phụ đề mới nhất từ học viên!");
    }, 500);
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

  // Handle Accept & Update Subtitle
  const handleAcceptReport = (updatedReport: SubtitleReport, addToCustomDict: boolean) => {
    setReports((prev) =>
      prev.map((r) => (r.id === updatedReport.id ? updatedReport : r))
    );
    setInspectedReport(null);
    if (addToCustomDict) {
      onPromoteToDictionary?.(1);
    }
    showToast(
      `Đã cập nhật phụ đề chuẩn cho từ 「${updatedReport.targetToken}」! ${
        addToCustomDict ? "Đồng thời nạp vào Kho từ điển." : ""
      }`
    );
  };

  // Handle Reject Report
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
    setInspectedReport(null);
    showToast("Đã từ chối phản ánh báo cáo.");
  };

  // Status counts for status filter tabs
  const statusCounts = useMemo(() => {
    return {
      all: reports.length,
      pending: reports.filter((r) => r.status === "pending").length,
      accepted: reports.filter((r) => r.status === "accepted").length,
      rejected: reports.filter((r) => r.status === "rejected").length,
    };
  }, [reports]);

  // Urgent reports count
  const urgentReportsCount = useMemo(
    () => reports.filter((r) => r.status === "pending" && (r.priority === "urgent" || r.priority === "high")).length,
    [reports]
  );

  // Month-to-date resolved reports count
  const resolvedReportsCount = useMemo(
    () => reports.filter((r) => r.status === "accepted").length + 42,
    [reports]
  );

  // Category counts
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: reports.length };
    reports.forEach((item) => {
      counts[item.reportCategory] = (counts[item.reportCategory] || 0) + 1;
    });
    return counts;
  }, [reports]);

  // Filter & Sort Logic
  const filteredReports = useMemo(() => {
    return reports
      .filter((report) => {
        // 1. Text Search
        if (filterState.searchQuery.trim()) {
          const q = filterState.searchQuery.toLowerCase();
          const matchesToken = report.targetToken.toLowerCase().includes(q);
          const matchesVideo = report.videoTitle.toLowerCase().includes(q);
          const matchesReason = report.reportedReason.toLowerCase().includes(q);
          const matchesReporter = report.reporterName.toLowerCase().includes(q);
          const matchesOrigVn = report.originalSubtitleVn.toLowerCase().includes(q);
          const matchesSuggVn = report.suggestedCorrectionVn.toLowerCase().includes(q);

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
        if (filterState.status !== "all" && report.status !== filterState.status) {
          return false;
        }

        // 3. Category Filter
        if (filterState.category !== "all" && report.reportCategory !== filterState.category) {
          return false;
        }

        // 4. Priority Filter
        if (filterState.priority !== "all" && report.priority !== filterState.priority) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        // Sorting
        if (filterState.sortBy === "upvotes_desc") {
          return b.upvotesCount - a.upvotesCount;
        }
        if (filterState.sortBy === "priority_desc") {
          return PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
        }
        if (filterState.sortBy === "date_desc") {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        if (filterState.sortBy === "date_asc") {
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        }
        return 0;
      });
  }, [reports, filterState]);

  return (
    <div className="space-y-6">
      {/* Toast Feedback */}
      {feedbackToast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 bg-[#5B8267] text-white rounded-lg shadow-xl text-xs font-medium animate-in fade-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-200 shrink-0" />
          <span>{feedbackToast}</span>
        </div>
      )}

      {/* ── 1. KHỐI THỐNG KÊ TỔNG QUAN BÁO CÁO PHỤ ĐỀ (Overview / Reports Metrics) ── */}
      <div className="space-y-3.5">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MessageSquareQuote className="w-5 h-5 text-[#5B8267]" />
            <span>Thống kê Báo cáo Phụ đề Học viên</span>
            <span className="text-xs px-2 py-0.5 rounded-full font-mono bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
              Chờ phản hồi
            </span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Theo dõi phản ánh lỗi bản dịch, đề xuất cải tiến và tiến độ chuẩn hóa phụ đề video
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Báo cáo chờ xử lý */}
          <div className="rounded-2xl bg-white dark:bg-[#151f28] p-4 border border-rose-300/60 dark:border-rose-700/50 shadow-xs flex flex-col justify-between space-y-3 transition-all hover:border-rose-400">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Báo cáo chờ xử lý
              </span>
              <div className="w-7 h-7 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                <MessageSquareQuote className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono text-rose-600 dark:text-rose-400">
                {statusCounts.pending}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Báo cáo từ học viên đang chờ thẩm định
              </p>
            </div>
          </div>

          {/* Card 2: Khẩn cấp (Ưu tiên cao) */}
          <div className="rounded-2xl bg-white dark:bg-[#151f28] p-4 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-3 transition-all hover:border-amber-400">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Ưu tiên khẩn cấp
              </span>
              <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">
                {urgentReportsCount}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Sai lệch nghĩa video bài học nghiêm trọng
              </p>
            </div>
          </div>

          {/* Card 3: Đã sửa & Hiệu đính */}
          <div className="rounded-2xl bg-white dark:bg-[#151f28] p-4 border border-[#5B8267]/40 dark:border-[#5B8267]/40 shadow-xs flex flex-col justify-between space-y-3 transition-all hover:border-[#5B8267]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Đã xử lý &amp; Cập nhật
              </span>
              <div className="w-7 h-7 rounded-lg bg-[#5B8267]/15 text-[#5B8267] dark:text-[#a3c4ad] flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono text-[#5B8267] dark:text-[#7ba989]">
                {resolvedReportsCount}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Phụ đề đã cập nhật vào bài học
              </p>
            </div>
          </div>

          {/* Card 4: Thời gian phản hồi TB */}
          <div className="rounded-2xl bg-white dark:bg-[#151f28] p-4 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-3 transition-all hover:border-blue-400">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Thời gian phản hồi TB
              </span>
              <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono text-blue-600 dark:text-blue-400">
                &lt; 24 giờ
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Đạt tiêu chuẩn SLA hỗ trợ học viên
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. KHÔNG GIAN XỬ LÝ PHẢN HỒI PHỤ ĐỀ (Details Workspace) ── */}
      <div className="pt-2 border-t border-slate-200/90 dark:border-slate-800 space-y-4">
        {/* Action Bar & Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#151f28] p-3 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
            Báo cáo phụ đề học viên
          </span>
          <span className="px-2 py-0.5 text-[11px] rounded-full font-mono font-medium bg-[#5B8267]/15 text-[#5B8267] border border-[#5B8267]/30">
            {filteredReports.length} / {reports.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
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
        statusCounts={statusCounts}
        categoryCounts={categoryCounts}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        totalResults={filteredReports.length}
      />

      {/* Report List */}
      <ReportList
        reports={filteredReports}
        viewMode={viewMode}
        onInspectReport={handleInspectReport}
        onResetFilter={handleResetFilter}
      />

      {/* Inspection & Resolution Modal */}
      <ReportInspectionModal
        isOpen={!!inspectedReport}
        report={inspectedReport}
        onClose={() => setInspectedReport(null)}
        onAcceptReport={handleAcceptReport}
        onRejectReport={handleRejectReport}
      />
      </div>
    </div>
  );
};
