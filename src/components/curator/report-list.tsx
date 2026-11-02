"use client";

import React, { useState } from "react";
import { Eye, ChevronLeft, ChevronRight, FileText } from "lucide-react";
import { SubtitleReport } from "@/types/curator";

interface ReportListProps {
  reports: SubtitleReport[];
  onInspectReport: (report: SubtitleReport) => void;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onResetFilter?: () => void;
}

function formatDate(dateString: string): string {
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return "01/11/2026";
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return "01/11/2026";
  }
}

function formatSurfaceVietnamese(surface?: string): string {
  switch (surface) {
    case "BankQuestion":
      return "Ngân hàng câu hỏi";
    case "LearningUnit":
      return "Đơn vị học";
    case "Meaning":
      return "Từ vựng & Ý nghĩa";
    case "Video":
      return "Video bài học";
    default:
      return surface || "Nội dung học";
  }
}

function formatCategoryVietnamese(report: SubtitleReport): string {
  const code = report.errorCategoryCode || report.reportCategory;
  switch (code) {
    case "WrongAnswerKey":
      return "Đáp án sai";
    case "IncorrectMatching":
      return "Gán nhầm từ";
    case "UnclearMeaning":
    case "mistranslation":
      return "Nghĩa chưa rõ";
    case "CutoffContext":
    case "timing_mismatch":
      return "Lệch mốc thời gian";
    case "TypoOrFormatError":
    case "wrong_spelling":
      return "Lỗi chính tả";
    case "GrammarError":
    case "grammar_error":
      return "Lỗi ngữ pháp";
    case "inappropriate_context":
      return "Không hợp ngữ cảnh";
    case "other":
      return "Góp ý khác";
    default:
      return report.errorCategoryCode || "Đáp án sai";
  }
}

function formatStatusVietnamese(status: string): { label: string; className: string } {
  switch (status) {
    case "pending":
      return {
        label: "Chờ xử lý",
        className:
          "text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60",
      };
    case "in_review":
      return {
        label: "Đang xem xét",
        className:
          "text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60",
      };
    case "accepted":
      return {
        label: "Đã xử lý",
        className:
          "text-[#5B8267] dark:text-[#84b291] bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/30",
      };
    case "rejected":
      return {
        label: "Từ chối",
        className:
          "text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700",
      };
    default:
      return {
        label: "Chờ xử lý",
        className:
          "text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60",
      };
  }
}

export function ReportList({
  reports,
  onInspectReport,
  isLoading,
  error,
  onRetry,
  onResetFilter,
}: ReportListProps) {
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 10;

  if (isLoading) {
    return (
      <div className="w-full py-16 flex flex-col items-center justify-center gap-3">
        <div className="w-6 h-6 border-2 border-[#5B8267] border-t-transparent rounded-full animate-spin" />
        <span className="text-xs text-slate-500">Đang tải danh sách báo cáo...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full py-12 flex flex-col items-center justify-center text-center">
        <p className="text-xs text-rose-500 font-medium mb-2">{error}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="text-xs text-[#5B8267] hover:underline font-semibold"
          >
            Thử lại
          </button>
        )}
      </div>
    );
  }

  if (reports.length === 0) {
    return (
      <div className="w-full py-16 flex flex-col items-center justify-center text-center border rounded-xl border-dashed border-slate-200 dark:border-slate-800">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          Không tìm thấy báo cáo nào phù hợp
        </p>
        <p className="text-xs text-slate-400 mt-1 max-w-sm">
          Vui lòng thử chọn lại đối tượng, loại lỗi hoặc trạng thái cần tìm.
        </p>
        {onResetFilter && (
          <button
            type="button"
            onClick={onResetFilter}
            className="mt-3 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            Đặt lại bộ lọc
          </button>
        )}
      </div>
    );
  }

  // Phân trang
  const totalTickets = reports.length;
  const totalPages = Math.ceil(totalTickets / pageSize) || 1;
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedReports = reports.slice(startIndex, startIndex + pageSize);

  return (
    <div className="w-full space-y-3">
      {/* Bảng dạng các khung hàng độc lập (Card Row Table) */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-separate border-spacing-y-2.5 text-xs sm:text-sm min-w-[840px]">
          <thead>
            <tr className="text-slate-500 dark:text-slate-400 font-bold text-xs">
              <th className="py-2 px-4 whitespace-nowrap min-w-[120px]">Mã báo cáo</th>
              <th className="py-2 px-4 min-w-[320px]">Nội dung lỗi cụ thể</th>
              <th className="py-2 px-4 whitespace-nowrap min-w-[150px]">Phân loại lỗi</th>
              <th className="py-2 px-4 whitespace-nowrap min-w-[120px]">Lượt báo cáo</th>
              <th className="py-2 px-4 whitespace-nowrap min-w-[110px]">Ngày tạo</th>
              <th className="py-2 px-4 whitespace-nowrap min-w-[115px]">Trạng thái</th>
              <th className="py-2 px-4 whitespace-nowrap min-w-[95px] text-center">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {paginatedReports.map((report) => {
              const ticketId = report.ticketCode || (report.id.startsWith("#") ? report.id : `#${report.id}`);
              const categoryLabel = formatCategoryVietnamese(report);
              const surfaceLabel = formatSurfaceVietnamese(report.targetSurface);
              const statusInfo = formatStatusVietnamese(report.status);

              return (
                <tr
                  key={report.id}
                  onClick={() => onInspectReport(report)}
                  className="bg-white dark:bg-[#151f28] hover:bg-slate-50/90 dark:hover:bg-[#1a2632] hover:shadow-md hover:border-[#5B8267]/50 transition-all cursor-pointer group"
                >
                  {/* Cột 1: Mã báo cáo (ID Ticket) - Khung bo tròn góc trái */}
                  <td className="py-3.5 px-4 rounded-l-xl border-y border-l border-slate-200/90 dark:border-slate-800 group-hover:border-[#5B8267]/40 transition-colors">
                    <span className="font-mono font-bold text-slate-900 dark:text-slate-100 group-hover:text-[#5B8267] dark:group-hover:text-[#84b291] transition-colors">
                      {ticketId}
                    </span>
                  </td>

                  {/* Cột 2: Nội dung lỗi cụ thể - Viền trên & dưới */}
                  <td className="py-3.5 px-4 border-y border-slate-200/90 dark:border-slate-800 group-hover:border-[#5B8267]/40 transition-colors">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                          {surfaceLabel}
                        </span>
                        <span className="font-bold text-slate-900 dark:text-slate-100">
                          {report.targetToken}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                        {report.targetDetail || report.originalSubtitleVn || report.reportedReason}
                      </div>
                    </div>
                  </td>

                  {/* Cột 3: Phân loại lỗi - Viền trên & dưới */}
                  <td className="py-3.5 px-4 whitespace-nowrap font-medium text-slate-800 dark:text-slate-200 border-y border-slate-200/90 dark:border-slate-800 group-hover:border-[#5B8267]/40 transition-colors">
                    <span className="px-2 py-1 rounded-md bg-slate-100/80 dark:bg-slate-800/80 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {categoryLabel}
                    </span>
                  </td>

                  {/* Cột 4: Lượt báo cáo - Viền trên & dưới (Không có emoji) */}
                  <td className="py-3.5 px-4 whitespace-nowrap border-y border-slate-200/90 dark:border-slate-800 group-hover:border-[#5B8267]/40 transition-colors">
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-900 dark:text-slate-100">
                      <span className="text-sm font-bold text-[#5B8267] dark:text-[#84b291]">
                        {report.upvotesCount}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">
                        người
                      </span>
                    </span>
                  </td>

                  {/* Cột 5: Ngày tạo - Viền trên & dưới */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 dark:text-slate-400 font-mono text-xs border-y border-slate-200/90 dark:border-slate-800 group-hover:border-[#5B8267]/40 transition-colors">
                    {formatDate(report.createdAt)}
                  </td>

                  {/* Cột 6: Trạng thái - Viền trên & dưới */}
                  <td className="py-3.5 px-4 whitespace-nowrap border-y border-slate-200/90 dark:border-slate-800 group-hover:border-[#5B8267]/40 transition-colors">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${statusInfo.className}`}
                    >
                      {statusInfo.label}
                    </span>
                  </td>

                  {/* Cột 7: Thao tác - Khung bo tròn góc phải */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-center rounded-r-xl border-y border-r border-slate-200/90 dark:border-slate-800 group-hover:border-[#5B8267]/40 transition-colors">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onInspectReport(report);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-[#5B8267] hover:text-white dark:hover:bg-[#5B8267] dark:hover:text-white text-xs font-semibold transition-all cursor-pointer shadow-xs"
                      title="Xem chi tiết báo cáo"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Xem</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Khung phân trang chân bảng */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-xl text-xs text-slate-600 dark:text-slate-400">
        <div className="flex items-center gap-1.5 font-medium">
          <span>Trang:</span>
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            title="Trang trước"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
            <button
              key={page}
              type="button"
              onClick={() => setCurrentPage(page)}
              className={`min-w-[28px] h-7 px-2 rounded-lg font-bold text-xs transition-colors cursor-pointer ${
                currentPage === page
                  ? "bg-[#5B8267] text-white shadow-xs"
                  : "hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
              }`}
            >
              [{page}]
            </button>
          ))}

          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            title="Trang kế tiếp"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400">
          Hiển thị <strong className="text-slate-700 dark:text-slate-200">{paginatedReports.length}</strong> / <strong className="text-slate-700 dark:text-slate-200">{totalTickets}</strong> báo cáo
        </div>
      </div>
    </div>
  );
}
