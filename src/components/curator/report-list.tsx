"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Play,
  ThumbsUp,
  AlertCircle,
  RefreshCw,
  Sparkles,
  ExternalLink,
  Clock,
  ArrowRight,
  CheckCircle2,
  XCircle,
  User,
  Film,
} from "lucide-react";
import {
  SubtitleReport,
  SubtitleReportCategory,
  SubtitleReportPriority,
  SubtitleReportStatus,
} from "@/types/curator";
import { cn } from "@/lib/utils";

interface ReportListProps {
  reports: SubtitleReport[];
  viewMode: "card" | "table";
  onInspectReport: (report: SubtitleReport) => void;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onResetFilter?: () => void;
}

const CATEGORY_TAGS: Record<SubtitleReportCategory, { label: string; icon: string }> = {
  mistranslation: { label: "Dịch sai nghĩa", icon: "🔄" },
  timing_mismatch: { label: "Lệch thời gian", icon: "⏱️" },
  wrong_spelling: { label: "Sai chính tả / Kanji", icon: "✍️" },
  grammar_error: { label: "Lỗi ngữ pháp", icon: "📚" },
  inappropriate_context: { label: "Không hợp ngữ cảnh", icon: "⚠️" },
  other: { label: "Góp ý khác", icon: "💬" },
};

const PRIORITY_BADGES: Record<
  SubtitleReportPriority,
  { label: string; className: string }
> = {
  urgent: {
    label: "Khẩn cấp",
    className:
      "bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60 font-bold animate-pulse",
  },
  high: {
    label: "Ưu tiên cao",
    className:
      "bg-[#E8A33D]/15 dark:bg-[#E8A33D]/25 text-[#b8761a] dark:text-[#E8A33D] border border-[#E8A33D]/40 font-bold",
  },
  medium: {
    label: "Trung bình",
    className:
      "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800/60",
  },
  low: {
    label: "Thấp",
    className:
      "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700",
  },
};

const STATUS_BADGES: Record<
  SubtitleReportStatus,
  { label: string; icon: any; className: string }
> = {
  pending: {
    label: "Chờ thẩm định",
    icon: Clock,
    className:
      "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/60",
  },
  accepted: {
    label: "Đã sửa phụ đề",
    icon: CheckCircle2,
    className:
      "bg-[#5B8267]/15 dark:bg-[#5B8267]/20 text-[#5B8267] dark:text-[#7da78c] border border-[#5B8267]/30 font-semibold",
  },
  rejected: {
    label: "Từ chối",
    icon: XCircle,
    className:
      "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700",
  },
  in_review: {
    label: "Đang kiểm tra",
    icon: RefreshCw,
    className:
      "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800/60",
  },
};

export function ReportList({
  reports,
  viewMode,
  onInspectReport,
  isLoading = false,
  error = null,
  onRetry,
  onResetFilter,
}: ReportListProps) {
  // 1. Error State
  if (error) {
    return (
      <div className="bg-white dark:bg-[#131c24] border border-rose-200 dark:border-rose-900/60 rounded-2xl p-10 text-center space-y-4 shadow-sm">
        <div className="w-12 h-12 rounded-full bg-rose-50 dark:bg-rose-950/50 text-rose-500 mx-auto flex items-center justify-center">
          <AlertCircle className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Không thể tải dữ liệu báo cáo phụ đề
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            {error || "Đã xảy ra lỗi khi kết nối tới máy chủ. Vui lòng kiểm tra đường truyền và thử lại."}
          </p>
        </div>
        {onRetry && (
          <button
            onClick={onRetry}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition-opacity"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Thử tải lại</span>
          </button>
        )}
      </div>
    );
  }

  // 2. Loading State (Skeleton)
  if (isLoading) {
    return (
      <div className="space-y-4">
        {viewMode === "card" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-5 space-y-4 animate-pulse"
              >
                <div className="flex gap-3">
                  <div className="w-20 h-14 bg-slate-200 dark:bg-slate-800 rounded-xl shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
                    <div className="h-3 bg-slate-100 dark:bg-slate-800/60 rounded w-1/2" />
                  </div>
                </div>
                <div className="h-16 bg-slate-100 dark:bg-slate-800/50 rounded-xl" />
                <div className="h-16 bg-slate-100 dark:bg-slate-800/50 rounded-xl" />
                <div className="flex justify-between items-center pt-2">
                  <div className="h-6 w-24 bg-slate-200 dark:bg-slate-800 rounded-lg" />
                  <div className="h-8 w-28 bg-slate-200 dark:bg-slate-800 rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-4">
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-14 bg-slate-100 dark:bg-slate-800/60 rounded-xl animate-pulse"
                />
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // 3. Empty State
  if (reports.length === 0) {
    return (
      <div className="bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-12 text-center space-y-4 shadow-sm">
        <div className="w-14 h-14 rounded-2xl bg-[#5B8267]/10 text-[#5B8267] mx-auto flex items-center justify-center">
          <Sparkles className="w-7 h-7" />
        </div>
        <div className="max-w-md mx-auto">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Không tìm thấy báo cáo phụ đề nào
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            Không có báo cáo nào khớp với các tiêu chí tìm kiếm hoặc bộ lọc hiện tại của bạn.
          </p>
        </div>
        {onResetFilter && (
          <button
            onClick={onResetFilter}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Đặt lại toàn bộ bộ lọc</span>
          </button>
        )}
      </div>
    );
  }

  // 4. Card View (Default)
  if (viewMode === "card") {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {reports.map((report) => {
          const cat = CATEGORY_TAGS[report.reportCategory] || {
            label: "Khác",
            icon: "💬",
          };
          const priority = PRIORITY_BADGES[report.priority];
          const status = STATUS_BADGES[report.status];
          const StatusIcon = status.icon;

          return (
            <div
              key={report.id}
              className="bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-5 hover:border-[#5B8267]/50 hover:shadow-md transition-all duration-200 flex flex-col justify-between group"
            >
              <div className="space-y-3.5">
                {/* Video Info Header */}
                <div className="flex gap-3 items-start">
                  {/* Thumbnail with Timestamp overlay */}
                  <div className="relative w-24 h-16 rounded-xl overflow-hidden bg-slate-900 shrink-0 border border-slate-200/60 dark:border-slate-700/60">
                    <img
                      src={report.videoThumbnail}
                      alt={report.videoTitle}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/25 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Play className="w-5 h-5 text-white fill-white" />
                    </div>
                    {/* Timestamp Tag */}
                    <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-md bg-black/80 backdrop-blur-xs text-[10px] font-bold text-white tracking-wider flex items-center gap-0.5">
                      <Clock className="w-2.5 h-2.5 text-[#E8A33D]" />
                      {report.timestampFormatted}
                    </span>
                  </div>

                  {/* Title & Category & Priority */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        <span>{cat.icon}</span>
                        <span>{cat.label}</span>
                      </span>
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-md text-[10px]",
                          priority.className
                        )}
                      >
                        {priority.label}
                      </span>
                    </div>

                    <h4
                      title={report.videoTitle}
                      className="text-xs font-bold text-slate-800 dark:text-slate-200 line-clamp-2 leading-snug group-hover:text-[#5B8267] transition-colors"
                    >
                      {report.videoTitle}
                    </h4>
                  </div>
                </div>

                {/* Target Token Highlight */}
                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Từ khóa:
                    </span>
                    <span className="font-japanese text-sm font-bold text-slate-900 dark:text-white">
                      「{report.targetToken}」
                    </span>
                  </div>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold",
                      status.className
                    )}
                  >
                    <StatusIcon className="w-3 h-3" />
                    <span>{status.label}</span>
                  </span>
                </div>

                {/* Subtitle Comparison Section */}
                <div className="space-y-2 text-xs">
                  {/* Original Subtitle (Red/Warning tint) */}
                  <div className="p-2.5 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/60 dark:border-rose-900/40 space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-bold text-rose-600 dark:text-rose-400">
                      <span>PHỤ ĐỀ HIỆN TẠI (GỐC)</span>
                      <span className="text-[10px] font-normal text-slate-400">Audio: {report.timestampFormatted}</span>
                    </div>
                    <p className="font-japanese text-slate-700 dark:text-slate-300 font-medium">
                      {report.originalSubtitleJp}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 text-[11px] italic">
                      VN: &ldquo;{report.originalSubtitleVn}&rdquo;
                    </p>
                  </div>

                  {/* Suggested Correction (Matcha tint) */}
                  <div className="p-2.5 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/15 border border-[#5B8267]/30 space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-bold text-[#5B8267] dark:text-[#a3c4ad]">
                      <span>ĐỀ XUẤT SỬA ĐỔI CỦA HỌC VIÊN</span>
                      <span className="text-[10px] font-bold text-[#E8A33D] flex items-center gap-0.5">
                        <ThumbsUp className="w-2.5 h-2.5" /> +{report.upvotesCount}
                      </span>
                    </div>
                    {report.suggestedCorrectionJp && (
                      <p className="font-japanese text-slate-800 dark:text-slate-200 font-medium">
                        {report.suggestedCorrectionJp}
                      </p>
                    )}
                    <p className="text-slate-800 dark:text-slate-100 font-medium text-[11px]">
                      VN: &ldquo;{report.suggestedCorrectionVn}&rdquo;
                    </p>
                  </div>

                  {/* Reported Reason Note */}
                  <div className="text-[11px] text-slate-600 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/40 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800/80">
                    <span className="font-semibold text-slate-700 dark:text-slate-300 mr-1">
                      Lý do:
                    </span>
                    <span className="line-clamp-2">{report.reportedReason}</span>
                  </div>
                </div>
              </div>

              {/* Card Footer: Reporter & Action button */}
              <div className="pt-3.5 mt-3.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                {/* Reporter Profile */}
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500">
                    {report.reporterAvatar ? (
                      <img
                        src={report.reporterAvatar}
                        alt={report.reporterName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="block text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                      {report.reporterName}
                    </span>
                    <span className="block text-[10px] text-slate-400 font-medium truncate">
                      Học viên
                    </span>
                  </div>
                </div>

                {/* Actions: Studio Link & Inspect Button */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <Link
                    href={`/curator/videos/${report.videoId}?t=${report.videoTimestamp}`}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-[#2E90D9] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    title={`Mở Studio tại mốc ${report.timestampFormatted}`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>

                  <button
                    onClick={() => onInspectReport(report)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold shadow-sm shadow-[#5B8267]/20 transition-all duration-150 min-h-[34px]"
                  >
                    <span>Thẩm định</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // 5. Table View
  return (
    <div className="bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-100/70 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 text-[11px] font-bold uppercase tracking-wider border-b border-slate-200/80 dark:border-slate-800/80">
              <th className="py-3 px-4 min-w-[200px]">Video &amp; Thời điểm</th>
              <th className="py-3 px-4 min-w-[140px]">Từ khóa &amp; Lỗi</th>
              <th className="py-3 px-4 min-w-[260px]">So sánh phụ đề</th>
              <th className="py-3 px-4 min-w-[140px]">Người báo cáo</th>
              <th className="py-3 px-4 text-center min-w-[110px]">Trạng thái</th>
              <th className="py-3 px-4 text-right min-w-[110px]">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
            {reports.map((report) => {
              const cat = CATEGORY_TAGS[report.reportCategory] || {
                label: "Khác",
                icon: "💬",
              };
              const priority = PRIORITY_BADGES[report.priority];
              const status = STATUS_BADGES[report.status];
              const StatusIcon = status.icon;

              return (
                <tr
                  key={report.id}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                >
                  {/* Video & Timestamp */}
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5">
                      <div className="relative w-14 h-10 rounded-lg overflow-hidden bg-slate-900 shrink-0">
                        <img
                          src={report.videoThumbnail}
                          alt={report.videoTitle}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-0.5 right-0.5 px-1 py-0.2 rounded bg-black/80 text-[9px] font-bold text-white">
                          {report.timestampFormatted}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 dark:text-slate-200 line-clamp-1">
                          {report.videoTitle}
                        </p>
                        <span className="text-[10px] text-slate-400 font-mono">
                          Giây: {report.videoTimestamp}s
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Token & Category */}
                  <td className="py-3 px-4">
                    <div className="space-y-1">
                      <span className="font-japanese font-bold text-sm text-slate-900 dark:text-white block">
                        「{report.targetToken}」
                      </span>
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="inline-block px-1.5 py-0.5 rounded text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {cat.icon} {cat.label}
                        </span>
                        <span
                          className={cn(
                            "px-1.5 py-0.5 rounded text-[10px]",
                            priority.className
                          )}
                        >
                          {priority.label}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Subtitle comparison */}
                  <td className="py-3 px-4">
                    <div className="space-y-1">
                      <div className="text-[11px] text-rose-600 dark:text-rose-400 line-clamp-1">
                        <span className="font-bold mr-1">Gốc:</span>
                        <span>{report.originalSubtitleVn}</span>
                      </div>
                      <div className="text-[11px] text-[#5B8267] dark:text-[#a3c4ad] font-semibold line-clamp-1">
                        <span className="font-bold mr-1">Đề xuất:</span>
                        <span>{report.suggestedCorrectionVn}</span>
                      </div>
                      <p className="text-[10px] text-slate-400 line-clamp-1 italic">
                        {report.reportedReason}
                      </p>
                    </div>
                  </td>

                  {/* Reporter & Upvotes */}
                  <td className="py-3 px-4">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-slate-100">
                        {report.reporterName}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[10px] text-slate-400 font-medium">
                          Học viên
                        </span>
                        <span className="text-slate-300 dark:text-slate-700">•</span>
                        <span className="text-[10px] font-bold text-[#E8A33D] flex items-center gap-0.5">
                          <ThumbsUp className="w-2.5 h-2.5" /> +{report.upvotesCount}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Status */}
                  <td className="py-3 px-4 text-center">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold",
                        status.className
                      )}
                    >
                      <StatusIcon className="w-3.5 h-3.5" />
                      <span>{status.label}</span>
                    </span>
                  </td>

                  {/* Action */}
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <Link
                        href={`/curator/videos/${report.videoId}?t=${report.videoTimestamp}`}
                        className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-[#2E90D9] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        title={`Mở Studio tại mốc ${report.timestampFormatted}`}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>

                      <button
                        onClick={() => onInspectReport(report)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold shadow-sm transition-all"
                      >
                        <span>Thẩm định</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
