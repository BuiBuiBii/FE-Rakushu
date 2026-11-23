"use client";

import React from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  RotateCcw,
} from "lucide-react";
import { LearnerIssueHistoryDto, TargetType } from "@/types/curation";
import {
  formatCategoryVietnamese,
  formatDateTimeVi,
  formatTargetType,
} from "@/lib/curation-helpers";
import {
  ISSUE_STATUS_META,
  IssueFilterStatus,
  getIssueListPreview,
  normalizeIssueStatus,
} from "./issue-status";

export type TargetTypeFilter = "all" | TargetType;

const TARGET_TYPE_FILTERS: { id: TargetTypeFilter; label: string }[] = [
  { id: "all", label: "Tất cả loại" },
  { id: "BankQuestion", label: "Câu hỏi" },
  { id: "TranscriptSegment", label: "Câu thoại" },
  { id: "LearningUnit", label: "Từ vựng" },
  { id: "ShadowingAttempt", label: "Shadowing" },
];

interface IssueHistoryListProps {
  issues: LearnerIssueHistoryDto[];
  selectedIssueId: string | null;
  onSelectIssue: (issue: LearnerIssueHistoryDto) => void;
  isLoading: boolean;
  targetFilter: TargetTypeFilter;
  onTargetFilterChange: (next: TargetTypeFilter) => void;
  statusFilter: IssueFilterStatus;
  onResetFilters: () => void;
  page: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  onPageChange: (nextPage: number) => void;
}

export function IssueHistoryList({
  issues,
  selectedIssueId,
  onSelectIssue,
  isLoading,
  targetFilter,
  onTargetFilterChange,
  statusFilter,
  onResetFilters,
  page,
  totalPages,
  totalCount,
  hasPreviousPage,
  hasNextPage,
  onPageChange,
}: IssueHistoryListProps) {
  const hasActiveFilter = statusFilter !== "all" || targetFilter !== "all";

  return (
    <div className="lg:col-span-5 bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden flex flex-col">
      {/* Toolbar lọc loại đối tượng + số lượng thực tế */}
      <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Danh sách phản ánh
          </h2>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 font-mono">
            {totalCount} mục
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {TARGET_TYPE_FILTERS.map((opt) => {
            const active = targetFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onTargetFilterChange(opt.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#5B8267] text-white shadow-2xs"
                    : "bg-slate-100 dark:bg-[#18232e] text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-800"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Danh sách thẻ tóm tắt */}
      <div className="p-3 space-y-2">
        {isLoading ? (
          <div className="space-y-2.5">
            {[1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#18232e] animate-pulse space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-700" />
                  <div className="h-4 w-20 rounded-full bg-slate-200 dark:bg-slate-700" />
                </div>
                <div className="h-3.5 w-full rounded bg-slate-200/80 dark:bg-slate-700/70" />
                <div className="h-3 w-2/3 rounded bg-slate-100 dark:bg-slate-800" />
              </div>
            ))}
          </div>
        ) : issues.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-3">
            <div className="w-11 h-11 rounded-full bg-slate-100 dark:bg-[#18232e] text-slate-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#2D3436] dark:text-slate-200">
                Không có phản hồi nào
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-xs mx-auto">
                {hasActiveFilter
                  ? "Không tìm thấy báo cáo nào khớp với bộ lọc hiện tại."
                  : "Bạn chưa gửi phản ánh nào. Khi học video hoặc làm Quiz, hãy bấm biểu tượng báo lỗi nếu gặp nội dung chưa chuẩn."}
              </p>
            </div>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#18232e] text-xs font-semibold text-[#5B8267] dark:text-[#84b291] hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Xem tất cả</span>
              </button>
            )}
          </div>
        ) : (
          issues.map((issue) => {
            const isSelected = issue.id === selectedIssueId;
            const normalized = normalizeIssueStatus(issue);
            const statusMeta = ISSUE_STATUS_META[normalized];
            const StatusIcon = statusMeta.icon;
            const targetInfo = formatTargetType(issue.targetType);
            const TargetIcon = targetInfo.icon;
            const preview = getIssueListPreview(issue);

            return (
              <button
                key={issue.id}
                type="button"
                onClick={() => onSelectIssue(issue)}
                aria-pressed={isSelected}
                className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer space-y-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B8267]/40 ${
                  isSelected
                    ? "border-[#5B8267] bg-[#5B8267]/[0.06] dark:bg-[#5B8267]/15 ring-1 ring-[#5B8267]/25 shadow-2xs"
                    : "border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#18232e]/60 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/70 dark:hover:bg-[#18232e]"
                }`}
              >
                {/* Hàng 1: Đối tượng + Loại lỗi + Badge trạng thái */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      <TargetIcon className="w-3 h-3 text-[#5B8267] dark:text-[#7ba989] shrink-0" />
                      <span>{targetInfo.label}</span>
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-900/70 truncate max-w-[170px]">
                      {formatCategoryVietnamese(issue.category)}
                    </span>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border shrink-0 ${statusMeta.badgeClass}`}
                  >
                    <StatusIcon className="w-3 h-3" />
                    <span>{statusMeta.label}</span>
                  </span>
                </div>

                {/* Hàng 2: Tiêu đề / Câu hỏi / Lời thoại JP rút gọn */}
                <p
                  className={`text-xs font-bold text-[#2D3436] dark:text-slate-100 line-clamp-2 leading-snug ${
                    preview.isJapanese ? "font-japanese text-[13px]" : ""
                  }`}
                >
                  {preview.headline}
                </p>

                {preview.subline && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {preview.subline}
                  </p>
                )}

                {/* Hàng 3: Trích góp ý + ngày gửi + chỉ báo đã có phản hồi */}
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100 dark:border-slate-800/80 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="truncate">
                    {issue.learnerFeedback
                      ? issue.learnerFeedback
                      : "Không có góp ý bổ sung"}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    {issue.curatorNotes && (
                      <span
                        className="inline-flex items-center gap-1 text-[#5B8267] dark:text-[#84b291] font-semibold"
                        title="Đã có phản hồi từ Ban giám tuyển"
                      >
                        <MessageCircle className="w-3 h-3" />
                      </span>
                    )}
                    <span className="font-mono">{formatDateTimeVi(issue.createdAt)}</span>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Footer phân trang đồng bộ */}
      {totalPages > 1 && (
        <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
          <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">
            Trang {page} / {totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onPageChange(Math.max(1, page - 1))}
              disabled={!hasPreviousPage || isLoading}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#18232e] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Trước</span>
            </button>
            <button
              type="button"
              onClick={() => onPageChange(page + 1)}
              disabled={!hasNextPage || isLoading}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#18232e] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <span>Sau</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
