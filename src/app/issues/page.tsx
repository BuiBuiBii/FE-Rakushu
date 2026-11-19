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
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  XCircle,
  MessageSquare,
  MessageCircle,
  Archive,
  History,
} from "lucide-react";
import toast from "react-hot-toast";
import { curationApi } from "@/api/curation.api";
import {
  CurationTargetSnapshotDto,
  LearnerIssueHistoryDto,
  LearnerTargetContextDto,
  PaginatedList,
  QuestionAnswerOption,
  TargetType,
} from "@/types/curation";
import { getApiErrorMessage } from "@/lib/api-error";
import { stripHtmlToPlainText } from "@/lib/html-utils";

function formatTargetType(targetType: TargetType): { label: string; icon: React.ElementType } {
  switch (targetType) {
    case "BankQuestion":
      return { label: "Ngân hàng câu hỏi", icon: HelpCircle };
    case "TranscriptSegment":
      return { label: "Câu thoại & Phụ đề", icon: Video };
    case "LearningUnit":
      return { label: "Từ vựng trong video", icon: Video };
    default:
      return { label: "Nội dung bài học", icon: HelpCircle };
  }
}

function formatCategoryLabel(category: string): string {
  const map: Record<string, string> = {
    AudioVideoSync: "Lệch âm thanh & phụ đề",
    CutoffContext: "Lệch mốc thời gian / cắt cụt câu",
    GrammarOrTranscriptError: "Lỗi ngữ pháp / lời thoại gốc",
    IncorrectMatching: "Gán nhầm từ vựng / highlight",
    SubtitleTranslationError: "Bản dịch phụ đề sai nghĩa",
    GrammarError: "Lỗi ngữ pháp",
    WrongAnswerKey: "Đáp án sai",
    WrongExplanation: "Giải thích sai",
    DuplicateOptions: "Lựa chọn trùng lặp",
    TypingEvaluationError: "Lỗi chấm bài tự luận",
    TypoOrFormatError: "Sai chính tả / định dạng",
  };
  return map[category] || category;
}

function formatDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

function renderHighlightedSentence(sentence?: string | null, targetWord?: string | null) {
  if (!sentence) return null;
  if (!targetWord || !sentence.includes(targetWord)) {
    return <span>{sentence}</span>;
  }
  const parts = sentence.split(targetWord);
  return (
    <span>
      {parts.map((part, index) => (
        <React.Fragment key={index}>
          {part}
          {index < parts.length - 1 && (
            <mark className="bg-amber-300 dark:bg-amber-500/30 text-amber-950 dark:text-amber-200 font-bold px-1.5 py-0.5 rounded border border-amber-400 dark:border-amber-600">
              {targetWord}
            </mark>
          )}
        </React.Fragment>
      ))}
    </span>
  );
}

function parseAnswerOptions(answers?: Array<string | QuestionAnswerOption>) {
  return (answers || []).map((ans, idx) => {
    const isAnsObj = typeof ans === "object" && ans !== null;
    const ansId =
      isAnsObj && "id" in ans && ans.id
        ? String(ans.id)
        : String.fromCharCode(65 + idx);
    const ansText =
      isAnsObj && "text" in ans && ans.text !== undefined
        ? String(ans.text)
        : typeof ans === "string"
        ? ans
        : String(ans ?? "");
    return { ansId, ansText };
  });
}

function TargetContextCard({
  targetType,
  targetTitle,
  category,
  status,
  context,
  reportedSnapshot,
}: {
  targetType: TargetType;
  targetTitle?: string | null;
  category?: string;
  status?: "Pending" | "Investigating" | "Resolved" | "Dismissed";
  context?: LearnerTargetContextDto | null;
  reportedSnapshot?: CurationTargetSnapshotDto | null;
}) {
  const [viewMode, setViewMode] = useState<"current" | "snapshot">(
    context ? "current" : "snapshot"
  );

  if (targetType === "BankQuestion") {
    const isFinalized = status === "Resolved" || status === "Dismissed";

    const liveAnswers = parseAnswerOptions(context?.answers);
    const liveCorrect = context?.correctAnswer || "";
    const liveExplanation = stripHtmlToPlainText(context?.explanation);
    const liveQuestion =
      context?.questionTitle ||
      (!reportedSnapshot?.questionTitle && targetTitle
        ? targetTitle.replace(/^Câu hỏi:\s*/, "")
        : "");
    const hasLive = Boolean(
      context && (context.questionTitle || liveAnswers.length > 0 || liveExplanation)
    );

    const snapQuestion = reportedSnapshot?.questionTitle || "";
    const snapAnswers = parseAnswerOptions(reportedSnapshot?.answers);
    const snapCorrect = reportedSnapshot?.correctAnswer || "";
    const snapExplanation = stripHtmlToPlainText(reportedSnapshot?.explanation);
    const hasSnapshot = Boolean(snapQuestion || snapAnswers.length > 0 || snapExplanation);

    const hasChangedFromSnapshot =
      hasLive &&
      hasSnapshot &&
      (liveQuestion.trim() !== snapQuestion.trim() ||
        liveCorrect.trim().toLowerCase() !== snapCorrect.trim().toLowerCase() ||
        liveExplanation.trim() !== snapExplanation.trim() ||
        JSON.stringify(liveAnswers) !== JSON.stringify(snapAnswers));

    // Only reveal post-edit version or soft-delete badge AFTER Curator finalizes (Resolved / Dismissed).
    const effectiveMode: "current" | "snapshot" = !isFinalized
      ? hasSnapshot
        ? "snapshot"
        : "current"
      : !hasLive && hasSnapshot
      ? "snapshot"
      : hasChangedFromSnapshot
      ? viewMode
      : "current";

    const displayQuestion = effectiveMode === "snapshot" ? snapQuestion : liveQuestion;
    const displayAnswers = effectiveMode === "snapshot" ? snapAnswers : liveAnswers;
    const displayCorrect = effectiveMode === "snapshot" ? snapCorrect : liveCorrect;
    const displayExplanation = effectiveMode === "snapshot" ? snapExplanation : liveExplanation;
    const displayExpression =
      effectiveMode === "snapshot"
        ? reportedSnapshot?.expression || context?.expression
        : context?.expression || reportedSnapshot?.expression;
    const displayReading =
      effectiveMode === "snapshot"
        ? reportedSnapshot?.reading || context?.reading
        : context?.reading || reportedSnapshot?.reading;
    const displayMeaning =
      effectiveMode === "snapshot"
        ? reportedSnapshot?.meaning || context?.meaning
        : context?.meaning || reportedSnapshot?.meaning;
    const isArchived = isFinalized && context?.isActive === false;
    const showDiffToggle = isFinalized && hasChangedFromSnapshot;
    const showSnapshotOnlyBadge = isFinalized && !hasLive && hasSnapshot;

    if (!displayQuestion && displayAnswers.length === 0 && !displayExplanation) {
      return null;
    }

    return (
      <div className="bg-amber-50/60 dark:bg-amber-950/20 rounded-2xl border border-amber-200/80 dark:border-amber-900/40 p-4 space-y-3">
        {(isArchived || showDiffToggle || showSnapshotOnlyBadge) && (
          <div className="flex items-center justify-between gap-2 flex-wrap pb-2 border-b border-amber-200/60 dark:border-amber-900/40">
            <div className="flex items-center gap-1.5 flex-wrap">
              {isArchived && (
                <span className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                  <Archive className="w-3 h-3" />
                  <span>Đã gỡ khỏi ngân hàng đề</span>
                </span>
              )}
              {showSnapshotOnlyBadge && (
                <span className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  <History className="w-3 h-3" />
                  <span>Bản lưu lúc báo cáo</span>
                </span>
              )}
              {showDiffToggle && (
                <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-amber-800 dark:text-amber-300">
                  <History className="w-3 h-3" />
                  <span>
                    {effectiveMode === "current"
                      ? status === "Resolved"
                        ? "Đang xem phiên bản sau khi khắc phục"
                        : "Đang xem phiên bản hiện tại"
                      : "Đang xem nội dung gốc lúc bạn báo cáo"}
                  </span>
                </span>
              )}
            </div>

            {showDiffToggle && (
              <div className="inline-flex items-center rounded-lg bg-white/80 dark:bg-slate-900/70 p-0.5 border border-amber-200/80 dark:border-amber-900/60 text-[10.5px] font-semibold">
                <button
                  type="button"
                  onClick={() => setViewMode("current")}
                  className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                    effectiveMode === "current"
                      ? "bg-[#5B8267] text-white shadow-2xs"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                  }`}
                >
                  Sau chỉnh sửa
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("snapshot")}
                  className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                    effectiveMode === "snapshot"
                      ? "bg-amber-600 text-white shadow-2xs"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                  }`}
                >
                  Lúc báo cáo
                </button>
              </div>
            )}
          </div>
        )}

        {displayQuestion && (
          <div className="space-y-1.5">
            <span className="text-[10.5px] font-bold text-amber-900/80 dark:text-amber-300 block">
              Câu hỏi:
            </span>
            <div className="text-xs font-semibold text-slate-900 dark:text-white leading-relaxed bg-white dark:bg-slate-900/80 p-3 rounded-xl border border-amber-100 dark:border-amber-950 font-japanese">
              {displayQuestion}
            </div>
          </div>
        )}

        {/* Các phương án trả lời */}
        {displayAnswers.length > 0 && (
          <div className="space-y-1.5">
            <span className="text-[10.5px] font-bold text-amber-900/80 dark:text-amber-300 block">
              Các phương án lựa chọn:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {displayAnswers.map(({ ansId, ansText }, idx) => {
                const isCorrect =
                  displayCorrect !== "" &&
                  (ansId.trim().toLowerCase() === displayCorrect.trim().toLowerCase() ||
                    ansText.trim().toLowerCase() === displayCorrect.trim().toLowerCase());
                return (
                  <div
                    key={idx}
                    className={`p-2 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                      isCorrect
                        ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 font-semibold"
                        : "bg-white dark:bg-slate-900/70 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`w-5 h-5 rounded flex items-center justify-center font-bold text-[10px] ${
                          isCorrect
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        {ansId}
                      </span>
                      <span className="font-japanese text-xs">{ansText}</span>
                    </div>
                    {isCorrect && (
                      <span className="text-[9.5px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100/70 dark:bg-emerald-900/50 px-1.5 py-0.5 rounded">
                        Đáp án chuẩn
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Giải thích câu hỏi (đã lọc sạch thẻ HTML) */}
        {displayExplanation && (
          <div className="p-2.5 rounded-xl bg-amber-100/50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/50 space-y-1 text-xs">
            <span className="font-bold text-amber-900 dark:text-amber-300 block text-[10.5px]">
              Giải thích câu hỏi:
            </span>
            <p className="text-slate-800 dark:text-slate-200 leading-relaxed text-[11.5px] whitespace-pre-line">
              {displayExplanation}
            </p>
          </div>
        )}

        {(displayExpression || displayMeaning) && (
          <div className="text-[11px] text-amber-900/90 dark:text-amber-200/90 flex items-center gap-1.5 flex-wrap pt-0.5">
            <span className="font-semibold text-slate-500 dark:text-slate-400">Từ vựng mục tiêu:</span>
            <span className="font-bold text-slate-900 dark:text-white">{displayExpression}</span>
            {displayReading && <span className="text-slate-500 font-medium">({displayReading})</span>}
            {displayMeaning && <span>— {displayMeaning}</span>}
          </div>
        )}
      </div>
    );
  }

  if (targetType === "LearningUnit" || targetType === "TranscriptSegment") {
    const isFinalized = status === "Resolved" || status === "Dismissed";
    const formatMmSs = (secs?: number | null) => {
      if (secs === undefined || secs === null) return "";
      const safe = Math.max(0, secs);
      return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(Math.floor(safe % 60)).padStart(2, "0")}`;
    };

    const hasLive = Boolean(
      context &&
        (context.originalSentenceJp ||
          context.subtitleVn ||
          context.videoTitle ||
          context.startTimeSeconds != null)
    );
    const hasSnapshot = Boolean(
      reportedSnapshot &&
        (reportedSnapshot.originalSentenceJp ||
          reportedSnapshot.subtitleVn ||
          reportedSnapshot.videoTitle ||
          reportedSnapshot.startTimeSeconds != null)
    );

    const liveStart = context?.startTimeSeconds ?? null;
    const liveEnd = context?.endTimeSeconds ?? null;
    const snapStart = reportedSnapshot?.startTimeSeconds ?? null;
    const snapEnd = reportedSnapshot?.endTimeSeconds ?? null;

    const timingChanged =
      hasLive &&
      hasSnapshot &&
      liveStart != null &&
      liveEnd != null &&
      snapStart != null &&
      snapEnd != null &&
      (Math.abs(liveStart - snapStart) > 0.05 || Math.abs(liveEnd - snapEnd) > 0.05);

    const jpChanged =
      hasLive &&
      hasSnapshot &&
      (context?.originalSentenceJp || "").trim() !==
        (reportedSnapshot?.originalSentenceJp || "").trim();

    const vnChanged =
      hasLive &&
      hasSnapshot &&
      (context?.subtitleVn || "").trim() !== (reportedSnapshot?.subtitleVn || "").trim();

    const unitChanged =
      hasLive &&
      hasSnapshot &&
      targetType === "LearningUnit" &&
      ((context?.expression || context?.targetToken || "").trim() !==
        (reportedSnapshot?.expression || reportedSnapshot?.targetToken || "").trim() ||
        (context?.meaning || "").trim() !== (reportedSnapshot?.meaning || "").trim() ||
        (reportedSnapshot?.startTokenIndex != null &&
          context?.startTokenIndex !== reportedSnapshot.startTokenIndex) ||
        (reportedSnapshot?.endTokenIndex != null &&
          context?.endTokenIndex !== reportedSnapshot.endTokenIndex));

    const hasVideoChanged = timingChanged || jpChanged || vnChanged || unitChanged;
    const showDiffToggle = isFinalized && hasVideoChanged;

    const effectiveMode: "current" | "snapshot" = !isFinalized
      ? hasSnapshot
        ? "snapshot"
        : "current"
      : !hasLive && hasSnapshot
      ? "snapshot"
      : hasVideoChanged
      ? viewMode
      : "current";

    const displayVideoTitle =
      effectiveMode === "snapshot"
        ? reportedSnapshot?.videoTitle || context?.videoTitle || "Video bài học"
        : context?.videoTitle || reportedSnapshot?.videoTitle || "Video bài học";
    const displayStart = effectiveMode === "snapshot" ? snapStart : liveStart ?? snapStart;
    const displayEnd = effectiveMode === "snapshot" ? snapEnd : liveEnd ?? snapEnd;
    const displayTs =
      effectiveMode === "snapshot"
        ? formatMmSs(snapStart)
        : context?.videoTimestampFormatted || formatMmSs(liveStart ?? snapStart);
    const displayJp =
      effectiveMode === "snapshot"
        ? reportedSnapshot?.originalSentenceJp || ""
        : context?.originalSentenceJp || reportedSnapshot?.originalSentenceJp || "";
    const displayVn =
      effectiveMode === "snapshot"
        ? reportedSnapshot?.subtitleVn || ""
        : context?.subtitleVn || reportedSnapshot?.subtitleVn || "";
    const displayExpr =
      effectiveMode === "snapshot"
        ? reportedSnapshot?.expression || reportedSnapshot?.targetToken || ""
        : context?.expression || context?.targetToken || reportedSnapshot?.expression || "";
    const displayHighlight =
      effectiveMode === "snapshot"
        ? reportedSnapshot?.targetToken || reportedSnapshot?.expression || ""
        : context?.expression || context?.targetToken || "";
    const displayReading =
      effectiveMode === "snapshot"
        ? reportedSnapshot?.reading || context?.reading
        : context?.reading || reportedSnapshot?.reading;
    const displayMeaning =
      effectiveMode === "snapshot"
        ? reportedSnapshot?.meaning || context?.meaning
        : context?.meaning || reportedSnapshot?.meaning;
    const displayStartIdx =
      effectiveMode === "snapshot"
        ? reportedSnapshot?.startTokenIndex
        : context?.startTokenIndex ?? reportedSnapshot?.startTokenIndex;
    const displayEndIdx =
      effectiveMode === "snapshot"
        ? reportedSnapshot?.endTokenIndex
        : context?.endTokenIndex ?? reportedSnapshot?.endTokenIndex;

    if (!displayJp && !displayVn && !displayVideoTitle) {
      return null;
    }

    return (
      <div className="bg-sky-50/60 dark:bg-sky-950/20 rounded-2xl border border-sky-200/80 dark:border-sky-900/40 p-4 space-y-3">
        {showDiffToggle && (
          <div className="flex items-center justify-between gap-2 flex-wrap pb-2 border-b border-sky-200/60 dark:border-sky-900/40">
            <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-sky-800 dark:text-sky-300">
              <History className="w-3 h-3" />
              <span>
                {effectiveMode === "current"
                  ? status === "Resolved"
                    ? "Đang xem phiên bản sau khi khắc phục"
                    : "Đang xem phiên bản hiện tại"
                  : "Đang xem nội dung gốc lúc bạn báo cáo"}
              </span>
            </span>

            <div className="inline-flex items-center rounded-lg bg-white/80 dark:bg-slate-900/70 p-0.5 border border-sky-200/80 dark:border-sky-900/60 text-[10.5px] font-semibold">
              <button
                type="button"
                onClick={() => setViewMode("current")}
                className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                  effectiveMode === "current"
                    ? "bg-[#5B8267] text-white shadow-2xs"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                }`}
              >
                Sau chỉnh sửa
              </button>
              <button
                type="button"
                onClick={() => setViewMode("snapshot")}
                className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                  effectiveMode === "snapshot"
                    ? "bg-amber-600 text-white shadow-2xs"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                }`}
              >
                Lúc báo cáo
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 flex-wrap pb-2 border-b border-sky-200/60 dark:border-sky-900/40">
          <div className="flex items-center gap-1.5 text-xs font-bold text-sky-950 dark:text-sky-200">
            <Video className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
            <span className="line-clamp-1">{displayVideoTitle}</span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {displayTs && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-lg bg-sky-100 dark:bg-sky-900/60 text-sky-800 dark:text-sky-200 border border-sky-200/60 dark:border-sky-800">
                <Clock className="w-3 h-3" />
                Mốc {displayTs}
              </span>
            )}
            {displayStart !== undefined && displayStart !== null && (
              <span className="text-[10px] font-mono text-sky-700 dark:text-sky-300">
                ({displayStart.toFixed(1)}s - {(displayEnd ?? 0).toFixed(1)}s)
              </span>
            )}
          </div>
        </div>

        {(displayJp || displayVn) && (
          <div className="space-y-2 bg-white dark:bg-slate-900/80 p-3 rounded-xl border border-sky-100 dark:border-sky-950 text-xs">
            {displayJp && (
              <div className="font-bold text-slate-900 dark:text-white leading-relaxed font-japanese text-sm">
                🇯🇵 {category === "IncorrectMatching" && displayHighlight
                  ? renderHighlightedSentence(displayJp, displayHighlight)
                  : displayJp}
              </div>
            )}
            {displayVn && (
              <div className="text-slate-600 dark:text-slate-300 font-medium">
                🇻🇳 {displayVn}
              </div>
            )}
          </div>
        )}

        {category === "IncorrectMatching" && (displayExpr || displayMeaning) && (
          <div className="text-[11px] text-sky-900/90 dark:text-sky-200/90 flex items-center gap-1.5 flex-wrap pt-0.5">
            <span className="font-semibold text-slate-500 dark:text-slate-400">Từ vựng mục tiêu:</span>
            <span className="font-bold text-slate-900 dark:text-white">{displayExpr}</span>
            {displayReading && <span className="text-slate-500 font-medium">({displayReading})</span>}
            {displayStartIdx != null && displayEndIdx != null && (
              <span className="font-mono text-[10.5px] text-sky-700 dark:text-sky-300">
                [#{displayStartIdx}..#{displayEndIdx}]
              </span>
            )}
            {displayMeaning && <span>— {displayMeaning}</span>}
          </div>
        )}
      </div>
    );
  }

  if (targetTitle) {
    return (
      <div className="bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700 p-3 text-xs font-semibold text-slate-800 dark:text-slate-200">
        🎯 {targetTitle}
      </div>
    );
  }

  return null;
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
    const mapped =
      rawStatus === "InReview" || rawStatus === "Investigating"
        ? "Investigating"
        : rawStatus === "Resolved"
        ? "Resolved"
        : rawStatus === "Dismissed"
        ? "Dismissed"
        : "Pending";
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
              { id: "Pending", label: "Chờ tiếp nhận" },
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
          <div className="space-y-4">
            {filteredIssues.map((issue) => {
              const targetInfo = formatTargetType(issue.targetType);
              const TargetIcon = targetInfo.icon;
              const rawStatus = (issue.status || issue.reportStatus || "Pending") as string;
              const normalizedStatus: "Pending" | "Investigating" | "Resolved" | "Dismissed" =
                rawStatus === "InReview" || rawStatus === "Investigating"
                  ? "Investigating"
                  : rawStatus === "Resolved"
                  ? "Resolved"
                  : rawStatus === "Dismissed"
                  ? "Dismissed"
                  : "Pending";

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
                  label: "Chờ tiếp nhận",
                  badgeClass:
                    "bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800",
                  icon: Clock,
                  note: "Báo cáo của bạn đã được ghi nhận vào hệ thống và đang chờ chuyển giao ban chuyên môn thẩm định.",
                },
                Dismissed: {
                  label: "Đã đóng",
                  badgeClass:
                    "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800",
                  icon: XCircle,
                  note: "Ban giám tuyển đã thẩm định và kết luận nội dung gốc hợp lệ (Bác bỏ báo cáo).",
                },
              }[normalizedStatus];

              const StatusIcon = statusConfig.icon;

              return (
                <div
                  key={issue.id}
                  className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200/90 dark:border-slate-800 p-5 md:p-6 space-y-4 transition-all hover:shadow-xs"
                >
                  {/* Top Bar: Target Type, Category, Time, Status & Action */}
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        <TargetIcon className="w-3.5 h-3.5 text-[#5B8267]" />
                        <span>{targetInfo.label}</span>
                      </span>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                        {formatCategoryLabel(issue.category)}
                      </span>
                      <span className="text-xs text-slate-400">
                        {formatDate(issue.createdAt)}
                      </span>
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

                  {/* Khối Ngữ Cảnh Mục Tiêu: Câu hỏi, Video, Từ vựng */}
                  <TargetContextCard
                    targetType={issue.targetType}
                    targetTitle={issue.targetTitle}
                    category={issue.category}
                    status={normalizedStatus}
                    context={issue.targetContext}
                    reportedSnapshot={issue.reportedSnapshot}
                  />

                  {/* Khối Góp ý của Học viên */}
                  {issue.learnerFeedback && (
                    <div className="bg-slate-50 dark:bg-slate-800/40 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-xs leading-relaxed space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                        <MessageSquare className="w-3.5 h-3.5 text-slate-500" />
                        <span>Góp ý của bạn:</span>
                      </div>
                      <p className="whitespace-pre-wrap pl-5 text-slate-700 dark:text-slate-300">
                        {issue.learnerFeedback}
                      </p>
                    </div>
                  )}

                  {/* Khối Phản hồi / Giải trình từ Giám tuyển (Khi đã được thẩm định) */}
                  {issue.curatorNotes ? (
                    <div
                      className={`p-3.5 rounded-2xl border text-xs leading-relaxed space-y-1.5 ${
                        normalizedStatus === "Resolved"
                          ? "bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60 text-emerald-950 dark:text-emerald-200"
                          : normalizedStatus === "Dismissed"
                          ? "bg-rose-50/70 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/60 text-rose-950 dark:text-rose-200"
                          : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 font-bold">
                          {normalizedStatus === "Resolved" ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          ) : normalizedStatus === "Dismissed" ? (
                            <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                          ) : (
                            <MessageCircle className="w-4 h-4 text-slate-500 shrink-0" />
                          )}
                          <span>Phản hồi từ Ban giám tuyển:</span>
                        </div>
                        {issue.resolvedAt && (
                          <span className="text-[11px] opacity-75 font-normal">
                            Xử lý: {formatDate(issue.resolvedAt)}
                          </span>
                        )}
                      </div>
                      <p className="whitespace-pre-wrap pl-5.5 font-medium">{issue.curatorNotes}</p>
                    </div>
                  ) : (
                    statusConfig.note && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
                        ℹ️ {statusConfig.note}
                      </p>
                    )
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
