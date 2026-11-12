"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Layers,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from "lucide-react";
import { srsApi } from "@/api/srs.api";
import type {
  FlashcardSessionDto,
  FlashcardSessionPaginatedList,
  FlashcardSessionResultDto,
  FlashcardSessionSummaryDto,
  QuizAttemptDto,
  QuizAttemptPaginatedList,
  QuizAttemptResultDto,
  QuizAttemptSummaryDto,
  QuizChoiceDto,
  SrsSessionStatus,
} from "@/types/srs-api";

type HistoryTab = "quiz" | "flashcard";
type StatusFilter = "ALL" | SrsSessionStatus;

const PAGE_SIZE = 10;

const STATUS_FILTERS: { id: StatusFilter; label: string }[] = [
  { id: "ALL", label: "Tất cả" },
  { id: "Completed", label: "Hoàn thành" },
  { id: "InProgress", label: "Đang làm" },
  { id: "Expired", label: "Hết hạn" },
  { id: "Canceled", label: "Đã hủy" },
];

function formatDateTime(iso?: string | null): string {
  if (!iso) return "--";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "--";
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusBadge(status?: SrsSessionStatus | string | null) {
  switch (status) {
    case "Completed":
      return {
        label: "Hoàn thành",
        className:
          "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/70",
        icon: <CheckCircle2 className="w-3.5 h-3.5" />,
      };
    case "InProgress":
      return {
        label: "Đang làm",
        className:
          "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/70",
        icon: <Clock className="w-3.5 h-3.5" />,
      };
    case "Expired":
      return {
        label: "Hết hạn",
        className:
          "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
        icon: <AlertCircle className="w-3.5 h-3.5" />,
      };
    case "Canceled":
      return {
        label: "Đã hủy",
        className:
          "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/70",
        icon: <XCircle className="w-3.5 h-3.5" />,
      };
    default:
      return {
        label: status || "Không rõ",
        className:
          "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
        icon: <Clock className="w-3.5 h-3.5" />,
      };
  }
}

function resolveChoiceLabel(
  value?: string | null,
  choices?: QuizChoiceDto[] | null
): string {
  if (!value) return "(Chưa trả lời)";
  if (choices && choices.length > 0) {
    const matched = choices.find((c) => c.id === value);
    if (matched?.text) return matched.text;
  }
  return value;
}

function getRatingBadge(rating?: string | null) {
  switch (rating) {
    case "Easy":
      return {
        label: "Nhớ dễ",
        className:
          "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
      };
    case "Hard":
      return {
        label: "Hơi khó",
        className:
          "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
      };
    case "Forgot":
      return {
        label: "Quên",
        className:
          "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800",
      };
    default:
      return {
        label: rating || "--",
        className:
          "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
      };
  }
}

export default function SrsHistoryPage() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<HistoryTab>("quiz");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [pageNumber, setPageNumber] = useState(1);

  const [quizData, setQuizData] = useState<QuizAttemptPaginatedList | null>(null);
  const [flashcardData, setFlashcardData] =
    useState<FlashcardSessionPaginatedList | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Modal chi tiết kết quả
  const [detailKind, setDetailKind] = useState<HistoryTab | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [quizDetail, setQuizDetail] = useState<QuizAttemptResultDto | null>(null);
  const [quizSessionDetail, setQuizSessionDetail] =
    useState<QuizAttemptDto | null>(null);
  const [quizSummaryFallback, setQuizSummaryFallback] =
    useState<QuizAttemptSummaryDto | null>(null);
  const [flashcardDetail, setFlashcardDetail] =
    useState<FlashcardSessionResultDto | null>(null);
  const [flashcardSessionDetail, setFlashcardSessionDetail] =
    useState<FlashcardSessionDto | null>(null);
  const [flashcardSummaryFallback, setFlashcardSummaryFallback] =
    useState<FlashcardSessionSummaryDto | null>(null);
  const [isRetryingQuiz, setIsRetryingQuiz] = useState(false);
  const [quizEvalTimedOut, setQuizEvalTimedOut] = useState(false);
  const [isRefreshingQuizEval, setIsRefreshingQuizEval] = useState(false);

  const fetchHistory = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    const statusParam = statusFilter === "ALL" ? undefined : statusFilter;

    try {
      if (activeTab === "quiz") {
        const res = await srsApi.getAttempts({
          status: statusParam,
          pageNumber,
          pageSize: PAGE_SIZE,
        });
        setQuizData(res);
      } else {
        const res = await srsApi.getFlashcardSessions({
          status: statusParam,
          pageNumber,
          pageSize: PAGE_SIZE,
        });
        setFlashcardData(res);
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Không thể tải lịch sử ôn tập SRS. Vui lòng thử lại.";
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, statusFilter, pageNumber]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleTabChange = (tab: HistoryTab) => {
    if (tab === activeTab) return;
    setActiveTab(tab);
    setPageNumber(1);
  };

  const handleStatusChange = (status: StatusFilter) => {
    if (status === statusFilter) return;
    setStatusFilter(status);
    setPageNumber(1);
  };

  const closeDetailModal = () => {
    setDetailKind(null);
    setDetailError(null);
    setQuizDetail(null);
    setQuizSessionDetail(null);
    setQuizSummaryFallback(null);
    setFlashcardDetail(null);
    setFlashcardSessionDetail(null);
    setFlashcardSummaryFallback(null);
    setQuizEvalTimedOut(false);
    setIsRefreshingQuizEval(false);
  };

  const openQuizResultModal = async (attemptId: string) => {
    setDetailKind("quiz");
    setDetailLoading(true);
    setDetailError(null);
    setQuizDetail(null);
    setQuizSessionDetail(null);
    setQuizSummaryFallback(null);
    setFlashcardDetail(null);
    setFlashcardSessionDetail(null);
    setFlashcardSummaryFallback(null);
    setQuizEvalTimedOut(false);
    try {
      const res = await srsApi.getAttemptResult(attemptId);
      setQuizDetail(res);
    } catch (err) {
      setDetailError(
        err instanceof Error
          ? err.message
          : "Không thể tải chi tiết kết quả Quiz."
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const openQuizSessionDetailModal = async (item: QuizAttemptSummaryDto) => {
    setDetailKind("quiz");
    setDetailLoading(true);
    setDetailError(null);
    setQuizDetail(null);
    setQuizSessionDetail(null);
    setQuizSummaryFallback(item);
    setFlashcardDetail(null);
    setFlashcardSessionDetail(null);
    setFlashcardSummaryFallback(null);
    setQuizEvalTimedOut(false);
    try {
      const res = await srsApi.getAttemptById(item.id);
      setQuizSessionDetail(res);
    } catch {
      // Phiên đã hủy có thể không còn chi tiết câu hỏi từ API; giữ bản tóm tắt để hiển thị
    } finally {
      setDetailLoading(false);
    }
  };

  // Tự động poll khi mở chi tiết Quiz mà Backend vẫn đang chấm AI (isEvaluated === false)
  useEffect(() => {
    if (
      detailKind !== "quiz" ||
      !quizDetail ||
      quizDetail.isEvaluated ||
      quizEvalTimedOut
    ) {
      return;
    }

    let cancelled = false;
    let pollCount = 0;
    const MAX_POLLS = 12;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const runPoll = async () => {
      pollCount += 1;
      try {
        const refreshed = await srsApi.getAttemptResult(quizDetail.id);
        if (cancelled) return;
        setQuizDetail(refreshed);
        if (refreshed.isEvaluated) return;
        if (pollCount >= MAX_POLLS) {
          setQuizEvalTimedOut(true);
          return;
        }
      } catch {
        if (cancelled) return;
        if (pollCount >= MAX_POLLS) {
          setQuizEvalTimedOut(true);
          return;
        }
      }
      timer = setTimeout(runPoll, 2500);
    };

    timer = setTimeout(runPoll, 2500);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [detailKind, quizDetail?.id, quizDetail?.isEvaluated, quizEvalTimedOut]);

  const handleManualRefreshQuizEval = async () => {
    if (!quizDetail || isRefreshingQuizEval) return;
    setIsRefreshingQuizEval(true);
    try {
      const refreshed = await srsApi.getAttemptResult(quizDetail.id);
      setQuizDetail(refreshed);
      setQuizEvalTimedOut(refreshed.isEvaluated === false);
    } catch {
      // Giữ trạng thái hiện tại để người dùng thử lại
    } finally {
      setIsRefreshingQuizEval(false);
    }
  };

  const openFlashcardResultModal = async (sessionId: string) => {
    setDetailKind("flashcard");
    setDetailLoading(true);
    setDetailError(null);
    setQuizDetail(null);
    setQuizSessionDetail(null);
    setQuizSummaryFallback(null);
    setFlashcardDetail(null);
    setFlashcardSessionDetail(null);
    setFlashcardSummaryFallback(null);
    try {
      const res = await srsApi.getFlashcardSessionResult(sessionId);
      setFlashcardDetail(res);
    } catch (err) {
      setDetailError(
        err instanceof Error
          ? err.message
          : "Không thể tải chi tiết phiên Flashcard."
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const openFlashcardSessionDetailModal = async (
    item: FlashcardSessionSummaryDto
  ) => {
    setDetailKind("flashcard");
    setDetailLoading(true);
    setDetailError(null);
    setQuizDetail(null);
    setQuizSessionDetail(null);
    setQuizSummaryFallback(null);
    setFlashcardDetail(null);
    setFlashcardSessionDetail(null);
    setFlashcardSummaryFallback(item);
    try {
      const res = await srsApi.getFlashcardSession(item.id);
      setFlashcardSessionDetail(res);
    } catch {
      // Phiên đã hủy có thể không còn danh sách thẻ từ API; fallback sang tóm tắt phiên
    } finally {
      setDetailLoading(false);
    }
  };

  const handleRetryQuizFromHistory = async (quizId: string) => {
    if (!quizId || isRetryingQuiz) return;
    setIsRetryingQuiz(true);
    try {
      const attempt = await srsApi.retryQuiz(quizId);
      closeDetailModal();
      router.push(`/srs/quiz?attemptId=${attempt.id}`);
    } catch (err) {
      setDetailError(
        err instanceof Error
          ? err.message
          : "Không thể tạo lượt làm lại bài Quiz."
      );
    } finally {
      setIsRetryingQuiz(false);
    }
  };

  const activePagination = activeTab === "quiz" ? quizData : flashcardData;
  const quizItems: QuizAttemptSummaryDto[] = quizData?.items ?? [];
  const flashcardItems: FlashcardSessionSummaryDto[] =
    flashcardData?.items ?? [];

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <Link
              href="/srs"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B8267] hover:text-[#4a6b54] dark:text-emerald-400 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Quay lại Sổ tay SRS
            </Link>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-slate-50">
              Lịch sử ôn tập SRS
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Theo dõi các lượt làm Quiz và phiên ôn thẻ Flashcard đã lưu trên hệ
              thống.
            </p>
          </div>

          {activePagination && !isLoading && (
            <div className="self-start sm:self-center px-3.5 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-xs font-bold text-slate-600 dark:text-slate-300">
              Tổng cộng:{" "}
              <span className="text-[#5B8267] dark:text-emerald-400 font-black">
                {activePagination.totalCount}
              </span>{" "}
              {activeTab === "quiz" ? "lượt Quiz" : "phiên Flashcard"}
            </div>
          )}
        </div>

        {/* Bộ điều khiển Tab & Bộ lọc Trạng thái */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            {/* Tabs */}
            <div className="inline-flex p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70">
              <button
                type="button"
                onClick={() => handleTabChange("quiz")}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  activeTab === "quiz"
                    ? "bg-[#5B8267] text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Sparkles className="w-4 h-4" />
                Lịch sử Quiz
              </button>
              <button
                type="button"
                onClick={() => handleTabChange("flashcard")}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  activeTab === "flashcard"
                    ? "bg-[#5B8267] text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Layers className="w-4 h-4" />
                Lịch sử Flashcard
              </button>
            </div>

            <button
              type="button"
              onClick={fetchHistory}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
            >
              <RotateCcw
                className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`}
              />
              Làm mới
            </button>
          </div>

          {/* Status Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {STATUS_FILTERS.map((f) => {
              const active = statusFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => handleStatusChange(f.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                    active
                      ? "bg-[#5B8267]/12 text-[#476852] border-[#5B8267]/40 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-700"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 dark:bg-slate-800/60 dark:text-slate-400 dark:border-slate-700 dark:hover:text-slate-200"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Nội dung danh sách */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 animate-pulse flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
              >
                <div className="space-y-2.5 flex-1">
                  <div className="flex items-center gap-2">
                    <div className="h-5 w-24 rounded-full bg-slate-200 dark:bg-slate-800" />
                    <div className="h-5 w-28 rounded-full bg-slate-200 dark:bg-slate-800" />
                  </div>
                  <div className="h-4 w-56 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-3 w-40 rounded bg-slate-100 dark:bg-slate-800/70" />
                </div>
                <div className="h-9 w-28 rounded-xl bg-slate-200 dark:bg-slate-800 shrink-0" />
              </div>
            ))}
          </div>
        ) : errorMessage ? (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-black text-slate-900 dark:text-slate-100">
                Không tải được dữ liệu lịch sử
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                {errorMessage}
              </p>
            </div>
            <button
              type="button"
              onClick={fetchHistory}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4c6f57] text-white text-xs font-bold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Thử lại
            </button>
          </div>
        ) : activeTab === "quiz" ? (
          quizItems.length === 0 ? (
            <EmptyHistoryState tab="quiz" statusFilter={statusFilter} />
          ) : (
            <div className="space-y-3">
              {quizItems.map((item) => {
                const badge = getStatusBadge(item.status);
                const isCompleted = item.status === "Completed";
                const isInProgress = item.status === "InProgress";
                const isCramming = item.mode === "Cramming";

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs hover:border-[#5B8267]/40 transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.className}`}
                        >
                          {badge.icon}
                          {badge.label}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                          {isCramming ? "Ôn tự do (Cramming)" : "Ôn chuẩn SM-2"}
                        </span>
                        {isCompleted && !item.isEvaluated && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800">
                            <Loader2 className="w-3 h-3 animate-spin" />
                            AI đang chấm...
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                        {item.score != null && (
                          <span className="text-lg font-black text-[#5B8267] dark:text-emerald-400">
                            {Math.round(item.score)}%
                          </span>
                        )}
                        <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                          {item.correctItems ?? 0} câu đúng ·{" "}
                          {item.answeredItems}/{item.totalItems} đã trả lời
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span>Tạo lúc: {formatDateTime(item.createdAt)}</span>
                        {item.completedAt ? (
                          <span>
                            Nộp lúc: {formatDateTime(item.completedAt)}
                          </span>
                        ) : (
                          <span>Hết hạn: {formatDateTime(item.expiresAt)}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isCompleted && (
                        <button
                          type="button"
                          onClick={() => openQuizResultModal(item.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#5B8267] hover:bg-[#4b6e56] text-white transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Xem chi tiết
                        </button>
                      )}
                      {(item.status === "Expired" || item.status === "Canceled") && (
                        <button
                          type="button"
                          onClick={() => openQuizSessionDetailModal(item)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#5B8267]/50 hover:text-[#5B8267] dark:hover:text-emerald-400 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Xem chi tiết
                        </button>
                      )}
                      {isInProgress && (
                        <Link
                          href={`/srs/quiz?attemptId=${item.id}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white transition-colors"
                        >
                          <Play className="w-3.5 h-3.5" />
                          Tiếp tục làm
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : flashcardItems.length === 0 ? (
          <EmptyHistoryState tab="flashcard" statusFilter={statusFilter} />
        ) : (
          <div className="space-y-3">
            {flashcardItems.map((item) => {
              const badge = getStatusBadge(item.status);
              const isCompleted = item.status === "Completed";
              const isInProgress = item.status === "InProgress";

              return (
                <div
                  key={item.id}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs hover:border-[#5B8267]/40 transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.className}`}
                      >
                        {badge.icon}
                        {badge.label}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                        Flashcard SM-2
                      </span>
                    </div>

                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                      Đã ôn {item.completedItems}/{item.totalItems} thẻ từ vựng
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span>Bắt đầu: {formatDateTime(item.createdAt)}</span>
                      {item.completedAt ? (
                        <span>
                          Hoàn thành: {formatDateTime(item.completedAt)}
                        </span>
                      ) : (
                        <span>Hết hạn: {formatDateTime(item.expiresAt)}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isCompleted && (
                      <button
                        type="button"
                        onClick={() => openFlashcardResultModal(item.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#5B8267] hover:bg-[#4b6e56] text-white transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Xem chi tiết
                      </button>
                    )}
                    {(item.status === "Expired" || item.status === "Canceled") && (
                      <button
                        type="button"
                        onClick={() => openFlashcardSessionDetailModal(item)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#5B8267]/50 hover:text-[#5B8267] dark:hover:text-emerald-400 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Xem chi tiết
                      </button>
                    )}
                    {isInProgress && (
                      <Link
                        href="/srs/flashcards"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white transition-colors"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Tiếp tục ôn
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Phân trang */}
        {!isLoading &&
          !errorMessage &&
          activePagination &&
          activePagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Trang {activePagination.pageNumber} /{" "}
                {activePagination.totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!activePagination.hasPreviousPage}
                  onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Trước
                </button>
                <button
                  type="button"
                  disabled={!activePagination.hasNextPage}
                  onClick={() => setPageNumber((p) => p + 1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  Sau
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
      </div>

      {/* Modal chi tiết kết quả Quiz / Flashcard */}
      {detailKind && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={closeDetailModal}
        >
          <div
            className="w-full max-w-3xl max-h-[88vh] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center">
                  {detailKind === "quiz" ? (
                    <Trophy className="w-4 h-4" />
                  ) : (
                    <Layers className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-100">
                    {detailKind === "quiz"
                      ? quizSessionDetail || quizSummaryFallback
                        ? (quizSessionDetail?.status || quizSummaryFallback?.status) === "Canceled"
                          ? "Chi tiết lượt Quiz đã hủy"
                          : "Chi tiết lượt Quiz hết hạn"
                        : "Chi tiết kết quả Quiz"
                      : flashcardSessionDetail || flashcardSummaryFallback
                        ? (flashcardSessionDetail?.status || flashcardSummaryFallback?.status) === "Canceled"
                          ? "Chi tiết phiên Flashcard đã hủy"
                          : "Chi tiết phiên Flashcard hết hạn"
                        : "Chi tiết phiên ôn tập Flashcard"}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {detailKind === "quiz" && quizDetail
                      ? `Nộp lúc ${formatDateTime(quizDetail.completedAt)}`
                      : detailKind === "quiz" && (quizSessionDetail || quizSummaryFallback)
                        ? `Tạo lúc ${formatDateTime(quizSessionDetail?.createdAt || quizSummaryFallback?.createdAt)} · Hết hạn ${formatDateTime(quizSessionDetail?.expiresAt || quizSummaryFallback?.expiresAt)}`
                        : detailKind === "flashcard" && flashcardDetail
                          ? `Hoàn thành lúc ${formatDateTime(flashcardDetail.completedAt)}`
                          : detailKind === "flashcard" && (flashcardSessionDetail || flashcardSummaryFallback)
                            ? `Bắt đầu ${formatDateTime(flashcardSessionDetail?.startedAt || flashcardSessionDetail?.createdAt || flashcardSummaryFallback?.createdAt)} · Hết hạn ${formatDateTime(flashcardSessionDetail?.expiresAt || flashcardSummaryFallback?.expiresAt)}`
                            : "Đang tải chi tiết..."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDetailModal}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {detailLoading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-500">
                  <Loader2 className="w-7 h-7 animate-spin text-[#5B8267]" />
                  <span className="text-xs font-bold">
                    Đang tải dữ liệu chi tiết...
                  </span>
                </div>
              ) : detailError ? (
                <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 p-5 text-center space-y-2">
                  <p className="text-sm font-bold text-rose-700 dark:text-rose-300">
                    {detailError}
                  </p>
                </div>
              ) : detailKind === "quiz" && quizDetail ? (
                <>
                  {/* Tổng quan Quiz */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-3">
                      <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        Điểm số
                      </p>
                      <p className="text-xl font-black text-[#5B8267] dark:text-emerald-400">
                        {Math.round(quizDetail.score)}%
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-3">
                      <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        Số câu đúng
                      </p>
                      <p className="text-xl font-black text-slate-900 dark:text-slate-100">
                        {quizDetail.correctItems}/{quizDetail.totalItems}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-3">
                      <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        Đã trả lời
                      </p>
                      <p className="text-xl font-black text-slate-900 dark:text-slate-100">
                        {quizDetail.answeredItems}/{quizDetail.totalItems}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-3">
                      <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        Chấm điểm AI
                      </p>
                      <p className="text-xs font-black mt-1">
                        {quizDetail.isEvaluated ? (
                          <span className="text-emerald-600 dark:text-emerald-400">
                            Đã hoàn tất
                          </span>
                        ) : quizEvalTimedOut ? (
                          <button
                            type="button"
                            disabled={isRefreshingQuizEval}
                            onClick={handleManualRefreshQuizEval}
                            className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 hover:underline cursor-pointer disabled:opacity-50"
                          >
                            {isRefreshingQuizEval ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <RotateCcw className="w-3.5 h-3.5" />
                            )}
                            Kiểm tra lại
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Đang chấm
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Danh sách từng câu trả lời */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Chi tiết từng câu ({quizDetail.answers?.length ?? 0})
                    </h3>
                    {(quizDetail.answers ?? []).map((ans, idx) => (
                      <div
                        key={ans.itemId || idx}
                        className={`rounded-2xl border p-4 space-y-2 ${
                          ans.isCorrect
                            ? "border-emerald-200/90 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/15"
                            : "border-rose-200/90 bg-rose-50/40 dark:border-rose-900/50 dark:bg-rose-950/15"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-black text-slate-500">
                                Câu {ans.sequence || idx + 1}
                              </span>
                              {ans.questionType && (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700">
                                  {ans.questionType}
                                </span>
                              )}
                            </div>
                            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                              {ans.question || "(Không có nội dung câu hỏi)"}
                            </p>
                          </div>
                          {ans.isCorrect ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                          ) : (
                            <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                          <div className="rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800 px-3 py-2">
                            <span className="text-slate-500 block text-[11px]">
                              Câu trả lời của bạn:
                            </span>
                            <span className="font-bold text-slate-800 dark:text-slate-200">
                              {resolveChoiceLabel(
                                ans.selectedAnswer,
                                ans.choices
                              )}
                            </span>
                          </div>
                          <div className="rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800 px-3 py-2">
                            <span className="text-slate-500 block text-[11px]">
                              Đáp án chuẩn:
                            </span>
                            <span className="font-bold text-emerald-700 dark:text-emerald-400">
                              {resolveChoiceLabel(
                                ans.correctAnswer,
                                ans.choices
                              )}
                            </span>
                          </div>
                        </div>

                        {ans.mediaMetadata?.reading && (
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            <span className="font-bold">Cách đọc:</span>{" "}
                            {ans.mediaMetadata.reading}
                          </p>
                        )}
                        {ans.feedback && (
                          <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-950/30 rounded-xl px-3 py-2">
                            <span className="font-bold">Nhận xét AI:</span>{" "}
                            {ans.feedback}
                          </p>
                        )}
                        {ans.explanation && (
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            <span className="font-bold">Giải thích:</span>{" "}
                            {ans.explanation}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              ) : detailKind === "flashcard" && flashcardDetail ? (
                <>
                  {/* Tổng quan Flashcard */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-3">
                      <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        Tổng số thẻ
                      </p>
                      <p className="text-xl font-black text-slate-900 dark:text-slate-100">
                        {flashcardDetail.totalItems}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 p-3">
                      <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                        Nhớ dễ (Easy)
                      </p>
                      <p className="text-xl font-black text-emerald-700 dark:text-emerald-300">
                        {flashcardDetail.easyCount}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 p-3">
                      <p className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
                        Hơi khó (Hard)
                      </p>
                      <p className="text-xl font-black text-amber-700 dark:text-amber-300">
                        {flashcardDetail.hardCount}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/60 p-3">
                      <p className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                        Quên (Forgot)
                      </p>
                      <p className="text-xl font-black text-rose-700 dark:text-rose-300">
                        {flashcardDetail.forgotCount}
                      </p>
                    </div>
                  </div>

                  {/* Danh sách từng từ */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Kết quả từng thẻ ({flashcardDetail.results?.length ?? 0})
                    </h3>
                    {(flashcardDetail.results ?? []).map((card) => {
                      const ratingBadge = getRatingBadge(card.rating);
                      return (
                        <div
                          key={card.savedItemId}
                          className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                        >
                          <div className="space-y-0.5">
                            <div className="flex items-baseline gap-2">
                              <span className="text-base font-black text-slate-900 dark:text-slate-100">
                                {card.expression || "--"}
                              </span>
                              {card.reading && (
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                  ({card.reading})
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-300">
                              {card.meaning || "--"}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${ratingBadge.className}`}
                            >
                              {ratingBadge.label}
                            </span>
                            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                              Chu kỳ: {card.intervalDays} ngày · Lặp{" "}
                              {card.repetitions}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : detailKind === "quiz" && (quizSessionDetail || quizSummaryFallback) ? (
                (() => {
                  const status =
                    quizSessionDetail?.status ||
                    quizSummaryFallback?.status ||
                    "Expired";
                  const badge = getStatusBadge(status);
                  const mode =
                    quizSessionDetail?.mode || quizSummaryFallback?.mode;
                  const totalItems =
                    quizSessionDetail?.totalItems ??
                    quizSummaryFallback?.totalItems ??
                    0;
                  const answeredItems =
                    quizSessionDetail?.answeredItems ??
                    quizSummaryFallback?.answeredItems ??
                    0;
                  const expiresAt =
                    quizSessionDetail?.expiresAt ||
                    quizSummaryFallback?.expiresAt;
                  const questions = quizSessionDetail?.questions ?? [];

                  return (
                    <>
                      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-800/60 p-3.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.className}`}
                          >
                            {badge.icon}
                            {badge.label}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                            {mode === "Cramming"
                              ? "Ôn tự do (Cramming)"
                              : "Ôn chuẩn SM-2"}
                          </span>
                        </div>
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          Lịch SM-2 của từ vựng được bảo toàn nguyên vẹn
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-3">
                          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            Trạng thái phiên
                          </p>
                          <p className="text-sm font-black text-slate-900 dark:text-slate-100 mt-1">
                            {badge.label}
                          </p>
                        </div>
                        <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-3">
                          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            Đã chọn đáp án
                          </p>
                          <p className="text-xl font-black text-slate-900 dark:text-slate-100">
                            {answeredItems}/{totalItems}
                          </p>
                        </div>
                        <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-3">
                          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            Thời hạn phiên
                          </p>
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-200 mt-1.5">
                            {formatDateTime(expiresAt)}
                          </p>
                        </div>
                      </div>

                      {questions.length > 0 ? (
                        <div className="space-y-3">
                          <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Danh sách câu hỏi trong lượt làm ({questions.length})
                          </h3>
                          {questions.map((q, idx) => (
                            <div
                              key={q.itemId || idx}
                              className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-800/50 p-4 space-y-2"
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-[11px] font-black text-slate-500">
                                  Câu {q.sequence || idx + 1}
                                </span>
                                {q.questionType && (
                                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700">
                                    {q.questionType}
                                  </span>
                                )}
                              </div>
                              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                {q.question || "(Không có nội dung câu hỏi)"}
                              </p>
                              <div className="rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800 px-3 py-2 text-xs">
                                <span className="text-slate-500 block text-[11px]">
                                  Câu trả lời đã chọn:
                                </span>
                                <span className="font-bold text-slate-800 dark:text-slate-200">
                                  {resolveChoiceLabel(q.selectedAnswer, q.choices)}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/30 p-5 text-center text-xs text-slate-500 dark:text-slate-400">
                          Lượt Quiz này chưa được nộp nên không có bảng điểm chấm, và danh sách câu hỏi chi tiết không còn được lưu trữ cho phiên đã hủy.
                        </div>
                      )}
                    </>
                  );
                })()
              ) : detailKind === "flashcard" && (flashcardSessionDetail || flashcardSummaryFallback) ? (
                (() => {
                  const status =
                    flashcardSessionDetail?.status ||
                    flashcardSummaryFallback?.status ||
                    "Expired";
                  const badge = getStatusBadge(status);
                  const cards =
                    flashcardSessionDetail?.cards ??
                    flashcardSessionDetail?.items ??
                    [];
                  const totalItems =
                    flashcardSessionDetail?.totalItems ??
                    flashcardSummaryFallback?.totalItems ??
                    cards.length;
                  const completedItems =
                    flashcardSummaryFallback?.completedItems ??
                    cards.filter((c) => Boolean(c.rating)).length;
                  const expiresAt =
                    flashcardSessionDetail?.expiresAt ||
                    flashcardSummaryFallback?.expiresAt;

                  return (
                    <>
                      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-800/60 p-3.5 flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.className}`}
                        >
                          {badge.icon}
                          {badge.label}
                        </span>
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          Lịch SM-2 của thẻ từ vựng chưa chấm dứt điểm được bảo toàn
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-3">
                          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            Trạng thái phiên
                          </p>
                          <p className="text-sm font-black text-slate-900 dark:text-slate-100 mt-1">
                            {badge.label}
                          </p>
                        </div>
                        <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-3">
                          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            Đã đánh giá trong phiên
                          </p>
                          <p className="text-xl font-black text-slate-900 dark:text-slate-100">
                            {completedItems}/{totalItems}
                          </p>
                        </div>
                        <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-3">
                          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            Thời hạn phiên
                          </p>
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-200 mt-1.5">
                            {formatDateTime(expiresAt)}
                          </p>
                        </div>
                      </div>

                      {cards.length > 0 ? (
                        <div className="space-y-2.5">
                          <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Danh sách thẻ trong phiên ({cards.length})
                          </h3>
                          {cards.map((card, idx) => {
                            const ratingBadge = getRatingBadge(card.rating);
                            return (
                              <div
                                key={card.savedItemId || card.id || idx}
                                className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                              >
                                <div className="space-y-0.5">
                                  <div className="flex items-baseline gap-2">
                                    <span className="text-base font-black text-slate-900 dark:text-slate-100">
                                      {card.expression || "--"}
                                    </span>
                                    {card.reading && (
                                      <span className="text-xs text-slate-500 dark:text-slate-400">
                                        ({card.reading})
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-slate-600 dark:text-slate-300">
                                    {card.meaning || "--"}
                                  </p>
                                </div>
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border self-start sm:self-center shrink-0 ${ratingBadge.className}`}
                                >
                                  {card.rating ? ratingBadge.label : "Chưa đánh giá"}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/30 p-5 text-center text-xs text-slate-500 dark:text-slate-400">
                          Phiên Flashcard này không còn lưu danh sách thẻ chi tiết sau khi hủy.
                        </div>
                      )}
                    </>
                  );
                })()
              ) : null}
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50/70 dark:bg-slate-900">
              {detailKind === "quiz" && quizDetail?.quizId && (
                <button
                  type="button"
                  disabled={isRetryingQuiz}
                  onClick={() => handleRetryQuizFromHistory(quizDetail.quizId)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#5B8267] hover:bg-[#4b6e56] text-white disabled:opacity-60 transition-colors"
                >
                  {isRetryingQuiz ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="w-3.5 h-3.5" />
                  )}
                  Làm lại toàn bộ Quiz
                </button>
              )}
              <button
                type="button"
                onClick={closeDetailModal}
                className="px-4 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function EmptyHistoryState({
  tab,
  statusFilter,
}: {
  tab: HistoryTab;
  statusFilter: StatusFilter;
}) {
  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-10 text-center space-y-4">
      <div className="w-12 h-12 rounded-2xl bg-[#5B8267]/12 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center mx-auto">
        {tab === "quiz" ? (
          <Sparkles className="w-6 h-6" />
        ) : (
          <Layers className="w-6 h-6" />
        )}
      </div>
      <div className="space-y-1">
        <h3 className="text-base font-black text-slate-900 dark:text-slate-100">
          Chưa có {tab === "quiz" ? "lượt làm Quiz" : "phiên ôn Flashcard"} nào
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          {statusFilter === "ALL"
            ? "Hãy quay lại Sổ tay SRS để chọn từ vựng và bắt đầu phiên ôn tập đầu tiên."
            : "Không có phiên ôn tập nào khớp với trạng thái bạn đang lọc."}
        </p>
      </div>
      <Link
        href="/srs"
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4b6e56] text-white text-xs font-bold transition-colors"
      >
        Đi tới Sổ tay SRS
      </Link>
    </div>
  );
}
