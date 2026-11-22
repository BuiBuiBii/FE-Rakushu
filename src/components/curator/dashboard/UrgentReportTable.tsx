"use client";

import React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowUpRight,
  Clock,
  FileCheck2,
  ListFilter,
  ShieldAlert,
} from "lucide-react";
import { ReportQueueItem } from "@/types/curator-dashboard";
import { TargetType } from "@/types/curation";

interface UrgentReportTableProps {
  reports: ReportQueueItem[];
  isLoading?: boolean;
}

/**
 * Hàm format thời gian gửi tương đối thân thiện (VD: "24 phút trước", "2 giờ trước")
 */
function formatRelativeTime(isoString: string): string {
  try {
    const diffMs = Date.now() - new Date(isoString).getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    if (diffMins < 1) return "Vừa xong";
    if (diffMins < 60) return `${diffMins} phút trước`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} giờ trước`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return "Hôm qua";
    return `${diffDays} ngày trước`;
  } catch {
    return isoString;
  }
}

/**
 * Định hình màu sắc cho từng Loại lỗi (Category) đồng bộ light & dark
 */
function getCategoryTagStyle(category: string): { bg: string; text: string; border: string } {
  switch (category) {
    case "Mistranslation":
      return {
        bg: "bg-rose-50 dark:bg-rose-950/40",
        text: "text-rose-700 dark:text-rose-300",
        border: "border-rose-200 dark:border-rose-800/60",
      };
    case "WrongAnswerKey":
      return {
        bg: "bg-amber-50 dark:bg-amber-950/40",
        text: "text-amber-700 dark:text-amber-300",
        border: "border-amber-200 dark:border-amber-800/60",
      };
    case "SubtitleTranslationError":
    case "AudioVideoSync":
      return {
        bg: "bg-sky-50 dark:bg-sky-950/40",
        text: "text-sky-700 dark:text-sky-300",
        border: "border-sky-200 dark:border-sky-800/60",
      };
    case "IncorrectMatching":
      return {
        bg: "bg-purple-50 dark:bg-purple-950/40",
        text: "text-purple-700 dark:text-purple-300",
        border: "border-purple-200 dark:border-purple-800/60",
      };
    default:
      return {
        bg: "bg-slate-100 dark:bg-slate-800/60",
        text: "text-slate-700 dark:text-slate-300",
        border: "border-slate-200 dark:border-slate-700/60",
      };
  }
}

/**
 * Định hình badge cho Đối tượng bị báo (TargetType)
 */
function getTargetTypeBadge(targetType: TargetType | "KnowledgeMeaning" | string) {
  switch (targetType) {
    case "LearningUnit":
      return {
        label: "LearningUnit",
        className: "bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800/60",
      };
    case "BankQuestion":
      return {
        label: "BankQuestion",
        className: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60",
      };
    case "KnowledgeMeaning":
      return {
        label: "KnowledgeMeaning",
        className: "bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800/60",
      };
    case "TranscriptSegment":
    default:
      return {
        label: String(targetType || "LearningUnit"),
        className: "bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700",
      };
  }
}

export function UrgentReportTable({ reports, isLoading = false }: UrgentReportTableProps) {
  const router = useRouter();

  return (
    <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs space-y-4">
      {/* 1. Header Table */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800/80">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-[#2D3436] dark:text-slate-100">
              Hàng đợi xử lý báo cáo mới nhất (Urgent Triage Table)
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60">
              Top 5 ưu tiên
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Các báo cáo lỗi cần Curator thẩm định và ra quyết định xử lý ngay
          </p>
        </div>

        <Link
          href="/curator/reports"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors self-start sm:self-auto shadow-2xs"
        >
          <ListFilter className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
          <span>Vào hòm thư báo cáo đầy đủ</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
        </Link>
      </div>

      {/* 2. Content Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <th className="py-2.5 px-3">Loại lỗi (Category)</th>
              <th className="py-2.5 px-3">Đối tượng (Target Type)</th>
              <th className="py-2.5 px-3">Nội dung chi tiết</th>
              <th className="py-2.5 px-3">Thời gian gửi</th>
              <th className="py-2.5 px-3">Trạng thái</th>
              <th className="py-2.5 px-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs text-slate-700 dark:text-slate-200">
            {isLoading ? (
              // Skeleton rows
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={idx} className="animate-pulse">
                  <td className="py-3 px-3">
                    <div className="h-5 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
                  </td>
                  <td className="py-3 px-3">
                    <div className="h-5 w-28 bg-slate-200 dark:bg-slate-800 rounded" />
                  </td>
                  <td className="py-3 px-3">
                    <div className="h-4 w-48 bg-slate-200 dark:bg-slate-800 rounded" />
                  </td>
                  <td className="py-3 px-3">
                    <div className="h-4 w-20 bg-slate-200 dark:bg-slate-800 rounded" />
                  </td>
                  <td className="py-3 px-3">
                    <div className="h-5 w-16 bg-slate-200 dark:bg-slate-800 rounded" />
                  </td>
                  <td className="py-3 px-3 text-right">
                    <div className="h-7 w-20 bg-slate-200 dark:bg-slate-800 rounded ml-auto" />
                  </td>
                </tr>
              ))
            ) : reports.length === 0 ? (
              // Empty state
              <tr>
                <td colSpan={6} className="py-10 text-center">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                      <FileCheck2 className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                      Tuyệt vời! Không có báo cáo nào tồn đọng trong hàng đợi khẩn cấp
                    </p>
                    <p className="text-xs text-slate-400">
                      Tất cả vé báo cáo đã được ban giám tuyển xử lý trọn vẹn.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              // Rows
              reports.map((report) => {
                const categoryStyle = getCategoryTagStyle(report.category);
                const targetTypeBadge = getTargetTypeBadge(report.targetType);

                return (
                  <tr
                    key={report.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors group"
                  >
                    {/* 1. Loại lỗi */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold border ${categoryStyle.bg} ${categoryStyle.text} ${categoryStyle.border}`}
                      >
                        {report.categoryLabel || report.category}
                      </span>
                    </td>

                    {/* 2. Đối tượng bị báo */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${targetTypeBadge.className}`}
                      >
                        <code>{targetTypeBadge.label}</code>
                      </span>
                    </td>

                    {/* 3. Tiêu đề mục tiêu bị báo */}
                    <td className="py-3 px-3">
                      <div className="max-w-[280px] sm:max-w-[360px] truncate text-slate-800 dark:text-slate-300 font-medium font-japanese">
                        {report.targetTitle || "Báo cáo lỗi nội dung học liệu"}
                      </div>
                    </td>

                    {/* 4. Thời gian gửi (Relative) */}
                    <td className="py-3 px-3 whitespace-nowrap text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1 font-mono text-[11px]">
                        <Clock className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                        {formatRelativeTime(report.createdAt)}
                      </span>
                    </td>

                    {/* 5. Trạng thái */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      {report.status === "Pending" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                          Pending
                        </span>
                      ) : report.status === "InReview" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800/60">
                          <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                          InReview
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                          {report.status}
                        </span>
                      )}
                    </td>

                    {/* 6. Thao tác */}
                    <td className="py-3 px-3 whitespace-nowrap text-right">
                      <button
                        type="button"
                        onClick={() => router.push(`/curator/reports/${report.id}`)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold transition-all shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer"
                      >
                        <span>Xử lý ngay</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
