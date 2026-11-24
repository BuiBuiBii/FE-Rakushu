"use client";

import React from "react";
import { Eye, ChevronLeft, ChevronRight, HelpCircle, Video } from "lucide-react";
import { CuratorReportSummaryDto, TargetType } from "@/types/curation";
import { CuratorReportStatusBadge } from "./curator-report-status-badge";

interface ReportListProps {
  reports: CuratorReportSummaryDto[];
  onInspectReport: (report: CuratorReportSummaryDto) => void;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onResetFilter?: () => void;
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalCount: number;
    hasPreviousPage: boolean;
    hasNextPage: boolean;
    onPageChange: (page: number) => void;
  };
}

function formatDate(dateString: string): string {
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return "";
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return "";
  }
}

function formatTargetType(targetType: TargetType): { label: string; icon: React.ElementType } {
  switch (targetType) {
    case "BankQuestion":
      return { label: "Ngân hàng câu hỏi", icon: HelpCircle };
    case "TranscriptSegment":
      return { label: "Câu thoại & Phụ đề", icon: Video };
    case "LearningUnit":
      return { label: "Từ vựng trong video", icon: Video };
    default:
      return { label: targetType, icon: HelpCircle };
  }
}

function formatCategoryVietnamese(category: string): string {
  const map: Record<string, string> = {
    AudioVideoSync: "Lệch âm thanh & phụ đề",
    CutoffContext: "Lệch mốc thời gian / cắt cụt",
    GrammarOrTranscriptError: "Lỗi ngữ pháp / lời thoại gốc",
    IncorrectMatching: "Gán nhầm từ vựng / highlight",
    SubtitleTranslationError: "Bản dịch phụ đề sai nghĩa",
    Oov: "Thiếu từ vựng / Từ mới (OOV)",
    WrongSpeaker: "Gắn sai nhân vật",
    ShadowingReevaluation: "Yêu cầu đánh giá lại Shadowing",
    GrammarError: "Lỗi ngữ pháp",
    WrongAnswerKey: "Đáp án sai",
    WrongExplanation: "Giải thích sai",
    DuplicateOptions: "Lựa chọn trùng lặp",
    TypingEvaluationError: "Lỗi chấm bài gõ",
    TypoOrFormatError: "Sai chính tả / định dạng",
  };
  return map[category] || category;
}

export function ReportList({
  reports,
  onInspectReport,
  isLoading,
  error,
  onRetry,
  onResetFilter,
  pagination,
}: ReportListProps) {
  if (isLoading) {
    return (
      <div className="w-full py-16 flex flex-col items-center justify-center gap-3">
        <div className="w-6 h-6 border-2 border-[#5B8267] border-t-transparent rounded-full animate-spin" />
        <span className="text-xs text-slate-500">Đang tải danh sách báo cáo giám tuyển...</span>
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
            className="text-xs text-[#5B8267] hover:underline font-semibold cursor-pointer"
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
          Vui lòng thử chọn lại mục tiêu, loại lỗi hoặc trạng thái cần tìm.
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

  return (
    <div className="w-full space-y-3">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-separate border-spacing-y-2.5 text-xs sm:text-sm min-w-[840px]">
          <thead>
            <tr className="text-slate-500 dark:text-slate-400 font-bold text-xs">
              <th className="py-2 px-4 whitespace-nowrap min-w-[120px]">Mã báo cáo</th>
              <th className="py-2 px-4 min-w-[320px]">Ngữ cảnh mục tiêu</th>
              <th className="py-2 px-4 whitespace-nowrap min-w-[150px]">Phân loại lỗi</th>
              <th className="py-2 px-4 whitespace-nowrap min-w-[120px]">Lượt báo cáo</th>
              <th className="py-2 px-4 whitespace-nowrap min-w-[110px]">Ngày tạo</th>
              <th className="py-2 px-4 whitespace-nowrap min-w-[115px]">Trạng thái</th>
              <th className="py-2 px-4 whitespace-nowrap min-w-[95px] text-center">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {reports.filter(Boolean).map((report, idx) => {
              const rawId = report.id || report.reportId || "";
              const ticketId = rawId ? `#REP-${rawId.substring(0, 8).toUpperCase()}` : `#REP-UNK-${idx + 1}`;
              const targetInfo = formatTargetType(report.targetType);
              const TargetIcon = targetInfo.icon;
              const categoryLabel = formatCategoryVietnamese(report.category);

              return (
                <tr
                  key={rawId || `report-row-${idx}`}
                  onClick={() => onInspectReport(report)}
                  className="bg-white dark:bg-[#151f28] hover:bg-slate-50/90 dark:hover:bg-[#1a2632] hover:shadow-xs hover:border-[#5B8267]/50 transition-all cursor-pointer group"
                >
                  {/* Cột 1: Mã báo cáo */}
                  <td className="py-3.5 px-4 whitespace-nowrap rounded-l-xl border-y border-l border-slate-200/90 dark:border-slate-800 group-hover:border-[#5B8267]/40 transition-colors">
                    <span className="font-mono font-bold text-[#5B8267] dark:text-[#7ba989] transition-colors">
                      {ticketId}
                    </span>
                  </td>

                  {/* Cột 2: Ngữ cảnh mục tiêu */}
                  <td className="py-3.5 px-4 border-y border-slate-200/90 dark:border-slate-800 group-hover:border-[#5B8267]/40 transition-colors max-w-[440px]">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                          <TargetIcon className="w-3 h-3" />
                          <span>{targetInfo.label}</span>
                        </span>
                      </div>
                      <div className="font-bold text-slate-900 dark:text-slate-100 leading-snug break-words">
                        {report.targetTitle || `Mục tiêu ID: ${report.targetId || rawId}`}
                      </div>
                    </div>
                  </td>

                  {/* Cột 3: Phân loại lỗi */}
                  <td className="py-3.5 px-4 whitespace-nowrap font-medium text-slate-800 dark:text-slate-200 border-y border-slate-200/90 dark:border-slate-800 group-hover:border-[#5B8267]/40 transition-colors">
                    <span className="px-2 py-1 rounded-md bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-900 text-xs font-semibold">
                      {categoryLabel}
                    </span>
                  </td>

                  {/* Cột 4: Lượt báo cáo */}
                  <td className="py-3.5 px-4 whitespace-nowrap border-y border-slate-200/90 dark:border-slate-800 group-hover:border-[#5B8267]/40 transition-colors">
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-900 dark:text-slate-100">
                      <span className="text-sm font-bold text-[#5B8267] dark:text-[#84b291]">
                        {report.reportCount ?? 0}
                      </span>
                      <span className="text-xs text-slate-500">lượt</span>
                    </span>
                  </td>

                  {/* Cột 5: Ngày tạo */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-slate-500 dark:text-slate-400 text-xs border-y border-slate-200/90 dark:border-slate-800 group-hover:border-[#5B8267]/40 transition-colors">
                    {formatDate(report.createdAt)}
                  </td>

                  {/* Cột 6: Trạng thái */}
                  <td className="py-3.5 px-4 whitespace-nowrap border-y border-slate-200/90 dark:border-slate-800 group-hover:border-[#5B8267]/40 transition-colors">
                    <CuratorReportStatusBadge status={report.status} />
                  </td>

                  {/* Cột 7: Thao tác */}
                  <td className="py-3.5 px-4 text-center rounded-r-xl border-y border-r border-slate-200/90 dark:border-slate-800 group-hover:border-[#5B8267]/40 transition-colors">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onInspectReport(report);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#5B8267] dark:text-[#7ba989] hover:bg-[#5B8267]/10 transition-colors cursor-pointer border border-[#5B8267]/20"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>
                        {report.status === "Resolved" || report.status === "Dismissed"
                          ? "Xem chi tiết"
                          : "Thẩm định"}
                      </span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Phân trang server-side */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
          <span className="text-xs text-slate-500">
            Trang {pagination.currentPage} / {pagination.totalPages} (Tổng {pagination.totalCount} báo cáo)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => pagination.onPageChange(Math.max(1, pagination.currentPage - 1))}
              disabled={!pagination.hasPreviousPage}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Trước</span>
            </button>
            <button
              type="button"
              onClick={() => pagination.onPageChange(pagination.currentPage + 1)}
              disabled={!pagination.hasNextPage}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
            >
              <span>Sau</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
