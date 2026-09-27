"use client";

import React, { useState } from "react";
import { RefreshCw, Download, MessageSquareWarning, Sparkles } from "lucide-react";
import { ReportKpiCards } from "@/components/curator/report-kpi-cards";
import { MOCK_SUBTITLE_REPORTS, INITIAL_REPORT_METRICS } from "@/services/curator-reports-mock-data";
import { SubtitleReport, ReportMetrics } from "@/types/curator";

export default function CuratorReportsPage() {
  const [reports, setReports] = useState<SubtitleReport[]>(MOCK_SUBTITLE_REPORTS);
  const [metrics, setMetrics] = useState<ReportMetrics>(INITIAL_REPORT_METRICS);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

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
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors shadow-sm"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Xuất CSV</span>
          </button>

          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors shadow-sm"
          >
            <RefreshCw
              className={`w-4 h-4 text-[#5B8267] ${isRefreshing ? "animate-spin" : ""}`}
            />
            <span>{isRefreshing ? "Đang đồng bộ..." : "Làm mới"}</span>
          </button>
        </div>
      </div>

      {/* Part 1: KPI Statistics Cards */}
      <ReportKpiCards metrics={metrics} />

      {/* Placeholder info box for upcoming Parts 2, 3, 4 */}
      <div className="bg-white dark:bg-[#131c24] border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center mx-auto mb-3">
          <MessageSquareWarning className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
          Phần 0 &amp; 1 đã hoàn thành thành công
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-lg mx-auto">
          Đã định nghĩa cấu trúc dữ liệu `SubtitleReport`, nạp {reports.length} báo cáo mẫu thực tế và dựng 4 Thẻ KPI thống kê tiến độ thẩm định phụ đề.
        </p>
        <div className="mt-4 flex items-center justify-center gap-2 text-xs font-semibold text-[#5B8267]">
          <Sparkles className="w-4 h-4" />
          <span>Sẵn sàng tiếp tục Phần 2: Bộ lọc đa chiều &amp; Tìm kiếm</span>
        </div>
      </div>
    </div>
  );
}
