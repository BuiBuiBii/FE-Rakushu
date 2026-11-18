"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Filter,
  Trash2,
  HelpCircle,
  Video,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { curationApi } from "@/api/curation.api";
import { LearnerIssueHistoryDto, PaginatedList, TargetType } from "@/types/curation";
import { getApiErrorMessage } from "@/lib/api-error";

function formatTargetType(targetType: TargetType): { label: string; icon: React.ElementType } {
  switch (targetType) {
    case "BankQuestion":
      return { label: "Ngân hàng câu hỏi", icon: HelpCircle };
    case "LearningUnit":
      return { label: "Đơn vị học / Video", icon: Video };
    case "KnowledgeMeaning":
      return { label: "Từ vựng & Ý nghĩa", icon: BookOpen };
    default:
      return { label: "Nội dung bài học", icon: HelpCircle };
  }
}

function formatCategoryLabel(category: string): string {
  const map: Record<string, string> = {
    WrongAnswerKey: "Đáp án sai",
    WrongExplanation: "Giải thích sai",
    DuplicateOptions: "Lựa chọn trùng lặp",
    TypoOrFormatError: "Sai chính tả / định dạng",
    TypingEvaluationError: "Lỗi chấm bài tự luận",
    AudioVideoSync: "Lệch âm thanh & phụ đề",
    CutoffContext: "Lệch mốc thời gian / cắt cụt câu",
    IncorrectMatching: "Gán nhầm từ vựng",
    GrammarError: "Lỗi ngữ pháp",
    UnclearMeaning: "Nghĩa tiếng Việt chưa chuẩn",
    inappropriate_context: "Không hợp ngữ cảnh",
    Typo: "Lỗi chính tả / âm đọc",
  };
  return map[category] || category;
}

export default function IssuesPage() {
  const [issuesData, setIssuesData] = useState<PaginatedList<LearnerIssueHistoryDto> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<"all" | "Pending" | "Investigating" | "Resolved" | "Dismissed">("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchIssues = useCallback(async (page: number) => {
    setIsLoading(true);
    try {
      const data = await curationApi.getMyIssueHistory(page, 10);
      setIssuesData(data);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err) || "Không thể tải danh sách báo cáo. Vui lòng thử lại!");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchIssues(currentPage);
  }, [fetchIssues, currentPage]);

  const handleDeleteIssue = async (id: string) => {
    if (!window.confirm("Bạn có chắc chắn muốn rút lại phản hồi này không?")) return;

    setDeletingId(id);
    try {
      await curationApi.deleteMyIssue(id);
      toast.success("Đã rút lại báo cáo thành công!");
      fetchIssues(currentPage);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err) || "Không thể rút lại báo cáo lúc này.");
    } finally {
      setDeletingId(null);
    }
  };

  const rawItems = issuesData?.items || [];
  const filteredIssues = rawItems.filter((iss) => {
    if (activeFilter === "all") return true;
    const rawStatus = (iss.status || iss.reportStatus || "Pending") as string;
    const mapped = rawStatus === "InReview" ? "Investigating" : rawStatus;
    return mapped === activeFilter;
  });

  return (
    <div className="w-full space-y-7 pb-16 pt-4 max-w-5xl mx-auto px-4 sm:px-6">
      {/* 1. Header Hero */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200/90 dark:border-slate-800 p-6 md:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 text-xs font-bold">
              <AlertCircle className="w-4 h-4" />
              <span>Trung tâm Phản hồi &amp; Góp ý Nội dung</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white">
              Báo cáo Sự cố Của Tôi
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed">
              Theo dõi tiến độ xử lý các phản ánh về nội dung video, câu hỏi ôn luyện và từ vựng của bạn. Khi có đủ số lượt báo cáo từ học viên, ban giám tuyển sẽ tiếp nhận kiểm định.
            </p>
          </div>
          <button
            type="button"
            onClick={() => fetchIssues(currentPage)}
            disabled={isLoading}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {/* 2. Bộ Lọc Tabs */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-200/90 dark:border-slate-800 p-3 shadow-xs flex-wrap">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Lọc trạng thái ({filteredIssues.length}/{rawItems.length})
            </span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: "all", label: "Tất cả" },
              { id: "Pending", label: "Đang chờ gom" },
              { id: "Investigating", label: "Đang kiểm tra" },
              { id: "Resolved", label: "Đã khắc phục" },
              { id: "Dismissed", label: "Đã đóng" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveFilter(f.id as typeof activeFilter)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeFilter === f.id
                    ? "bg-[#5B8267] text-white shadow-xs"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* 3. Danh sách báo cáo */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-200/80 dark:border-slate-800 p-5 animate-pulse space-y-3"
              >
                <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded-md w-1/3" />
                <div className="h-3 bg-slate-100 dark:bg-slate-800/60 rounded-md w-2/3" />
              </div>
            ))}
          </div>
        ) : filteredIssues.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200/90 dark:border-slate-800 p-12 text-center space-y-3 shadow-xs">
            <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              Không tìm thấy phản hồi nào
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              {activeFilter === "all"
                ? "Bạn chưa gửi bất kỳ phản ánh nội dung nào. Trong quá trình học, hãy nhấn biểu tượng lá cờ để báo lỗi nếu phát hiện điểm chưa chuẩn nhé!"
                : "Không có báo cáo nào ở trạng thái này."}
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {filteredIssues.map((issue) => {
              const targetInfo = formatTargetType(issue.targetType);
              const TargetIcon = targetInfo.icon;
              const rawStatus = (issue.status || issue.reportStatus || "Pending") as string;
              const normalizedStatus = (rawStatus === "InReview" ? "Investigating" : rawStatus) as
                | "Pending"
                | "Investigating"
                | "Resolved"
                | "Dismissed";

              const statusConfig = {
                Resolved: {
                  label: "Đã khắc phục",
                  badgeClass:
                    "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
                  icon: CheckCircle2,
                  note: "Nội dung đã được ban giám tuyển tiếp thu và cập nhật bản sửa.",
                },
                Investigating: {
                  label: "Đang kiểm định",
                  badgeClass:
                    "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800",
                  icon: Clock,
                  note: "Đã đủ ngưỡng báo cáo. Giám tuyển đang mở đối chiếu và chỉnh sửa.",
                },
                Pending: {
                  label: "Chờ gom nhóm",
                  badgeClass:
                    "bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800",
                  icon: Clock,
                  note: "Hệ thống đang tiếp tục ghi nhận phản ánh từ các học viên khác trước khi chuyển ban chuyên môn.",
                },
                Dismissed: {
                  label: "Đã đóng",
                  badgeClass:
                    "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700",
                  icon: XCircle,
                  note: "Ban giám tuyển đã thẩm định và xác nhận nội dung gốc hợp lệ.",
                },
              }[normalizedStatus] || {
                label: normalizedStatus,
                badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
                icon: Clock,
                note: "",
              };

              const StatusIcon = statusConfig.icon;

              return (
                <div
                  key={issue.id}
                  className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200/90 dark:border-slate-800 p-5 space-y-3.5 transition-all hover:shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                          <TargetIcon className="w-3.5 h-3.5" />
                          <span>{targetInfo.label}</span>
                        </span>
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                          {formatCategoryLabel(issue.category)}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(issue.createdAt).toLocaleDateString("vi-VN", {
                            hour: "2-digit",
                            minute: "2-digit",
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                      {issue.targetTitle && (
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-200 line-clamp-1">
                          {issue.targetTitle}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border shrink-0 ${statusConfig.badgeClass}`}
                      >
                        <StatusIcon className="w-3.5 h-3.5" />
                        <span>{statusConfig.label}</span>
                      </span>

                      {/* Nút Rút lại báo cáo: Chỉ cho phép khi vé còn Pending */}
                      {normalizedStatus === "Pending" && (
                        <button
                          type="button"
                          onClick={() => handleDeleteIssue(issue.id)}
                          disabled={deletingId === issue.id}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors border border-rose-200 dark:border-rose-900 cursor-pointer disabled:opacity-50"
                          title="Hủy / Rút lại phản ánh này"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{deletingId === issue.id ? "Đang rút..." : "Rút lại"}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {issue.learnerFeedback && (
                    <div className="bg-slate-50 dark:bg-slate-800/40 p-3 rounded-2xl border border-slate-100 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      <span className="font-bold text-slate-900 dark:text-white mr-1.5">Góp ý của bạn:</span>
                      {issue.learnerFeedback}
                    </div>
                  )}

                  {statusConfig.note && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
                      ℹ️ {statusConfig.note}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* 4. Phân trang */}
        {issuesData && issuesData.totalPages > 1 && (
          <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
            <span className="text-xs text-slate-500">
              Trang {issuesData.page} / {issuesData.totalPages} (Tổng {issuesData.totalCount} báo cáo)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={!issuesData.hasPreviousPage || isLoading}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Trước</span>
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => p + 1)}
                disabled={!issuesData.hasNextPage || isLoading}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
              >
                <span>Sau</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
