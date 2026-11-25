"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Gauge,
  Headphones,
  Layers,
  Loader2,
  LogIn,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trophy,
  Video,
  X,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { srsApi } from "@/api/srs.api";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  getVideoMediaInfo,
  resolveVideoIdFromLesson,
  REAL_BACKEND_WORD_VIDEO_MAP,
} from "@/services/video-thumbnail-service";
import { SrsHistoryFlashcardChart } from "@/components/srs/history/srs-history-flashcard-chart";
import { SrsHistoryQuizChart } from "@/components/srs/history/srs-history-quiz-chart";
import type {
  FlashcardSessionDto,
  FlashcardSessionPaginatedList,
  FlashcardSessionSummaryDto,
  QuestionMediaMetadataDto,
  QuizAnswerResultDto,
  QuizAttemptDto,
  QuizAttemptPaginatedList,
  QuizAttemptResultDto,
  QuizAttemptSummaryDto,
  QuizChoiceDto,
  SrsHistorySummaryDto,
  SrsItemDto,
  SrsSessionStatus,
} from "@/types/srs-api";

type HistoryTab = "quiz" | "flashcard";
type StatusFilter = "ALL" | "InProgress" | "Completed" | "Expired" | "Canceled";

const DEFAULT_PAGE_SIZE = 8;
const PAGE_SIZE_OPTIONS = [8, 12, 16, 24, 32, 50] as const;

const STATUS_FILTERS: { id: StatusFilter; label: string }[] = [
  { id: "ALL", label: "Tất cả" },
  { id: "InProgress", label: "Đang làm dở" },
  { id: "Completed", label: "Hoàn thành" },
  { id: "Expired", label: "Hết hạn" },
  { id: "Canceled", label: "Đã hủy" },
];

interface SrsHistoryStatusDropdownProps {
  value: StatusFilter;
  onChange: (status: StatusFilter) => void;
  disabled?: boolean;
}

function SrsHistoryStatusDropdown({
  value,
  onChange,
  disabled = false,
}: SrsHistoryStatusDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const currentOption =
    STATUS_FILTERS.find((f) => f.id === value) || STATUS_FILTERS[0];

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        title="Lọc danh sách theo trạng thái phiên ôn"
        className="inline-flex items-center gap-1.5 pl-3 pr-2.5 py-1.5 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-[#5B8267]/50 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267] disabled:opacity-50 transition-all shadow-2xs cursor-pointer select-none"
      >
        <span className="text-slate-400 dark:text-slate-500 font-semibold">
          Trạng thái:
        </span>
        <span className="inline-flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100">
          {value === "InProgress" && (
            <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
          )}
          {value === "Completed" && (
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
          )}
          {value === "Expired" && (
            <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
          )}
          {value === "Canceled" && (
            <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
          )}
          {value === "ALL" && (
            <span className="w-2 h-2 rounded-full bg-slate-400 shrink-0" />
          )}
          <span>{currentOption.label}</span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-[#5B8267]" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label="Lọc theo trạng thái"
          className="absolute right-0 top-full mt-1.5 z-40 w-44 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xl p-1.5 space-y-0.5 backdrop-blur-md animate-in fade-in zoom-in-95 duration-100"
        >
          {STATUS_FILTERS.map((f) => {
            const isSelected = value === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(f.id);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                  isSelected
                    ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#476852] dark:text-[#b5dec0] font-extrabold"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  {f.id === "InProgress" && (
                    <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
                  )}
                  {f.id === "Completed" && (
                    <span className="w-2 h-2 rounded-full bg-[#5B8267] dark:bg-[#a3c4ad] shrink-0" />
                  )}
                  {f.id === "Expired" && (
                    <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                  )}
                  {f.id === "Canceled" && (
                    <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                  )}
                  {f.id === "ALL" && (
                    <span className="w-2 h-2 rounded-full bg-slate-400 shrink-0" />
                  )}
                  <span>{f.label}</span>
                </span>
                {isSelected && (
                  <Check className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function parseTabParam(
  tabParam: string | null,
  sessionIdParam: string | null
): HistoryTab {
  if (tabParam === "flashcard") return "flashcard";
  if (tabParam === "quiz") return "quiz";
  return sessionIdParam ? "flashcard" : "quiz";
}

function parseStatusParam(statusParam: string | null): StatusFilter {
  if (!statusParam) return "ALL";
  const matched = STATUS_FILTERS.find((f) => f.id === statusParam);
  return matched ? matched.id : "ALL";
}

function parsePageParam(pageParam: string | null): number {
  if (!pageParam) return 1;
  const parsed = Number.parseInt(pageParam, 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
}

function parsePageSizeParam(pageSizeParam: string | null): number {
  if (!pageSizeParam) return DEFAULT_PAGE_SIZE;
  const parsed = Number.parseInt(pageSizeParam, 10);
  return (PAGE_SIZE_OPTIONS as readonly number[]).includes(parsed)
    ? parsed
    : DEFAULT_PAGE_SIZE;
}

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
          "bg-[#f3f7f4] text-[#395342] border-[#c7dccd] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border-[#7da78c]/55",
        cardClassName:
          "border-[#c7dccd]/90 dark:border-[#7da78c]/45 bg-[#f3f7f4]/25 dark:bg-[#5B8267]/10 hover:border-[#7da78c] dark:hover:border-[#a3c4ad]/70",
        icon: <CheckCircle2 className="w-3 h-3" />,
      };
    case "InProgress":
      return {
        label: "Đang làm",
        className:
          "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/70",
        cardClassName:
          "border-blue-300/80 dark:border-blue-800/70 bg-blue-50/20 dark:bg-blue-950/10 hover:border-blue-400 dark:hover:border-blue-700",
        icon: <Clock className="w-3 h-3" />,
      };
    case "Expired":
      return {
        label: "Hết hạn",
        className:
          "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/70",
        cardClassName:
          "border-amber-300/80 dark:border-amber-800/70 bg-amber-50/20 dark:bg-amber-950/10 hover:border-amber-400 dark:hover:border-amber-700",
        icon: <AlertCircle className="w-3 h-3" />,
      };
    case "Canceled":
      return {
        label: "Đã hủy",
        className:
          "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/70",
        cardClassName:
          "border-rose-200/90 dark:border-rose-900/60 bg-rose-50/15 dark:bg-rose-950/10 hover:border-rose-300 dark:hover:border-rose-800",
        icon: <XCircle className="w-3 h-3" />,
      };
    default:
      return {
        label: status || "Không rõ",
        className:
          "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
        cardClassName:
          "border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700",
        icon: <Clock className="w-3 h-3" />,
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

function getQuizModeBadge(mode?: string | null) {
  const isPracticeOnly = mode === "PracticeAll" || mode === "Cramming";
  if (isPracticeOnly) {
    return {
      isPracticeOnly: true,
      label: "Ôn tập",
      shortLabel: "Ôn tập",
      className:
        "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/70",
    };
  }
  return {
    isPracticeOnly: false,
    label: "Kiểm tra",
    shortLabel: "Kiểm tra",
    description: "Tính điểm & cập nhật SM-2",
    className:
      "bg-[#f3f7f4] text-[#395342] border-[#c7dccd] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border-[#7da78c]/55",
  };
}

function formatTimeSpentSeconds(ms?: number | null): string | null {
  if (typeof ms !== "number" || Number.isNaN(ms) || ms < 0) return null;
  if (ms < 1000) return "< 1s";
  return `${(ms / 1000).toFixed(1)}s`;
}

interface MergedQuizReviewItem {
  key: string;
  sequence: number;
  itemId: string;
  bankQuestionId?: string | null;
  savedItemId?: string | null;
  question?: string | null;
  questionType?: string | null;
  choices?: QuizChoiceDto[] | null;
  selectedAnswer?: string | null;
  correctAnswer?: string | null;
  isCorrect: boolean;
  timeSpentMs?: number | null;
  quality?: number | null;
  feedback?: string | null;
  explanation?: string | null;
  mediaType?: string | null;
  mediaUrl?: string | null;
  mediaMetadata?: QuestionMediaMetadataDto | null;
  isUnanswered: boolean;
}

function adaptQuizSessionToResult(session: QuizAttemptDto): QuizAttemptResultDto {
  const questions = session.questions ?? [];
  const isExpiredOrCanceled = session.status === "Expired" || session.status === "Canceled";
  return {
    id: session.id,
    quizId: session.quizId ?? "",
    mode: session.mode,
    status: session.status,
    score: typeof session.score === "number" ? session.score : 0,
    totalItems: session.totalItems ?? questions.length,
    answeredItems: session.answeredItems ?? 0,
    correctItems: typeof session.correctItems === "number" ? session.correctItems : 0,
    createdAt: session.createdAt,
    completedAt: session.completedAt || session.expiresAt || null,
    isEvaluated: isExpiredOrCanceled ? true : (session.isEvaluated ?? true),
    answers: questions.map((q, idx) => ({
      itemId: q.itemId,
      bankQuestionId: q.bankQuestionId ?? null,
      savedItemId: q.savedItemId ?? null,
      sequence: q.sequence ?? idx + 1,
      question: q.question,
      choices: q.choices ?? [],
      selectedAnswer: q.selectedAnswer ?? null,
      correctAnswer: q.correctAnswer ?? null,
      isCorrect: Boolean(q.isCorrect),
      timeSpentMs: q.timeSpentMs ?? 0,
      quality: typeof q.quality === "number" ? q.quality : 0,
      feedback: q.feedback ?? null,
      explanation: q.explanation ?? null,
      questionType: q.questionType ?? null,
      mediaType: q.mediaType ?? "NONE",
      mediaUrl: q.mediaUrl ?? null,
      mediaMetadata: q.mediaMetadata ?? null,
    })),
  };
}

function buildMergedQuizItems(
  quizDetail: QuizAttemptResultDto,
  quizSessionDetail: QuizAttemptDto | null
): MergedQuizReviewItem[] {
  const answers = quizDetail.answers ?? [];
  const questions = quizSessionDetail?.questions ?? [];

  if (questions.length === 0) {
    return [...answers]
      .sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0))
      .map((ans, idx) => ({
        key: `${ans.itemId}-${ans.sequence || idx}`,
        sequence: ans.sequence || idx + 1,
        itemId: ans.itemId,
        bankQuestionId: ans.bankQuestionId ?? null,
        savedItemId: ans.savedItemId ?? null,
        question: ans.question,
        questionType: ans.questionType,
        choices: ans.choices,
        selectedAnswer: ans.selectedAnswer,
        correctAnswer: ans.correctAnswer,
        isCorrect: ans.isCorrect,
        timeSpentMs: ans.timeSpentMs,
        quality: ans.quality,
        feedback: ans.feedback,
        explanation: ans.explanation,
        mediaType: ans.mediaType,
        mediaUrl: ans.mediaUrl,
        mediaMetadata: ans.mediaMetadata,
        isUnanswered:
          ans.selectedAnswer === null || ans.selectedAnswer === undefined,
      }));
  }

  const answerBySequence = new Map<number, QuizAnswerResultDto>();
  const answerByItemId = new Map<string, QuizAnswerResultDto>();
  for (const ans of answers) {
    if (ans.sequence != null) answerBySequence.set(ans.sequence, ans);
    if (ans.itemId) answerByItemId.set(ans.itemId, ans);
  }

  const usedAnswers = new Set<QuizAnswerResultDto>();
  const merged: MergedQuizReviewItem[] = [...questions]
    .sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0))
    .map((q, idx) => {
      const matched =
        (q.sequence != null ? answerBySequence.get(q.sequence) : undefined) ??
        answerByItemId.get(q.itemId);
      if (matched) usedAnswers.add(matched);

      const selectedAnswer = matched
        ? matched.selectedAnswer
        : q.selectedAnswer ?? null;
      const isUnanswered =
        selectedAnswer === null || selectedAnswer === undefined;

      return {
        key: `${q.itemId}-${q.sequence || idx}`,
        sequence: matched?.sequence ?? q.sequence ?? idx + 1,
        itemId: matched?.itemId ?? q.itemId,
        bankQuestionId: matched?.bankQuestionId ?? q.bankQuestionId ?? null,
        savedItemId: matched?.savedItemId ?? q.savedItemId ?? null,
        question: matched?.question ?? q.question,
        questionType: matched?.questionType ?? q.questionType,
        choices: matched?.choices ?? q.choices,
        selectedAnswer,
        correctAnswer: matched?.correctAnswer ?? q.correctAnswer,
        isCorrect: matched?.isCorrect ?? Boolean(q.isCorrect),
        timeSpentMs: matched?.timeSpentMs ?? q.timeSpentMs,
        quality: matched?.quality ?? q.quality,
        feedback: matched?.feedback ?? q.feedback,
        explanation: matched?.explanation ?? q.explanation,
        mediaType: matched?.mediaType ?? q.mediaType,
        mediaUrl: matched?.mediaUrl ?? q.mediaUrl,
        mediaMetadata: matched?.mediaMetadata ?? q.mediaMetadata,
        isUnanswered,
      };
    });

  for (const ans of answers) {
    if (!usedAnswers.has(ans)) {
      merged.push({
        key: `extra-${ans.itemId}-${ans.sequence}`,
        sequence: ans.sequence,
        itemId: ans.itemId,
        bankQuestionId: ans.bankQuestionId ?? null,
        savedItemId: ans.savedItemId ?? null,
        question: ans.question,
        questionType: ans.questionType,
        choices: ans.choices,
        selectedAnswer: ans.selectedAnswer,
        correctAnswer: ans.correctAnswer,
        isCorrect: ans.isCorrect,
        timeSpentMs: ans.timeSpentMs,
        quality: ans.quality,
        feedback: ans.feedback,
        explanation: ans.explanation,
        mediaType: ans.mediaType,
        mediaUrl: ans.mediaUrl,
        mediaMetadata: ans.mediaMetadata,
        isUnanswered:
          ans.selectedAnswer === null || ans.selectedAnswer === undefined,
      });
    }
  }

  return merged.sort((a, b) => a.sequence - b.sequence);
}

/**
 * Phân giải đường dẫn biến thiên (/srs/detail/[id]) cho từng câu hỏi Quiz
 * Ưu tiên:
 * 1. savedItemId thật từ Backend (khác quiz itemId)
 * 2. Đối chiếu targetWord / ngoặc vuông 「...」 với danh sách SavedItems trong sổ tay
 * 3. Fallback sang expression của từ (trang detail hỗ trợ tìm fallback theo expression)
 */
function resolveWordDetailHref(
  item: {
    itemId?: string | null;
    savedItemId?: string | null;
    question?: string | null;
    explanation?: string | null;
    feedback?: string | null;
    mediaMetadata?: QuestionMediaMetadataDto | null;
  },
  savedItems: SrsItemDto[]
): string | null {
  // 1. Nếu Backend đã trả savedItemId chuẩn
  if (item.savedItemId && item.savedItemId !== item.itemId) {
    return `/srs/detail/${encodeURIComponent(item.savedItemId)}`;
  }

  // 2. Trích xuất từ vựng mục tiêu từ mediaMetadata hoặc trong câu hỏi / giải thích 「...」
  const targetWord = item.mediaMetadata?.targetWord?.trim();
  const promptText = item.question || "";
  const bracketMatch = promptText.match(/「([^」]+)」/);
  const feedbackMatch = (item.feedback || item.explanation || "").match(/「([^」]+)」/);
  const cleanWord = targetWord || bracketMatch?.[1] || feedbackMatch?.[1] || "";

  // 3. Khớp chính xác với danh sách thẻ từ vựng đã lưu trong sổ tay
  if (savedItems.length > 0) {
    if (cleanWord) {
      const found = savedItems.find(
        (s) => s.expression === cleanWord || s.reading === cleanWord
      );
      if (found?.id) {
        return `/srs/detail/${encodeURIComponent(found.id)}`;
      }
    }

    if (item.mediaMetadata?.reading) {
      const foundByReading = savedItems.find(
        (s) => s.reading === item.mediaMetadata?.reading
      );
      if (foundByReading?.id) {
        return `/srs/detail/${encodeURIComponent(foundByReading.id)}`;
      }
    }

    for (const s of savedItems) {
      if (s.expression && s.expression.length >= 2 && promptText.includes(s.expression)) {
        return `/srs/detail/${encodeURIComponent(s.id)}`;
      }
    }
  }

  // 4. Fallback: Nếu không khớp được ID từ danh sách, điều hướng bằng cleanWord
  // (Trang /srs/detail/[id] có cơ chế tự tìm kiếm fallback theo expression từ vựng)
  if (cleanWord) {
    return `/srs/detail/${encodeURIComponent(cleanWord)}`;
  }

  // 5. Tuyệt đối không fallback sang item.itemId trừ khi nó thực sự là một savedItem id
  if (item.itemId && savedItems.some((s) => s.id === item.itemId)) {
    return `/srs/detail/${encodeURIComponent(item.itemId)}`;
  }

  return null;
}

function parseHistoryMediaSeconds(val: unknown): number | null {
  if (typeof val === "number" && !isNaN(val)) return Math.max(0, val);
  if (typeof val !== "string" || !val.trim()) return null;
  const s = val.trim();
  if (/^\d+(\.\d+)?$/.test(s)) {
    const n = parseFloat(s);
    return isNaN(n) ? null : Math.max(0, n);
  }
  const parts = s.split(":").map(Number);
  if (parts.some(isNaN)) return null;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return null;
}

function getQualityBadge(q: number) {
  if (q >= 5) {
    return {
      label: "Phản xạ xuất sắc",
      className:
        "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
    };
  }
  if (q === 4) {
    return {
      label: "Nhớ tốt",
      className:
        "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800",
    };
  }
  if (q === 3) {
    return {
      label: "Nhớ chậm / Do dự",
      className:
        "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
    };
  }
  return {
    label: "Chưa nhớ",
    className:
      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800",
  };
}

function formatHistoryMediaSeconds(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return "00:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/**
 * Kiểm tra nhanh xem S3 Presigned URL có bị hết hạn hay không bằng cách parse X-Amz-Date và X-Amz-Expires
 */
function isS3PresignedUrlExpired(url?: string | null): boolean {
  if (!url || typeof url !== "string") return false;
  if (!url.includes("X-Amz-Expires") || !url.includes("X-Amz-Date")) return false;
  const matchDate = url.match(/X-Amz-Date=(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z/);
  const matchExp = url.match(/X-Amz-Expires=(\d+)/);
  if (matchDate && matchExp) {
    const [, y, m, d, h, min, s] = matchDate;
    const signedAt = Date.UTC(+y, +m - 1, +d, +h, +min, +s);
    const expiresSeconds = parseInt(matchExp[1], 10);
    const expiresAt = signedAt + expiresSeconds * 1000;
    // Coi như hết hạn nếu thời gian hiện tại đã vượt quá hoặc còn dưới 30 giây
    return Date.now() >= expiresAt - 30000;
  }
  return false;
}

/**
 * Tự động làm mới Presigned URL từ Backend khi URL lưu trong DB từ quá khứ bị hết hạn
 */
async function resolveFreshMediaUrl(
  mediaUrl: string,
  savedItemId?: string | null,
  targetWord?: string | null,
  savedItems?: SrsItemDto[]
): Promise<string | null> {
  if (!mediaUrl) return null;

  // 1. Thử đối chiếu targetWord trực tiếp trong bảng từ vựng - video cốt lõi của Rakushu
  if (targetWord && REAL_BACKEND_WORD_VIDEO_MAP[targetWord]) {
    const ref = REAL_BACKEND_WORD_VIDEO_MAP[targetWord];
    if (ref.videoId) {
      try {
        const mediaInfo = await getVideoMediaInfo(ref.videoId);
        if (mediaInfo.videoUrl && !isS3PresignedUrlExpired(mediaInfo.videoUrl)) {
          return mediaInfo.videoUrl;
        }
      } catch {}
    }
  }

  // 2. Thử phân giải videoId trực tiếp từ URL hoặc tiêu đề bài học (vd: 第6課 -> 52000000-0000-0000-0000-000000000006)
  const vidFromLesson = resolveVideoIdFromLesson({ videoUrl: mediaUrl });
  if (vidFromLesson) {
    try {
      const mediaInfo = await getVideoMediaInfo(vidFromLesson);
      if (mediaInfo.videoUrl && !isS3PresignedUrlExpired(mediaInfo.videoUrl)) {
        return mediaInfo.videoUrl;
      }
    } catch {}
  }

  // 3. Thử đối chiếu qua savedItemId trong userSavedItems đã nạp sẵn
  if (savedItems && savedItems.length > 0) {
    const matched =
      (savedItemId ? savedItems.find((s) => s.id === savedItemId) : undefined) ??
      (targetWord ? savedItems.find((s) => s.expression === targetWord) : undefined);

    if (matched?.videoContexts && matched.videoContexts.length > 0) {
      const firstCtx = matched.videoContexts[0];
      if (firstCtx.videoUrl && !isS3PresignedUrlExpired(firstCtx.videoUrl)) {
        return firstCtx.videoUrl;
      }
      const vid = firstCtx.videoId || resolveVideoIdFromLesson(firstCtx);
      if (vid) {
        try {
          const mediaInfo = await getVideoMediaInfo(vid);
          if (mediaInfo.videoUrl && !isS3PresignedUrlExpired(mediaInfo.videoUrl)) {
            return mediaInfo.videoUrl;
          }
        } catch {}
      }
    }
  }

  // 4. Fallback: gọi trực tiếp GET /api/srs/saved-items/{savedItemId} từ Backend để lấy videoContexts mới nhất
  if (savedItemId) {
    try {
      const freshItem = await srsApi.getSavedItemById(savedItemId);
      if (freshItem?.videoContexts && freshItem.videoContexts.length > 0) {
        const firstCtx = freshItem.videoContexts[0];
        if (firstCtx.videoUrl && !isS3PresignedUrlExpired(firstCtx.videoUrl)) {
          return freshItem.videoContexts[0].videoUrl;
        }
        const vid = firstCtx.videoId || resolveVideoIdFromLesson(firstCtx);
        if (vid) {
          const mediaInfo = await getVideoMediaInfo(vid);
          if (mediaInfo.videoUrl && !isS3PresignedUrlExpired(mediaInfo.videoUrl)) {
            return mediaInfo.videoUrl;
          }
        }
      }
    } catch {}
  }

  return null;
}

function QuestionAudioPlayer({
  src,
  startTime,
  endTime,
  onPlay,
  savedItemId,
  targetWord,
  savedItems,
}: {
  src: string;
  startTime?: number | null;
  endTime?: number | null;
  onPlay?: (element: HTMLMediaElement) => void;
  savedItemId?: string | null;
  targetWord?: string | null;
  savedItems?: SrsItemDto[];
}) {
  const audioRef = useRef<HTMLVideoElement | null>(null);
  const [activeSrc, setActiveSrc] = useState<string>(() =>
    isS3PresignedUrlExpired(src) ? "" : src
  );
  const [isRefreshing, setIsRefreshing] = useState<boolean>(() =>
    isS3PresignedUrlExpired(src)
  );
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isBuffering, setIsBuffering] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [speed, setSpeed] = useState<number>(1.0);
  const resetTimerRef = useRef<NodeJS.Timeout | null>(null);

  const startSec = startTime ?? 0;
  const rawEndSec = endTime ?? (startTime != null ? startTime + 5 : null);
  const AUDIO_TAIL_PADDING = 0.45;
  const effectiveEnd =
    rawEndSec != null ? rawEndSec + AUDIO_TAIL_PADDING : null;

  const refreshUrl = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const freshUrl = await resolveFreshMediaUrl(
        src,
        savedItemId,
        targetWord,
        savedItems
      );
      if (freshUrl) setActiveSrc(freshUrl);
    } catch {
    } finally {
      setIsRefreshing(false);
    }
  }, [src, savedItemId, targetWord, savedItems]);

  useEffect(() => {
    if (isS3PresignedUrlExpired(src)) {
      setActiveSrc("");
      void refreshUrl();
    } else {
      setActiveSrc(src);
      setIsRefreshing(false);
    }
  }, [src, refreshUrl]);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      if (audioRef.current) audioRef.current.pause();
    };
  }, []);

  const handleTimeUpdate = () => {
    if (!audioRef.current) return;
    const player = audioRef.current;

    if (
      effectiveEnd != null &&
      (player.currentTime >= effectiveEnd || player.ended)
    ) {
      player.pause();
      setIsPlaying(false);
      setIsBuffering(false);
      setProgress(100);
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      resetTimerRef.current = setTimeout(() => {
        if (audioRef.current) {
          audioRef.current.currentTime = startSec;
        }
        setProgress(0);
      }, 700);
      return;
    }

    if (effectiveEnd != null && effectiveEnd > startSec) {
      const total = effectiveEnd - startSec;
      const current = Math.max(0, player.currentTime - startSec);
      setProgress(Math.min(100, Math.max(0, (current / total) * 100)));
    }
  };

  const handleEnded = () => {
    setIsPlaying(false);
    setIsBuffering(false);
    setProgress(100);
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    resetTimerRef.current = setTimeout(() => {
      if (audioRef.current) {
        audioRef.current.currentTime = startSec;
      }
      setProgress(0);
    }, 700);
  };

  const handleTogglePlay = () => {
    if (isRefreshing) return;
    if (!audioRef.current) return;
    const player = audioRef.current;

    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }

    if (isPlaying || !player.paused) {
      player.pause();
      setIsPlaying(false);
      setIsBuffering(false);
      return;
    }

    if (
      (effectiveEnd != null && player.currentTime >= effectiveEnd - 0.1) ||
      player.currentTime < startSec
    ) {
      player.currentTime = startSec;
      setProgress(0);
    }

    setIsBuffering(true);
    player.playbackRate = speed;
    player
      .play()
      .then(() => {
        setIsPlaying(true);
        setIsBuffering(false);
        onPlay?.(player);
      })
      .catch(() => {
        setIsPlaying(false);
        setIsBuffering(false);
        if (isS3PresignedUrlExpired(activeSrc)) {
          void refreshUrl();
        }
      });
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const pct = Math.min(100, Math.max(0, (clickX / rect.width) * 100));
    if (audioRef.current && effectiveEnd != null && effectiveEnd > startSec) {
      const total = effectiveEnd - startSec;
      audioRef.current.currentTime = startSec + (pct / 100) * total;
      setProgress(pct);
    }
  };

  const handleAudioError = () => {
    if (!isRefreshing && activeSrc) {
      void refreshUrl();
    } else {
      setIsBuffering(false);
      setIsPlaying(false);
    }
  };

  return (
    <div
      className={cn(
        "w-full max-w-md rounded-2xl border transition-all duration-200 select-none shadow-sm p-3.5 sm:p-4",
        isPlaying
          ? "border-[#5B8267] bg-[#5B8267]/10 dark:bg-[#5B8267]/15 ring-2 ring-[#5B8267]/20"
          : "border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95"
      )}
    >
      {/* HTML5 video element ẩn dùng để phát trực tiếp cả MP4 video và file Audio mà không bị lỗi container */}
      {activeSrc ? (
        <video
          key={activeSrc}
          ref={audioRef}
          src={activeSrc}
          preload="metadata"
          playsInline
          className="hidden"
          onLoadedMetadata={() => {
            if (audioRef.current) {
              audioRef.current.currentTime = startSec;
              audioRef.current.playbackRate = speed;
            }
            setIsBuffering(false);
          }}
          onCanPlay={() => setIsBuffering(false)}
          onSeeked={() => setIsBuffering(false)}
          onWaiting={() => setIsBuffering(true)}
          onPlaying={() => {
            setIsBuffering(false);
            setIsPlaying(true);
          }}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onTimeUpdate={handleTimeUpdate}
          onEnded={handleEnded}
          onError={handleAudioError}
        />
      ) : null}

      {/* Controls row */}
      <div className="flex items-center gap-3">
        {/* Nút Play / Pause */}
        <button
          type="button"
          onClick={handleTogglePlay}
          className="w-11 h-11 rounded-full bg-[#5B8267] hover:bg-[#4a6b54] text-white flex items-center justify-center shrink-0 shadow-sm transition-transform active:scale-95 cursor-pointer"
          title={isPlaying ? "Tạm dừng" : "Phát âm thanh"}
        >
          {isRefreshing || isBuffering ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : isPlaying ? (
            <Pause className="w-5 h-5 fill-current" />
          ) : (
            <Play className="w-5 h-5 fill-current ml-0.5" />
          )}
        </button>

        {/* Cụm thanh tiến trình & Thời gian */}
        <div className="flex-1 space-y-1.5 min-w-0">
          <div
            onClick={handleSeek}
            className="h-2 w-full bg-slate-200 dark:bg-slate-700 rounded-full cursor-pointer overflow-hidden relative"
            title="Tua đến vị trí"
          >
            <div
              style={{ width: `${progress}%` }}
              className="h-full bg-[#5B8267] rounded-full transition-all duration-100 ease-linear"
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
            <span>
              {formatHistoryMediaSeconds(
                audioRef.current ? Math.max(0, audioRef.current.currentTime - startSec) : 0
              )}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                Đoạn: {formatHistoryMediaSeconds(startSec)} - {formatHistoryMediaSeconds(rawEndSec ?? startSec + 5)}
              </span>
              <span>
                {rawEndSec != null ? formatHistoryMediaSeconds(rawEndSec - startSec) : "--:--"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function QuestionVideoPlayer({
  src,
  startTime,
  endTime,
  onPlay,
  savedItemId,
  targetWord,
  savedItems,
}: {
  src: string;
  startTime?: number | null;
  endTime?: number | null;
  onPlay?: (element: HTMLMediaElement) => void;
  savedItemId?: string | null;
  targetWord?: string | null;
  savedItems?: SrsItemDto[];
}) {
  const [activeSrc, setActiveSrc] = useState<string>(() =>
    isS3PresignedUrlExpired(src) ? "" : src
  );
  const [isRefreshing, setIsRefreshing] = useState<boolean>(() =>
    isS3PresignedUrlExpired(src)
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isBuffering, setIsBuffering] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const resetTimerRef = useRef<NodeJS.Timeout | null>(null);

  const startSec = startTime ?? 0;
  const rawEndSec = endTime ?? (startTime != null ? startTime + 5 : null);
  const AUDIO_TAIL_PADDING = 0.45;
  const effectiveEnd =
    rawEndSec != null ? rawEndSec + AUDIO_TAIL_PADDING : null;

  // Tự động phát hiện và làm mới Presigned URL S3 bị hết hạn
  const refreshUrl = useCallback(async () => {
    setIsRefreshing(true);
    setLoadError(null);
    try {
      const freshUrl = await resolveFreshMediaUrl(
        src,
        savedItemId,
        targetWord,
        savedItems
      );
      if (freshUrl) {
        setActiveSrc(freshUrl);
        setLoadError(null);
      } else {
        setLoadError("Không thể làm mới đường dẫn video.");
      }
    } catch {
      setLoadError("Lỗi kết nối khi tải video.");
    } finally {
      setIsRefreshing(false);
    }
  }, [src, savedItemId, targetWord, savedItems]);

  useEffect(() => {
    if (isS3PresignedUrlExpired(src)) {
      setActiveSrc("");
      void refreshUrl();
    } else {
      setActiveSrc(src);
      setLoadError(null);
      setIsRefreshing(false);
    }
  }, [src, refreshUrl]);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      if (videoRef.current) videoRef.current.pause();
    };
  }, []);

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const player = videoRef.current;

    if (
      effectiveEnd != null &&
      (player.currentTime >= effectiveEnd || player.ended)
    ) {
      player.pause();
      setIsPlaying(false);
      setIsBuffering(false);
      setProgress(100);
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      resetTimerRef.current = setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.currentTime = startSec;
        }
        setProgress(0);
      }, 700);
      return;
    }

    if (effectiveEnd != null && effectiveEnd > startSec) {
      const total = effectiveEnd - startSec;
      const current = Math.max(0, player.currentTime - startSec);
      setProgress(Math.min(100, Math.max(0, (current / total) * 100)));
    }
  };

  const handleTogglePlay = () => {
    if (isRefreshing) return;
    if (loadError) {
      void refreshUrl();
      return;
    }
    if (!videoRef.current) {
      void refreshUrl();
      return;
    }
    const player = videoRef.current;

    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }

    if (isPlaying || !player.paused) {
      player.pause();
      setIsPlaying(false);
      setIsBuffering(false);
      return;
    }

    if (
      (effectiveEnd != null && player.currentTime >= effectiveEnd - 0.1) ||
      player.currentTime < startSec
    ) {
      player.currentTime = startSec;
      setProgress(0);
    }

    setIsBuffering(true);
    player
      .play()
      .then(() => {
        setIsPlaying(true);
        setIsBuffering(false);
        onPlay?.(player);
      })
      .catch((err) => {
        console.warn("Video play error:", err);
        setIsPlaying(false);
        setIsBuffering(false);
        void refreshUrl();
      });
  };

  const handleReplaySegment = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!videoRef.current) return;
    const player = videoRef.current;

    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    player.currentTime = startSec;
    setProgress(0);
    setIsBuffering(true);

    player
      .play()
      .then(() => {
        setIsPlaying(true);
        setIsBuffering(false);
        onPlay?.(player);
      })
      .catch(() => {
        setIsPlaying(false);
        setIsBuffering(false);
      });
  };

  const handleVideoError = () => {
    if (!isRefreshing && activeSrc) {
      void refreshUrl();
    } else {
      setIsBuffering(false);
      setIsPlaying(false);
      setLoadError("Không thể tải video phân đoạn này.");
    }
  };

  return (
    <div className="relative w-full max-w-xl mx-auto rounded-2xl overflow-hidden bg-black border border-slate-200 dark:border-slate-800 aspect-video shadow-md flex items-center justify-center select-none group/vid">
      {activeSrc ? (
        <video
          key={activeSrc}
          ref={videoRef}
          preload="metadata"
          playsInline
          src={activeSrc}
          className="w-full h-full object-contain"
          onLoadedMetadata={() => {
            if (videoRef.current && startSec > 0) {
              videoRef.current.currentTime = startSec;
            }
            setIsBuffering(false);
            setLoadError(null);
          }}
          onWaiting={() => setIsBuffering(true)}
          onCanPlay={() => {
            setIsBuffering(false);
            setLoadError(null);
          }}
          onSeeked={() => {
            setIsBuffering(false);
          }}
          onPlaying={() => {
            setIsBuffering(false);
            setIsPlaying(true);
            setLoadError(null);
          }}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onTimeUpdate={handleTimeUpdate}
          onEnded={() => {
            setIsPlaying(false);
            setIsBuffering(false);
          }}
          onError={handleVideoError}
        />
      ) : null}

      {/* Overlay click to play/pause */}
      <div
        onClick={handleTogglePlay}
        className="absolute inset-0 bg-black/25 hover:bg-black/35 flex items-center justify-center transition-colors cursor-pointer"
      >
        <button
          type="button"
          className="w-12 h-12 rounded-full bg-[#5B8267]/90 hover:bg-[#5B8267] text-white flex items-center justify-center shadow-lg transition-transform hover:scale-105 cursor-pointer"
          title={
            loadError
              ? "Bấm để tải lại video"
              : isPlaying
              ? "Tạm dừng video"
              : "Phát phân đoạn video"
          }
        >
          {isRefreshing || isBuffering ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : loadError ? (
            <RotateCcw className="w-5 h-5 text-amber-300" />
          ) : isPlaying ? (
            <Pause className="w-5 h-5 fill-current" />
          ) : (
            <Play className="w-5 h-5 fill-current ml-0.5" />
          )}
        </button>
      </div>

      {/* Top Header Badge */}
      {rawEndSec != null && (
        <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-2 bg-black/75 backdrop-blur-xs px-2.5 py-1 rounded-xl border border-white/10 text-white shadow-sm pointer-events-auto">
          <span className="text-[10px] font-bold text-emerald-400">
            Phân đoạn video:
          </span>
          <span className="text-[10px] font-mono text-slate-200">
            {formatHistoryMediaSeconds(startSec)} -{" "}
            {formatHistoryMediaSeconds(rawEndSec)}
          </span>
          {loadError && (
            <span className="text-[9.5px] text-amber-300 font-semibold flex items-center gap-1">
              • Đang dùng nguồn dự phòng
            </span>
          )}
        </div>
      )}

      {/* Bottom Segment Progress Bar */}
      <div className="absolute bottom-0 inset-x-0 p-2.5 bg-gradient-to-t from-black/85 via-black/50 to-transparent flex flex-col gap-1 z-10">
        <div className="h-1.5 w-full rounded-full bg-white/20 overflow-hidden relative">
          <div
            style={{ width: `${progress}%` }}
            className="h-full rounded-full bg-[#5B8267] transition-all duration-100 ease-linear"
          />
        </div>
        <div className="flex items-center justify-between text-[10px] text-white/90 font-mono">
          <span>{formatHistoryMediaSeconds(startSec)}</span>
          <button
            type="button"
            onClick={handleReplaySegment}
            className="px-2 py-0.5 rounded-lg bg-white/20 hover:bg-white/30 text-[10px] font-bold text-white flex items-center gap-1 backdrop-blur-xs cursor-pointer transition-colors"
            title="Phát lại phân đoạn này"
          >
            <RotateCcw className="w-2.5 h-2.5 text-emerald-300" />
            <span>Phát lại đoạn</span>
          </button>
          <span>
            {rawEndSec != null ? formatHistoryMediaSeconds(rawEndSec) : ""}
          </span>
        </div>
      </div>
    </div>
  );
}

function renderQuestionMedia(
  mediaType?: string | null,
  mediaUrl?: string | null,
  onPlay?: (element: HTMLMediaElement) => void,
  mediaMetadata?: QuestionMediaMetadataDto | null,
  savedItemId?: string | null,
  targetWord?: string | null,
  savedItems?: SrsItemDto[],
  questionText?: string | null
) {
  if (!mediaUrl) return null;
  const upperType = (mediaType || "").toUpperCase();
  const lowerUrl = mediaUrl.toLowerCase();

  // Trích xuất targetWord nếu câu hỏi chứa 「...」 mà chưa có targetWord rõ ràng
  const bracketMatch = (questionText || "").match(/「([^」]+)」/);
  const effectiveWord =
    targetWord ?? mediaMetadata?.targetWord ?? bracketMatch?.[1] ?? null;

  const rawStart = parseHistoryMediaSeconds(mediaMetadata?.startTime);
  const rawEnd = parseHistoryMediaSeconds(mediaMetadata?.endTime);
  const startTime = rawStart ?? null;
  const endTime =
    rawEnd && startTime != null && rawEnd > startTime
      ? rawEnd
      : startTime != null
      ? startTime + 5
      : null;

  if (
    upperType === "AUDIO" ||
    /\.(mp3|wav|ogg|m4a|aac)(\?|$)/i.test(lowerUrl)
  ) {
    return (
      <QuestionAudioPlayer
        src={mediaUrl}
        startTime={startTime}
        endTime={endTime}
        onPlay={onPlay}
        savedItemId={savedItemId}
        targetWord={effectiveWord}
        savedItems={savedItems}
      />
    );
  }

  if (
    upperType === "VIDEO" ||
    /\.(mp4|webm|mov)(\?|$)/i.test(lowerUrl)
  ) {
    return (
      <QuestionVideoPlayer
        src={mediaUrl}
        startTime={startTime}
        endTime={endTime}
        onPlay={onPlay}
        savedItemId={savedItemId}
        targetWord={effectiveWord}
        savedItems={savedItems}
      />
    );
  }

  if (
    upperType === "IMAGE" ||
    /\.(png|jpe?g|gif|webp|svg)(\?|$)/i.test(lowerUrl)
  ) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={mediaUrl}
        alt="Minh họa câu hỏi"
        className="max-h-48 rounded-xl border border-slate-200 dark:border-slate-700 object-contain bg-white"
      />
    );
  }

  return null;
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

type HistoryErrorKind = "unauthorized" | "not_found" | "not_completed" | "generic";

interface HistoryUiError {
  kind: HistoryErrorKind;
  statusCode?: number;
  errorCode?: string;
  title: string;
  message: string;
}

function classifyHistoryError(
  err: unknown,
  fallbackMessage: string
): HistoryUiError {
  const errObj = err as {
    response?: {
      status?: number;
      data?: {
        errorCode?: string;
        code?: string;
        title?: string;
        detail?: string;
        message?: string;
      };
    };
  };
  const statusCode = errObj?.response?.status;
  const data = errObj?.response?.data;
  const errorCode = data?.errorCode || data?.code;
  const rawSignal = [
    errorCode,
    data?.title,
    data?.detail,
    data?.message,
    err instanceof Error ? err.message : "",
  ]
    .filter(Boolean)
    .join(" ");

  const message = getApiErrorMessage(err, fallbackMessage);

  if (
    statusCode === 401 ||
    /\b401\b|auth\.(unauthorized|token_expired)/i.test(rawSignal)
  ) {
    return {
      kind: "unauthorized",
      statusCode: 401,
      errorCode: errorCode || "401 Unauthorized",
      title: "Phiên đăng nhập đã hết hạn (401)",
      message:
        message === fallbackMessage
          ? "Vui lòng đăng nhập lại bằng tài khoản Learner để tiếp tục xem lịch sử ôn tập SRS."
          : message,
    };
  }

  if (
    /not[\s_.-]*completed|attempt_not_completed|session_not_in_progress/i.test(
      rawSignal
    )
  ) {
    return {
      kind: "not_completed",
      statusCode,
      errorCode: errorCode || "NotCompleted",
      title: "Phiên ôn tập chưa hoàn thành (NotCompleted)",
      message,
    };
  }

  if (statusCode === 404 || /\b404\b|not_found/i.test(rawSignal)) {
    return {
      kind: "not_found",
      statusCode: 404,
      errorCode: errorCode || "404 Not Found",
      title: "Không tìm thấy dữ liệu (404)",
      message,
    };
  }

  return {
    kind: "generic",
    statusCode,
    errorCode,
    title: "Không thể tải dữ liệu",
    message,
  };
}

function HistoryErrorBox({
  error,
  onRetry,
  onClose,
  compact = false,
}: {
  error: HistoryUiError;
  onRetry?: () => void;
  onClose?: () => void;
  compact?: boolean;
}) {
  const isWarning = error.kind === "not_completed";
  const badgeText =
    error.kind === "unauthorized"
      ? "401 • Unauthorized"
      : error.kind === "not_completed"
      ? error.errorCode || "NotCompleted"
      : error.kind === "not_found"
      ? "404 • Not Found"
      : error.statusCode
      ? `HTTP ${error.statusCode}`
      : "Lỗi kết nối";

  const wrapperCls = isWarning
    ? "border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30"
    : "border-rose-200 dark:border-rose-900/60 bg-white dark:bg-slate-900";
  const iconCls = isWarning
    ? "bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400"
    : "bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400";
  const badgeCls = isWarning
    ? "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800"
    : "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800";

  return (
    <div
      className={`border text-center ${
        compact ? "rounded-2xl p-5 space-y-3" : "rounded-3xl p-8 space-y-4"
      } ${wrapperCls}`}
    >
      <div
        className={`rounded-2xl flex items-center justify-center mx-auto ${
          compact ? "w-10 h-10" : "w-12 h-12"
        } ${iconCls}`}
      >
        {isWarning ? (
          <AlertTriangle className={compact ? "w-5 h-5" : "w-6 h-6"} />
        ) : (
          <AlertCircle className={compact ? "w-5 h-5" : "w-6 h-6"} />
        )}
      </div>
      <div className="space-y-1.5">
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border ${badgeCls}`}
        >
          {badgeText}
        </span>
        <h3
          className={`font-black text-slate-900 dark:text-slate-100 ${
            compact ? "text-sm" : "text-base"
          }`}
        >
          {error.title}
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
          {error.message}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {error.kind === "unauthorized" ? (
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4c6f57] text-white text-xs font-bold transition-colors"
          >
            <LogIn className="w-3.5 h-3.5" />
            Đăng nhập lại
          </Link>
        ) : onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4c6f57] text-white text-xs font-bold transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Thử lại
          </button>
        ) : null}
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors"
          >
            Đóng
          </button>
        ) : null}
      </div>
    </div>
  );
}

function getPageNumbers(current: number, total: number): (number | "...")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  if (current <= 4) {
    return [1, 2, 3, 4, 5, "...", total];
  }
  if (current >= total - 3) {
    return [1, "...", total - 4, total - 3, total - 2, total - 1, total];
  }
  return [1, "...", current - 1, current, current + 1, "...", total];
}

function SrsHistoryPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlTabParam = searchParams.get("tab");
  const urlStatusParam = searchParams.get("status");
  const urlPageParam = searchParams.get("page");
  const urlPageSizeParam = searchParams.get("pageSize");
  const urlAttemptId = searchParams.get("attemptId")?.trim() || null;
  const urlSessionId = searchParams.get("sessionId")?.trim() || null;

  const activeTab = parseTabParam(urlTabParam, urlSessionId);
  const statusFilter = parseStatusParam(urlStatusParam);
  const pageNumber = parsePageParam(urlPageParam);
  const pageSize = parsePageSizeParam(urlPageSizeParam);

  const [quizData, setQuizData] = useState<QuizAttemptPaginatedList | null>(null);
  const [flashcardData, setFlashcardData] =
    useState<FlashcardSessionPaginatedList | null>(null);
  const [historySummary, setHistorySummary] =
    useState<SrsHistorySummaryDto | null>(null);
  const [isSummaryLoading, setIsSummaryLoading] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<HistoryUiError | null>(null);
  const [userSavedItems, setUserSavedItems] = useState<SrsItemDto[]>([]);

  const fetchHistorySummary = useCallback(async () => {
    try {
      const summaryRes = await srsApi.getHistorySummary();
      setHistorySummary(summaryRes);
    } catch (err) {
      console.warn("Không thể tải tổng hợp lịch sử ôn tập SRS:", err);
    } finally {
      setIsSummaryLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchHistorySummary();
  }, [fetchHistorySummary]);

  useEffect(() => {
    let isSubscribed = true;
    srsApi
      .getSavedItems({ pageSize: 100 })
      .then((items) => {
        if (isSubscribed && Array.isArray(items)) {
          setUserSavedItems(items);
        }
      })
      .catch(() => {});
    return () => {
      isSubscribed = false;
    };
  }, []);

  // Modal chi tiết kết quả
  const [detailKind, setDetailKind] = useState<HistoryTab | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<HistoryUiError | null>(null);
  const [quizDetail, setQuizDetail] = useState<QuizAttemptResultDto | null>(null);
  const [quizSessionDetail, setQuizSessionDetail] =
    useState<QuizAttemptDto | null>(null);
  const [quizSummaryFallback, setQuizSummaryFallback] =
    useState<QuizAttemptSummaryDto | null>(null);
  const [flashcardSessionDetail, setFlashcardSessionDetail] =
    useState<FlashcardSessionDto | null>(null);
  const [flashcardSummaryFallback, setFlashcardSummaryFallback] =
    useState<FlashcardSessionSummaryDto | null>(null);
  const [quizEvalTimedOut, setQuizEvalTimedOut] = useState(false);
  const [isRefreshingQuizEval, setIsRefreshingQuizEval] = useState(false);

  const lastHandledDeepLinkRef = useRef<string | null>(null);
  const modalContainerRef = useRef<HTMLDivElement | null>(null);
  const detailRequestSeqRef = useRef(0);
  const quizItemsRef = useRef<QuizAttemptSummaryDto[]>([]);
  const flashcardItemsRef = useRef<FlashcardSessionSummaryDto[]>([]);
  quizItemsRef.current = quizData?.items ?? [];
  flashcardItemsRef.current = flashcardData?.items ?? [];

  const syncUrlParams = useCallback(
    (overrides: {
      tab?: HistoryTab;
      status?: StatusFilter;
      page?: number;
      pageSize?: number;
      attemptId?: string | null;
      sessionId?: string | null;
    }) => {
      const nextTab = overrides.tab ?? activeTab;
      const nextStatus = overrides.status ?? statusFilter;
      const nextPage = overrides.page ?? pageNumber;
      const nextPageSize = overrides.pageSize ?? pageSize;
      const nextAttemptId =
        overrides.attemptId !== undefined ? overrides.attemptId : urlAttemptId;
      const nextSessionId =
        overrides.sessionId !== undefined ? overrides.sessionId : urlSessionId;

      const params = new URLSearchParams();
      params.set("tab", nextTab);
      if (nextStatus !== "ALL") params.set("status", nextStatus);
      if (nextPage > 1) params.set("page", String(nextPage));
      if (nextPageSize !== DEFAULT_PAGE_SIZE) {
        params.set("pageSize", String(nextPageSize));
      }
      if (nextAttemptId) params.set("attemptId", nextAttemptId);
      if (nextSessionId) params.set("sessionId", nextSessionId);

      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [
      activeTab,
      statusFilter,
      pageNumber,
      pageSize,
      urlAttemptId,
      urlSessionId,
      pathname,
      router,
    ]
  );

  const fetchHistory = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    const statusParam = statusFilter === "ALL" ? undefined : statusFilter;

    try {
      if (activeTab === "quiz") {
        const res = await srsApi.getAttempts({
          status: statusParam,
          pageNumber,
          pageSize,
        });
        setQuizData(res);
      } else {
        const res = await srsApi.getFlashcardSessions({
          status: statusParam,
          pageNumber,
          pageSize,
        });
        setFlashcardData(res);
      }
    } catch (err) {
      setErrorMessage(
        classifyHistoryError(
          err,
          "Không thể tải lịch sử ôn tập SRS. Vui lòng thử lại."
        )
      );
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, statusFilter, pageNumber, pageSize]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleTabChange = (tab: HistoryTab) => {
    if (tab === activeTab) return;
    lastHandledDeepLinkRef.current = null;
    syncUrlParams({ tab, page: 1, attemptId: null, sessionId: null });
  };

  const handleStatusChange = (status: StatusFilter) => {
    if (status === statusFilter) return;
    syncUrlParams({ status, page: 1 });
  };

  const handlePageSizeChange = (nextSize: number) => {
    if (nextSize === pageSize) return;
    syncUrlParams({ pageSize: nextSize, page: 1 });
  };

  const pauseAllModalMedia = useCallback(() => {
    if (modalContainerRef.current) {
      const medias =
        modalContainerRef.current.querySelectorAll<HTMLMediaElement>(
          "audio, video"
        );
      medias.forEach((media) => {
        if (!media.paused) {
          media.pause();
        }
      });
    }
  }, []);

  const handleMediaPlay = useCallback((target: HTMLMediaElement) => {
    if (!modalContainerRef.current) return;
    const medias =
      modalContainerRef.current.querySelectorAll<HTMLMediaElement>(
        "audio, video"
      );
    medias.forEach((media) => {
      if (media !== target && !media.paused) {
        media.pause();
      }
    });
  }, []);

  const clearModalState = useCallback(() => {
    pauseAllModalMedia();
    detailRequestSeqRef.current += 1;
    setDetailKind(null);
    setDetailLoading(false);
    setDetailError(null);
    setQuizDetail(null);
    setQuizSessionDetail(null);
    setQuizSummaryFallback(null);
    setFlashcardSessionDetail(null);
    setFlashcardSummaryFallback(null);
    setQuizEvalTimedOut(false);
    setIsRefreshingQuizEval(false);
  }, [pauseAllModalMedia]);

  const closeDetailModal = useCallback(() => {
    pauseAllModalMedia();
    clearModalState();
    lastHandledDeepLinkRef.current = null;
    if (urlAttemptId || urlSessionId) {
      syncUrlParams({ attemptId: null, sessionId: null });
    }
  }, [clearModalState, pauseAllModalMedia, syncUrlParams, urlAttemptId, urlSessionId]);

  // Đóng modal bằng phím Escape & dừng toàn bộ âm thanh/video đang phát
  useEffect(() => {
    if (!detailKind) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeDetailModal();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [detailKind, closeDetailModal]);

  // Khi modal đóng hoặc chuyển trang, đảm bảo dừng toàn bộ media
  useEffect(() => {
    if (!detailKind) {
      pauseAllModalMedia();
    }
  }, [detailKind, pauseAllModalMedia]);

  useEffect(() => {
    return () => {
      pauseAllModalMedia();
    };
  }, [pauseAllModalMedia]);

  const loadQuizDetailModal = useCallback(
    async (
      attemptId: string,
      summaryItem?: QuizAttemptSummaryDto | null
    ) => {
      const reqId = ++detailRequestSeqRef.current;
      setDetailKind("quiz");
      setDetailLoading(true);
      setDetailError(null);
      setQuizDetail(null);
      setQuizSessionDetail(null);
      setQuizSummaryFallback(summaryItem ?? null);
      setFlashcardSessionDetail(null);
      setFlashcardSummaryFallback(null);
      setQuizEvalTimedOut(false);

      try {
        if (summaryItem) {
          if (summaryItem.status === "Completed") {
            const res = await srsApi.getAttemptResult(attemptId);
            if (detailRequestSeqRef.current !== reqId) return;
            setQuizDetail(res);

            // Bài nộp dở (ví dụ 6/10 câu): gọi kèm GET /api/srs/attempts/{attemptId} để hiển thị đủ toàn bộ câu chưa trả lời
            if ((res.answers?.length ?? 0) < (res.totalItems ?? 0)) {
              const fullSession = await srsApi
                .getAttemptById(attemptId)
                .catch(() => null);
              if (fullSession && detailRequestSeqRef.current === reqId) {
                setQuizSessionDetail(fullSession);
              }
            }
          } else if (summaryItem.status === "Expired") {
            const sessionRes = await srsApi.getAttemptById(attemptId);
            if (detailRequestSeqRef.current !== reqId) return;
            setQuizSessionDetail(sessionRes);
            setQuizDetail(adaptQuizSessionToResult(sessionRes));
          } else {
            // Canceled / InProgress: tuyệt đối không gọi GET /result để tránh lỗi 400 QUIZ_ATTEMPT_NOT_COMPLETED
            const sessionRes = await srsApi.getAttemptById(attemptId);
            if (detailRequestSeqRef.current !== reqId) return;
            setQuizSessionDetail(sessionRes);
          }
          return;
        }

        // Deep link (?attemptId=...): kiểm tra status bằng GET /api/srs/attempts/{id} trước, chỉ gọi /result khi Completed
        const sessionRes = await srsApi.getAttemptById(attemptId);
        if (detailRequestSeqRef.current !== reqId) return;

        if (sessionRes.status === "Completed") {
          const resultRes = await srsApi.getAttemptResult(attemptId);
          if (detailRequestSeqRef.current !== reqId) return;
          setQuizDetail(resultRes);
          if ((resultRes.answers?.length ?? 0) < (resultRes.totalItems ?? 0)) {
            setQuizSessionDetail(sessionRes);
          }
        } else if (sessionRes.status === "Expired") {
          setQuizSessionDetail(sessionRes);
          setQuizDetail(adaptQuizSessionToResult(sessionRes));
        } else {
          setQuizSessionDetail(sessionRes);
        }
      } catch (err) {
        if (detailRequestSeqRef.current !== reqId) return;
        const classified = classifyHistoryError(
          err,
          "Không thể tải chi tiết kết quả Quiz."
        );
        if (!summaryItem || classified.kind === "unauthorized") {
          setDetailError(classified);
        }
      } finally {
        if (detailRequestSeqRef.current === reqId) {
          setDetailLoading(false);
        }
      }
    },
    []
  );

  const openQuizResultModal = (attemptId: string) => {
    const matched = quizItemsRef.current.find((it) => it.id === attemptId) ?? null;
    lastHandledDeepLinkRef.current = `attempt:${attemptId}`;
    syncUrlParams({ tab: "quiz", attemptId, sessionId: null });
    void loadQuizDetailModal(attemptId, matched);
  };

  const openQuizSessionDetailModal = (item: QuizAttemptSummaryDto) => {
    lastHandledDeepLinkRef.current = `attempt:${item.id}`;
    syncUrlParams({ tab: "quiz", attemptId: item.id, sessionId: null });
    void loadQuizDetailModal(item.id, item);
  };

  // Tự động poll khi mở chi tiết Quiz mà Backend vẫn đang chấm AI (isEvaluated === false)
  useEffect(() => {
    if (
      detailKind !== "quiz" ||
      !quizDetail ||
      quizDetail.status !== "Completed" ||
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
  }, [detailKind, quizDetail?.id, quizDetail?.status, quizDetail?.isEvaluated, quizEvalTimedOut]);

  const handleManualRefreshQuizEval = async () => {
    if (!quizDetail || isRefreshingQuizEval || quizDetail.status !== "Completed") return;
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

  const loadFlashcardDetailModal = useCallback(
    async (
      sessionId: string,
      summaryItem?: FlashcardSessionSummaryDto | null
    ) => {
      const reqId = ++detailRequestSeqRef.current;
      setDetailKind("flashcard");
      setDetailLoading(true);
      setDetailError(null);
      setQuizDetail(null);
      setQuizSessionDetail(null);
      setQuizSummaryFallback(null);
      setFlashcardSessionDetail(null);
      setFlashcardSummaryFallback(summaryItem ?? null);

      try {
        const res = await srsApi.getFlashcardSession(sessionId);
        if (detailRequestSeqRef.current !== reqId) return;
        setFlashcardSessionDetail(res);
      } catch (err) {
        if (detailRequestSeqRef.current !== reqId) return;
        if (!summaryItem) {
          setDetailError(
            classifyHistoryError(err, "Không thể tải chi tiết phiên Flashcard.")
          );
        }
      } finally {
        if (detailRequestSeqRef.current === reqId) {
          setDetailLoading(false);
        }
      }
    },
    []
  );

  const openFlashcardResultModal = (sessionId: string) => {
    const matched =
      flashcardItemsRef.current.find((it) => it.id === sessionId) ?? null;
    lastHandledDeepLinkRef.current = `session:${sessionId}`;
    syncUrlParams({ tab: "flashcard", sessionId, attemptId: null });
    void loadFlashcardDetailModal(sessionId, matched);
  };

  const openFlashcardSessionDetailModal = (item: FlashcardSessionSummaryDto) => {
    lastHandledDeepLinkRef.current = `session:${item.id}`;
    syncUrlParams({ tab: "flashcard", sessionId: item.id, attemptId: null });
    void loadFlashcardDetailModal(item.id, item);
  };

  // Tự động mở Modal chi tiết khi truy cập qua deep-link URL (?attemptId=... hoặc ?sessionId=...)
  useEffect(() => {
    const targetKey = urlAttemptId
      ? `attempt:${urlAttemptId}`
      : urlSessionId
      ? `session:${urlSessionId}`
      : null;

    if (!targetKey) {
      if (lastHandledDeepLinkRef.current) {
        lastHandledDeepLinkRef.current = null;
        clearModalState();
      }
      return;
    }

    if (lastHandledDeepLinkRef.current === targetKey) {
      return;
    }
    lastHandledDeepLinkRef.current = targetKey;

    if (urlAttemptId) {
      const matched =
        quizItemsRef.current.find((it) => it.id === urlAttemptId) ?? null;
      void loadQuizDetailModal(urlAttemptId, matched);
    } else if (urlSessionId) {
      const matched =
        flashcardItemsRef.current.find((it) => it.id === urlSessionId) ?? null;
      void loadFlashcardDetailModal(urlSessionId, matched);
    }
  }, [
    urlAttemptId,
    urlSessionId,
    clearModalState,
    loadQuizDetailModal,
    loadFlashcardDetailModal,
  ]);

  const activePagination = activeTab === "quiz" ? quizData : flashcardData;
  const quizItems: QuizAttemptSummaryDto[] = quizData?.items ?? [];
  const flashcardItems: FlashcardSessionSummaryDto[] =
    flashcardData?.items ?? [];
  const visibleItemsCount =
    activeTab === "quiz" ? quizItems.length : flashcardItems.length;
  const displayTotalCount = activePagination?.totalCount ?? 0;

  const renderPagination = () => {
    if (
      !activePagination ||
      (displayTotalCount === 0 && activePagination.totalPages <= 1)
    ) {
      return null;
    }
    return (
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-500 dark:text-slate-400 mt-auto">
        <span>
          Đang hiển thị{" "}
          <strong className="text-slate-800 dark:text-slate-200">
            {displayTotalCount > 0
              ? (activePagination.pageNumber - 1) * pageSize + 1
              : 0}{" "}
            –{" "}
            {Math.min(
              activePagination.pageNumber * pageSize,
              displayTotalCount
            )}
          </strong>{" "}
          / {displayTotalCount} phiên
        </span>

        {activePagination.totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!activePagination.hasPreviousPage}
              onClick={() =>
                syncUrlParams({ page: Math.max(1, pageNumber - 1) })
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Trang trước</span>
            </button>

            <span className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-mono font-bold text-slate-800 dark:text-slate-200">
              {activePagination.pageNumber} / {activePagination.totalPages}
            </span>

            <button
              type="button"
              disabled={!activePagination.hasNextPage}
              onClick={() => syncUrlParams({ page: pageNumber + 1 })}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold transition-colors cursor-pointer"
            >
              <span>Trang sau</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5 pb-6 pt-1 w-full flex-1 flex flex-col">
      {/* Hàng trên: Tiêu đề & Điều khiển (trái 7-8 cột) + Thống kê phản xạ Flashcard lấy từ Trang thống kê (phải 4-5 cột) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch shrink-0">
          {/* Cột trái: Tiêu đề + Điều khiển Tab + Bộ lọc Trạng thái + Hiển thị + Làm mới */}
          <div className="lg:col-span-7 xl:col-span-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-3">
            {/* Header gọn */}
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-slate-50">
                    Lịch sử ôn tập SRS
                  </h1>
                  {activePagination && !isLoading && (
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      Tổng:{" "}
                      <span className="text-[#5B8267] dark:text-[#b5dec0] font-black">
                        {displayTotalCount}
                      </span>{" "}
                      {activeTab === "quiz" ? "lượt Quiz" : "phiên Flashcard"}
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  Theo dõi nhanh các lượt làm Quiz và phiên ôn thẻ Flashcard đã lưu trên hệ thống.
                </p>
              </div>
            </div>

            {/* Thanh điều khiển Tab + Dropdown lọc trạng thái + Hiển thị + Làm mới */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 flex-wrap">
                {/* Tabs */}
                <div className="inline-flex p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70 self-start">
                  <button
                    type="button"
                    onClick={() => handleTabChange("quiz")}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      activeTab === "quiz"
                        ? "bg-[#5B8267] text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Lịch sử Quiz
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTabChange("flashcard")}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      activeTab === "flashcard"
                        ? "bg-[#5B8267] text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    Lịch sử Flashcard
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                  {/* Dropdown component box lọc trạng thái (tiết kiệm không gian) */}
                  <SrsHistoryStatusDropdown
                    value={statusFilter}
                    onChange={handleStatusChange}
                    disabled={isLoading}
                  />

                  {/* Chọn số lượng hiển thị mỗi trang (mặc định 8, có thể xem nhiều hơn) */}
                  <div className="inline-flex items-center gap-1.5">
                    <label
                      htmlFor="srs-history-page-size"
                      className="text-xs font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap"
                    >
                      Hiển thị
                    </label>
                    <div className="relative">
                      <select
                        id="srs-history-page-size"
                        aria-label="Số phiên hiển thị mỗi trang"
                        value={pageSize}
                        onChange={(e) =>
                          handlePageSizeChange(Number(e.target.value))
                        }
                        disabled={isLoading}
                        className="appearance-none cursor-pointer pl-3 pr-7 py-1.5 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267] disabled:opacity-50 transition-colors shadow-2xs"
                      >
                        {PAGE_SIZE_OPTIONS.map((size) => (
                          <option key={size} value={size}>
                            {size}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      void fetchHistory();
                      void fetchHistorySummary();
                    }}
                    disabled={isLoading}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors shadow-2xs cursor-pointer"
                  >
                    <RotateCcw
                      className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`}
                    />
                    Làm mới
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Cột phải: Chart của lịch sử quiz hoặc flash card */}
          <div className="lg:col-span-5 xl:col-span-4">
            {activeTab === "quiz" ? (
              <SrsHistoryQuizChart
                summary={historySummary?.quiz ?? null}
                isLoading={isSummaryLoading}
              />
            ) : (
              <SrsHistoryFlashcardChart
                summary={historySummary?.flashcard ?? null}
                isLoading={isSummaryLoading}
              />
            )}
          </div>
        </div>

        {/* Nội dung danh sách dạng lưới Bento 4 cột bọc trong thẻ bự và có phân trang bên trong giống như Danh mục từ vựng ở /srs */}
        {isLoading ? (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {Array.from({ length: Math.min(pageSize, 8) }).map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 p-3.5 h-[178px] animate-pulse flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="h-4 w-20 rounded-full bg-slate-200 dark:bg-slate-700" />
                    <div className="h-5 w-10 rounded bg-slate-200 dark:bg-slate-700" />
                  </div>
                  <div className="space-y-2">
                    <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
                    <div className="h-1.5 w-full rounded-full bg-slate-200/60 dark:bg-slate-700" />
                    <div className="h-3 w-2/3 rounded bg-slate-200/60 dark:bg-slate-700/70" />
                  </div>
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <div className="h-4 w-16 rounded-md bg-slate-200 dark:bg-slate-700" />
                    <div className="h-6 w-20 rounded-lg bg-slate-200 dark:bg-slate-700" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : errorMessage ? (
          <HistoryErrorBox error={errorMessage} onRetry={fetchHistory} />
        ) : activeTab === "quiz" ? (
          quizItems.length === 0 ? (
            <EmptyHistoryState tab="quiz" statusFilter={statusFilter} />
          ) : (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex-1 flex flex-col justify-between gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {quizItems.map((item) => {
                  const badge = getStatusBadge(item.status);
                  const modeBadge = getQuizModeBadge(item.mode);
                  const isCompleted = item.status === "Completed";
                  const isExpired = item.status === "Expired";
                  const isInProgress = item.status === "InProgress";
                  const progressPct =
                    item.totalItems > 0
                      ? Math.round((item.answeredItems / item.totalItems) * 100)
                      : 0;
                  const canOpenDetail =
                    isCompleted || isExpired || item.status === "Canceled" || isInProgress;

                  const handleCardClick = () => {
                    if (isInProgress) {
                      router.push(`/srs/quiz?attemptId=${item.id}`);
                    } else if (isCompleted || isExpired) {
                      openQuizResultModal(item.id);
                    } else if (item.status === "Canceled") {
                      openQuizSessionDetailModal(item);
                    }
                  };

                  return (
                    <div
                      key={item.id}
                      onClick={canOpenDetail ? handleCardClick : undefined}
                      className={`rounded-2xl border p-3.5 shadow-2xs transition-all flex flex-col justify-between gap-2.5 h-[178px] ${
                        badge.cardClassName
                      } ${canOpenDetail ? "cursor-pointer hover:shadow-md" : ""}`}
                    >
                      {/* Hàng trên: Chế độ + Điểm số */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1 min-w-0">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold border truncate ${modeBadge.className}`}
                          >
                            {modeBadge.shortLabel}
                          </span>
                          {isCompleted && !isExpired && !item.isEvaluated && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800">
                              <Loader2 className="w-2.5 h-2.5 animate-spin" />
                              AI chấm
                            </span>
                          )}
                        </div>

                        <span className="text-base sm:text-lg font-black font-mono text-[#5B8267] dark:text-[#b5dec0] leading-none shrink-0">
                          {item.score != null ? Math.round(item.score) : progressPct}%
                        </span>
                      </div>

                      {/* Phần giữa: Thống kê ngắn + Thanh tiến độ + Thời gian */}
                      <div className="space-y-1.5 min-w-0">
                        <p className="text-xs sm:text-[13px] font-bold text-slate-800 dark:text-slate-100 truncate">
                          {item.correctItems ?? 0} câu đúng ·{" "}
                          {item.answeredItems}/{item.totalItems} câu
                        </p>

                        <div className="w-full h-1 bg-slate-200/80 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              isCompleted ? "bg-[#5B8267]" : "bg-slate-400"
                            }`}
                            style={{
                              width: `${Math.min(
                                100,
                                Math.max(
                                  0,
                                  item.score != null ? item.score : progressPct
                                )
                              )}%`,
                            }}
                          />
                        </div>

                        <div className="space-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          <p className="truncate">
                            Bắt đầu: {formatDateTime(item.createdAt)}
                          </p>
                          <p className="truncate">
                            {item.completedAt
                              ? `Hoàn thành: ${formatDateTime(item.completedAt)}`
                              : `Hết hạn: ${formatDateTime(item.expiresAt)}`}
                          </p>
                        </div>
                      </div>

                      {/* Hàng đáy: Status badge trái + Nút thao tác phải */}
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-1.5 shrink-0 h-[34px]">
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold border whitespace-nowrap leading-none ${badge.className}`}
                        >
                          {badge.icon}
                          <span>{badge.label}</span>
                        </span>

                        {isInProgress ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/srs/quiz?attemptId=${item.id}`);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-bold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-xs transition-colors cursor-pointer shrink-0"
                            title="Tiếp tục làm bài thi này"
                          >
                            <span>Làm tiếp</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        ) : canOpenDetail && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCardClick();
                            }}
                            className={
                              isCompleted
                                ? "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-bold bg-[#5B8267] hover:bg-[#4b6e56] text-white transition-colors cursor-pointer shrink-0"
                                : "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#5B8267]/50 hover:text-[#5B8267] dark:hover:text-[#b5dec0] text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shrink-0"
                            }
                          >
                            <Eye className="w-3 h-3" />
                            <span>Chi tiết</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              {renderPagination()}
            </div>
          )
        ) : flashcardItems.length === 0 ? (
          <EmptyHistoryState tab="flashcard" statusFilter={statusFilter} />
        ) : (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex-1 flex flex-col justify-between gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {flashcardItems.map((item) => {
                const badge = getStatusBadge(item.status);
                const isCompleted = item.status === "Completed";
                const isInProgress = item.status === "InProgress";
                const canOpenDetail =
                  isCompleted ||
                  item.status === "Expired" ||
                  item.status === "Canceled" ||
                  isInProgress;
                const progressPct =
                  item.totalItems > 0
                    ? Math.round((item.completedItems / item.totalItems) * 100)
                    : 0;

                const handleCardClick = () => {
                  if (isInProgress) {
                    router.push(`/srs/flashcards?sessionId=${item.id}`);
                  } else if (isCompleted) {
                    openFlashcardResultModal(item.id);
                  } else if (
                    item.status === "Expired" ||
                    item.status === "Canceled"
                  ) {
                    openFlashcardSessionDetailModal(item);
                  }
                };

                return (
                  <div
                    key={item.id}
                    onClick={canOpenDetail ? handleCardClick : undefined}
                    className={`rounded-2xl border p-3.5 shadow-2xs transition-all flex flex-col justify-between gap-2.5 h-[178px] ${
                      badge.cardClassName
                    } ${canOpenDetail ? "cursor-pointer hover:shadow-md" : ""}`}
                  >
                    {/* Hàng trên: Nhãn Flashcard + Tỷ lệ hoàn thành */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1 min-w-0">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 truncate">
                          Flashcard
                        </span>
                      </div>

                      <span className="text-base sm:text-lg font-black font-mono text-[#5B8267] dark:text-[#b5dec0] leading-none shrink-0">
                        {progressPct}%
                      </span>
                    </div>

                    {/* Phần giữa: Số thẻ đã ôn + Thanh tiến độ + Thời gian */}
                    <div className="space-y-1.5 min-w-0">
                      <p className="text-xs sm:text-[13px] font-bold text-slate-800 dark:text-slate-100 truncate">
                        Đã ôn {item.completedItems}/{item.totalItems} thẻ từ vựng
                      </p>

                      <div className="w-full h-1 bg-slate-200/80 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            isCompleted ? "bg-[#5B8267]" : "bg-slate-400"
                          }`}
                          style={{
                            width: `${Math.min(100, Math.max(0, progressPct))}%`,
                          }}
                        />
                      </div>

                      <div className="space-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        <p className="truncate">
                          Bắt đầu: {formatDateTime(item.createdAt)}
                        </p>
                        <p className="truncate">
                          {item.completedAt
                            ? `Hoàn thành: ${formatDateTime(item.completedAt)}`
                            : `Hết hạn: ${formatDateTime(item.expiresAt)}`}
                        </p>
                      </div>
                    </div>

                    {/* Hàng đáy: Status badge trái + Nút thao tác phải */}
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-1.5 shrink-0 h-[34px]">
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold border whitespace-nowrap leading-none ${badge.className}`}
                      >
                        {badge.icon}
                        <span>{badge.label}</span>
                      </span>

                      {isInProgress ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(`/srs/flashcards?sessionId=${item.id}`);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-bold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-xs transition-colors cursor-pointer shrink-0"
                          title="Tiếp tục phiên ôn tập này"
                        >
                          <span>Làm tiếp</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      ) : canOpenDetail && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCardClick();
                          }}
                          className={
                            isCompleted
                              ? "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-bold bg-[#5B8267] hover:bg-[#4b6e56] text-white transition-colors cursor-pointer shrink-0"
                              : "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#5B8267]/50 hover:text-[#5B8267] dark:hover:text-[#b5dec0] text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shrink-0"
                          }
                        >
                          <Eye className="w-3 h-3" />
                          <span>Chi tiết</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            {renderPagination()}
          </div>
        )}

      {/* Modal chi tiết kết quả Quiz / Flashcard */}
      {detailKind && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
          onClick={closeDetailModal}
        >
          <div
            ref={modalContainerRef}
            onPlayCapture={(e) => {
              const target = e.target as HTMLMediaElement;
              if (
                target &&
                (target.tagName === "AUDIO" || target.tagName === "VIDEO")
              ) {
                handleMediaPlay(target);
              }
            }}
            className="w-full max-w-3xl max-h-[92vh] sm:max-h-[88vh] rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 sm:px-5 py-3 sm:py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#a3c4ad] flex items-center justify-center">
                  {detailKind === "quiz" ? (
                    <Trophy className="w-4 h-4" />
                  ) : (
                    <Layers className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-100">
                    {detailKind === "quiz"
                      ? !quizDetail && (quizSessionDetail || quizSummaryFallback)
                        ? (quizSessionDetail?.status || quizSummaryFallback?.status) === "Canceled"
                          ? "Chi tiết lượt Quiz đã hủy"
                          : "Chi tiết lượt Quiz hết hạn"
                        : quizDetail?.status === "Expired"
                          ? "Chi tiết kết quả Quiz (Hết hạn)"
                          : "Chi tiết kết quả Quiz"
                      : flashcardSessionDetail || flashcardSummaryFallback
                        ? (flashcardSessionDetail?.status || flashcardSummaryFallback?.status) === "Canceled"
                          ? "Chi tiết phiên Flashcard đã hủy"
                          : (flashcardSessionDetail?.status || flashcardSummaryFallback?.status) === "Expired"
                            ? "Chi tiết phiên Flashcard hết hạn"
                            : "Chi tiết phiên Flashcard đã hoàn thành"
                        : "Chi tiết phiên ôn tập Flashcard"}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {detailKind === "quiz" && quizDetail
                      ? quizDetail.status === "Expired"
                        ? `Bắt đầu lúc ${formatDateTime(quizDetail.createdAt)} · Hết hạn ${formatDateTime(quizSessionDetail?.expiresAt || quizDetail.completedAt)}`
                        : quizDetail.completedAt
                          ? `Hoàn thành lúc ${formatDateTime(quizDetail.completedAt)}`
                          : `Bắt đầu lúc ${formatDateTime(quizDetail.createdAt)}`
                      : detailKind === "quiz" && (quizSessionDetail || quizSummaryFallback)
                        ? `Bắt đầu lúc ${formatDateTime(quizSessionDetail?.createdAt || quizSummaryFallback?.createdAt)} · Hết hạn ${formatDateTime(quizSessionDetail?.expiresAt || quizSummaryFallback?.expiresAt)}`

                        : detailKind === "flashcard" && (flashcardSessionDetail || flashcardSummaryFallback)
                          ? (flashcardSessionDetail?.status || flashcardSummaryFallback?.status) === "Completed" && (flashcardSessionDetail?.completedAt || flashcardSummaryFallback?.completedAt)
                            ? `Hoàn thành lúc ${formatDateTime(flashcardSessionDetail?.completedAt || flashcardSummaryFallback?.completedAt)}`
                            : `Bắt đầu lúc ${formatDateTime(flashcardSessionDetail?.startedAt || flashcardSessionDetail?.createdAt || flashcardSummaryFallback?.createdAt)} · Hết hạn ${formatDateTime(flashcardSessionDetail?.expiresAt || flashcardSummaryFallback?.expiresAt)}`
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
            <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-3.5 sm:space-y-5">
              {detailLoading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-500">
                  <Loader2 className="w-7 h-7 animate-spin text-[#5B8267]" />
                  <span className="text-xs font-bold">
                    Đang tải dữ liệu chi tiết...
                  </span>
                </div>
              ) : detailError ? (
                <HistoryErrorBox
                  compact
                  error={detailError}
                  onRetry={
                    detailError.kind === "generic" &&
                    ((detailKind === "quiz" && urlAttemptId) ||
                      (detailKind === "flashcard" && urlSessionId))
                      ? () => {
                          if (detailKind === "quiz" && urlAttemptId) {
                            void loadQuizDetailModal(urlAttemptId);
                          } else if (
                            detailKind === "flashcard" &&
                            urlSessionId
                          ) {
                            void loadFlashcardDetailModal(urlSessionId);
                          }
                        }
                      : undefined
                  }
                  onClose={closeDetailModal}
                />
              ) : detailKind === "quiz" && quizDetail ? (
                (() => {
                  const statusBadge = getStatusBadge(
                    quizDetail.status || "Completed"
                  );
                  const modeBadge = getQuizModeBadge(quizDetail.mode);
                  const mergedQuestions = buildMergedQuizItems(
                    quizDetail,
                    quizSessionDetail
                  );

                  return (
                    <>
                      {/* Banner chế độ & trạng thái bài Quiz */}
                      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-800/60 p-3.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusBadge.className}`}
                          >
                            {statusBadge.icon}
                            {statusBadge.label}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${modeBadge.className}`}
                          >
                            {modeBadge.isPracticeOnly
                              ? "Ôn tập (không tính điểm & cập nhật lịch)"
                              : "Kiểm tra (tính điểm & cập nhật lịch)"}
                          </span>
                        </div>
                        {quizDetail.status === "Expired" && (
                          <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                            Phiên hết hạn: Các câu đã làm được ghi nhận và cập nhật lịch SM-2
                          </span>
                        )}
                      </div>

                      {/* Tổng quan Quiz */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                        <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-2.5 sm:p-3">
                          <p className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            Điểm số
                          </p>
                          <p className="text-lg sm:text-xl font-black text-[#5B8267] dark:text-[#b5dec0]">
                            {Math.round(quizDetail.score)}%
                          </p>
                        </div>
                        <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-2.5 sm:p-3">
                          <p className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            Số câu đúng
                          </p>
                          <p className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100">
                            {quizDetail.correctItems}/{quizDetail.totalItems}
                          </p>
                        </div>
                        <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-2.5 sm:p-3">
                          <p className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            Đã trả lời
                          </p>
                          <p className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100">
                            {quizDetail.answeredItems}/{quizDetail.totalItems}
                          </p>
                        </div>
                        <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-2.5 sm:p-3">
                          <p className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            Chấm điểm AI
                          </p>
                          <p className="text-xs font-black mt-1">
                            {quizDetail.status === "Expired" || quizDetail.status === "Canceled" ? (
                              <span className="text-slate-500 dark:text-slate-400 font-bold">
                                Không khả dụng
                              </span>
                            ) : quizDetail.isEvaluated ? (
                              <span className="text-[#5B8267] dark:text-[#b5dec0]">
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

                      {/* Danh sách từng câu */}
                      <div className="space-y-3">
                        <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Chi tiết từng câu ({mergedQuestions.length})
                        </h3>
                        {mergedQuestions.map((ans, idx) => {
                          const spentLabel = formatTimeSpentSeconds(
                            ans.timeSpentMs
                          );
                          const hasChoices =
                            Array.isArray(ans.choices) && ans.choices.length > 0;
                          const mediaNode = renderQuestionMedia(
                            ans.mediaType,
                            ans.mediaUrl,
                            handleMediaPlay,
                            ans.mediaMetadata,
                            ans.savedItemId,
                            ans.mediaMetadata?.targetWord,
                            userSavedItems,
                            ans.question
                          );

                          const cardBorderClass = ans.isUnanswered
                            ? "border-slate-200/90 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/40"
                            : ans.isCorrect
                            ? "border-[#c7dccd] bg-[#f3f7f4]/50 dark:border-[#7da78c]/50 dark:bg-[#5B8267]/15"
                            : "border-rose-200/90 bg-rose-50/40 dark:border-rose-900/50 dark:bg-rose-950/15";

                          return (
                            <div
                              key={ans.key || idx}
                              className={`rounded-2xl border p-4 space-y-3 ${cardBorderClass}`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="space-y-1.5 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-[11px] font-black text-slate-500 dark:text-slate-400">
                                      Câu {ans.sequence || idx + 1}
                                    </span>
                                    {spentLabel && (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-white/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/70 dark:border-slate-700">
                                        <Clock className="w-3 h-3" />
                                        {spentLabel}
                                      </span>
                                    )}
                                    {!ans.isUnanswered &&
                                      typeof ans.quality === "number" && (() => {
                                        const qb = getQualityBadge(ans.quality);
                                        return (
                                          <span
                                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${qb.className}`}
                                          >
                                            {qb.label}
                                          </span>
                                        );
                                      })()}
                                    {(() => {
                                      const detailHref = resolveWordDetailHref(ans, userSavedItems);
                                      if (!detailHref) return null;
                                      return (
                                        <Link
                                          href={detailHref}
                                          onClick={pauseAllModalMedia}
                                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10.5px] font-bold bg-[#5B8267]/10 dark:bg-[#5B8267]/25 hover:bg-[#5B8267] text-[#5B8267] hover:text-white dark:text-[#b5dec0] dark:hover:text-white border border-[#5B8267]/30 dark:border-[#7da78c]/50 transition-all cursor-pointer shadow-2xs"
                                          title="Xem biểu đồ và lịch sử ghi nhớ của từ vựng này"
                                        >
                                          <Activity className="w-3 h-3" />
                                          <span>Lịch sử từ</span>
                                        </Link>
                                      );
                                    })()}
                                  </div>
                                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                    {ans.question || "(Không có nội dung câu hỏi)"}
                                  </p>
                                </div>

                                {ans.isUnanswered ? (
                                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300 shrink-0">
                                    Chưa trả lời
                                  </span>
                                ) : ans.isCorrect ? (
                                  <CheckCircle2 className="w-5 h-5 text-[#5B8267] dark:text-[#a3c4ad] shrink-0" />
                                ) : (
                                  <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                                )}
                              </div>

                              {mediaNode && <div className="pt-0.5">{mediaNode}</div>}

                              {hasChoices ? (
                                <div className="space-y-1.5">
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                                    {(ans.choices ?? []).map((choice) => {
                                      const isCorrectOption =
                                        Boolean(ans.correctAnswer) &&
                                        (choice.id === ans.correctAnswer ||
                                          choice.text === ans.correctAnswer);
                                      const isUserChoice =
                                        Boolean(ans.selectedAnswer) &&
                                        (choice.id === ans.selectedAnswer ||
                                          choice.text === ans.selectedAnswer);

                                      let choiceStyle =
                                        "bg-white/80 dark:bg-slate-900/70 border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300";
                                      if (isCorrectOption) {
                                        choiceStyle =
                                          "bg-[#f3f7f4] dark:bg-[#5B8267]/25 border-[#5B8267] dark:border-[#7da78c] text-[#27372e] dark:text-[#e2ede5] font-bold";
                                      } else if (isUserChoice && !ans.isCorrect) {
                                        choiceStyle =
                                          "bg-rose-50 dark:bg-rose-950/40 border-rose-400 dark:border-rose-700 text-rose-800 dark:text-rose-200 font-bold";
                                      }

                                      return (
                                        <div
                                          key={choice.id}
                                          className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 ${choiceStyle}`}
                                        >
                                          <span className="truncate">
                                            {choice.text}
                                          </span>
                                          <div className="flex items-center gap-1.5 shrink-0">
                                            {isUserChoice && (
                                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-900/10 dark:bg-white/10">
                                                Bạn chọn
                                              </span>
                                            )}
                                            {isCorrectOption && (
                                              <CheckCircle2 className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#a3c4ad]" />
                                            )}
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                  {ans.isUnanswered && (
                                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                      {quizDetail.status === "Expired"
                                        ? "Chưa trả lời câu hỏi này trước khi hết hạn."
                                        : "Chưa trả lời câu hỏi này trước khi nộp bài."}
                                    </p>
                                  )}
                                </div>
                              ) : (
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
                                  {ans.correctAnswer && (
                                    <div className="rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800 px-3 py-2">
                                      <span className="text-slate-500 block text-[11px]">
                                        Đáp án chuẩn:
                                      </span>
                                      <span className="font-bold text-[#395342] dark:text-[#b5dec0]">
                                        {resolveChoiceLabel(
                                          ans.correctAnswer,
                                          ans.choices
                                        )}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              )}

                              {ans.mediaMetadata?.reading && (
                                <p className="text-xs text-slate-600 dark:text-slate-300">
                                  <span className="font-bold">Cách đọc:</span>{" "}
                                  {ans.mediaMetadata.reading}
                                </p>
                              )}
                              {ans.feedback && (
                                <div className="text-xs text-slate-800 dark:text-slate-200 bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/20 dark:border-[#7da78c]/45 rounded-xl px-3.5 py-2.5 space-y-1">
                                  <span className="font-bold text-[#5B8267] dark:text-[#b5dec0] block">
                                    Nhận xét của hệ thống:
                                  </span>
                                  <p className="leading-relaxed">{ans.feedback}</p>
                                </div>
                              )}
                              {ans.explanation && (
                                <div className="text-xs text-slate-700 dark:text-slate-300 bg-slate-100/70 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 rounded-xl px-3.5 py-2.5 space-y-1">
                                  <span className="font-bold text-slate-900 dark:text-slate-100 block">
                                    Giải thích:
                                  </span>
                                  <p className="leading-relaxed">{ans.explanation}</p>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </>
                  );
                })()
              ) : detailKind === "quiz" && (quizSessionDetail || quizSummaryFallback) ? (
                (() => {
                  const status =
                    quizSessionDetail?.status ||
                    quizSummaryFallback?.status ||
                    "Canceled";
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
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                              getQuizModeBadge(mode).className
                            }`}
                          >
                            {getQuizModeBadge(mode).shortLabel}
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
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] font-black text-slate-500">
                                  Câu {q.sequence || idx + 1}
                                </span>
                                {(() => {
                                  const detailHref = resolveWordDetailHref(q, userSavedItems);
                                  if (!detailHref) return null;
                                  return (
                                    <Link
                                      href={detailHref}
                                      onClick={pauseAllModalMedia}
                                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10.5px] font-bold bg-[#5B8267]/10 dark:bg-[#5B8267]/25 hover:bg-[#5B8267] text-[#5B8267] hover:text-white dark:text-[#b5dec0] dark:hover:text-white border border-[#5B8267]/30 dark:border-[#7da78c]/50 transition-all cursor-pointer shadow-2xs"
                                      title="Xem biểu đồ và lịch sử ghi nhớ của từ vựng này"
                                    >
                                      <Activity className="w-3 h-3" />
                                      <span>Lịch sử từ</span>
                                    </Link>
                                  );
                                })()}
                              </div>
                              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                {q.question || "(Không có nội dung câu hỏi)"}
                              </p>
                              {q.mediaUrl && (
                                <div className="pt-1">
                                  {renderQuestionMedia(
                                    q.mediaType,
                                    q.mediaUrl,
                                    handleMediaPlay,
                                    q.mediaMetadata,
                                    q.savedItemId,
                                    q.mediaMetadata?.targetWord,
                                    userSavedItems,
                                    q.question
                                  )}
                                </div>
                              )}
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
                    "Completed";
                  const badge = getStatusBadge(status);
                  const isCompleted = status === "Completed";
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
                  const completedAt =
                    flashcardSessionDetail?.completedAt ||
                    flashcardSummaryFallback?.completedAt;

                  const easyCount = cards.filter((c) => c.rating === "Easy").length;
                  const hardCount = cards.filter((c) => c.rating === "Hard").length;
                  const forgotCount = cards.filter((c) => c.rating === "Forgot").length;
                  const unratedCount = cards.filter((c) => !c.rating).length;
                  const totalRated = Math.max(1, easyCount + hardCount + forgotCount);
                  const easyPct = Math.round((easyCount / totalRated) * 100);
                  const hardPct = Math.round((hardCount / totalRated) * 100);
                  const forgotPct = Math.max(0, 100 - easyPct - hardPct);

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
                          {isCompleted
                            ? unratedCount > 0
                              ? "Các thẻ đã đánh giá được cập nhật lịch SM-2. Thẻ chưa đánh giá được giữ nguyên lịch."
                              : "Tất cả các thẻ trong phiên đã được đánh giá và cập nhật lịch SM-2."
                            : status === "Canceled"
                            ? "Lịch SM-2 của thẻ từ vựng chưa chấm dứt điểm được bảo toàn"
                            : "Phiên hết hạn: Các thẻ đã đánh giá được cập nhật lịch SM-2, thẻ chưa làm được bảo toàn"}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3">
                        <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-2.5 sm:p-3">
                          <p className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            Trạng thái phiên
                          </p>
                          <p className="text-sm font-black text-slate-900 dark:text-slate-100 mt-1">
                            {badge.label}
                          </p>
                        </div>
                        <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-2.5 sm:p-3">
                          <p className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            Đã đánh giá trong phiên
                          </p>
                          <p className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100">
                            {completedItems}/{totalItems}
                          </p>
                        </div>
                        <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-2.5 sm:p-3">
                          <p className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            {isCompleted ? "Thời gian hoàn thành" : "Thời hạn phiên"}
                          </p>
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-200 mt-1.5">
                            {formatDateTime(isCompleted ? (completedAt || expiresAt) : expiresAt)}
                          </p>
                        </div>
                      </div>

                      {/* Phân bố đánh giá nếu có thẻ đã đánh giá */}
                      {completedItems > 0 && (
                        <>
                          <div className="grid grid-cols-3 gap-2 sm:gap-3">
                            <div className="rounded-2xl bg-[#f3f7f4]/80 dark:bg-[#5B8267]/20 border border-[#c7dccd] dark:border-[#7da78c]/50 p-2 sm:p-3">
                              <p className="text-[10px] sm:text-[11px] font-bold text-[#395342] dark:text-[#b5dec0] truncate">
                                Nhớ dễ (Easy)
                              </p>
                              <p className="text-lg sm:text-xl font-black text-[#395342] dark:text-[#b5dec0]">
                                {easyCount}
                              </p>
                            </div>
                            <div className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 p-2 sm:p-3">
                              <p className="text-[10px] sm:text-[11px] font-bold text-amber-700 dark:text-amber-300 truncate">
                                Hơi khó (Hard)
                              </p>
                              <p className="text-lg sm:text-xl font-black text-amber-700 dark:text-amber-300">
                                {hardCount}
                              </p>
                            </div>
                            <div className="rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/60 p-2 sm:p-3">
                              <p className="text-[10px] sm:text-[11px] font-bold text-rose-700 dark:text-rose-300 truncate">
                                Quên (Forgot)
                              </p>
                              <p className="text-lg sm:text-xl font-black text-rose-700 dark:text-rose-300">
                                {forgotCount}
                              </p>
                            </div>
                          </div>

                          <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700 p-3 space-y-2">
                            <div className="w-full h-2.5 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-700 flex">
                              {easyCount > 0 && (
                                <div
                                  className="h-full bg-[#5B8267] transition-all"
                                  style={{
                                    width: `${(easyCount / totalRated) * 100}%`,
                                  }}
                                  title={`Nhớ dễ: ${easyCount}`}
                                />
                              )}
                              {hardCount > 0 && (
                                <div
                                  className="h-full bg-amber-500 transition-all"
                                  style={{
                                    width: `${(hardCount / totalRated) * 100}%`,
                                  }}
                                  title={`Hơi khó: ${hardCount}`}
                                />
                              )}
                              {forgotCount > 0 && (
                                <div
                                  className="h-full bg-rose-500 transition-all"
                                  style={{
                                    width: `${(forgotCount / totalRated) * 100}%`,
                                  }}
                                  title={`Quên: ${forgotCount}`}
                                />
                              )}
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                              <span className="text-[#395342] dark:text-[#b5dec0]">
                                Dễ: {easyPct}%
                              </span>
                              <span className="text-amber-700 dark:text-amber-300">
                                Khó: {hardPct}%
                              </span>
                              <span className="text-rose-700 dark:text-rose-300">
                                Quên: {forgotPct}%
                              </span>
                            </div>
                          </div>
                        </>
                      )}

                      {cards.length > 0 ? (
                        <div className="space-y-2.5">
                          <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Danh sách thẻ trong phiên ({cards.length})
                          </h3>
                          {cards.map((card, idx) => {
                            const ratingBadge = getRatingBadge(card.rating);
                            const targetSavedItemId =
                              card.savedItemId || card.id || "";
                            const cardBody = (
                              <>
                                <div className="space-y-0.5">
                                  <div className="flex items-baseline gap-2">
                                    <span className="text-base font-black text-slate-900 dark:text-slate-100 group-hover:text-[#5B8267] dark:group-hover:text-[#a3c4ad] transition-colors">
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
                                <div className="flex flex-wrap items-center gap-2 self-start sm:self-center shrink-0">
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${ratingBadge.className}`}
                                  >
                                    {card.rating ? ratingBadge.label : "Chưa đánh giá"}
                                  </span>
                                </div>
                              </>
                            );

                            return targetSavedItemId ? (
                              <Link
                                key={targetSavedItemId || idx}
                                href={`/srs/detail/${encodeURIComponent(targetSavedItemId)}`}
                                className="w-full text-left rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 hover:border-[#5B8267]/60 hover:bg-[#5B8267]/4 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition-colors group"
                              >
                                {cardBody}
                              </Link>
                            ) : (
                              <div
                                key={idx}
                                className="w-full rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                              >
                                {cardBody}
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

            {/* Modal Footer (Chỉ xem chi tiết - Luồng Retry chỉ thực hiện ở Trang Kết Quả QuizSummary) */}
            <div className="px-5 py-3.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50/70 dark:bg-slate-900">
              <button
                type="button"
                onClick={closeDetailModal}
                className="px-5 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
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

export default function SrsHistoryPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6] dark:bg-slate-950">
          <div className="w-8 h-8 rounded-full border-2 border-[#5B8267] border-t-transparent animate-spin" />
        </div>
      }
    >
      <SrsHistoryPageContent />
    </Suspense>
  );
}
