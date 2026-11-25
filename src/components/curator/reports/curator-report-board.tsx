"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  LayoutGrid,
  List,
  RotateCcw,
  Users,
} from "lucide-react";
import { CuratorReportSummaryDto } from "@/types/curation";
import { CuratorReportStatusBadge } from "@/components/curator/curator-report-status-badge";
import {
  formatCategoryVietnamese,
  formatDateTimeVi,
  formatTargetType,
  formatVideoSourceBadge,
  renderHighlightedSentence,
} from "@/lib/curation-helpers";

function getCuratorReportDisplay(
  report: CuratorReportSummaryDto,
  fallbackId: string
): {
  headline: string;
  subline: string | null;
  highlightText: string | null;
  isJapanese: boolean;
} {
  if (report.targetHeadline && report.targetHeadline.trim()) {
    return {
      headline: report.targetHeadline.trim(),
      subline: report.targetSubline?.trim() || null,
      highlightText: report.targetHighlightText?.trim() || null,
      isJapanese: Boolean(report.isHeadlineJapanese),
    };
  }

  // Graceful fallback for payloads without structured preview fields:
  // strip redundant target prefixes already shown in the badge above.
  const raw = (report.targetTitle || "").trim();
  if (!raw) {
    return {
      headline: `Mục tiêu #${(report.targetId || fallbackId).slice(0, 8)}`,
      subline: null,
      highlightText: null,
      isJapanese: false,
    };
  }

  if (report.targetType === "BankQuestion") {
    return {
      headline: raw.replace(/^Câu hỏi:\s*/i, "").trim() || raw,
      subline: null,
      highlightText: null,
      isJapanese: false,
    };
  }

  if (report.targetType === "ShadowingAttempt") {
    const cleaned = raw.replace(/^Shadowing:\s*/i, "").trim();
    return {
      headline: cleaned || "Luyện Shadowing",
      subline: null,
      highlightText: null,
      isJapanese: false,
    };
  }

  if (report.targetType === "LearningUnit") {
    const match = raw.match(/^Video:\s*(.+?)\s*-\s*Cụm\s*「(.+?)」$/);
    if (match) {
      return {
        headline: match[2],
        subline: match[1],
        highlightText: null,
        isJapanese: true,
      };
    }
    return {
      headline: raw.replace(/^(Video|Đơn vị học):\s*/i, "").trim(),
      subline: null,
      highlightText: null,
      isJapanese: false,
    };
  }

  const segMatch = raw.match(/^Video:\s*(.+?)\s*\((\d{2}:\d{2})\)(?:\s*-\s*OOV\s*「(.+?)」)?$/);
  if (segMatch) {
    return {
      headline: segMatch[1],
      subline: segMatch[2],
      highlightText: null,
      isJapanese: false,
    };
  }

  return {
    headline: raw.replace(/^Video:\s*/i, "").trim(),
    subline: null,
    highlightText: null,
    isJapanese: false,
  };
}

export type CuratorBoardViewMode = "grid" | "table";

interface CuratorReportBoardProps {
  reports: CuratorReportSummaryDto[];
  viewMode: CuratorBoardViewMode;
  onViewModeChange: (mode: CuratorBoardViewMode) => void;
  activeDrawerId: string | null;
  onQuickInspect: (reportId: string) => void;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  hasActiveFilter: boolean;
  onResetFilters: () => void;
  searchQuery: string;
  page: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  onPageChange: (nextPage: number) => void;
}

export function CuratorReportBoard({
  reports,
  viewMode,
  onViewModeChange,
  activeDrawerId,
  onQuickInspect,
  isLoading,
  error,
  onRetry,
  hasActiveFilter,
  onResetFilters,
  searchQuery,
  page,
  totalPages,
  totalCount,
  hasPreviousPage,
  hasNextPage,
  onPageChange,
}: CuratorReportBoardProps) {
  return (
    <section className="lg:col-span-9 space-y-4 min-w-0">
      {/* Toolbar kết quả + chuyển chế độ Lưới / Bảng */}
      <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl px-4 py-3 shadow-xs flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 text-xs">
          <span className="font-bold text-[#2D3436] dark:text-slate-100">
            Danh sách báo cáo
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700 font-mono text-[11px] font-bold text-[#5B8267] dark:text-[#84b291]">
            {searchQuery.trim()
              ? `${reports.length} / ${totalCount} vé`
              : `${totalCount} vé`}
          </span>
        </div>

        <div className="inline-flex items-center rounded-xl bg-slate-100 dark:bg-[#18232e] p-0.5 border border-slate-200/80 dark:border-slate-700/80 text-xs font-semibold">
          <button
            type="button"
            onClick={() => onViewModeChange("grid")}
            aria-pressed={viewMode === "grid"}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              viewMode === "grid"
                ? "bg-white dark:bg-[#151f28] text-[#5B8267] dark:text-[#84b291] shadow-2xs font-bold"
                : "text-slate-600 dark:text-slate-300 hover:text-[#2D3436] dark:hover:text-white"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Lưới thẻ</span>
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange("table")}
            aria-pressed={viewMode === "table"}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              viewMode === "table"
                ? "bg-white dark:bg-[#151f28] text-[#5B8267] dark:text-[#84b291] shadow-2xs font-bold"
                : "text-slate-600 dark:text-slate-300 hover:text-[#2D3436] dark:hover:text-white"
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>Bảng chi tiết</span>
          </button>
        </div>
      </div>

      {/* Trạng thái Loading / Error / Empty */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 space-y-3 animate-pulse"
            >
              <div className="flex items-center justify-between">
                <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-700" />
                <div className="h-5 w-24 rounded-full bg-slate-200 dark:bg-slate-700" />
              </div>
              <div className="h-4 w-full rounded bg-slate-200/80 dark:bg-slate-700/80" />
              <div className="h-4 w-3/4 rounded bg-slate-100 dark:bg-slate-800" />
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between">
                <div className="h-3 w-24 rounded bg-slate-100 dark:bg-slate-800" />
                <div className="h-6 w-24 rounded-lg bg-slate-200 dark:bg-slate-700" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="bg-white dark:bg-[#151f28] border border-rose-200 dark:border-rose-900/60 rounded-2xl p-10 text-center space-y-3">
          <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
            {error}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#18232e] text-xs font-semibold text-[#5B8267] dark:text-[#84b291] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Thử lại</span>
          </button>
        </div>
      ) : reports.length === 0 ? (
        <div className="bg-white dark:bg-[#151f28] border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-3">
          <p className="text-sm font-bold text-[#2D3436] dark:text-slate-200">
            Không tìm thấy báo cáo nào phù hợp
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
            Thử đổi bộ lọc trạng thái, đối tượng mục tiêu hoặc từ khóa tìm kiếm ở cột bên trái.
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#18232e] text-xs font-semibold text-[#5B8267] dark:text-[#84b291] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Đặt lại toàn bộ bộ lọc</span>
            </button>
          )}
        </div>
      ) : viewMode === "grid" ? (
        /* ── CHẾ ĐỘ LƯỚI THẺ 2 CỘT ── */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {reports.filter(Boolean).map((report, idx) => {
            const rawId = report.id || report.reportId || "";
            const ticketCode = rawId
              ? `#REP-${rawId.substring(0, 8).toUpperCase()}`
              : `#REP-${idx + 1}`;
            const targetInfo = formatTargetType(report.targetType);
            const TargetIcon = targetInfo.icon;
            const categoryLabel = formatCategoryVietnamese(report.category);
            const isDrawerOpen = Boolean(rawId && rawId === activeDrawerId);
            const isClosed =
              report.status === "Resolved" || report.status === "Dismissed";
            const sourceBadge = formatVideoSourceBadge(report.videoSourceType);
            const isOov = report.category === "Oov";
            const display = getCuratorReportDisplay(report, rawId);
            const showInlineHighlight = Boolean(
              display.highlightText && display.isJapanese
            );
            const showOovChip = Boolean(
              isOov && report.selectedOovText && !showInlineHighlight
            );

            return (
              <article
                key={rawId || `curator-card-${idx}`}
                className={`bg-white dark:bg-[#151f28] border rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3.5 transition-all shadow-xs ${
                  isDrawerOpen
                    ? "border-[#5B8267] ring-1 ring-[#5B8267]/25"
                    : "border-slate-200/90 dark:border-slate-800 hover:border-[#5B8267]/50"
                }`}
              >
                <div className="space-y-2.5">
                  {/* Top: Mã vé + Nguồn video nhẹ + Status */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Link
                        href={`/curator/reports/${rawId}`}
                        className="font-mono text-xs font-bold text-[#5B8267] dark:text-[#84b291] hover:underline shrink-0"
                      >
                        {ticketCode}
                      </Link>
                      {sourceBadge && (
                        <>
                          <span className="text-slate-300 dark:text-slate-700 text-[10px]">
                            •
                          </span>
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                            {sourceBadge.label}
                          </span>
                        </>
                      )}
                    </div>
                    <CuratorReportStatusBadge status={report.status} size="sm" />
                  </div>

                  {/* Tags cốt lõi: Đối tượng + Loại lỗi (tối giản tối đa 2 nhãn chính) */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700">
                      <TargetIcon className="w-3 h-3 text-slate-500 dark:text-slate-400 shrink-0" />
                      <span>{targetInfo.label}</span>
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-900">
                      {categoryLabel}
                    </span>
                    {showOovChip && (
                      <span className="font-japanese text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#5B8267]/10 dark:bg-[#5B8267]/20 text-[#3f5e48] dark:text-[#98c6a6] border border-[#5B8267]/25">
                        「{report.selectedOovText}」
                      </span>
                    )}
                  </div>

                  {/* Ngữ cảnh mục tiêu 2 tầng: Nội dung chính (tối đa 2 dòng) + Nguồn phụ (1 dòng mờ) */}
                  <div className="space-y-1">
                    <p
                      title={display.headline}
                      className={`text-[13px] font-bold text-[#2D3436] dark:text-slate-100 leading-snug line-clamp-2 break-words ${
                        display.isJapanese ? "font-japanese" : ""
                      }`}
                    >
                      {showInlineHighlight
                        ? renderHighlightedSentence(
                            display.headline,
                            display.highlightText,
                            isOov ? report.startCharIndex : null,
                            isOov ? report.endCharIndex : null
                          )
                        : display.headline}
                    </p>
                    {display.subline && (
                      <p
                        title={display.subline}
                        className="text-[11px] text-slate-500 dark:text-slate-400 truncate"
                      >
                        {display.subline}
                      </p>
                    )}
                  </div>
                </div>

                {/* Footer hành động gắn đáy */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1 font-bold text-[#5B8267] dark:text-[#84b291]">
                      <Users className="w-3.5 h-3.5" />
                      <span>{report.reportCount ?? 0} lượt</span>
                    </span>
                    <span>•</span>
                    <span className="font-mono">{formatDateTimeVi(report.createdAt)}</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onQuickInspect(rawId)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#18232e] hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#7ba989]" />
                      <span>Xem nhanh</span>
                    </button>

                    <Link
                      href={`/curator/reports/${rawId}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-[11px] font-bold transition-colors shadow-2xs"
                    >
                      <span>{isClosed ? "Chi tiết" : "Thẩm định"}</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* ── CHẾ ĐỘ BẢNG TÁC NGHIỆP GỌN ── */
        <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[760px]">
              <thead>
                <tr className="bg-slate-50/90 dark:bg-[#18232e] border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">Mã vé</th>
                  <th className="py-3 px-4 min-w-[260px]">Ngữ cảnh mục tiêu</th>
                  <th className="py-3 px-4">Phân loại lỗi</th>
                  <th className="py-3 px-4">Lượt</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {reports.filter(Boolean).map((report, idx) => {
                  const rawId = report.id || report.reportId || "";
                  const ticketCode = rawId
                    ? `#REP-${rawId.substring(0, 8).toUpperCase()}`
                    : `#REP-${idx + 1}`;
                  const targetInfo = formatTargetType(report.targetType);
                  const TargetIcon = targetInfo.icon;
                  const categoryLabel = formatCategoryVietnamese(report.category);
                  const isClosed =
                    report.status === "Resolved" || report.status === "Dismissed";
                  const sourceBadge = formatVideoSourceBadge(report.videoSourceType);
                  const isOov = report.category === "Oov";
                  const display = getCuratorReportDisplay(report, rawId);
                  const showInlineHighlight = Boolean(
                    display.highlightText && display.isJapanese
                  );
                  const showOovChip = Boolean(
                    isOov && report.selectedOovText && !showInlineHighlight
                  );

                  return (
                    <tr
                      key={rawId || `curator-row-${idx}`}
                      className="hover:bg-slate-50/80 dark:hover:bg-[#18232e]/80 transition-colors"
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap align-top">
                        <span className="font-mono font-bold text-[#5B8267] dark:text-[#84b291] block">
                          {ticketCode}
                        </span>
                        <span className="font-mono text-[10.5px] text-slate-400 mt-0.5 block">
                          {formatDateTimeVi(report.createdAt)}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 align-top space-y-1 max-w-[400px]">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            <TargetIcon className="w-3 h-3 shrink-0" />
                            <span>{targetInfo.label}</span>
                          </span>
                          {sourceBadge && (
                            <span className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400">
                              • {sourceBadge.label}
                            </span>
                          )}
                          {showOovChip && (
                            <span className="font-japanese text-[10.5px] font-bold px-1.5 py-0.5 rounded bg-[#5B8267]/10 dark:bg-[#5B8267]/20 text-[#3f5e48] dark:text-[#98c6a6] border border-[#5B8267]/25">
                              「{report.selectedOovText}」
                            </span>
                          )}
                        </div>
                        <p
                          title={display.headline}
                          className={`font-bold text-[#2D3436] dark:text-slate-100 leading-snug line-clamp-2 break-words ${
                            display.isJapanese ? "font-japanese" : ""
                          }`}
                        >
                          {showInlineHighlight
                            ? renderHighlightedSentence(
                                display.headline,
                                display.highlightText,
                                isOov ? report.startCharIndex : null,
                                isOov ? report.endCharIndex : null
                              )
                            : display.headline}
                        </p>
                        {display.subline && (
                          <p
                            title={display.subline}
                            className="text-[11px] text-slate-500 dark:text-slate-400 truncate"
                          >
                            {display.subline}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap align-top">
                        <span className="px-2 py-1 rounded-md bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-900 text-[11px] font-semibold inline-block">
                          {categoryLabel}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap align-top font-mono font-bold text-[#5B8267] dark:text-[#84b291]">
                        {report.reportCount ?? 0}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap align-top">
                        <CuratorReportStatusBadge status={report.status} size="sm" />
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap align-top text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onQuickInspect(rawId)}
                            title="Xem nhanh"
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#18232e] hover:border-[#5B8267]/50 text-slate-600 dark:text-slate-300 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#7ba989]" />
                          </button>
                          <Link
                            href={`/curator/reports/${rawId}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#5B8267] hover:bg-[#4a6b54] text-white text-[11px] font-bold"
                          >
                            <span>{isClosed ? "Chi tiết" : "Thẩm định"}</span>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Phân trang */}
      {totalPages > 1 && (
        <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl px-4 py-3 flex items-center justify-between gap-2 text-xs shadow-xs">
          <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">
            Trang {page} / {totalPages} • Tổng {totalCount} báo cáo
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onPageChange(Math.max(1, page - 1))}
              disabled={!hasPreviousPage || isLoading}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#18232e] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Trước</span>
            </button>
            <button
              type="button"
              onClick={() => onPageChange(page + 1)}
              disabled={!hasNextPage || isLoading}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#18232e] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <span>Sau</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
