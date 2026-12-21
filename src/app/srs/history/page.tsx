"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { SrsSubNav } from "@/components/srs/srs-sub-nav";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Gauge,
  Headphones,
  Home,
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
import { savePendingQuizResume } from "@/lib/srs-launch";
import {
  appendMediaStartFragment,
  getMediaBaseUrl,
  isS3PresignedUrlExpired,
} from "@/lib/s3-media-url";
import {
  getVideoMediaInfo,
  resolveVideoIdFromLesson,
} from "@/services/video-thumbnail-service";
import { SrsHistoryFlashcardChart } from "@/components/srs/history/srs-history-flashcard-chart";
import { SrsHistoryQuizChart } from "@/components/srs/history/srs-history-quiz-chart";
import {
  FlashcardHistoryRowList,
  QuizHistoryRowList,
  SrsHistorySessionSkeleton,
  formatSessionTimelineText,
} from "@/components/srs/history/srs-history-session-list";
import {
  MergedQuizReviewItem,
  QuizResultDetailBody,
} from "@/components/srs/history/quiz-result-detail-modal";
import { FlashcardResultDetailBody } from "@/components/srs/history/flashcard-result-detail-modal";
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
    completedAt: session.status === "Completed" ? (session.completedAt ?? null) : null,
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
        questionTypeName: ans.questionTypeName ?? null,
        answerMode: ans.answerMode ?? null,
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
        questionTypeName: matched?.questionTypeName ?? q.questionTypeName ?? null,
        answerMode: matched?.answerMode ?? q.answerMode ?? null,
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
        questionTypeName: ans.questionTypeName ?? null,
        answerMode: ans.answerMode ?? null,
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
 * Tự động làm mới Presigned URL từ Backend khi URL lưu trong DB từ quá khứ bị hết hạn
 */
async function resolveFreshMediaUrl(
  mediaUrl: string,
  savedItemId?: string | null,
  targetWord?: string | null,
  savedItems?: SrsItemDto[],
  videoId?: string | null
): Promise<string | null> {
  if (!mediaUrl && !videoId) return null;

  // 0. Ưu tiên cao nhất: gọi trực tiếp theo videoId từ mediaMetadata (chỉ 1 API call)
  if (videoId) {
    try {
      const mediaInfo = await getVideoMediaInfo(videoId);
      if (mediaInfo.videoUrl && !isS3PresignedUrlExpired(mediaInfo.videoUrl)) {
        return mediaInfo.videoUrl;
      }
    } catch {}
  }

  // 1. Thử phân giải videoId trực tiếp từ URL hoặc tiêu đề bài học (vd: 第6課 -> 52000000-0000-0000-0000-000000000006)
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
  const activeSrcRef = useRef<string>(activeSrc);
  activeSrcRef.current = activeSrc;
  const savedItemsRef = useRef<SrsItemDto[] | undefined>(savedItems);
  savedItemsRef.current = savedItems;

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
        savedItemsRef.current
      );
      if (freshUrl) setActiveSrc(freshUrl);
    } catch {
    } finally {
      setIsRefreshing(false);
    }
  }, [src, savedItemId, targetWord]);

  useEffect(() => {
    const currentSrc = activeSrcRef.current;
    if (
      currentSrc &&
      !isS3PresignedUrlExpired(currentSrc) &&
      getMediaBaseUrl(currentSrc) === getMediaBaseUrl(src)
    ) {
      return;
    }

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
  videoId,
}: {
  src: string;
  startTime?: number | null;
  endTime?: number | null;
  onPlay?: (element: HTMLMediaElement) => void;
  savedItemId?: string | null;
  targetWord?: string | null;
  savedItems?: SrsItemDto[];
  videoId?: string | null;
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
  const [isFrameReady, setIsFrameReady] = useState<boolean>(false);
  const [isPortraitVideo, setIsPortraitVideo] = useState<boolean>(false);
  const [shouldLoadMedia, setShouldLoadMedia] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const resetTimerRef = useRef<NodeJS.Timeout | null>(null);
  const activeSrcRef = useRef<string>(activeSrc);
  activeSrcRef.current = activeSrc;
  const loadErrorRef = useRef<string | null>(loadError);
  loadErrorRef.current = loadError;
  const savedItemsRef = useRef<SrsItemDto[] | undefined>(savedItems);
  savedItemsRef.current = savedItems;

  const startSec = startTime ?? 0;
  const rawEndSec = endTime ?? (startTime != null ? startTime + 5 : null);
  const AUDIO_TAIL_PADDING = 0.45;
  const effectiveEnd =
    rawEndSec != null ? rawEndSec + AUDIO_TAIL_PADDING : null;

  // Chỉ tải video từ S3 khi thẻ video tiến vào gần vùng hiển thị (tránh nhiều câu video tranh kết nối cùng lúc)
  useEffect(() => {
    if (shouldLoadMedia) return;
    if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
      setShouldLoadMedia(true);
      return;
    }
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoadMedia(true);
          observer.disconnect();
        }
      },
      { rootMargin: "250px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldLoadMedia]);

  // Tự động phát hiện và làm mới Presigned URL S3 bị hết hạn
  const refreshUrl = useCallback(async () => {
    setIsRefreshing(true);
    setLoadError(null);
    setIsFrameReady(false);
    try {
      const freshUrl = await resolveFreshMediaUrl(
        src,
        savedItemId,
        targetWord,
        savedItemsRef.current,
        videoId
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
  }, [src, savedItemId, targetWord, videoId]);

  useEffect(() => {
    // Giữ nguyên activeSrc khi poll AI evaluation trả lại cùng 1 file S3 chỉ khác chữ ký presigned (X-Amz-Date/Signature)
    // để tránh remount <video> và abort luồng tải byte-range mỗi 5 giây.
    const currentSrc = activeSrcRef.current;
    if (
      currentSrc &&
      !loadErrorRef.current &&
      !isS3PresignedUrlExpired(currentSrc) &&
      getMediaBaseUrl(currentSrc) === getMediaBaseUrl(src)
    ) {
      return;
    }

    setIsFrameReady(false);
    setIsPortraitVideo(false);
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
    if (!shouldLoadMedia) {
      setShouldLoadMedia(true);
    }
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

  const videoSrcWithFragment =
    shouldLoadMedia && activeSrc
      ? appendMediaStartFragment(activeSrc, startSec)
      : undefined;

  return (
    <div
      ref={containerRef}
      className="relative w-full max-w-xl mx-auto rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-800 aspect-video shadow-md flex items-center justify-center select-none group/vid"
    >
      {activeSrc ? (
        <video
          key={activeSrc}
          ref={videoRef}
          preload={shouldLoadMedia ? "auto" : "none"}
          playsInline
          src={videoSrcWithFragment}
          className={cn(
            "w-full h-full bg-slate-950 transition-opacity duration-200",
            isPortraitVideo ? "object-contain" : "object-cover",
            isFrameReady ? "opacity-100" : "opacity-0"
          )}
          onLoadedMetadata={() => {
            if (videoRef.current) {
              const { videoWidth, videoHeight } = videoRef.current;
              setIsPortraitVideo(
                videoWidth > 0 && videoHeight > 0 && videoHeight > videoWidth
              );
              if (
                startSec > 0 &&
                Math.abs(videoRef.current.currentTime - startSec) > 0.5
              ) {
                videoRef.current.currentTime = startSec;
              }
            }
            setIsBuffering(false);
            setLoadError(null);
          }}
          onLoadedData={() => {
            setIsFrameReady(true);
            setIsBuffering(false);
            setLoadError(null);
          }}
          onWaiting={() => setIsBuffering(true)}
          onCanPlay={() => {
            setIsFrameReady(true);
            setIsBuffering(false);
            setLoadError(null);
          }}
          onSeeked={() => {
            if (videoRef.current && videoRef.current.readyState >= 2) {
              setIsFrameReady(true);
            }
            setIsBuffering(false);
          }}
          onPlaying={() => {
            setIsFrameReady(true);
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

      {shouldLoadMedia && activeSrc && !isFrameReady && !loadError && !isRefreshing && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/90 text-slate-300">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium backdrop-blur-xs mt-16">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
            <span>Đang tải phân đoạn video...</span>
          </div>
        </div>
      )}

      {/* Overlay click to play/pause: ẩn hoàn toàn nút khi video đang phát, chỉ hiện khi dừng/buffering/lỗi */}
      <div
        onClick={handleTogglePlay}
        className={cn(
          "absolute inset-0 flex items-center justify-center transition-all duration-200 cursor-pointer",
          isPlaying && !isBuffering && !isRefreshing && !loadError
            ? "bg-transparent"
            : "bg-black/25 hover:bg-black/35"
        )}
      >
        <button
          type="button"
          className={cn(
            "w-12 h-12 rounded-full bg-[#5B8267]/90 hover:bg-[#5B8267] text-white flex items-center justify-center shadow-lg transition-all duration-200 cursor-pointer",
            isPlaying && !isBuffering && !isRefreshing && !loadError
              ? "opacity-0 scale-90 pointer-events-none"
              : "opacity-100 hover:scale-105"
          )}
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
        videoId={mediaMetadata?.videoId}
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
  const [retryingQuizId, setRetryingQuizId] = useState<string | null>(null);
  const [retryConflictModal, setRetryConflictModal] = useState<{
    quizId: string;
    activeAttemptId?: string;
  } | null>(null);

  const handleRetryQuiz = useCallback(
    async (quizId?: string | null, forceCancelActive = false) => {
      if (!quizId || retryingQuizId) return;
      setRetryingQuizId(quizId);
      try {
        const newAttempt = await srsApi.retryQuiz(quizId, {
          cancelActiveIfInProgress: forceCancelActive,
        });
        setRetryConflictModal(null);
        savePendingQuizResume(newAttempt.id);
        router.push("/srs/quiz");
      } catch (err: any) {
        const status = err?.response?.status;
        const errCode =
          err?.response?.data?.errorCode || err?.response?.data?.code || "";
        const detailStr = String(err?.response?.data?.detail || "");
        const isInProgressConflict =
          !forceCancelActive &&
          (status === 409 ||
            errCode === "QUIZ_ATTEMPT.ALREADY_IN_PROGRESS" ||
            detailStr.toLowerCase().includes("in progress"));

        if (isInProgressConflict) {
          let activeAttemptId = quizItemsRef.current.find(
            (i) => i.status === "InProgress"
          )?.id;
          if (!activeAttemptId) {
            const activeList = await srsApi
              .getAttempts({ status: "InProgress", pageNumber: 1, pageSize: 1 })
              .catch(() => null);
            activeAttemptId = activeList?.items?.[0]?.id;
          }
          setRetryConflictModal({ quizId, activeAttemptId });
          return;
        }

        toast.error(
          getApiErrorMessage(err, "Không thể tạo phiên ôn tập Quiz mới.")
        );
      } finally {
        setRetryingQuizId(null);
      }
    },
    [retryingQuizId, router]
  );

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
      <div className="px-4 sm:px-5 py-3 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/40 dark:bg-slate-900/40 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mt-auto">
        <span className="tabular-nums">
          <strong className="text-slate-800 dark:text-slate-200">
            {displayTotalCount > 0
              ? (activePagination.pageNumber - 1) * pageSize + 1
              : 0}
            –
            {Math.min(
              activePagination.pageNumber * pageSize,
              displayTotalCount
            )}
          </strong>{" "}
          / {displayTotalCount} {activeTab === "quiz" ? "lượt" : "phiên"}
        </span>

        {activePagination.totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!activePagination.hasPreviousPage}
              onClick={() =>
                syncUrlParams({ page: Math.max(1, pageNumber - 1) })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Trước</span>
            </button>

            <span className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums">
              {activePagination.pageNumber} / {activePagination.totalPages}
            </span>

            <button
              type="button"
              disabled={!activePagination.hasNextPage}
              onClick={() => syncUrlParams({ page: pageNumber + 1 })}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold transition-colors cursor-pointer"
            >
              <span>Sau</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    );
  };

  // Số liệu tóm tắt ngắn gọn cho khối tổng quan (từ historySummary)
  const quizSummaryData = historySummary?.quiz ?? null;
  const quizTotalAnsweredSummary = quizSummaryData
    ? quizSummaryData.correct +
      quizSummaryData.incorrect +
      quizSummaryData.unanswered
    : 0;
  const quizAccuracySummaryPct =
    quizTotalAnsweredSummary > 0 && quizSummaryData
      ? Math.round((quizSummaryData.correct / quizTotalAnsweredSummary) * 100)
      : null;

  const flashcardSummaryData = historySummary?.flashcard ?? null;
  const flashcardTotalRatedSummary = flashcardSummaryData
    ? flashcardSummaryData.easy +
      flashcardSummaryData.hard +
      flashcardSummaryData.forgot
    : 0;
  const flashcardEasySummaryPct =
    flashcardTotalRatedSummary > 0 && flashcardSummaryData
      ? Math.round((flashcardSummaryData.easy / flashcardTotalRatedSummary) * 100)
      : null;

  return (
    <div className="space-y-4 sm:space-y-5 pb-8 pt-1 w-full flex-1 flex flex-col">
      {/* ── TẦNG 1: BREADCRUMB ROOT 2 CẤP (Kho video › Lịch sử làm bài) & LÀM MỚI ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"
        >
          <Link
            href="/video_library"
            className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#88be96] transition-colors font-medium"
          >
            <Home className="w-3.5 h-3.5 shrink-0" />
            <span>Kho video</span>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="font-semibold text-[#5B8267] dark:text-[#88be96]">
            Lịch sử làm bài
          </span>
        </nav>

        <button
          type="button"
          onClick={() => {
            void fetchHistory();
            void fetchHistorySummary();
          }}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer shrink-0 shadow-2xs"
        >
          <RotateCcw
            className={`w-3.5 h-3.5 text-[#5B8267] dark:text-[#a3c4ad] ${
              isLoading ? "animate-spin" : ""
            }`}
          />
          <span>Làm mới</span>
        </button>
      </div>

      <SrsSubNav className="shrink-0" />

      {/* ── TẦNG 2: TỔNG QUAN GỌN (TRÁI) + BIỂU ĐỒ PHÂN BỔ KẾT QUẢ (PHẢI - GIỮ NGUYÊN) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch shrink-0">
        {/* Cột trái: Chuyển tab Quiz/Flashcard + 3 chỉ số nhanh ít chữ */}
        <div className="lg:col-span-7 xl:col-span-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Segmented Tab Switcher */}
            <div className="inline-flex p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70">
              <button
                type="button"
                onClick={() => handleTabChange("quiz")}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer",
                  activeTab === "quiz"
                    ? "bg-[#5B8267] text-white shadow-2xs"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                )}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Quiz</span>
              </button>
              <button
                type="button"
                onClick={() => handleTabChange("flashcard")}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer",
                  activeTab === "flashcard"
                    ? "bg-[#5B8267] text-white shadow-2xs"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                )}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Flashcard</span>
              </button>
            </div>

            {/* Compact Session Counter */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              <span>{statusFilter === "ALL" ? "Tổng" : "Đang lọc"}</span>
              <strong className="text-[#5B8267] dark:text-[#b5dec0] font-black">
                {isLoading ? "—" : displayTotalCount}
              </strong>
              <span>{activeTab === "quiz" ? "lượt" : "phiên"}</span>
            </div>
          </div>

          {/* 3 Mini KPI Tiles: Quét nhanh bằng số, không câu mô tả dài */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            {activeTab === "quiz" ? (
              <>
                <div className="rounded-2xl bg-slate-50/90 dark:bg-slate-800/45 border border-slate-200/70 dark:border-slate-800 px-3.5 py-3">
                  <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                    Tỷ lệ đúng
                  </span>
                  <span className="mt-1 block text-lg sm:text-xl font-black font-mono tabular-nums text-[#5B8267] dark:text-[#b5dec0]">
                    {isSummaryLoading
                      ? "—"
                      : quizAccuracySummaryPct !== null
                      ? `${quizAccuracySummaryPct}%`
                      : "—"}
                  </span>
                </div>

                <div className="rounded-2xl bg-slate-50/90 dark:bg-slate-800/45 border border-slate-200/70 dark:border-slate-800 px-3.5 py-3">
                  <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                    Câu đúng
                  </span>
                  <span className="mt-1 block text-lg sm:text-xl font-black font-mono tabular-nums text-slate-900 dark:text-white">
                    {isSummaryLoading ? "—" : quizSummaryData?.correct ?? 0}
                  </span>
                </div>

                <div className="rounded-2xl bg-slate-50/90 dark:bg-slate-800/45 border border-slate-200/70 dark:border-slate-800 px-3.5 py-3">
                  <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                    Sai / Bỏ qua
                  </span>
                  <span className="mt-1 block text-lg sm:text-xl font-black font-mono tabular-nums text-rose-600 dark:text-rose-400">
                    {isSummaryLoading
                      ? "—"
                      : (quizSummaryData?.incorrect ?? 0) +
                        (quizSummaryData?.unanswered ?? 0)}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="rounded-2xl bg-slate-50/90 dark:bg-slate-800/45 border border-slate-200/70 dark:border-slate-800 px-3.5 py-3">
                  <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                    Tỷ lệ nhớ dễ
                  </span>
                  <span className="mt-1 block text-lg sm:text-xl font-black font-mono tabular-nums text-[#5B8267] dark:text-[#b5dec0]">
                    {isSummaryLoading
                      ? "—"
                      : flashcardEasySummaryPct !== null
                      ? `${flashcardEasySummaryPct}%`
                      : "—"}
                  </span>
                </div>

                <div className="rounded-2xl bg-slate-50/90 dark:bg-slate-800/45 border border-slate-200/70 dark:border-slate-800 px-3.5 py-3">
                  <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                    Nhớ dễ (Easy)
                  </span>
                  <span className="mt-1 block text-lg sm:text-xl font-black font-mono tabular-nums text-slate-900 dark:text-white">
                    {isSummaryLoading ? "—" : flashcardSummaryData?.easy ?? 0}
                  </span>
                </div>

                <div className="rounded-2xl bg-slate-50/90 dark:bg-slate-800/45 border border-slate-200/70 dark:border-slate-800 px-3.5 py-3">
                  <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                    Khó & Quên
                  </span>
                  <span className="mt-1 block text-lg sm:text-xl font-black font-mono tabular-nums text-amber-600 dark:text-amber-400">
                    {isSummaryLoading
                      ? "—"
                      : (flashcardSummaryData?.hard ?? 0) +
                        (flashcardSummaryData?.forgot ?? 0)}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Cột phải: Biểu đồ Phân bổ kết quả (GIỮ NGUYÊN) */}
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

      {/* ── TẦNG 3: DANH SÁCH HÀNG NGANG GỌN GÀNG (STRUCTURED ROW LIST) ── */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden flex-1 flex flex-col">
        {/* Thanh công cụ lọc nằm ngay trên đầu danh sách */}
        <div className="px-4 sm:px-5 py-3 border-b border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2.5">
          {/* Quick Status Filter Pills */}
          <div
            role="tablist"
            aria-label="Lọc theo trạng thái"
            className="flex flex-wrap items-center gap-1.5"
          >
            {STATUS_FILTERS.map((f) => {
              const isSelected = statusFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  disabled={isLoading}
                  onClick={() => handleStatusChange(f.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border transition-colors cursor-pointer disabled:opacity-50",
                    isSelected
                      ? "bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#35533F] dark:text-[#b5dec0] border-[#5B8267]/35 dark:border-[#7da78c]/55"
                      : "bg-transparent text-slate-600 dark:text-slate-400 border-transparent hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100"
                  )}
                >
                  {f.id === "InProgress" && (
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
                  )}
                  {f.id === "Completed" && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#5B8267] dark:bg-[#a3c4ad] shrink-0" />
                  )}
                  {f.id === "Expired" && (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                  )}
                  {f.id === "Canceled" && (
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                  )}
                  <span>{f.label}</span>
                </button>
              );
            })}
          </div>

          {/* Chọn số dòng mỗi trang */}
          <div className="inline-flex items-center gap-1.5 ml-auto">
            <label
              htmlFor="srs-history-page-size"
              className="text-[11.5px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap"
            >
              Hiển thị
            </label>
            <div>
              <select
                id="srs-history-page-size"
                aria-label="Số phiên hiển thị mỗi trang"
                value={pageSize}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                disabled={isLoading}
                className="cursor-pointer px-2.5 py-1.5 rounded-xl text-xs font-bold leading-normal border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267] disabled:opacity-50 transition-colors"
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Nội dung danh sách */}
        <div className="flex-1 flex flex-col">
          {isLoading ? (
            <SrsHistorySessionSkeleton rows={pageSize} />
          ) : errorMessage ? (
            <div className="p-4 sm:p-6">
              <HistoryErrorBox error={errorMessage} onRetry={fetchHistory} />
            </div>
          ) : activeTab === "quiz" ? (
            quizItems.length === 0 ? (
              <EmptyHistoryState
                tab="quiz"
                statusFilter={statusFilter}
                onResetFilter={
                  statusFilter !== "ALL"
                    ? () => handleStatusChange("ALL")
                    : undefined
                }
              />
            ) : (
              <QuizHistoryRowList
                items={quizItems}
                onResume={(attemptId) => {
                  savePendingQuizResume(attemptId);
                  router.push("/srs/quiz");
                }}
                onOpenDetail={(item) => {
                  if (item.status === "Completed" || item.status === "Expired") {
                    openQuizResultModal(item.id);
                  } else if (item.status === "Canceled") {
                    openQuizSessionDetailModal(item);
                  }
                }}
              />
            )
          ) : flashcardItems.length === 0 ? (
            <EmptyHistoryState
              tab="flashcard"
              statusFilter={statusFilter}
              onResetFilter={
                statusFilter !== "ALL"
                  ? () => handleStatusChange("ALL")
                  : undefined
              }
            />
          ) : (
            <FlashcardHistoryRowList
              items={flashcardItems}
              onResume={(sessionId) =>
                router.push(`/srs/flashcards?sessionId=${sessionId}`)
              }
              onOpenDetail={(item) => {
                if (item.status === "Completed") {
                  openFlashcardResultModal(item.id);
                } else if (
                  item.status === "Expired" ||
                  item.status === "Canceled"
                ) {
                  openFlashcardSessionDetailModal(item);
                }
              }}
            />
          )}
        </div>

        {!isLoading && !errorMessage && renderPagination()}
      </div>

      {/* Modal chi tiết kết quả Quiz / Flashcard (Kiểu A: Studio Report Modal max-w-4xl) */}
      {detailKind && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 animate-in fade-in duration-150"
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
            className="w-full max-w-4xl max-h-[92vh] sm:max-h-[89vh] rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-white dark:bg-slate-900">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#a3c4ad] flex items-center justify-center shrink-0">
                  {detailKind === "quiz" ? (
                    <Trophy className="w-4.5 h-4.5" />
                  ) : (
                    <Layers className="w-4.5 h-4.5" />
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-100 truncate">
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
                            : "Chi tiết phiên ôn tập Flashcard"
                        : "Chi tiết phiên ôn tập Flashcard"}
                  </h2>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate">
                    {detailKind === "quiz" && (quizDetail || quizSessionDetail || quizSummaryFallback)
                      ? formatSessionTimelineText({
                          status:
                            quizDetail?.status ||
                            quizSessionDetail?.status ||
                            quizSummaryFallback?.status,
                          createdAt:
                            quizDetail?.createdAt ||
                            quizSessionDetail?.createdAt ||
                            quizSummaryFallback?.createdAt,
                          completedAt:
                            quizDetail?.completedAt ||
                            quizSessionDetail?.completedAt ||
                            quizSummaryFallback?.completedAt,
                          expiresAt:
                            quizSessionDetail?.expiresAt ||
                            quizSummaryFallback?.expiresAt,
                        })
                      : detailKind === "flashcard" && (flashcardSessionDetail || flashcardSummaryFallback)
                        ? formatSessionTimelineText({
                            status:
                              flashcardSessionDetail?.status ||
                              flashcardSummaryFallback?.status,
                            createdAt:
                              flashcardSessionDetail?.startedAt ||
                              flashcardSessionDetail?.createdAt ||
                              flashcardSummaryFallback?.createdAt,
                            completedAt:
                              flashcardSessionDetail?.completedAt ||
                              flashcardSummaryFallback?.completedAt,
                            expiresAt:
                              flashcardSessionDetail?.expiresAt ||
                              flashcardSummaryFallback?.expiresAt,
                          })
                        : "Đang tải chi tiết..."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDetailModal}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 scrollbar-thin">
              {detailLoading ? (
                <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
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
              ) : detailKind === "quiz" &&
                (quizDetail || quizSessionDetail || quizSummaryFallback) ? (
                <QuizResultDetailBody
                  quizDetail={quizDetail}
                  quizSessionDetail={quizSessionDetail}
                  quizSummaryFallback={quizSummaryFallback}
                  mergedQuestions={
                    quizDetail
                      ? buildMergedQuizItems(quizDetail, quizSessionDetail)
                      : []
                  }
                  quizEvalTimedOut={quizEvalTimedOut}
                  isRefreshingQuizEval={isRefreshingQuizEval}
                  onRefreshQuizEval={handleManualRefreshQuizEval}
                  onPauseAllMedia={pauseAllModalMedia}
                  resolveWordHref={(item) =>
                    resolveWordDetailHref(item, userSavedItems)
                  }
                  renderMedia={(item) =>
                    renderQuestionMedia(
                      item.mediaType,
                      item.mediaUrl,
                      handleMediaPlay,
                      item.mediaMetadata,
                      item.savedItemId,
                      item.mediaMetadata?.targetWord,
                      userSavedItems,
                      item.question
                    )
                  }
                  formatFullDateTime={formatDateTime}
                />
              ) : detailKind === "flashcard" &&
                (flashcardSessionDetail || flashcardSummaryFallback) ? (
                <FlashcardResultDetailBody
                  sessionDetail={flashcardSessionDetail}
                  summaryFallback={flashcardSummaryFallback}
                  onNavigateAway={pauseAllModalMedia}
                />
              ) : null}
            </div>

            {/* Modal Footer */}
            <div className="px-4 sm:px-5 py-3 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50/70 dark:bg-slate-900 shrink-0">
              {detailKind === "quiz" &&
                (quizDetail?.quizId ||
                  quizSessionDetail?.quizId ||
                  (quizSummaryFallback as { quizId?: string } | null)?.quizId) && (
                  <button
                    type="button"
                    disabled={!!retryingQuizId}
                    onClick={() => {
                      const qId =
                        quizDetail?.quizId ||
                        quizSessionDetail?.quizId ||
                        (quizSummaryFallback as { quizId?: string } | null)?.quizId;
                      void handleRetryQuiz(qId);
                    }}
                    className="px-5 py-2 rounded-xl text-xs font-bold bg-[#5B8267] hover:bg-[#4b6e56] text-white disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {retryingQuizId ? "Đang tạo phiên..." : "Làm lại"}
                  </button>
                )}
              <button
                type="button"
                onClick={closeDetailModal}
                className="px-5 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal cảnh báo khi đang có phiên Quiz InProgress */}
      {retryConflictModal && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="retry-conflict-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
            <div className="p-5 space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3
                    id="retry-conflict-title"
                    className="text-sm font-bold text-slate-900 dark:text-slate-100"
                  >
                    Bạn đang có phiên Quiz chưa hoàn thành
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    Nếu tạo phiên ôn tập mới, phiên Quiz đang làm dở hiện tại sẽ bị hủy. Bạn muốn tiếp tục phiên cũ hay hủy để làm lại phiên này?
                  </p>
                </div>
              </div>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-900/80 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                disabled={!!retryingQuizId}
                onClick={() => setRetryConflictModal(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors cursor-pointer"
              >
                Đóng
              </button>
              {retryConflictModal.activeAttemptId && (
                <button
                  type="button"
                  disabled={!!retryingQuizId}
                  onClick={() => {
                    const activeId = retryConflictModal.activeAttemptId!;
                    setRetryConflictModal(null);
                    savePendingQuizResume(activeId);
                    router.push("/srs/quiz");
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#5B8267] hover:bg-[#4b6e56] text-white disabled:opacity-50 transition-colors cursor-pointer"
                >
                  Tiếp tục phiên đang làm
                </button>
              )}
              <button
                type="button"
                disabled={!!retryingQuizId}
                onClick={() => {
                  void handleRetryQuiz(retryConflictModal.quizId, true);
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50 transition-colors cursor-pointer"
              >
                {retryingQuizId ? "Đang xử lý..." : "Hủy phiên cũ & Làm lại"}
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
  onResetFilter,
}: {
  tab: HistoryTab;
  statusFilter: StatusFilter;
  onResetFilter?: () => void;
}) {
  return (
    <div className="p-10 sm:p-12 text-center space-y-3.5 my-auto">
      <div className="space-y-1">
        <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-100">
          Chưa có {tab === "quiz" ? "lượt làm Quiz" : "phiên Flashcard"} nào
        </h3>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
          {statusFilter === "ALL"
            ? "Hãy vào trang Ôn tập để bắt đầu phiên học đầu tiên."
            : "Không tìm thấy phiên nào ở trạng thái đang chọn."}
        </p>
      </div>
      <div className="flex items-center justify-center gap-2">
        {onResetFilter ? (
          <button
            type="button"
            onClick={onResetFilter}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
          >
            Xem tất cả trạng thái
          </button>
        ) : (
          <Link
            href="/srs"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4b6e56] text-white text-xs font-bold transition-colors"
          >
            Đi tới trang Ôn tập
          </Link>
        )}
      </div>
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
