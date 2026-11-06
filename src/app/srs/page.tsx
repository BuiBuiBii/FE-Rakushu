"use client";

import React, { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import {
  ArrowLeft,
  ArrowRight,
  BrainCircuit,
  BookOpen,
  Flame,
  Search,
  AlertTriangle,
  Layers,
  BarChart3,
  X,
  CheckCircle2,
  Sparkles,
  Clock,
  Video,
  Check,
  RotateCcw,
  PlayCircle,
  Play,
  HelpCircle,
  ShieldCheck,
  Compass,
  ChevronLeft,
  ChevronRight,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  ArrowDown,
  ArrowUp,
  Minus,
  Archive,
  ArchiveRestore,
  Trash2,
  Ban,
  Loader2,
} from "lucide-react";
import { TABERU_CLIPS } from "@/services/srs-data";
import {
  REAL_BACKEND_WORD_VIDEO_MAP,
  batchGetVideoThumbnails,
} from "@/services/video-thumbnail-service";
import { SavedSrsWord, VideoContextClip } from "@/types/srs";
import { SrsWordListRow } from "@/components/srs/selection/srs-word-list-row";
import { EmbeddedVideoClip } from "@/components/srs/quiz/embedded-video-clip";
import { srsApi } from "@/api/srs.api";
import { SrsCardDto, SrsDashboardMetricsDto, SrsItemDto, parseTimeSpanToSeconds } from "@/types/srs-api";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  calculateSm2WithDailyGuard,
  estimateRetentionScore,
} from "@/lib/sm2-engine";
import { cn } from "@/lib/utils";

type FilterTab =
  | "all"
  | "due"
  | "due_today"
  | "overdue"
  | "recent"
  | "learning"
  | "mastered"
  | "archived";

// Helper: Remove Vietnamese tones and lowercase for accent-insensitive search
function normalizeSearchText(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .trim();
}

// Helper: Check if a word matches query across Kanji, Reading, Romaji, Meaning, Tags, and VideoTitle
function wordMatchesQuery(w: SavedSrsWord, rawQuery: string): boolean {
  if (!rawQuery.trim()) return true;
  const q = normalizeSearchText(rawQuery);
  const qRaw = rawQuery.toLowerCase().trim();

  // 1. Direct Japanese matches (Kanji, Furigana / Kana)
  if (w.word.toLowerCase().includes(qRaw) || w.reading.toLowerCase().includes(qRaw)) {
    return true;
  }

  // 2. Romaji match
  if (
    w.romaji &&
    (w.romaji.toLowerCase().includes(qRaw) || normalizeSearchText(w.romaji).includes(q))
  ) {
    return true;
  }

  // 3. Vietnamese meaning (both with and without accents)
  if (
    w.meaning.toLowerCase().includes(qRaw) ||
    normalizeSearchText(w.meaning).includes(q)
  ) {
    return true;
  }

  // 4. Tags match (chỉ so khớp tag nội dung thật, bỏ qua tag hệ thống "SRS" hoặc "Ôn X lần")
  if (
    w.tags &&
    w.tags.some(
      (tag) =>
        tag !== "SRS" &&
        !tag.startsWith("Ôn ") &&
        (tag.toLowerCase().includes(qRaw) || normalizeSearchText(tag).includes(q))
    )
  ) {
    return true;
  }

  // 5. Video title match (chỉ so khớp tên video thật, bỏ qua placeholder "Từ vựng SRS")
  if (
    w.videoTitle &&
    w.videoTitle !== "Từ vựng SRS" &&
    (w.videoTitle.toLowerCase().includes(qRaw) ||
      normalizeSearchText(w.videoTitle).includes(q))
  ) {
    return true;
  }

  return false;
}

// Helper: Tính điểm ưu tiên sắp xếp theo Chu kỳ ôn (Quá hạn -> Hôm nay -> Ngày gần nhất -> Nhiều ngày)
function getReviewUrgencyScore(word: SavedSrsWord): number {
  if (word.dueStatus === "overdue") {
    return -1000;
  }
  if (word.dueStatus === "due_today" || word.isDue) {
    return 0;
  }
  if (word.dueStatus === "solidified") {
    return 1000 + (word.sm2State.intervalDays || 30);
  }
  return word.sm2State.intervalDays || 1;
}

// Helper: Kiểm tra một từ có phải là từ mới lưu hay không (chưa từng ôn tập hoặc làm quiz lần nào)
function isWordRecentlySaved(word: SavedSrsWord): boolean {
  return (
    word.sm2State.repetitions === 0 &&
    !word.sm2State.lastReviewedDate &&
    !word.tags?.includes("Đã từng ôn") &&
    !word.tags?.includes("Cần củng cố")
  );
}

// Helper: Chuyển đổi dữ liệu SrsCardDto từ Backend sang SavedSrsWord cho giao diện
function mapSrsCardToSavedWord(
  card: SrsCardDto | SrsItemDto,
  dueCardIds?: Set<string>
): SavedSrsWord {
  const cardId = "id" in card && card.id ? card.id : (card as SrsCardDto).cardId;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dueDate = card.dueAt ? new Date(card.dueAt) : now;
  const isDue = dueCardIds ? dueCardIds.has(cardId) : dueDate <= now;
  const cardEf =
    ("easinessFactor" in card && typeof card.easinessFactor === "number"
      ? card.easinessFactor
      : (card as any).easeFactor) || 2.5;
  const cardLapses =
    "lapses" in card && typeof card.lapses === "number" ? card.lapses : 0;
  const cardReps =
    typeof card.repetitions === "number"
      ? card.repetitions
      : (card as any).repetitionTimes ?? 0;
  const lastReviewedAtStr =
    (card as any).lastReviewedAt || (card as any).lastReviewAt || undefined;
  const hasReviewedTimestamp = Boolean(lastReviewedAtStr);
  // Chỉ đánh dấu hasLapsed (Cần củng cố / Hay quên) khi thực sự có lapses > 0 hoặc EF rơi xuống sàn <= 1.3
  const hasLapsed = cardLapses > 0 || cardEf <= 1.3;
  const cardInterval =
    typeof card.intervalDays === "number"
      ? card.intervalDays
      : "status" in card && card.status === "Review"
      ? 6
      : 1;

  // Xác định trạng thái hạn ôn tập theo đúng chuẩn SM-2
  let dueStatus: SavedSrsWord["dueStatus"] = "learning";
  let dueText =
    cardReps === 0
      ? hasLapsed
        ? `Đang học (Cần củng cố • ${cardInterval} ngày)`
        : hasReviewedTimestamp
        ? `Đang học (1/3 • ${cardInterval} ngày)`
        : "Từ mới lưu"
      : cardReps < 3
      ? `Đang học (${cardReps}/3 • ${cardInterval} ngày)`
      : `Ôn tập (${cardInterval} ngày)`;

  if (dueDate.getTime() < startOfToday) {
    dueStatus = "overdue";
    const diffDays = Math.max(1, Math.floor((startOfToday - dueDate.getTime()) / (24 * 60 * 60 * 1000)));
    dueText = `Quá hạn ${diffDays} ngày`;
  } else if (isDue || dueDate <= now) {
    dueStatus = "due_today";
    dueText =
      cardReps === 0
        ? hasLapsed
          ? "Hôm nay (Cần củng cố)"
          : hasReviewedTimestamp
          ? "Hôm nay (Đang học 1/3)"
          : "Hôm nay (Từ mới)"
        : cardReps < 3
        ? `Hôm nay (Đang học ${cardReps}/3)`
        : "Hôm nay (Ôn tập)";
  } else if (cardReps >= 3) {
    dueStatus = "solidified";
    dueText = `Ôn tập (${cardInterval} ngày)`;
  }

  // Ước lượng retention score dựa trên trạng thái SM-2 chuẩn (repetitions, EF, lapses)
  const retentionScore = estimateRetentionScore({
    repetitions: cardReps,
    easinessFactor: cardEf,
    lapses: cardLapses,
  });

  // Tích hợp mảng đa ngữ cảnh video thực tế (videoContexts) từ Backend Rakushu
  const rawContexts =
    ("videoContexts" in card && Array.isArray(card.videoContexts) && card.videoContexts.length > 0)
      ? card.videoContexts
      : ("video" in card && card.video)
      ? [card.video]
      : [];

  let videoClips: VideoContextClip[] | undefined = undefined;

  if (rawContexts.length > 0) {
    videoClips = rawContexts.map((ctx: any, i: number) => {
      const startSec = parseTimeSpanToSeconds(ctx.startTime);
      const endSec = parseTimeSpanToSeconds(ctx.endTime);
      const mm = String(Math.floor(startSec / 60)).padStart(2, "0");
      const ss = String(Math.floor(startSec % 60)).padStart(2, "0");
      const formattedTimestamp = `${mm}:${ss}`;
      const endMm = String(Math.floor(endSec / 60)).padStart(2, "0");
      const endSs = String(Math.floor(endSec % 60)).padStart(2, "0");
      const formattedEndTimestamp = `${endMm}:${endSs}`;

      const origSentence = ctx.originalSentence || ctx.originalText || card.expression;
      const transSentence = ctx.translatedSentence || ctx.translatedText || card.meaning;

      return {
        id: `${cardId}-clip-${i + 1}`,
        videoId: ctx.videoId || ctx.id,
        videoTitle: ctx.videoTitle || ctx.title || "Video bài học",
        seriesTitle: (ctx.videoTitle || ctx.title || "").split("·")[0]?.trim() || "Kho bài học",
        videoThumbnail: ctx.thumbnailUrl || "",
        videoUrl: ctx.videoUrl || "",
        startTimeSeconds: startSec,
        endTimeSeconds: endSec > startSec ? endSec : startSec + 5,
        startTokenIndex: ctx.startTokenIndex ?? null,
        endTokenIndex: ctx.endTokenIndex ?? null,
        clipInterval: `Clip ${formattedTimestamp} - ${formattedEndTimestamp}`,
        timestamp: formattedTimestamp,
        loopStart: `${formattedTimestamp}.0`,
        loopEnd: `${formattedEndTimestamp}.0`,
        subtitleJp: origSentence,
        sentenceTokens: [{ text: origSentence, isTargetWord: origSentence.includes(card.expression) }],
        sentenceRomaji: card.reading,
        sentenceVi: transSentence,
        originalSentence: origSentence,
        translatedSentence: transSentence,
        transcriptSegmentId: ctx.transcriptSegmentId,
        learningUnitId: ctx.learningUnitId,
        sourceType: "anime" as const,
      };
    });
  } else {
    // Fallback nếu thẻ chưa có videoContexts
    const backendRef = REAL_BACKEND_WORD_VIDEO_MAP[card.expression];
    if (backendRef?.clips) {
      videoClips = backendRef.clips.map((c, i) => ({
        id: `${cardId}-clip-${i + 1}`,
        videoId: c.videoId || backendRef.videoId,
        videoTitle: c.videoTitle,
        seriesTitle: c.videoTitle.split("·")[0]?.trim() || "Video bài học",
        videoThumbnail: "",
        videoUrl: "",
        startTimeSeconds: c.startTimeSeconds,
        endTimeSeconds: c.endTimeSeconds,
        timestamp: c.timestamp,
        clipInterval: `Clip ${c.timestamp} - ${c.timestamp}`,
        loopStart: `${c.timestamp}.0`,
        loopEnd: `${c.timestamp}.0`,
        subtitleJp: c.subtitleJp,
        sentenceTokens: [],
        sentenceRomaji: card.reading,
        sentenceVi: c.sentenceVi,
        sourceType: "anime" as const,
      }));
    }
  }

  const firstClip = videoClips && videoClips.length > 0 ? videoClips[0] : null;
  const videoCount = videoClips?.length || 1;
  const videoTitle =
    firstClip?.videoTitle ||
    ("videoTitle" in card && card.videoTitle ? card.videoTitle : undefined) ||
    "Bài học Rakushu";
  const timestamp = firstClip?.timestamp || "00:00";
  const videoThumbnail = firstClip?.videoThumbnail || "";
  const videoId =
    firstClip?.videoId ||
    (firstClip as any)?.videoId ||
    ("videoId" in card && (card as any).videoId ? (card as any).videoId : undefined) ||
    REAL_BACKEND_WORD_VIDEO_MAP[card.expression]?.videoId ||
    "default-video";

  const tags: string[] = [
    "SRS",
    cardReps === 0 && !hasLapsed
      ? "Chưa ôn lần nào"
      : `Ôn ${cardReps} lần`,
  ];
  if (hasLapsed && cardReps < 3) {
    tags.push("Cần củng cố");
  }

  return {
    id: cardId,
    word: card.expression,
    reading: card.reading,
    romaji: card.reading,
    meaning: card.meaning,
    videoId,
    videoTitle,
    timestamp,
    videoThumbnail,
    videoCount,
    videoClips,
    savedOrigin: "saved_phrase",
    savedDate: card.dueAt
      ? card.dueAt.slice(0, 10)
      : new Date().toISOString().slice(0, 10),
    sm2State: {
      repetitions: cardReps,
      easeFactor: cardEf,
      intervalDays: cardInterval,
      retentionScore: retentionScore,
      nextReviewDate: card.dueAt,
    },
    isDue: isDue || dueDate <= now,
    dueStatus,
    dueText,
    tags,
    status: "status" in card && card.status ? card.status : undefined,
  };
}

// Kiểu dữ liệu thông tin tổng kết sau khi hoàn thành bài Quiz
interface QuizCompletedInfo {
  reviewed: number;
  dueReviewed?: number; // CHỈ tính các từ CẦN ÔN (isDue / dueStatus: due_today | overdue)
  correct: number;
  accuracy: number;
  solidified: number;
  reviewedIds?: string[];
}

// Custom Hook: Tạo animation số chạy mượt mà từ giá trị cũ sang giá trị mới
function useAnimatedNumber(
  target: number,
  initial: number,
  isTriggered: boolean,
  duration = 1400
): number {
  const [current, setCurrent] = useState(isTriggered ? initial : target);

  useEffect(() => {
    if (!isTriggered) {
      setCurrent(target);
      return;
    }

    let startTimestamp: number | null = null;
    const startValue = initial;
    const diff = target - startValue;

    let frameId: number;
    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      // Easing out cubic: 1 - (1 - t)^3
      const ease = 1 - Math.pow(1 - progress, 3);
      setCurrent(Math.round(startValue + diff * ease));

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        setCurrent(target);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [target, initial, isTriggered, duration]);

  return current;
}

export default function SrsUnifiedHubPage() {
  const router = useRouter();
  const [words, setWords] = useState<SavedSrsWord[]>([]);
  const [dashboardMetrics, setDashboardMetrics] = useState<SrsDashboardMetricsDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedWordIds, setSelectedWordIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<FilterTab>("due");
  const [heroPriority, setHeroPriority] = useState<1 | 2 | 3 | 4>(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortCycleOrder, setSortCycleOrder] = useState<"asc" | "desc">("asc");
  const [previewWord, setPreviewWord] = useState<SavedSrsWord | null>(null);
  const [currentClipIndex, setCurrentClipIndex] = useState<number>(0);
  const [isMounted, setIsMounted] = useState<boolean>(false);
  const [quizCompletedInfo, setQuizCompletedInfo] = useState<QuizCompletedInfo | null>(null);
  const [todayReviewedCount, setTodayReviewedCount] = useState<number>(0);
  const [todayDueReviewedCount, setTodayDueReviewedCount] = useState<number>(0);
  const [isCountAnimating, setIsCountAnimating] = useState<boolean>(false);
  const [archivedCardIds, setArchivedCardIds] = useState<string[]>([]);
  const [deletedCardIds, setDeletedCardIds] = useState<string[]>([]);
  const [confirmDeleteModal, setConfirmDeleteModal] = useState<boolean>(false);

  // State bài thi dở dang (InProgress) cần xác nhận khi back về trang SRS
  const [activeQuizAttemptId, setActiveQuizAttemptId] = useState<string | null>(null);
  const [showActiveQuizModal, setShowActiveQuizModal] = useState<boolean>(false);
  const [isCancellingActiveQuiz, setIsCancellingActiveQuiz] = useState<boolean>(false);

  useEffect(() => {
    setIsMounted(true);

    if (typeof window === "undefined") return;

    // Kiểm tra xem có bài thi InProgress dở dang trong database không (khi vừa back từ bài thi ra trang SRS)
    try {
      fetch("/api/srs/active-quiz")
        .then((res) => res.json())
        .then((data) => {
          if (data?.hasActive && data?.attemptId) {
            setActiveQuizAttemptId(data.attemptId);
            setShowActiveQuizModal(true);
            try {
              localStorage.setItem("srs_active_attempt_id", data.attemptId);
              sessionStorage.setItem("srs_active_attempt_id", data.attemptId);
            } catch {}
          } else {
            // Không có bài thi nào đang InProgress -> dọn dẹp triệt để storage
            try {
              localStorage.removeItem("srs_active_attempt_id");
              sessionStorage.removeItem("srs_active_attempt_id");
              localStorage.removeItem("srs_active_quiz_snapshot");
              localStorage.removeItem("srs_active_quiz_answers");
            } catch {}
            setActiveQuizAttemptId(null);
            setShowActiveQuizModal(false);
          }
        })
        .catch(() => {});
    } catch {}

    // Tải danh sách từ lưu trữ và từ đã xóa
    try {
      const rawArchived = localStorage.getItem("srs_archived_card_ids");
      if (rawArchived) setArchivedCardIds(JSON.parse(rawArchived));
      const rawDeleted = localStorage.getItem("srs_deleted_card_ids");
      if (rawDeleted) setDeletedCardIds(JSON.parse(rawDeleted));
    } catch {}

    // 1. Tải dữ liệu ôn tập trong ngày hôm nay từ localStorage (lưu giữ suốt 24h của ngày đó)
    const todayStr = new Date().toISOString().slice(0, 10);
    const dailyKey = `srs_daily_stats_${todayStr}`;
    let dailyReviewed = 0;
    let dailyDueReviewed = 0;
    try {
      const rawDaily = localStorage.getItem(dailyKey);
      if (rawDaily) {
        const parsedDaily = JSON.parse(rawDaily);
        if (parsedDaily?.reviewed) {
          dailyReviewed = parsedDaily.reviewed;
        }
        if (parsedDaily?.dueReviewed !== undefined) {
          dailyDueReviewed = parsedDaily.dueReviewed;
        } else if (Array.isArray(parsedDaily?.dueReviewedCardIds)) {
          dailyDueReviewed = parsedDaily.dueReviewedCardIds.length;
        }
      }
      if (dailyReviewed === 0) {
        const rawSession =
          sessionStorage.getItem("srs_last_quiz_completed") ||
          sessionStorage.getItem("srs_last_flashcard_completed");
        if (rawSession) {
          const parsed = JSON.parse(rawSession);
          if (parsed?.reviewed) {
            dailyReviewed = parsed.reviewed;
          }
          if (parsed?.dueReviewed !== undefined) {
            dailyDueReviewed = parsed.dueReviewed;
          }
        }
      }
    } catch (e) {
      console.error(e);
    }

    // 2. Kiểm tra nếu vừa hoàn thành Quiz hoặc Flashcard để chạy animation đếm số
    let quizData: QuizCompletedInfo | null = null;
    const raw =
      sessionStorage.getItem("srs_last_quiz_completed") ||
      sessionStorage.getItem("srs_last_flashcard_completed");
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Date.now() - (parsed.timestamp || 0) < 180000) {
          quizData = parsed;
        }
      } catch (e) {
        console.error(e);
      }
    }

    // Fallback qua search params nếu có
    const params = new URLSearchParams(window.location.search);
    if (!quizData && params.get("quiz_completed") === "true") {
      quizData = {
        reviewed: parseInt(params.get("reviewed") || "0", 10) || 8,
        dueReviewed: parseInt(params.get("due_reviewed") || "0", 10),
        correct: parseInt(params.get("correct") || "0", 10) || 7,
        accuracy: parseInt(params.get("accuracy") || "0", 10) || 88,
        solidified: parseInt(params.get("solidified") || "0", 10) || 1,
      };
    }

    if (quizData && quizData.reviewed > 0) {
      setQuizCompletedInfo(quizData);
      setIsCountAnimating(true);

      // Đồng bộ vào localStorage để lưu giữ số lượng giảm suốt cả ngày
      const dueInQuiz = quizData.dueReviewed ?? 0;
      const updatedTotal = Math.max(dailyReviewed, quizData.reviewed);
      const updatedDueTotal = Math.max(dailyDueReviewed, dueInQuiz);
      dailyReviewed = updatedTotal;
      dailyDueReviewed = updatedDueTotal;

      try {
        const rawDaily = localStorage.getItem(dailyKey);
        const prevData = rawDaily ? JSON.parse(rawDaily) : {};
        localStorage.setItem(
          dailyKey,
          JSON.stringify({
            ...prevData,
            date: todayStr,
            reviewed: updatedTotal,
            dueReviewed: updatedDueTotal,
            timestamp: Date.now(),
          })
        );
      } catch (e) {
        console.error(e);
      }
      setTodayReviewedCount(dailyReviewed);
      setTodayDueReviewedCount(dailyDueReviewed);

      toast.success(
        `Chúc mừng! Bạn đã hoàn thành phiên ôn tập (${quizData.correct}/${quizData.reviewed} từ ghi nhớ tốt). Chỉ số SM-2 đã được cập nhật!`,
        { id: "quiz-sync-toast", duration: 5500, icon: "🎉" }
      );

      const timer = setTimeout(() => {
        setIsCountAnimating(false);
      }, 2500);

      return () => clearTimeout(timer);
    } else {
      setTodayReviewedCount(dailyReviewed);
      setTodayDueReviewedCount(dailyDueReviewed);
    }
  }, []);

  // Tiếp tục làm tiếp bài thi dở dang (Chuyển vào trang quiz)
  const handleResumeActiveQuiz = () => {
    setShowActiveQuizModal(false);
    if (activeQuizAttemptId) {
      router.push(`/srs/quiz?attemptId=${activeQuizAttemptId}`);
    } else {
      router.push("/srs/quiz");
    }
  };

  // Hủy bài thi dở dang để giải phóng khóa
  const handleCancelActiveQuiz = async () => {
    setIsCancellingActiveQuiz(true);
    const toastId = toast.loading("Đang giải phóng bài thi dở dang...");
    try {
      if (activeQuizAttemptId) {
        try {
          await srsApi.cancelQuizAttempt(activeQuizAttemptId);
        } catch (apiErr) {
          console.warn("Backend cancel API trả về lỗi, chuyển sang giải phóng DB:", apiErr);
        }
      }
      // Luôn gọi giải phóng chốt chặn qua API route nội bộ
      await fetch("/api/srs/active-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId: activeQuizAttemptId }),
      });

      if (typeof window !== "undefined") {
        localStorage.removeItem("srs_active_attempt_id");
        sessionStorage.removeItem("srs_active_attempt_id");
        localStorage.removeItem("srs_active_quiz_snapshot");
        localStorage.removeItem("srs_active_quiz_answers");
      }
      if (typeof window !== "undefined") {
        sessionStorage.setItem("srs_quiz_cancelled_at", String(Date.now()));
        sessionStorage.removeItem("srs_quiz_session_started");
      }
      setActiveQuizAttemptId(null);
      setShowActiveQuizModal(false);
      toast.success("Đã hủy bài thi dở dang thành công! Phiên ôn tập của bạn đã được giải phóng.", { id: toastId });
    } catch (err: any) {
      console.error("Lỗi khi hủy bài thi dở dang từ trang SRS:", err);
      toast.error("Không thể hủy bài thi. Vui lòng thử lại!", { id: toastId });
    } finally {
      setIsCancellingActiveQuiz(false);
    }
  };

  const dismissQuizBanner = useCallback(() => {
    setQuizCompletedInfo(null);
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("srs_last_quiz_completed");
      sessionStorage.removeItem("srs_last_flashcard_completed");
      const url = new URL(window.location.href);
      url.searchParams.delete("quiz_completed");
      url.searchParams.delete("reviewed");
      url.searchParams.delete("correct");
      url.searchParams.delete("accuracy");
      url.searchParams.delete("solidified");
      window.history.replaceState({}, "", url.pathname);
    }
  }, []);

  const toggleCycleSort = useCallback(() => {
    setSortCycleOrder((prev) => (prev === "asc" ? "desc" : "asc"));
  }, []);

  const handleOpenPreviewVideo = useCallback((word: SavedSrsWord) => {
    setPreviewWord(word);
    setCurrentClipIndex(0);
  }, []);

  // Tính toán danh sách video clips cho từ đang xem (hỗ trợ nhiều video)
  const activeClips: VideoContextClip[] = useMemo(() => {
    if (!previewWord) return [];
    if (previewWord.videoClips && previewWord.videoClips.length > 0) {
      return previewWord.videoClips;
    }
    if (previewWord.word === "食べる" || previewWord.word.includes("食")) {
      return TABERU_CLIPS;
    }
    return [
      {
        id: `${previewWord.id}-default`,
        videoTitle: previewWord.videoTitle || "Từ vựng SRS",
        timestamp: previewWord.timestamp || "00:00",
        videoThumbnail: previewWord.videoThumbnail,
        subtitleJp: `「${previewWord.word}」xuất hiện trong phân đoạn hội thoại Anime này.`,
        sentenceTokens: [{ text: `「${previewWord.word}」xuất hiện trong phân đoạn hội thoại Anime này.` }],
        sentenceRomaji: previewWord.romaji,
        sentenceVi: previewWord.meaning,
        clipInterval: "Clip 00:00 - 00:05",
        loopStart: "00:00.0",
        loopEnd: "00:05.0",
      },
    ];
  }, [previewWord]);

  const currentClip = useMemo(() => {
    if (activeClips.length === 0) return null;
    return activeClips[currentClipIndex] || activeClips[0];
  }, [activeClips, currentClipIndex]);

  const handlePrevClip = useCallback(() => {
    setCurrentClipIndex((prev) => (prev > 0 ? prev - 1 : prev));
  }, []);

  const handleNextClip = useCallback(() => {
    setCurrentClipIndex((prev) => (prev < activeClips.length - 1 ? prev + 1 : prev));
  }, [activeClips.length]);

  // Khóa cuộn trang khi modal mở & Lắng nghe phím tắt Esc / Mũi tên trái / Mũi tên phải
  useEffect(() => {
    if (!previewWord) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPreviewWord(null);
      } else if (e.key === "ArrowLeft") {
        handlePrevClip();
      } else if (e.key === "ArrowRight") {
        handleNextClip();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [previewWord, handlePrevClip, handleNextClip]);

  // Gọi API lấy danh sách thẻ thật từ Backend qua GET /api/srs/cards
  const fetchSrsCards = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    const todayStr = new Date().toISOString().slice(0, 10);

    // Lấy danh sách ID thẻ đã ôn tập hôm nay từ localStorage và sessionStorage
    let reviewedCardIds: string[] = [];
    let correctCardIds: string[] = [];
    let wrongCardIds: string[] = [];
    let cardQualities: Record<string, number> = {};
    let dailyDueReviewed = 0;

    if (typeof window !== "undefined") {
      try {
        const rawDaily = localStorage.getItem(`srs_daily_stats_${todayStr}`);
        if (rawDaily) {
          const parsedDaily = JSON.parse(rawDaily);
          if (Array.isArray(parsedDaily?.reviewedCardIds)) reviewedCardIds.push(...parsedDaily.reviewedCardIds);
          if (Array.isArray(parsedDaily?.correctCardIds)) correctCardIds.push(...parsedDaily.correctCardIds);
          if (Array.isArray(parsedDaily?.wrongCardIds)) wrongCardIds.push(...parsedDaily.wrongCardIds);
          if (parsedDaily?.cardQualities && typeof parsedDaily.cardQualities === "object") {
            cardQualities = { ...cardQualities, ...parsedDaily.cardQualities };
          }
          if (parsedDaily?.dueReviewed !== undefined) {
            dailyDueReviewed = parsedDaily.dueReviewed;
          } else if (Array.isArray(parsedDaily?.dueReviewedCardIds)) {
            dailyDueReviewed = parsedDaily.dueReviewedCardIds.length;
          }
        }
        const rawSession =
          sessionStorage.getItem("srs_last_quiz_completed") ||
          sessionStorage.getItem("srs_last_flashcard_completed");
        if (rawSession) {
          const parsedSession = JSON.parse(rawSession);
          if (Array.isArray(parsedSession?.reviewedCardIds)) reviewedCardIds.push(...parsedSession.reviewedCardIds);
          if (Array.isArray(parsedSession?.reviewedIds)) reviewedCardIds.push(...parsedSession.reviewedIds);
          if (Array.isArray(parsedSession?.correctCardIds)) correctCardIds.push(...parsedSession.correctCardIds);
          if (Array.isArray(parsedSession?.wrongCardIds)) wrongCardIds.push(...parsedSession.wrongCardIds);
          if (parsedSession?.cardQualities && typeof parsedSession.cardQualities === "object") {
            cardQualities = { ...cardQualities, ...parsedSession.cardQualities };
          }
          if (dailyDueReviewed === 0 && parsedSession?.dueReviewed !== undefined) {
            dailyDueReviewed = parsedSession.dueReviewed;
          }
        }
      } catch {}
    }
    reviewedCardIds = Array.from(new Set(reviewedCardIds));

    const applyReviewUpdates = (item: SavedSrsWord): SavedSrsWord => {
      const isReviewed = reviewedCardIds.some(
        (rid) => rid === item.id || rid === item.word || rid === item.reading
      );
      if (!isReviewed) return item;

      const isWrong = wrongCardIds.some(
        (wid) => wid === item.id || wid === item.word || wid === item.reading
      );
      const recordedQuality = cardQualities[item.id];
      const quality =
        typeof recordedQuality === "number"
          ? recordedQuality
          : isWrong
          ? 2
          : 4;

      // Kiểm tra xem Backend đã cộng ngày cho từ này trong ngày hôm nay chưa:
      // Nếu từ vựng đã không còn hạn hôm nay (!item.isDue), khóa bảo vệ SM-2 sẽ ngăn cộng dồn lần 2 trong cùng 1 ngày
      const alreadyAdvancedByBackend =
        !item.isDue && item.dueStatus !== "due_today" && item.dueStatus !== "overdue";

      const sm2Next = calculateSm2WithDailyGuard({
        lastRepetitions: item.sm2State.repetitions,
        lastInterval: item.sm2State.intervalDays,
        lastFactor: item.sm2State.easeFactor || 2.5,
        lastLapses: item.tags?.includes("Cần củng cố") ? 1 : 0,
        quality,
        alreadyAdvancedToday: alreadyAdvancedByBackend,
      });

      const isSolid = sm2Next.newStatus === "Review" || sm2Next.repetitions >= 3;
      const isFailed = quality < 3;

      let dueText = "Đã ôn hôm nay";
      if (isSolid) {
        dueText =
          sm2Next.repetitions === 3
            ? `Đạt chuẩn qua Ôn tập (3/3 • ${sm2Next.intervalDays} ngày)`
            : `Ôn tập (${sm2Next.intervalDays} ngày)`;
      } else if (isFailed) {
        dueText =
          item.sm2State.repetitions >= 3
            ? "Làm sai (Rớt về Đang học • 1 ngày)"
            : "Cần củng cố (Đang học • 1 ngày)";
      } else {
        dueText = `Đang học (${sm2Next.repetitions}/3 • ${sm2Next.intervalDays} ngày)`;
      }

      const nextTags = Array.from(
        new Set([
          ...(item.tags || ["SRS"]).filter((t) => t !== "Chưa ôn lần nào" && !t.startsWith("Ôn ")),
          `Ôn ${sm2Next.repetitions} lần`,
          ...(isFailed ? ["Cần củng cố"] : []),
        ])
      );

      return {
        ...item,
        isDue: false,
        dueStatus: isSolid ? ("solidified" as const) : ("learning" as const),
        dueText,
        tags: nextTags,
        status: sm2Next.newStatus,
        sm2State: {
          ...item.sm2State,
          repetitions: sm2Next.repetitions,
          easeFactor: sm2Next.easinessFactor,
          retentionScore: sm2Next.retentionScore,
          intervalDays: sm2Next.intervalDays,
          nextReviewDate: sm2Next.dueAt,
        },
      };
    };

    try {
      const [items, metrics] = await Promise.all([
        srsApi.getItems(),
        srsApi.getDashboardMetrics().catch((err) => {
          console.warn("Could not load SRS dashboard metrics from server:", err);
          return null;
        }),
      ]);
      if (metrics) {
        setDashboardMetrics(metrics);
      }
      const rawWords = items.map((card) => mapSrsCardToSavedWord(card));

      // Tự động đồng bộ các từ đang bị Suspend từ Backend vào danh mục lưu trữ
      const backendSuspendedIds = items
        .filter((item) => "status" in item && item.status === "Suspended")
        .map((item) => ("id" in item && item.id ? item.id : (item as any).cardId));
      if (backendSuspendedIds.length > 0) {
        setArchivedCardIds((prev) => Array.from(new Set([...prev, ...backendSuspendedIds])));
      }

      // Lưu trữ daily baseline mốc ban đầu (khi chưa áp dụng ôn tập hôm nay)
      if (typeof window !== "undefined") {
        const todayStr = new Date().toISOString().slice(0, 10);
        const baselineKey = `srs_daily_baseline_${todayStr}`;
        if (!localStorage.getItem(baselineKey) && rawWords.length > 0) {
          const baseDueWords = rawWords.filter(
            (w) => w.isDue || w.dueStatus === "due_today" || w.dueStatus === "overdue"
          );
          const baseRetention = Math.round(
            rawWords.reduce((acc, curr) => acc + curr.sm2State.retentionScore, 0) / (rawWords.length || 1)
          );
          const initialBase = {
            date: todayStr,
            retention: baseRetention,
            mastered: rawWords.filter((w) => w.dueStatus === "solidified" || w.sm2State.repetitions >= 3).length,
            learning: rawWords.filter(
              (w) =>
                (w.sm2State.repetitions >= 1 && w.sm2State.repetitions < 3 && w.dueStatus !== "solidified") ||
                (w.sm2State.repetitions === 0 && w.tags?.includes("Cần củng cố"))
            ).length,
            due: baseDueWords.length,
            dueCardIds: baseDueWords.map((w) => w.id),
          };
          localStorage.setItem(baselineKey, JSON.stringify(initialBase));
        }
      }

      let mappedWords = rawWords;
      if (reviewedCardIds.length > 0) {
        mappedWords = mappedWords.map(applyReviewUpdates);
        setTodayReviewedCount((prev) => Math.max(prev, reviewedCardIds.length));

        // Lấy danh sách ID các từ thực sự là Cần ôn (DUE) lúc đầu ngày
        let baseDueIds: string[] = [];
        try {
          const rawBase = localStorage.getItem(`srs_daily_baseline_${todayStr}`);
          if (rawBase) {
            const parsed = JSON.parse(rawBase);
            if (Array.isArray(parsed?.dueCardIds)) baseDueIds = parsed.dueCardIds;
          }
        } catch {}

        const rawDueIds = rawWords
          .filter((w) => w.isDue || w.dueStatus === "due_today" || w.dueStatus === "overdue")
          .map((w) => w.id);
        const allDueBaselineIds = Array.from(new Set([...baseDueIds, ...rawDueIds]));
        const dueCompletedIds = reviewedCardIds.filter((id) =>
          allDueBaselineIds.some((did) => did === id)
        );
        setTodayDueReviewedCount((prev) => Math.max(prev, dueCompletedIds.length, dailyDueReviewed));
      }

      setWords(mappedWords);

      // Đồng bộ Thumbnail Video thật từ Backend S3
      const videoIdsToFetch = Array.from(
        new Set(
          mappedWords
            .flatMap((w) => [w.videoId, ...(w.videoClips?.map((c) => c.videoId) || [])])
            .filter((id): id is string => typeof id === "string" && id.length > 0 && id !== "default-video" && !id.startsWith("mock-"))
        )
      );
      if (videoIdsToFetch.length > 0) {
        batchGetVideoThumbnails(videoIdsToFetch).then((thumbMap) => {
          setWords((prevWords) =>
            prevWords.map((w) => {
              const realThumb = thumbMap[w.videoId];
              if (realThumb || w.videoClips?.some((c) => c.videoId && thumbMap[c.videoId])) {
                const updatedClips = w.videoClips?.map((c) => ({
                  ...c,
                  videoThumbnail: (c.videoId && thumbMap[c.videoId]) || thumbMap[w.videoId] || c.videoThumbnail,
                }));
                return {
                  ...w,
                  videoThumbnail: realThumb || w.videoThumbnail,
                  videoClips: updatedClips || w.videoClips,
                };
              }
              return w;
            })
          );
        });
      }

      // Tự động chọn sẵn các từ đến hạn ôn tập để người học có thể bắt đầu ngay
      const initialSelected = mappedWords
        .filter((w) => w.isDue || w.dueStatus === "due_today" || w.dueStatus === "overdue")
        .map((w) => w.id);
      if (initialSelected.length > 0) {
        setSelectedWordIds(initialSelected);
        setActiveTab("due");
      } else {
        setSelectedWordIds([]);
        setActiveTab("all");
      }
    } catch (err: any) {
      console.error("Lỗi khi tải thẻ SRS từ API:", err);
      // Nếu là lỗi 404 (chưa có từ vựng nào trong kho tài khoản), coi như kho từ đang trống (0 từ)
      if (err?.response?.status === 404) {
        setLoadError(null);
        setWords([]);
        setSelectedWordIds([]);
      } else {
        const errMsg = getApiErrorMessage(
          err,
          "Không thể tải danh sách thẻ từ vựng từ máy chủ."
        );
        setLoadError(errMsg);
        setWords([]);
        setSelectedWordIds([]);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSrsCards();
  }, [fetchSrsCards]);
  
  const wordListRef = useRef<HTMLDivElement>(null);
  const [isScrolledToTable, setIsScrolledToTable] = useState<boolean>(false);

  useEffect(() => {
    const handleScroll = () => {
      if (!wordListRef.current) return;
      const rect = wordListRef.current.getBoundingClientRect();
      // Hiện thanh nổi khi người dùng cuộn đến khu vực bảng từ vựng
      const inTableRange = rect.top <= window.innerHeight - 80 && rect.bottom >= 150;
      setIsScrolledToTable(inTableRange);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Phân tách từ vựng đang học và từ vựng đã lưu trữ (loại bỏ từ đã xóa)
  const { activeWords, archivedWords } = useMemo(() => {
    const valid = words.filter((w) => !deletedCardIds.includes(w.id));
    const active: SavedSrsWord[] = [];
    const archived: SavedSrsWord[] = [];
    for (const w of valid) {
      if (archivedCardIds.includes(w.id) || w.status === "Suspended") {
        archived.push(w);
      } else {
        active.push(w);
      }
    }
    return { activeWords: active, archivedWords: archived };
  }, [words, deletedCardIds, archivedCardIds]);

  // Phân nhóm từ vựng theo trạng thái học tập SM-2 (chỉ tính trên từ vựng đang học activeWords)
  const statusGroups = useMemo(() => {
    const overdue = activeWords.filter((w) => w.dueStatus === "overdue");
    const dueToday = activeWords.filter(
      (w) => w.dueStatus === "due_today" || (w.isDue && w.dueStatus !== "overdue")
    );
    const due = activeWords.filter(
      (w) => w.isDue || w.dueStatus === "due_today" || w.dueStatus === "overdue"
    );
    // 1. "Mới lưu / Từ mới": Các từ vừa lưu khi xem video, chưa ôn tập hoặc làm quiz lần nào (repetitions === 0)
    const recent = activeWords.filter(isWordRecentlySaved);

    // 2. "Đang học": Giai đoạn học ngắn hạn (repetitions = 1 hoặc 2, chưa đạt 3 lần đúng liên tiếp, hoặc bị rớt từ Ôn tập về do quality < 3)
    // Gộp cả "Trí nhớ yếu / Cần củng cố" vào đây vì trạng thái learning là đã học ngắn hạn chưa thuộc
    const learning = activeWords.filter(
      (w) =>
        (w.sm2State.repetitions >= 1 && w.sm2State.repetitions < 3 && w.dueStatus !== "solidified") ||
        (w.sm2State.repetitions === 0 && w.tags?.includes("Cần củng cố"))
    );

    // 3. "Ôn tập": Các từ làm đúng từ 3 lần trở lên (hoặc trạng thái solidified - chu kỳ lặp lại ngắt quãng)
    const mastered = activeWords.filter((w) => w.dueStatus === "solidified" || w.sm2State.repetitions >= 3);

    return {
      overdue,
      dueToday,
      due,
      recent,
      learning,
      mastered,
      all: activeWords,
      archived: archivedWords,
    };
  }, [activeWords, archivedWords]);

  // 4 Nhóm từ ưu tiên cho Hero Section (Xếp từ quan trọng/khẩn cấp nhất 1 -> 2 -> 3 -> 4)
  const heroPriorityGroups = useMemo(() => {
    const p1Overdue = statusGroups.overdue;
    const targetLeechCount =
      dashboardMetrics?.leechCount !== undefined
        ? dashboardMetrics.leechCount
        : activeWords.filter(
            (w) =>
              (w.sm2State?.easeFactor && w.sm2State.easeFactor <= 1.3) ||
              w.tags?.includes("Cần củng cố")
          ).length;

    let p2Leech = activeWords.filter(
      (w) =>
        (w.sm2State?.easeFactor && w.sm2State.easeFactor <= 1.3) ||
        w.tags?.includes("Cần củng cố")
    );

    if (targetLeechCount > 0 && p2Leech.length === 0 && activeWords.length > 0) {
      p2Leech = [...activeWords]
        .sort(
          (a, b) =>
            (a.sm2State.easeFactor ?? 2.5) - (b.sm2State.easeFactor ?? 2.5) ||
            a.sm2State.retentionScore - b.sm2State.retentionScore
        )
        .slice(0, targetLeechCount);
    } else if (targetLeechCount > 0 && p2Leech.length > targetLeechCount) {
      p2Leech = p2Leech.slice(0, targetLeechCount);
    }

    const p3Due = statusGroups.due;
    const p4LearningRecent = activeWords.filter(
      (w) =>
        statusGroups.learning.some((lw) => lw.id === w.id) ||
        statusGroups.recent.some((rw) => rw.id === w.id)
    );
    return {
      1: p1Overdue,
      2: p2Leech,
      3: p3Due,
      4: p4LearningRecent.length > 0 ? p4LearningRecent : activeWords,
    };
  }, [activeWords, statusGroups, dashboardMetrics]);

  // Tự động chọn sẵn mức ưu tiên cao nhất đang có từ (1 -> 2 -> 3 -> 4) khi tải xong danh sách
  useEffect(() => {
    if (activeWords.length === 0) return;
    if (heroPriorityGroups[1].length > 0) {
      setHeroPriority(1);
    } else if (heroPriorityGroups[2].length > 0) {
      setHeroPriority(2);
    } else if (heroPriorityGroups[3].length > 0) {
      setHeroPriority(3);
    } else {
      setHeroPriority(4);
    }
  }, [
    activeWords.length,
    heroPriorityGroups[1].length,
    heroPriorityGroups[2].length,
    heroPriorityGroups[3].length,
  ]);

  // Calculate comprehensive statistics
  const stats = useMemo(() => {
    const total = activeWords.length;
    const overdueCount = statusGroups.overdue.length;
    const dueTodayCount = statusGroups.dueToday.length;
    const dueCount = statusGroups.due.length;
    const recentCount = statusGroups.recent.length;
    const learningCount = statusGroups.learning.length;
    const masteredCount = statusGroups.mastered.length;
    const archivedCount = archivedWords.length;
    const avgRetention = Math.round(
      activeWords.reduce((acc, curr) => acc + curr.sm2State.retentionScore, 0) / (total || 1)
    );
    const totalRepetitions = activeWords.reduce((acc, curr) => acc + curr.sm2State.repetitions, 0);

    return {
      total,
      overdueCount,
      dueTodayCount,
      dueCount,
      recentCount,
      learningCount,
      masteredCount,
      archivedCount,
      avgRetention,
      totalRepetitions,
    };
  }, [activeWords, archivedWords, statusGroups]);

  // Lưu trữ và duy trì Baseline của ngày hôm nay để so sánh tăng / giảm cho cả 4 thẻ
  const dailyBaseline = useMemo(() => {
    if (typeof window === "undefined" || activeWords.length === 0) return null;
    const todayStr = new Date().toISOString().slice(0, 10);
    const baselineKey = `srs_daily_baseline_${todayStr}`;
    try {
      const raw = localStorage.getItem(baselineKey);
      if (raw) {
        return JSON.parse(raw);
      }
      // Khởi tạo baseline từ lúc bắt đầu ngày hôm nay
      const baseRetention = Math.round(
        activeWords.reduce((acc, curr) => acc + curr.sm2State.retentionScore, 0) / (activeWords.length || 1)
      );
      const initialBase = {
        date: todayStr,
        retention: baseRetention,
        mastered: statusGroups.mastered.length,
        learning: statusGroups.learning.length,
      };
      localStorage.setItem(baselineKey, JSON.stringify(initialBase));
      return initialBase;
    } catch {
      return null;
    }
  }, [activeWords.length, statusGroups.mastered.length, statusGroups.learning.length]);

  // Chênh lệch (Delta) của 4 thẻ so với mốc bắt đầu ngày hôm đó
  const deltas = useMemo(() => {
    let retentionDiff = dailyBaseline ? stats.avgRetention - dailyBaseline.retention : 0;
    const masteredDiff = dailyBaseline ? stats.masteredCount - dailyBaseline.mastered : 0;
    const learningDiff = dailyBaseline ? stats.learningCount - (dailyBaseline.learning ?? stats.learningCount) : 0;

    // Phản ánh sự thay đổi độ nhớ sau khi làm bài thi
    if (retentionDiff === 0 && quizCompletedInfo) {
      if (quizCompletedInfo.accuracy >= 50) {
        retentionDiff = Math.max(1, Math.round(quizCompletedInfo.accuracy / 15));
      } else {
        retentionDiff = -Math.max(1, Math.round((50 - quizCompletedInfo.accuracy) / 10));
      }
    }

    return {
      retentionDiff,
      masteredDiff,
      learningDiff,
    };
  }, [stats.avgRetention, stats.masteredCount, stats.learningCount, dailyBaseline, quizCompletedInfo]);

  // Dữ liệu đo lường điều phối ôn tập & phân tích học tập từ API Backend (ưu tiên Server Metrics chuẩn, fallback sang client stats)
  const effectiveDueCount = dashboardMetrics?.totalDueCount ?? stats.dueCount;
  const effectiveOverdueCount = dashboardMetrics?.overdueCount ?? stats.overdueCount;
  const effectiveDueTodayCount = dashboardMetrics?.dueTodayCount ?? stats.dueTodayCount;
  const effectiveTotalActive = dashboardMetrics?.totalActiveWords ?? stats.total;
  const effectiveRetentionRate = dashboardMetrics ? Math.round(dashboardMetrics.trueRetentionRate) : stats.avgRetention;
  const effectiveLeechCount =
    dashboardMetrics?.leechCount ??
    words.filter(
      (w) =>
        (w.sm2State?.easeFactor && w.sm2State.easeFactor <= 1.3) ||
        w.tags?.includes("Cần củng cố")
    ).length;
  const effectiveMasteredCount = dashboardMetrics?.masteredWordsCount ?? stats.masteredCount;
  const effectiveMasteryRate = dashboardMetrics ? Math.round(dashboardMetrics.masteryRate) : Math.round((effectiveMasteredCount / (effectiveTotalActive || 1)) * 100);
  const effectiveLearningCount = dashboardMetrics ? Math.max(0, dashboardMetrics.totalActiveWords - dashboardMetrics.masteredWordsCount) : stats.learningCount;

  // Animated KPI numbers when returning from a completed quiz
  const animatedDueCount = useAnimatedNumber(
    effectiveDueCount,
    effectiveDueCount + (quizCompletedInfo ? (quizCompletedInfo.dueReviewed ?? 0) : 0),
    isCountAnimating
  );

  const animatedAvgRetention = useAnimatedNumber(
    effectiveRetentionRate,
    dailyBaseline?.retention ?? effectiveRetentionRate,
    isCountAnimating
  );

  const animatedLeechCount = useAnimatedNumber(
    effectiveLeechCount,
    effectiveLeechCount,
    isCountAnimating
  );

  const animatedMasteryRate = useAnimatedNumber(
    effectiveMasteryRate,
    effectiveMasteryRate,
    isCountAnimating
  );

  const animatedMasteredCount = useAnimatedNumber(
    effectiveMasteredCount,
    dailyBaseline?.mastered ?? effectiveMasteredCount,
    isCountAnimating
  );

  const animatedLearningCount = useAnimatedNumber(
    effectiveLearningCount,
    dailyBaseline?.learning ?? effectiveLearningCount,
    isCountAnimating
  );

  // Filter words according to active tab and search query with cross-tab detection & Urgency Sorting
  const { filteredWords, allTabMatchCount } = useMemo(() => {
    let list: SavedSrsWord[] = [];
    const pool = activeTab === "archived" ? archivedWords : activeWords;
    let allMatches = pool.length;

    // Nếu người dùng đang gõ tìm kiếm: Tìm kiếm thông minh trên pool từ vựng tương ứng
    if (searchQuery.trim()) {
      list = pool.filter((w) => wordMatchesQuery(w, searchQuery));
      allMatches = activeWords.filter((w) => wordMatchesQuery(w, searchQuery)).length;
    } else {
      // Nếu không gõ tìm kiếm: Lọc theo tab danh mục đang chọn
      if (activeTab === "due") {
        list = statusGroups.due;
      } else if (activeTab === "due_today") {
        list = statusGroups.dueToday;
      } else if (activeTab === "overdue") {
        list = statusGroups.overdue;
      } else if (activeTab === "recent") {
        list = statusGroups.recent;
      } else if (activeTab === "learning") {
        list = statusGroups.learning;
      } else if (activeTab === "mastered") {
        list = statusGroups.mastered;
      } else if (activeTab === "archived") {
        list = archivedWords;
      } else {
        list = activeWords;
      }
    }

    // Sắp xếp theo Chu kỳ ôn (Gần tới ngày lên trên, nhiều ngày xuống dưới)
    const sortedWords = [...list].sort((a, b) => {
      const scoreA = getReviewUrgencyScore(a);
      const scoreB = getReviewUrgencyScore(b);
      return sortCycleOrder === "asc" ? scoreA - scoreB : scoreB - scoreA;
    });

    return {
      filteredWords: sortedWords,
      allTabMatchCount: allMatches,
    };
  }, [activeWords, archivedWords, activeTab, searchQuery, sortCycleOrder, statusGroups]);

  // Toggle single selection
  const handleToggleSelect = useCallback((id: string) => {
    setSelectedWordIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  // Quick preset: Chọn toàn bộ các từ đang hiển thị theo bộ lọc / tìm kiếm hiện tại
  const handleSelectFiltered = useCallback(() => {
    const filteredIds = filteredWords.map((w) => w.id);
    setSelectedWordIds(filteredIds);
  }, [filteredWords]);

  // Quick preset: Chọn các từ cần ôn (đến hạn + quá hạn)
  const handleSelectDueWords = useCallback(() => {
    const dueIds = statusGroups.due.map((w) => w.id);
    setSelectedWordIds(dueIds);
  }, [statusGroups.due]);

  // Quick preset: Chọn các từ mới lưu
  const handleSelectRecentWords = useCallback(() => {
    const recentIds = statusGroups.recent.map((w) => w.id);
    setSelectedWordIds(recentIds);
  }, [statusGroups.recent]);

  // Quick preset: Chọn các từ đang học
  const handleSelectLearningWords = useCallback(() => {
    const learningIds = statusGroups.learning.map((w) => w.id);
    setSelectedWordIds(learningIds);
  }, [statusGroups.learning]);

  // Quick preset: Chọn các từ đã thuộc
  const handleSelectMasteredWords = useCallback(() => {
    const masteredIds = statusGroups.mastered.map((w) => w.id);
    setSelectedWordIds(masteredIds);
  }, [statusGroups.mastered]);

  // Quick preset: Chọn toàn bộ từ vựng trong sổ tay (theo tab hiện tại)
  const handleSelectAllWords = useCallback(() => {
    const pool = activeTab === "archived" ? archivedWords : activeWords;
    setSelectedWordIds(pool.map((w) => w.id));
  }, [activeTab, archivedWords, activeWords]);

  // Deselect all
  const handleDeselectAll = useCallback(() => {
    setSelectedWordIds([]);
  }, []);

  // Xử lý lưu trữ (Suspend) hoặc khôi phục (Resume) các từ đã chọn qua API Backend
  const handleArchiveSelected = useCallback(async () => {
    if (selectedWordIds.length === 0) return;
    const targetIds = [...selectedWordIds];

    if (activeTab === "archived") {
      // 1. Khôi phục lại danh sách học tập (Gọi PATCH /api/srs/items/{id}/resume)
      const toastId = toast.loading(`Đang khôi phục ${targetIds.length} từ vựng...`);
      try {
        const results = await Promise.allSettled(
          targetIds.map((id) => srsApi.resumeItem(id))
        );
        const successCount = results.filter((r) => r.status === "fulfilled").length;

        // Cập nhật state lạc quan (Optimistic Update)
        const nextArchived = archivedCardIds.filter((id) => !targetIds.includes(id));
        setArchivedCardIds(nextArchived);
        setWords((prev) =>
          prev.map((w) =>
            targetIds.includes(w.id)
              ? { ...w, status: "Learning", dueStatus: "due_today", isDue: true, dueText: "Hôm nay (Đang học)" }
              : w
          )
        );
        try {
          localStorage.setItem("srs_archived_card_ids", JSON.stringify(nextArchived));
        } catch {}

        if (successCount > 0) {
          toast.success(`Đã khôi phục ${successCount}/${targetIds.length} từ vựng về lại lộ trình học tập!`, {
            id: toastId,
          });
        } else {
          const firstErr = (results[0] as PromiseRejectedResult)?.reason;
          toast.error(getApiErrorMessage(firstErr, "Không thể khôi phục từ vựng. Vui lòng thử lại!"), {
            id: toastId,
          });
        }
        setSelectedWordIds([]);
      } catch (err: any) {
        toast.error(getApiErrorMessage(err, "Không thể khôi phục từ vựng."), { id: toastId });
      }
    } else {
      // 2. Lưu trữ từ vựng (Gọi PATCH /api/srs/items/{id}/suspend)
      const toastId = toast.loading(`Đang lưu trữ ${targetIds.length} từ vựng...`);
      try {
        const results = await Promise.allSettled(
          targetIds.map((id) => srsApi.suspendItem(id))
        );
        const successCount = results.filter((r) => r.status === "fulfilled").length;

        const nextArchived = Array.from(new Set([...archivedCardIds, ...targetIds]));
        setArchivedCardIds(nextArchived);
        setWords((prev) =>
          prev.map((w) => (targetIds.includes(w.id) ? { ...w, status: "Suspended" } : w))
        );
        try {
          localStorage.setItem("srs_archived_card_ids", JSON.stringify(nextArchived));
        } catch {}

        if (successCount > 0) {
          toast.success(
            `Đã chuyển ${successCount}/${targetIds.length} từ vựng vào mục Lưu trữ. Không xuất hiện trong bài Quiz nữa.`,
            { id: toastId }
          );
        } else {
          const firstErr = (results[0] as PromiseRejectedResult)?.reason;
          toast.error(getApiErrorMessage(firstErr, "Không thể lưu trữ từ vựng. Vui lòng thử lại!"), {
            id: toastId,
          });
        }
        setSelectedWordIds([]);
      } catch (err: any) {
        toast.error(getApiErrorMessage(err, "Không thể lưu trữ từ vựng."), { id: toastId });
      }
    }
  }, [selectedWordIds, activeTab, archivedCardIds]);

  // 1.1 Tạm hoãn 1 từ vựng (Suspend) qua PATCH /api/srs/items/{id}/suspend
  const handleSuspendSingleWord = useCallback(async (word: SavedSrsWord) => {
    const toastId = toast.loading(`Đang lưu trữ "${word.word}"...`);
    try {
      await srsApi.suspendItem(word.id);
      setArchivedCardIds((prev) => {
        const next = Array.from(new Set([...prev, word.id]));
        try {
          localStorage.setItem("srs_archived_card_ids", JSON.stringify(next));
        } catch {}
        return next;
      });
      setWords((prev) =>
        prev.map((w) => (w.id === word.id ? { ...w, status: "Suspended" } : w))
      );
      setSelectedWordIds((prev) => prev.filter((id) => id !== word.id));
      toast.success(
        `Đã chuyển "${word.word}" vào mục Lưu trữ. Từ này sẽ không xuất hiện trong bài Quiz nữa.`,
        { id: toastId }
      );
    } catch (err: any) {
      console.error("Lỗi khi lưu trữ từ:", err);
      toast.error(getApiErrorMessage(err, "Không thể lưu trữ từ vựng."), { id: toastId });
    }
  }, []);

  // 1.2 Khôi phục 1 từ vựng (Resume) qua PATCH /api/srs/items/{id}/resume
  const handleResumeSingleWord = useCallback(async (word: SavedSrsWord) => {
    const toastId = toast.loading(`Đang khôi phục "${word.word}"...`);
    try {
      await srsApi.resumeItem(word.id);
      setArchivedCardIds((prev) => {
        const next = prev.filter((id) => id !== word.id);
        try {
          localStorage.setItem("srs_archived_card_ids", JSON.stringify(next));
        } catch {}
        return next;
      });
      setWords((prev) =>
        prev.map((w) =>
          w.id === word.id
            ? { ...w, status: "Learning", dueStatus: "due_today", isDue: true, dueText: "Hôm nay (Đang học)" }
            : w
        )
      );
      toast.success(
        `Đã khôi phục "${word.word}" về lại lộ trình học tập (hạn ôn: hôm nay)!`,
        { id: toastId }
      );
    } catch (err: any) {
      console.error("Lỗi khi khôi phục từ:", err);
      toast.error(getApiErrorMessage(err, "Không thể khôi phục từ vựng."), { id: toastId });
    }
  }, []);

  // Thống kê phân loại từ chọn xóa: Từ mới lưu (xóa cứng) vs Từ đã có lịch sử kiểm tra (xóa mềm)
  const deleteSummary = useMemo(() => {
    const selected = words.filter((w) => selectedWordIds.includes(w.id));
    const newWords = selected.filter((w) => w.sm2State.repetitions === 0);
    const quizzedWords = selected.filter((w) => w.sm2State.repetitions > 0);
    return {
      total: selected.length,
      newWordsCount: newWords.length,
      quizzedWordsCount: quizzedWords.length,
    };
  }, [words, selectedWordIds]);

  // Xử lý xác nhận xóa từ vựng đã chọn khỏi sổ tay (Gọi DELETE /api/srs/items/{id})
  const handleConfirmDelete = useCallback(async () => {
    if (selectedWordIds.length === 0) return;
    const targetIds = [...selectedWordIds];
    const count = targetIds.length;

    const toastId = toast.loading(`Đang xóa ${count} từ vựng...`);
    try {
      const results = await Promise.allSettled(
        targetIds.map((id) => srsApi.deleteItem(id))
      );
      const successCount = results.filter((r) => r.status === "fulfilled").length;

      const nextDeleted = Array.from(new Set([...deletedCardIds, ...targetIds]));
      setDeletedCardIds(nextDeleted);
      const nextArchived = archivedCardIds.filter((id) => !targetIds.includes(id));
      setArchivedCardIds(nextArchived);

      try {
        localStorage.setItem("srs_deleted_card_ids", JSON.stringify(nextDeleted));
        localStorage.setItem("srs_archived_card_ids", JSON.stringify(nextArchived));
      } catch {}

      if (successCount > 0) {
        if (deleteSummary.quizzedWordsCount > 0 && deleteSummary.newWordsCount > 0) {
          toast.success(
            `Đã xóa ${successCount} từ vựng (${deleteSummary.newWordsCount} từ mới xóa cứng, ${deleteSummary.quizzedWordsCount} từ đã thi xóa mềm bảo toàn dữ liệu).`,
            { id: toastId, duration: 4000 }
          );
        } else if (deleteSummary.quizzedWordsCount > 0) {
          toast.success(
            `Đã xóa mềm ${successCount} từ vựng khỏi sổ tay (bảo toàn lịch sử thi và điểm số).`,
            { id: toastId, duration: 3500 }
          );
        } else {
          toast.success(`Đã xóa hoàn toàn ${successCount} từ mới lưu khỏi cơ sở dữ liệu.`, {
            id: toastId,
            duration: 3000,
          });
        }
      } else {
        const firstErr = (results[0] as PromiseRejectedResult)?.reason;
        toast.error(getApiErrorMessage(firstErr, "Không thể xóa từ vựng. Vui lòng thử lại!"), {
          id: toastId,
        });
      }
      setSelectedWordIds([]);
      setConfirmDeleteModal(false);
    } catch (err: any) {
      toast.error(getApiErrorMessage(err, "Lỗi khi xóa từ vựng."), { id: toastId });
      setConfirmDeleteModal(false);
    }
  }, [selectedWordIds, deletedCardIds, archivedCardIds, deleteSummary]);

  // Navigate to Flashcards Studio
  const handleStartFlashcards = useCallback(() => {
    let targetWords: SavedSrsWord[] = [];
    const pool = activeTab === "archived" ? archivedWords : activeWords;
    if (selectedWordIds.length > 0) {
      targetWords = (activeTab === "archived" ? archivedWords : words).filter((w) =>
        selectedWordIds.includes(w.id)
      );
    } else if (filteredWords.length > 0) {
      targetWords = filteredWords;
    } else {
      targetWords = pool;
    }

    if (targetWords.length === 0) {
      toast.error("Bạn chưa có từ vựng nào trong danh sách để ôn Flashcard!", {
        id: "srs-flashcards-empty",
      });
      return;
    }

    // Xác định các từ thực sự thuộc nhóm CẦN ÔN (isDue hoặc dueStatus: due_today | overdue)
    const dueWordIds = targetWords
      .filter((w) => w.isDue || w.dueStatus === "due_today" || w.dueStatus === "overdue")
      .map((w) => w.id);

    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem("srs_current_quiz_due_ids", JSON.stringify(dueWordIds));
      } catch {}
    }

    router.push(`/srs/flashcards?words=${targetWords.map((w) => w.id).join(",")}`);
  }, [selectedWordIds, filteredWords, words, activeWords, archivedWords, activeTab, router]);

  // Navigate to Smart Quiz directly (Hỗ trợ báo lỗi qua react-hot-toast cả khi ở trên và khi cuộn xuống dưới)
  const handleStartQuiz = useCallback(
    (mode: "exam" | "practice" = "exam", triggerPosition: "top" | "bottom" = "top") => {
      let targetWords: SavedSrsWord[] = [];
      const pool = activeTab === "archived" ? archivedWords : activeWords;
      if (selectedWordIds.length > 0) {
        targetWords = (activeTab === "archived" ? archivedWords : words).filter((w) =>
          selectedWordIds.includes(w.id)
        );
      } else if (filteredWords.length > 0) {
        targetWords = filteredWords;
      } else {
        targetWords = pool;
      }

      const toastPosition = triggerPosition === "bottom" ? "bottom-center" : "top-center";

      if (targetWords.length === 0) {
        toast.error("Bạn chưa có từ vựng nào trong danh sách để làm bài Quiz. Hãy lưu từ mới nhé!", {
          id: "srs-quiz-empty",
          position: toastPosition,
        });
        return;
      }

      // Đảm bảo mảng unique và tối đa 50 từ theo quy định của đề thi Backend
      const uniqueIds = Array.from(new Set(targetWords.map((w) => w.id))).slice(0, 50);

      if (uniqueIds.length < 2) {
        toast.error(
          `Cần chọn tối thiểu 2 từ vựng khác nhau để làm bài Quiz (hiện có ${uniqueIds.length} từ). Vui lòng tick chọn ít nhất 2 từ!`,
          {
            id: "srs-quiz-min-cards",
            position: toastPosition,
            duration: 4500,
            icon: "⚠️",
          }
        );
        return;
      }

      // Xác định các từ thực sự thuộc nhóm CẦN ÔN (isDue hoặc dueStatus: due_today | overdue)
      const dueWordIds = targetWords
        .filter((w) => w.isDue || w.dueStatus === "due_today" || w.dueStatus === "overdue")
        .map((w) => w.id);

      if (typeof window !== "undefined") {
        try {
          sessionStorage.setItem("srs_current_quiz_due_ids", JSON.stringify(dueWordIds));
        } catch {}
      }

      const params = new URLSearchParams();
      params.set("words", uniqueIds.join(","));
      if (dueWordIds.length > 0) {
        params.set("dueWords", dueWordIds.join(","));
      }
      params.set("mode", mode);
      params.set("status", activeTab);
      if (typeof window !== "undefined") {
        sessionStorage.setItem("srs_quiz_session_started", String(Date.now()));
        sessionStorage.removeItem("srs_quiz_cancelled_at");
        sessionStorage.removeItem("srs_quiz_cancelled_words");
      }
      router.push(`/srs/quiz?${params.toString()}`);
    },
    [selectedWordIds, filteredWords, words, activeWords, archivedWords, activeTab, router]
  );

  return (
    <div className="space-y-6 pb-36 pt-1 animate-in fade-in duration-300 w-full">
      {/* ── Banner chúc mừng & thông báo cập nhật chỉ số sau khi hoàn thành bài Quiz ── */}
      {quizCompletedInfo && (
        <div className="relative overflow-hidden p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-emerald-500/15 via-[#5B8267]/10 to-transparent border-2 border-emerald-500/30 shadow-xs flex items-start sm:items-center justify-between gap-4 animate-in fade-in slide-in-from-top-3 duration-500">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[#5B8267] text-white flex items-center justify-center font-bold text-xl shadow-md shadow-[#5B8267]/30 shrink-0">
              🎉
            </div>
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                  Hoàn thành xuất sắc bài Quiz SRS!
                </h4>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                  Đúng {quizCompletedInfo.correct}/{quizCompletedInfo.reviewed} câu ({quizCompletedInfo.accuracy}%)
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                Hệ thống SRS đã ghi nhận kết quả:{" "}
                {quizCompletedInfo.dueReviewed && quizCompletedInfo.dueReviewed > 0 ? (
                  <>
                    <strong className="text-emerald-700 dark:text-emerald-400">
                      Giảm {quizCompletedInfo.dueReviewed} từ cần ôn
                    </strong>{" "}
                    hôm nay, độ nhớ trung bình và tiến độ ghi nhớ đã được nâng cao bên dưới.
                  </>
                ) : (
                  <>
                    Độ nhớ trung bình và tiến độ ghi nhớ cho{" "}
                    <strong className="text-emerald-700 dark:text-emerald-400">
                      {quizCompletedInfo.reviewed} từ vựng
                    </strong>{" "}
                    đã được cập nhật bên dưới.
                  </>
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={dismissQuizBanner}
            className="w-8 h-8 rounded-xl bg-white/80 dark:bg-slate-800/80 hover:bg-white dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 flex items-center justify-center shrink-0 transition-colors shadow-2xs cursor-pointer"
            title="Đóng thông báo"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── Khu vực Phía Trên: Bên trái (Hero Chọn Từ Ưu Tiên 1 -> 2 -> 3 -> 4) | Bên phải (Khối gộp 4 chỉ số) ── */}
      <div className="flex flex-col lg:flex-row items-stretch justify-between gap-4">
        {/* BƯỚC 4 — CỘT TRÁI: Hero Section 3 Dòng Chạy Marquee (Cách 1: Trộn xen kẽ khi ít từ nhưng giữ màu viền đúng cấp độ của từng từ) */}
        {(() => {
          type WordTier = "leech" | "due" | "new";
          interface MarqueeWordEntry {
            word: SavedSrsWord;
            tier: WordTier;
          }

          // 1. Dòng 1 (Từ hay quên - Đỏ)
          const row1LeechWords = heroPriorityGroups[2];
          const row1Ids = new Set(row1LeechWords.map((w) => w.id));

          // 2. Phân tách Dòng 2 (Cần ôn) và Dòng 3 (Từ mới)
          const remainingDueWords = statusGroups.due.filter((w) => !row1Ids.has(w.id));
          const remainingRecentWords = statusGroups.recent.filter((w) => !row1Ids.has(w.id));

          let row2DueWords = remainingDueWords.filter(
            (w) => !remainingRecentWords.some((rw) => rw.id === w.id)
          );
          let row3NewWords = remainingRecentWords;

          if (row2DueWords.length === 0 && remainingDueWords.length > 1) {
            const splitIndex = Math.ceil(remainingDueWords.length / 2);
            row2DueWords = remainingDueWords.slice(0, splitIndex);
            const row2Ids = new Set(row2DueWords.map((w) => w.id));
            row3NewWords = activeWords.filter(
              (w) => !row1Ids.has(w.id) && !row2Ids.has(w.id)
            );
          } else {
            const row2Ids = new Set(row2DueWords.map((w) => w.id));
            row3NewWords = remainingRecentWords.filter((w) => !row2Ids.has(w.id));
          }

          const row2IdsSet = new Set(row2DueWords.map((w) => w.id));
          const getWordTier = (w: SavedSrsWord): WordTier => {
            if (row1Ids.has(w.id)) return "leech";
            if (row2IdsSet.has(w.id)) return "due";
            return "new";
          };

          // Cách 1: Nếu dòng có ít từ (1-5 từ), tự động trộn xen kẽ thêm các từ khác vào cho đủ hàng chạy phong phú,
          // nhưng MỖI TỪ GIỮ NGUYÊN MÀU VIỀN & NHÃN ĐÚNG CẤP ĐỘ CỦA NÓ
          const buildMixedMarqueeRow = (
            primaryWords: SavedSrsWord[],
            primaryTier: WordTier,
            fillerPool: SavedSrsWord[]
          ): MarqueeWordEntry[] => {
            const primaryEntries: MarqueeWordEntry[] = primaryWords.map((w) => ({
              word: w,
              tier: primaryTier,
            }));

            let combined: MarqueeWordEntry[] = [];
            if (primaryEntries.length >= 6) {
              combined = primaryEntries;
            } else if (primaryEntries.length > 0 && fillerPool.length > 0) {
              // Trộn xen kẽ: cứ mỗi 2-3 từ ghép thêm thì cài từ ưu tiên của dòng đó vào để luôn nổi bật mà không bị lặp sát nhau
              const fillers: MarqueeWordEntry[] = fillerPool
                .filter((fw) => !primaryWords.some((pw) => pw.id === fw.id))
                .map((fw) => ({
                  word: fw,
                  tier: getWordTier(fw),
                }));

              if (fillers.length === 0) {
                combined = primaryEntries;
              } else {
                let pIdx = 0;
                for (let i = 0; i < fillers.length; i++) {
                  if (i % 3 === 0) {
                    combined.push(primaryEntries[pIdx % primaryEntries.length]);
                    pIdx++;
                  }
                  combined.push(fillers[i]);
                }
              }
            } else if (primaryEntries.length > 0) {
              combined = primaryEntries;
            } else {
              combined = fillerPool.map((fw) => ({
                word: fw,
                tier: getWordTier(fw),
              }));
            }

            if (combined.length === 0) return [];
            let list = [...combined];
            while (list.length < 8) {
              list = [...list, ...combined];
            }
            return [...list, ...list];
          };

          const row1Marquee = buildMixedMarqueeRow(
            row1LeechWords,
            "leech",
            [...row2DueWords, ...row3NewWords]
          );
          const row2Marquee = buildMixedMarqueeRow(
            row2DueWords,
            "due",
            [...row3NewWords, ...row1LeechWords]
          );
          const row3Marquee = buildMixedMarqueeRow(
            row3NewWords,
            "new",
            [...row2DueWords.slice().reverse(), ...row1LeechWords]
          );

          // Render 1 thẻ từ vựng trên băng chuyền theo đúng màu viền cấp độ của từ đó
          const renderMarqueeChip = (entry: MarqueeWordEntry, key: string) => {
            const { word: item, tier } = entry;
            const isChecked = selectedWordIds.includes(item.id);

            const tierStyles =
              tier === "leech"
                ? isChecked
                  ? "bg-rose-50/95 dark:bg-rose-950/60 border-rose-500 ring-1 ring-rose-500/30"
                  : "bg-white dark:bg-slate-900 border-rose-400/95 dark:border-rose-700 hover:border-rose-500 hover:bg-rose-50/50"
                : tier === "due"
                ? isChecked
                  ? "bg-amber-50/95 dark:bg-amber-950/60 border-amber-500 ring-1 ring-amber-500/30"
                  : "bg-white dark:bg-slate-900 border-amber-400/90 dark:border-amber-700 hover:border-amber-500 hover:bg-amber-50/50"
                : isChecked
                ? "bg-indigo-50/95 dark:bg-indigo-950/60 border-indigo-500 ring-1 ring-indigo-500/30"
                : "bg-white dark:bg-slate-900 border-indigo-300/90 dark:border-indigo-700 hover:border-indigo-400 hover:bg-indigo-50/50";

            const wordTextColor =
              tier === "leech"
                ? "text-rose-950 dark:text-rose-100 group-hover:text-rose-600"
                : tier === "due"
                ? "text-[#2d3436] dark:text-white group-hover:text-amber-600"
                : "text-[#2d3436] dark:text-white group-hover:text-indigo-600";

            const meaningTextColor =
              tier === "leech"
                ? "text-rose-600/85 dark:text-rose-300/85"
                : tier === "due"
                ? "text-slate-500 dark:text-slate-400"
                : "text-indigo-600/80 dark:text-indigo-300/80";

            const tierTitle =
              tier === "leech"
                ? "[Từ hay quên]"
                : tier === "due"
                ? "[Cần ôn • Quá hạn & Tới hạn]"
                : "[Từ mới]";

            return (
              <div
                key={key}
                onClick={() => handleToggleSelect(item.id)}
                title={`${tierTitle} ${item.word} 【${item.reading}】 — ${item.meaning}`}
                className={cn(
                  "h-11 px-4 min-w-[90px] shrink-0 rounded-xl border-2 shadow-2xs hover:shadow-md transition-all flex items-center justify-center gap-2 text-center group cursor-pointer",
                  tierStyles
                )}
              >
                {tier === "leech" && (
                  <span className="text-xs leading-none shrink-0" title="Từ hay quên cần chú ý">
                    🔥
                  </span>
                )}
                <p
                  className={cn(
                    "text-xs sm:text-sm font-black font-japanese tracking-normal whitespace-nowrap transition-colors",
                    wordTextColor
                  )}
                >
                  {item.word}
                </p>
                <span
                  className={cn(
                    "text-[11px] font-medium whitespace-nowrap hidden sm:inline",
                    meaningTextColor
                  )}
                >
                  {item.meaning}
                </span>
              </div>
            );
          };

          return (
            <div className="flex-1 min-w-0 lg:h-[316px] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-3 overflow-hidden">
              {/* 1. Header cố định chiều cao + Chú thích màu 3 dòng (Bỏ dấu ngoặc số đếm, Từ mới dùng màu Indigo như bên dưới) */}
              <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-[#5B8267] text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Flame className="w-4 h-4 fill-current" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-extrabold text-[#2d3436] dark:text-white leading-tight truncate">
                      Ôn tập từ vựng SRS
                    </h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      Nhấn trực tiếp vào từ vựng trên 3 dòng ưu tiên bên dưới để chọn ôn tập
                    </p>
                  </div>
                </div>

                {/* Chú thích 3 dòng tương ứng 3 cấp độ (Không để số trong ngoặc, Từ mới dùng màu Indigo của bên dưới) */}
                <div className="flex items-center gap-2 flex-wrap shrink-0 text-[11px] font-bold">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    Từ hay quên
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    Cần ôn • Quá hạn &amp; Tới hạn
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200/90 dark:border-indigo-800/60">
                    <span className="w-2 h-2 rounded-full bg-indigo-500" />
                    Từ mới
                  </span>
                </div>
              </div>

              {/* 2. Khung 3 Dòng Chạy Marquee Cố Định Chiều Cao (Áp dụng Cách 1: trộn xen kẽ nhưng giữ màu viền từng từ) */}
              <div className="flex-1 min-h-0 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 px-2 py-3 flex flex-col justify-between gap-2.5 overflow-hidden">
                <div className="relative w-full h-full flex flex-col justify-between overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]">
                  {/* DÒNG 1 (Trên đầu): Ưu tiên Từ hay quên (Viền Đỏ 🔥, trộn xen kẽ từ cần ôn nếu chỉ có 1-2 từ) */}
                  {row1Marquee.length > 0 && (
                    <div
                      className="flex items-center gap-2.5 animate-marquee hover:[animation-play-state:paused] cursor-grab active:cursor-grabbing"
                      style={{ animationDuration: "48s" }}
                    >
                      {row1Marquee.map((entry, idx) =>
                        renderMarqueeChip(entry, `hero-r1-${entry.word.id}-${idx}`)
                      )}
                    </div>
                  )}

                  {/* DÒNG 2 (Thứ 2): Từ cần ôn • Quá hạn & Tới hạn (Viền Cam/Vàng) */}
                  {row2Marquee.length > 0 && (
                    <div
                      className="flex items-center gap-2.5 animate-marquee hover:[animation-play-state:paused] cursor-grab active:cursor-grabbing"
                      style={{ animationDuration: "56s" }}
                    >
                      {row2Marquee.map((entry, idx) =>
                        renderMarqueeChip(entry, `hero-r2-${entry.word.id}-${idx}`)
                      )}
                    </div>
                  )}

                  {/* DÒNG 3 (Dưới cùng): Từ mới (Viền Indigo đồng bộ với nút Từ mới bên dưới) */}
                  {row3Marquee.length > 0 && (
                    <div
                      className="flex items-center gap-2.5 animate-marquee hover:[animation-play-state:paused] cursor-grab active:cursor-grabbing"
                      style={{ animationDuration: "52s" }}
                    >
                      {row3Marquee.map((entry, idx) =>
                        renderMarqueeChip(entry, `hero-r3-${entry.word.id}-${idx}`)
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {/* Khối Gộp 4 Chỉ Số Thống Kê (Nằm gọn bên phải, đồng bộ cố định chiều cao lg:h-[316px] với bên trái) */}
        <div className="w-full lg:w-[400px] xl:w-[440px] lg:h-[316px] shrink-0 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-3.5 sm:p-4 shadow-xs flex flex-col justify-between gap-2.5 overflow-hidden">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center">
                <BarChart3 className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs sm:text-sm font-black text-slate-800 dark:text-slate-100">
                Tổng quan chỉ số ôn tập
              </span>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
              Tổng: {effectiveTotalActive} từ
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {/* Ô 1: Cần ôn hôm nay */}
            {(() => {
              const hasOverdue = effectiveOverdueCount > 0 && effectiveDueCount > 0;
              return (
                <div
                  onClick={() => {
                    setActiveTab("due");
                    wordListRef.current?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className={cn(
                    "rounded-2xl border p-3 flex flex-col justify-between gap-1.5 transition-all cursor-pointer",
                    hasOverdue
                      ? "bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/60 hover:border-rose-300"
                      : "bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/60 hover:border-amber-300"
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={cn(
                        "text-[11px] font-bold uppercase tracking-wide truncate",
                        hasOverdue ? "text-rose-800 dark:text-rose-300" : "text-amber-800 dark:text-amber-300"
                      )}
                    >
                      Cần ôn hôm nay
                    </span>
                    {hasOverdue ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                    ) : (
                      <Flame className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 fill-current shrink-0" />
                    )}
                  </div>

                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span
                      className={cn(
                        "text-2xl font-black font-mono leading-none",
                        hasOverdue ? "text-rose-900 dark:text-rose-200" : "text-amber-900 dark:text-amber-200"
                      )}
                    >
                      {animatedDueCount}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      từ
                    </span>

                    {(todayDueReviewedCount > 0 ||
                      (quizCompletedInfo?.dueReviewed && quizCompletedInfo.dueReviewed > 0)) ? (
                      <span
                        className={cn(
                          "px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 inline-flex items-center gap-0.5",
                          isCountAnimating && "animate-bounce"
                        )}
                      >
                        <ArrowDown className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                        -{todayDueReviewedCount || quizCompletedInfo?.dueReviewed}
                      </span>
                    ) : hasOverdue ? (
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500 text-white">
                        +{effectiveOverdueCount} trễ
                      </span>
                    ) : null}
                  </div>

                  <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                    {hasOverdue
                      ? `Có ${effectiveOverdueCount} từ quá hạn cần gấp`
                      : effectiveDueCount > 0
                      ? `Còn ${effectiveDueCount} từ đến hạn`
                      : "Đã hoàn tất hôm nay"}
                  </p>
                </div>
              );
            })()}

            {/* Ô 2: Tỉ lệ nhớ thực tế (30 ngày) */}
            <div className="rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 p-3 flex flex-col justify-between gap-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wide truncate">
                  Tỉ lệ nhớ (30d)
                </span>
                <BarChart3 className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400 shrink-0" />
              </div>

              <div>
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="text-2xl font-black font-mono leading-none text-slate-900 dark:text-white">
                    {animatedAvgRetention}%
                  </span>
                  {deltas.retentionDiff > 0 ? (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 inline-flex items-center gap-0.5">
                      <ArrowUp className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                      +{deltas.retentionDiff}%
                    </span>
                  ) : deltas.retentionDiff < 0 ? (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-700 inline-flex items-center gap-0.5">
                      <ArrowDown className="w-2.5 h-2.5 text-rose-600 shrink-0" />
                      {deltas.retentionDiff}%
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                      {animatedAvgRetention >= 80 ? "Rất tốt" : animatedAvgRetention >= 50 ? "Khá" : "Cần rèn"}
                    </span>
                  )}
                </div>

                <div className="w-full h-1 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden mt-1.5">
                  <div
                    className="h-full bg-[#5B8267] rounded-full transition-all duration-700"
                    style={{ width: `${Math.min(100, Math.max(0, animatedAvgRetention))}%` }}
                  />
                </div>
              </div>

              <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                {dashboardMetrics && dashboardMetrics.totalReviewsLast30Days > 0
                  ? `Đúng ${dashboardMetrics.successfulReviewsLast30Days}/${dashboardMetrics.totalReviewsLast30Days} lượt ôn`
                  : "Mục tiêu chuẩn > 80%"}
              </p>
            </div>

            {/* Ô 3: Từ hay quên (Leech) */}
            {(() => {
              const hasLeech = effectiveLeechCount > 0;
              return (
                <div
                  onClick={() => {
                    if (hasLeech) {
                      setSearchQuery("Cần củng cố");
                      wordListRef.current?.scrollIntoView({ behavior: "smooth" });
                    }
                  }}
                  className={cn(
                    "rounded-2xl border p-3 flex flex-col justify-between gap-1.5 transition-all",
                    hasLeech
                      ? "bg-rose-50/60 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/60 cursor-pointer hover:border-rose-300"
                      : "bg-slate-50/80 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-800"
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={cn(
                        "text-[11px] font-bold uppercase tracking-wide truncate",
                        hasLeech ? "text-rose-700 dark:text-rose-300" : "text-slate-600 dark:text-slate-300"
                      )}
                    >
                      Từ hay quên
                    </span>
                    <AlertTriangle
                      className={cn(
                        "w-3.5 h-3.5 shrink-0",
                        hasLeech ? "text-rose-600 dark:text-rose-400" : "text-slate-400"
                      )}
                    />
                  </div>

                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span
                      className={cn(
                        "text-2xl font-black font-mono leading-none",
                        hasLeech ? "text-rose-900 dark:text-rose-200" : "text-slate-900 dark:text-white"
                      )}
                    >
                      {animatedLeechCount}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      từ
                    </span>
                    {hasLeech ? (
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white">
                        Cảnh báo
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                        Tối ưu
                      </span>
                    )}
                  </div>

                  <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                    {hasLeech ? "Bấm để lọc & ôn kỹ lại" : "Không có từ bị kẹt"}
                  </p>
                </div>
              );
            })()}

            {/* Ô 4: Mức độ thành thạo */}
            <div
              onClick={() => {
                setActiveTab("mastered");
                wordListRef.current?.scrollIntoView({ behavior: "smooth" });
              }}
              className="rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-800 p-3 flex flex-col justify-between gap-1.5 transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wide truncate">
                  Thành thạo
                </span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              </div>

              <div>
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="text-2xl font-black font-mono leading-none text-emerald-600 dark:text-emerald-400">
                    {animatedMasteryRate}%
                  </span>
                  <span className="text-[10.5px] text-slate-400 font-mono">
                    ({animatedMasteredCount}/{effectiveTotalActive})
                  </span>
                  {deltas.masteredDiff > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 inline-flex items-center">
                      +{deltas.masteredDiff}
                    </span>
                  )}
                </div>

                <div className="w-full h-1 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden mt-1.5">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all duration-700"
                    style={{ width: `${Math.min(100, Math.max(0, animatedMasteryRate))}%` }}
                  />
                </div>
              </div>

              <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                Nhớ vững chu kỳ &gt; 21 ngày
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Banner Bài Thi Quiz Dở Dang (InProgress) ── */}
      {activeQuizAttemptId && (
        <div className="rounded-2xl p-4 sm:p-5 bg-gradient-to-r from-emerald-500/10 via-amber-500/10 to-transparent dark:from-emerald-950/40 dark:via-amber-950/20 dark:to-transparent border border-emerald-300/80 dark:border-emerald-700/60 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all duration-300">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#5B8267]/20 text-[#5B8267] dark:bg-emerald-500/20 dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-2xs">
              <BrainCircuit className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  Bạn đang có một bài thi Quiz chưa hoàn tất
                </h4>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267] text-white shadow-2xs">
                  Đang diễn ra (60 phút)
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                Tiến trình làm bài của bạn đang được lưu. Bạn có thể tiếp tục làm ngay hoặc hủy bài để tạo bài mới.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href={activeQuizAttemptId ? `/srs/quiz?attemptId=${activeQuizAttemptId}` : "/srs/quiz"}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold shadow-md shadow-[#5B8267]/25 transition-all hover:scale-105 active:scale-95 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Tiếp tục làm bài thi</span>
            </Link>
            <button
              type="button"
              onClick={handleCancelActiveQuiz}
              disabled={isCancellingActiveQuiz}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-700 dark:text-slate-200 hover:text-rose-600 dark:hover:text-rose-400 border border-slate-200 dark:border-slate-700 hover:border-rose-300 text-xs font-bold transition-all cursor-pointer shadow-2xs disabled:opacity-50"
            >
              {isCancellingActiveQuiz ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Trash2 className="w-3.5 h-3.5" />
              )}
              <span>Hủy bài dở dang</span>
            </button>
          </div>
        </div>
      )}

      {/* ── 3. Word List Management & Study Launcher ──────── */}
      <div
        ref={wordListRef}
        className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden transition-all duration-300"
      >
        {/* Sổ tay từ vựng Section Header */}
        <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#5B8267]/10 text-[#5B8267] dark:bg-emerald-500/20 dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-xs">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  Danh mục từ vựng trong sổ tay ôn tập
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  {activeTab === "archived" ? `${archivedWords.length} từ lưu trữ` : `${stats.total} từ vựng`}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Tích chọn các từ vựng cụ thể bên dưới để bắt đầu học với Flashcard hoặc làm bài Quiz trắc nghiệm.
              </p>
            </div>
          </div>
        </div>

        {/* Permanent Word List Content Area (Luôn mở cố định) */}
        <div className="p-4 sm:p-6 space-y-4">
          {/* Filter Toolbar */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3.5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  {/* Filter Tabs */}
                  <div className="flex flex-wrap items-center gap-1.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                    {[
                      { id: "all", label: "Tất cả", count: stats.total, icon: Layers },
                      { id: "due", label: "Cần ôn", count: stats.dueCount, icon: Flame, color: "text-amber-500 fill-amber-500" },
                      { id: "overdue", label: "Quá hạn", count: stats.overdueCount, icon: AlertTriangle, color: "text-rose-500", highlight: stats.overdueCount > 0 },
                      { id: "learning", label: "Đang học", count: stats.learningCount, icon: BookOpen, color: "text-sky-500" },
                      { id: "mastered", label: "Ôn tập", count: stats.masteredCount, icon: CheckCircle2, color: "text-emerald-500" },
                      { id: "archived", label: "Lưu trữ", count: stats.archivedCount, icon: Archive, color: "text-slate-500" },
                      { id: "recent", label: "Từ mới", count: stats.recentCount, icon: Sparkles, color: "text-indigo-500" },
                    ].map((tab) => {
                      const isActive = activeTab === tab.id;
                      const Icon = tab.icon;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveTab(tab.id as FilterTab)}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                            isActive
                              ? "bg-[#5B8267] text-white shadow-xs shadow-[#5B8267]/30 scale-[1.02]"
                              : tab.highlight
                              ? "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60 hover:bg-rose-100"
                              : "bg-slate-100/90 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 hover:text-slate-900 dark:hover:text-white"
                          }`}
                        >
                          <Icon className={`w-3.5 h-3.5 ${isActive ? "text-white" : tab.color || "text-slate-500"}`} />
                          <span>{tab.label}</span>
                          <span
                            className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                              isActive
                                ? "bg-white/20 text-white"
                                : tab.highlight
                                ? "bg-rose-500 text-white"
                                : "bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 shadow-2xs"
                            }`}
                          >
                            {tab.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Multi-field Intelligent Search Box */}
                  <div className="relative w-full lg:w-80 shrink-0">
                    <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Tìm Hán tự, Romaji, nghĩa, Anime..."
                      className="w-full pl-9 pr-8 py-2.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 border border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-900 focus:border-[#5B8267] focus:ring-2 focus:ring-[#5B8267]/20 focus:outline-none transition-all shadow-2xs font-medium"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer p-0.5 rounded hover:bg-slate-200/50"
                        title="Xóa từ khóa"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Cross-tab search notification banner */}
                {searchQuery.trim() && filteredWords.length === 0 && allTabMatchCount > 0 && activeTab !== "all" && (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-800 dark:text-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2 animate-in fade-in duration-200">
                    <span>
                      Không tìm thấy từ khóa &quot;<strong>{searchQuery}</strong>&quot; trong tab hiện tại, nhưng có <strong>{allTabMatchCount} từ</strong> phù hợp trong toàn bộ sổ tay.
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab("all")}
                      className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0 transition-colors cursor-pointer self-start sm:self-auto"
                    >
                      Xem tất cả ({allTabMatchCount}) ➔
                    </button>
                  </div>
                )}

                {/* Quick Presets & Batch Actions */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Chọn tất cả từ đang lọc */}
                    <button
                      type="button"
                      onClick={handleSelectFiltered}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold border border-slate-200 dark:border-slate-700 transition-all cursor-pointer shadow-2xs active:scale-95"
                      title="Chọn tất cả các từ đang hiển thị trên bảng theo bộ lọc / tìm kiếm hiện tại"
                    >
                      <Check className="w-3.5 h-3.5 text-[#5B8267]" />
                      <span>Chọn từ đang lọc ({filteredWords.length})</span>
                    </button>

                    {/* Chọn từ cần ôn */}
                    <button
                      type="button"
                      onClick={handleSelectDueWords}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-950/60 text-amber-800 dark:text-amber-400 font-bold border border-amber-200/90 dark:border-amber-800/60 transition-all cursor-pointer shadow-2xs active:scale-95"
                    >
                      <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      <span>Chọn cần ôn ({stats.dueCount})</span>
                    </button>

                    {/* Chọn từ mới lưu */}
                    <button
                      type="button"
                      onClick={handleSelectRecentWords}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 font-bold border border-indigo-200/90 dark:border-indigo-900/60 transition-all cursor-pointer shadow-2xs active:scale-95"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Chọn từ mới ({stats.recentCount})</span>
                    </button>

                    {/* Chọn từ đang học */}
                    {stats.learningCount > 0 && (
                      <button
                        type="button"
                        onClick={handleSelectLearningWords}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/40 dark:hover:bg-sky-950/60 text-sky-700 dark:text-sky-400 font-bold border border-sky-200/90 dark:border-sky-900/60 transition-all cursor-pointer shadow-2xs active:scale-95"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-sky-500" />
                        <span>Chọn đang học ({stats.learningCount})</span>
                      </button>
                    )}

                    {/* Chọn từ ôn tập */}
                    {stats.masteredCount > 0 && (
                      <button
                        type="button"
                        onClick={handleSelectMasteredWords}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-bold border border-emerald-200/90 dark:border-emerald-900/60 transition-all cursor-pointer shadow-2xs active:scale-95"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Chọn ôn tập ({stats.masteredCount})</span>
                      </button>
                    )}

                    {selectedWordIds.length > 0 && (
                      <button
                        type="button"
                        onClick={handleDeselectAll}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer font-medium"
                      >
                        <X className="w-3 h-3" />
                        <span>Bỏ chọn ({selectedWordIds.length})</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-3 ml-auto text-slate-500 dark:text-slate-400">
                    <span>
                      Hiển thị: <strong className="text-slate-800 dark:text-slate-200 font-bold">{filteredWords.length}</strong> / {activeTab === "archived" ? archivedWords.length : stats.total} từ
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 font-bold">
                      Đang chọn: {selectedWordIds.length} từ
                    </span>
                  </div>
                </div>
              </div>

              {/* Word Rows List */}
              {isLoading ? (
                <div className="space-y-3 py-4">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className="h-16 rounded-2xl bg-slate-100 dark:bg-slate-800/60 animate-pulse border border-slate-200/50 dark:border-slate-800"
                    />
                  ))}
                </div>
              ) : loadError && words.length === 0 ? (
                <div className="text-center py-16 bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/50 rounded-2xl space-y-3 p-6">
                  <div className="w-12 h-12 mx-auto rounded-full bg-rose-50 dark:bg-rose-950/40 flex items-center justify-center text-rose-500">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
                    Không thể tải dữ liệu từ máy chủ
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    {loadError}
                  </p>
                  <button
                    type="button"
                    onClick={fetchSrsCards}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#5B8267] text-white text-xs font-bold hover:bg-[#4a6b54] transition-colors cursor-pointer shadow-2xs"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Thử lại</span>
                  </button>
                </div>
              ) : words.length === 0 ? (
                <div className="text-center py-20 bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl space-y-4 p-8 max-w-lg mx-auto shadow-2xs">
                  <div className="w-16 h-16 mx-auto rounded-3xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/60 flex items-center justify-center text-[#5B8267]">
                    <BookOpen className="w-8 h-8" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                      Sổ tay từ vựng của bạn chưa có dữ liệu
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                      Sổ tay SRS của bạn hiện tại đang trống. Khi xem video hoặc học bài, hãy bấm nút <strong>&quot;Lưu vào sổ tay&quot;</strong> để hệ thống tạo thẻ học và lên lịch ôn tập cho bạn nhé!
                    </p>
                  </div>
                  <Link
                    href="/video_library"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold shadow-md shadow-[#5B8267]/25 transition-all hover:-translate-y-0.5"
                  >
                    <Layers className="w-4 h-4" />
                    <span>Khám phá video bài học ngay</span>
                  </Link>
                </div>
              ) : filteredWords.length === 0 ? (
                <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center">
                    {activeTab === "recent" ? (
                      <Sparkles className="w-6 h-6 text-indigo-400" />
                    ) : activeTab === "learning" ? (
                      <BookOpen className="w-6 h-6 text-sky-400" />
                    ) : activeTab === "overdue" ? (
                      <AlertTriangle className="w-6 h-6 text-rose-500" />
                    ) : activeTab === "archived" ? (
                      <Archive className="w-6 h-6 text-slate-400" />
                    ) : activeTab === "due" || activeTab === "due_today" ? (
                      <CheckCircle2 className="w-6 h-6 text-[#5B8267]" />
                    ) : (
                      <Search className="w-6 h-6" />
                    )}
                  </div>
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {searchQuery
                      ? `Không tìm thấy từ vựng nào phù hợp với "${searchQuery}"`
                      : activeTab === "recent"
                      ? "Không có từ mới nào đang chờ ôn tập"
                      : activeTab === "learning"
                      ? "Chưa có từ vựng nào trong danh sách đang học (1-2 lần đúng)"
                      : activeTab === "due_today"
                      ? "Tuyệt vời! Không có từ vựng nào đến hạn ôn hôm nay"
                      : activeTab === "overdue"
                      ? "Tuyệt vời! Bạn không có từ vựng nào bị quá hạn ôn tập"
                      : activeTab === "due"
                      ? "Tuyệt vời! Không có từ vựng nào đến hạn ôn hôm nay"
                      : activeTab === "mastered"
                      ? "Chưa có từ vựng nào đạt mốc ôn tập (≥ 3 lần ôn)"
                      : activeTab === "archived"
                      ? "Chưa có từ vựng nào trong mục Lưu trữ"
                      : "Không có từ vựng nào trong mục này"}
                  </p>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    {searchQuery
                      ? "Hãy thử xóa từ khóa tìm kiếm hoặc chọn tab khác."
                      : activeTab === "recent"
                      ? "Tất cả các từ vựng bạn lưu đã được đưa vào lộ trình ôn tập (đã làm Quiz ít nhất 1 lần). Hãy xem video để khám phá và lưu thêm từ mới nhé!"
                      : activeTab === "learning"
                      ? "Các từ đang học ngắn hạn (1-2 lần đúng hoặc làm sai rớt về) sẽ nằm ở đây cho đến khi bạn làm đúng đủ 3 lần để chuyển sang phần Ôn tập."
                      : activeTab === "overdue"
                      ? "Các từ bị quá hạn ôn sẽ xuất hiện tại đây để bạn ưu tiên ôn tập trước nhằm tránh quên lãng kiến thức."
                      : activeTab === "archived"
                      ? "Các từ bị tạm hoãn sẽ được lưu tại đây và không xuất hiện trong bài thi Quiz. Bạn có thể bấm Khôi phục bất cứ lúc nào."
                      : activeTab === "due" || activeTab === "due_today"
                      ? "Bạn đã hoàn thành tốt các chu kỳ ôn tập. Hãy quay lại vào ngày mai hoặc luyện tập thêm từ mới."
                      : "Hãy chọn tab khác hoặc xem thêm bài học."}
                  </p>
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-200 transition-colors cursor-pointer mt-2"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Xóa bộ lọc tìm kiếm</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  {/* Table Column Headers (Desktop Grid & Mobile Flex) */}
                  <div className="hidden lg:grid grid-cols-12 gap-3 sm:gap-4 px-4 py-2 bg-slate-100/70 dark:bg-slate-800/40 rounded-xl text-xs font-semibold text-slate-400 uppercase tracking-wider items-center">
                    <span className="col-span-4">
                      Từ vựng &amp; Phiên âm ({filteredWords.length})
                    </span>
                    <span className="col-span-3 text-left pl-3">
                      Nguồn trích dẫn Video
                    </span>
                    <div className="col-span-2 flex items-center justify-center">
                      <button
                        type="button"
                        onClick={toggleCycleSort}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg hover:bg-white dark:hover:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-[#5B8267] dark:hover:text-emerald-400 transition-all cursor-pointer shadow-2xs group"
                        title={`Sắp xếp: ${sortCycleOrder === "asc" ? "Gần tới ngày ➔ Nhiều ngày (Bấm để đảo chiều)" : "Nhiều ngày ➔ Gần tới ngày (Bấm để đảo chiều)"}`}
                      >
                        <span>Chu kỳ ôn</span>
                        {sortCycleOrder === "asc" ? (
                          <ArrowDownWideNarrow className="w-3.5 h-3.5 text-[#5B8267] transition-transform group-hover:scale-110" />
                        ) : (
                          <ArrowUpNarrowWide className="w-3.5 h-3.5 text-[#5B8267] transition-transform group-hover:scale-110" />
                        )}
                        <span className="text-[9.5px] font-bold text-[#5B8267] dark:text-emerald-400 bg-[#5B8267]/10 dark:bg-[#5B8267]/20 px-1.5 py-0.2 rounded hidden xl:inline">
                          {sortCycleOrder === "asc" ? "Gần tới" : "Xa ngày"}
                        </span>
                      </button>
                    </div>
                    <span className="col-span-2 text-center">
                      Trạng thái
                    </span>
                    <span className="col-span-1 text-center">
                      Phát âm
                    </span>
                  </div>

                  <div className="flex lg:hidden items-center justify-between px-4 py-2 bg-slate-100/70 dark:bg-slate-800/40 rounded-xl text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    <div className="flex items-center gap-2">
                      <span>Từ vựng ({filteredWords.length})</span>
                      <button
                        type="button"
                        onClick={toggleCycleSort}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                        title="Đổi chiều sắp xếp chu kỳ ôn"
                      >
                        <span>Chu kỳ</span>
                        {sortCycleOrder === "asc" ? (
                          <ArrowDownWideNarrow className="w-3 h-3 text-[#5B8267]" />
                        ) : (
                          <ArrowUpNarrowWide className="w-3 h-3 text-[#5B8267]" />
                        )}
                      </button>
                    </div>
                    <div className="flex items-center gap-4">
                      <span>Trạng thái</span>
                      <span>Nghe</span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {filteredWords.map((word, idx) => (
                      <SrsWordListRow
                        key={word.id}
                        word={word}
                        index={idx}
                        isSelected={selectedWordIds.includes(word.id)}
                        onToggleSelect={handleToggleSelect}
                        onPreviewVideo={handleOpenPreviewVideo}
                        onSuspend={handleSuspendSingleWord}
                        onResume={handleResumeSingleWord}
                        isArchived={activeTab === "archived" || word.status === "Suspended"}
                      />
                    ))}
                  </div>
                </div>
              )}
        </div>
      </div>

      {/* ── Floating Action Bar (Chỉ hiện lên khi có từ vựng được chọn) ── */}
      {selectedWordIds.length > 0 && (
        <div className="fixed bottom-3 sm:bottom-4 left-3 right-3 md:left-[96px] md:right-6 lg:left-[112px] lg:right-8 xl:left-[120px] xl:right-10 z-40 transition-all duration-300 animate-in fade-in slide-in-from-bottom-4">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 p-3.5 sm:p-4 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 shadow-2xl shadow-slate-950/15 dark:shadow-black/60 ring-1 ring-slate-900/5 dark:ring-white/10">
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <span className="w-10 h-10 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] font-black text-sm flex items-center justify-center shrink-0 font-mono">
                {selectedWordIds.length}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    Đã chọn {selectedWordIds.length} từ vựng để bắt đầu học
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedWordIds([])}
                    className="text-xs text-slate-500 hover:text-red-500 dark:text-slate-400 dark:hover:text-red-400 underline underline-offset-2 transition-colors cursor-pointer shrink-0 ml-1"
                  >
                    Bỏ chọn
                  </button>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  Bấm chọn 1 trong 2 phương thức ôn tập để bắt đầu ngay:
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5 w-full sm:w-auto shrink-0 flex-wrap">
              <button
                type="button"
                onClick={handleArchiveSelected}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer shadow-xs active:scale-95"
                title={activeTab === "archived" ? "Khôi phục về danh mục học tập" : "Lưu trữ các từ đã chọn"}
              >
                {activeTab === "archived" ? (
                  <>
                    <ArchiveRestore className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Khôi phục</span>
                  </>
                ) : (
                  <>
                    <Archive className="w-4 h-4 text-slate-500" />
                    <span>Lưu trữ</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setConfirmDeleteModal(true)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-rose-700 dark:text-rose-300 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 transition-all cursor-pointer shadow-xs active:scale-95"
                title="Xóa các từ đã chọn khỏi sổ tay"
              >
                <Trash2 className="w-4 h-4 text-rose-500" />
                <span>Xóa</span>
              </button>

              <button
                type="button"
                onClick={handleStartFlashcards}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-slate-800 dark:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer shadow-xs active:scale-95"
              >
                <BookOpen className="w-4 h-4 text-[#5B8267]" />
                <span>Ôn Flashcard ({selectedWordIds.length})</span>
              </button>

              <button
                type="button"
                onClick={() => handleStartQuiz("exam", "bottom")}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-white bg-[#5B8267] hover:bg-[#4a6b54] shadow-md shadow-[#5B8267]/25 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              >
                <BrainCircuit className="w-4 h-4" />
                <span>Làm bài Quiz ({selectedWordIds.length})</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal Xem Nhanh Clip Video Ngữ Cảnh (Render bằng Portal vào document.body để che phủ 100% màn hình, không bị lỗi đè bởi Banner hay Sidebar) ── */}
      {isMounted && previewWord && currentClip && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewWord(null)}
          className="fixed inset-0 z-[9999] w-screen h-screen bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-5xl xl:max-w-[1140px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl flex flex-col space-y-3.5 p-4 sm:p-5 animate-in zoom-in-95 duration-200 my-auto"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center shrink-0">
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                      Trích đoạn video ngữ cảnh Anime
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/30 shrink-0">
                      Video {currentClipIndex + 1}/{activeClips.length}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {currentClip.videoTitle} • Mốc thời gian:{" "}
                    <strong className="text-amber-500">{currentClip.timestamp}</strong>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPreviewWord(null)}
                className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0 ml-2"
                title="Đóng cửa sổ (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Bố cục 2 cột ngang bằng chiều cao: Bên trái (Video + Phụ đề ngoài video + Ý nghĩa) | Bên phải (Bộ sưu tập video ngữ cảnh) */}
            <div className="flex flex-col lg:flex-row gap-3.5 items-stretch min-h-0">
              {/* CỘT TRÁI: Trình phát Video + Phụ đề ngoài video + Khung Ý nghĩa từ vựng */}
              <div className="flex-1 min-w-0 flex flex-col justify-between gap-2.5">
                <div className="relative group/player">
                  <EmbeddedVideoClip
                    key={currentClip.id || `${previewWord.id}-${currentClipIndex}`}
                    clip={currentClip}
                    context={{
                      videoId: currentClip.id || previewWord.videoId || "default-video",
                      videoTitle: currentClip.videoTitle,
                      timestamp: currentClip.timestamp,
                      videoThumbnail: currentClip.videoThumbnail,
                      videoSrc: currentClip.videoUrl,
                      savedText:
                        currentClip.subtitleJp ||
                        `「${previewWord.word}」xuất hiện trong phân đoạn hội thoại Anime này.`,
                      targetWord: previewWord.word,
                    }}
                    targetWord={previewWord.word}
                    autoPlay={false}
                  />
                </div>

                {/* Phần Ý nghĩa từ vựng chia theo bên cột Video (đã bỏ dòng Lịch sử ôn) */}
                <div className="px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                        {previewWord.word}
                      </span>
                      {previewWord.reading && previewWord.reading !== previewWord.word && (
                        <span className="text-xs font-semibold text-[#5B8267] dark:text-emerald-400">
                          ({previewWord.reading})
                        </span>
                      )}
                      {previewWord.romaji &&
                        previewWord.romaji !== previewWord.reading &&
                        previewWord.romaji !== previewWord.word && (
                          <span className="text-xs font-semibold text-slate-500">
                            {previewWord.romaji}
                          </span>
                        )}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                      Ý nghĩa: <strong className="text-slate-900 dark:text-white">{previewWord.meaning}</strong>
                    </p>
                  </div>

                  <Link
                    href={`/watch/${(currentClip as any).videoId || previewWord.videoId}`}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#5B8267] hover:bg-[#4a6b54] transition-all cursor-pointer shadow-xs shrink-0 self-start sm:self-auto"
                  >
                    <span>Xem đầy đủ tập phim</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {/* CỘT PHẢI: Kéo khung Bộ sưu tập cao ngang bằng 100% với cột bên trái (từ đỉnh video xuống đáy khung Ý nghĩa) */}
              <div className="w-full lg:w-[330px] xl:w-[360px] shrink-0 lg:relative">
                <aside className="w-full lg:absolute lg:inset-0 h-full max-h-[380px] lg:max-h-none bg-slate-50/50 dark:bg-slate-800/30 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-3 sm:p-3.5 flex flex-col overflow-hidden">
                  {/* Header cột phải */}
                  <div className="pb-2.5 border-b border-slate-200/70 dark:border-slate-800 space-y-1.5 shrink-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-6 h-6 rounded-lg bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center shrink-0">
                          <Video className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                          Bộ sưu tập video ngữ cảnh
                        </span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 shrink-0">
                        {activeClips.length} video
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-0.5">
                      <span className="text-xs font-mono font-medium text-slate-500 dark:text-slate-400">
                        Clip {currentClipIndex + 1}/{activeClips.length}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={currentClipIndex === 0}
                          onClick={handlePrevClip}
                          title="Video trước (←)"
                          className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={currentClipIndex === activeClips.length - 1}
                          onClick={handleNextClip}
                          title="Video tiếp theo (→)"
                          className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Danh sách thẻ Video */}
                  <div className="flex-1 min-h-0 overflow-y-auto pt-3 pr-0.5 space-y-3 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
                    {activeClips.map((clip, idx) => {
                      const isSelected = idx === currentClipIndex;
                      return (
                        <button
                          key={clip.id || idx}
                          type="button"
                          onClick={() => setCurrentClipIndex(idx)}
                          className={`relative group w-full rounded-2xl p-3 text-left transition-all duration-200 flex flex-col justify-between cursor-pointer ${
                            isSelected
                              ? "border-2 border-[#5B8267] bg-[#5B8267]/5 dark:bg-[#5B8267]/10 shadow-xs"
                              : "border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                          }`}
                        >
                          {/* Thumbnail Preview */}
                          <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-slate-950 mb-2.5 border border-slate-200/70 dark:border-slate-800 flex items-center justify-center">
                            {clip.videoThumbnail ? (
                              <img
                                src={clip.videoThumbnail}
                                alt={clip.videoTitle}
                                className="w-full h-full object-fill"
                                onError={(e) => {
                                  (e.target as HTMLElement).style.display = "none";
                                }}
                              />
                            ) : null}

                            {/* Timestamp badge */}
                            <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-black/80 text-white backdrop-blur-xs">
                              {clip.timestamp}
                            </span>
                          </div>

                          {/* Clip Meta */}
                          <div className="space-y-1 min-w-0 w-full">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                Cảnh {idx + 1}
                              </span>
                            </div>

                            <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2 group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 transition-colors">
                              {clip.seriesTitle || clip.videoTitle.split("·")[0]?.trim()}
                            </h4>

                            {/* Hàng dưới cùng: Thời lượng Clip bên trái + Nhãn "Đang chọn" ở góc dưới phải */}
                            <div className="flex items-center justify-between gap-2 pt-1">
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono">
                                {clip.clipInterval || `Clip ${clip.timestamp}`}
                              </p>

                              {isSelected && (
                                <div className="px-2.5 py-0.5 rounded-lg bg-[#5B8267] text-white text-[10.5px] font-bold inline-flex items-center gap-1.5 shadow-xs shrink-0">
                                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                                  <span>Đang chọn</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </aside>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── Modal Xác Nhận Xóa Từ Vựng (Portal) ── */}
      {isMounted && confirmDeleteModal && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmDeleteModal(false)}
          className="fixed inset-0 z-[99999] w-screen h-screen bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl p-5 sm:p-6 space-y-4 animate-in zoom-in-95 duration-200"
          >
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <div className="w-10 h-10 rounded-2xl bg-rose-100 dark:bg-rose-950/60 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                Xác nhận xóa từ vựng
              </h3>
            </div>

            <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed space-y-3">
              <p>
                Bạn có chắc chắn muốn xóa <strong>{selectedWordIds.length} từ vựng</strong> đã chọn khỏi sổ tay ôn tập không?
              </p>

              {deleteSummary.newWordsCount > 0 && deleteSummary.quizzedWordsCount === 0 && (
                <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/90 dark:border-amber-900/50 text-xs text-amber-900 dark:text-amber-300 space-y-1">
                  <p className="font-bold flex items-center gap-1.5 text-amber-800 dark:text-amber-400">
                    <span>⚡ Xóa trực tiếp khỏi Cơ sở dữ liệu ({deleteSummary.newWordsCount} từ)</span>
                  </p>
                  <p className="text-[11px] leading-relaxed text-amber-700 dark:text-amber-300/90">
                    Các từ này mới lưu từ video và chưa từng tham gia bài kiểm tra nào. Hệ thống sẽ xóa vĩnh viễn khỏi Database ngay lập tức.
                  </p>
                </div>
              )}

              {deleteSummary.quizzedWordsCount > 0 && deleteSummary.newWordsCount === 0 && (
                <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200/90 dark:border-indigo-900/50 text-xs text-indigo-900 dark:text-indigo-300 space-y-1">
                  <p className="font-bold flex items-center gap-1.5 text-indigo-800 dark:text-indigo-400">
                    <span>🛡️ Xóa mềm bảo toàn dữ liệu ({deleteSummary.quizzedWordsCount} từ)</span>
                  </p>
                  <p className="text-[11px] leading-relaxed text-indigo-700 dark:text-indigo-300/90">
                    Các từ này đã có lịch sử làm bài kiểm tra. Hệ thống sẽ xóa mềm (ẩn khỏi danh sách ôn tập) để bảo toàn điểm số và kết quả các bài thi đã làm.
                  </p>
                </div>
              )}

              {deleteSummary.newWordsCount > 0 && deleteSummary.quizzedWordsCount > 0 && (
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 space-y-2">
                  <p className="font-bold text-slate-800 dark:text-white">Chi tiết phương thức xử lý:</p>
                  <ul className="space-y-1.5 text-[11px] list-disc list-inside text-slate-600 dark:text-slate-300">
                    <li>
                      <strong className="text-amber-700 dark:text-amber-400">{deleteSummary.newWordsCount} từ mới lưu</strong>: Xóa trực tiếp khỏi Database (vì chưa phát sinh dữ liệu bài thi).
                    </li>
                    <li>
                      <strong className="text-indigo-700 dark:text-indigo-400">{deleteSummary.quizzedWordsCount} từ đã từng thi</strong>: Xóa mềm để bảo toàn tính toàn vẹn lịch sử làm bài.
                    </li>
                  </ul>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteModal(false)}
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-md shadow-rose-600/25 transition-all cursor-pointer"
              >
                Xác nhận xóa
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── Modal Xác Nhận Bài Thi Đang Làm Dở (InProgress) khi quay lại trang SRS ── */}
      {isMounted && showActiveQuizModal && typeof document !== "undefined" && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => !isCancellingActiveQuiz && setShowActiveQuizModal(false)}
          className="fixed inset-0 z-[99999] w-screen h-screen bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center space-y-5 shadow-2xl animate-in zoom-in-95 duration-200 my-auto"
          >
            {/* Nút tắt X ở góc trên bên phải popup */}
            <button
              type="button"
              disabled={isCancellingActiveQuiz}
              onClick={() => setShowActiveQuizModal(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
              title="Đóng popup (Esc)"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/60 flex items-center justify-center shadow-md shadow-amber-500/10">
              <Clock className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                <span>Trạng thái: InProgress</span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100">
                Bạn đang có bài thi chưa hoàn tất
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                Hệ thống kiểm tra thấy bạn vừa rời khỏi bài thi trắc nghiệm dở dang (InProgress) còn hiệu lực trong 60 phút. Bạn có muốn tiếp tục làm bài không?
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 text-[11px] text-slate-500 dark:text-slate-400 text-left space-y-1.5">
              <p>• <strong>Muốn làm tiếp:</strong> Cho vô làm tiếp các câu hỏi với tiến trình và thời gian đã lưu.</p>
              <p>• <strong>Không làm tiếp:</strong> Hủy bài thi dở dang này để giải phóng phiên làm bài mà không bị phạt điểm SM-2.</p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={isCancellingActiveQuiz}
                onClick={handleCancelActiveQuiz}
                className="w-full sm:w-1/2 order-2 sm:order-1 px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400 font-bold text-xs border border-rose-200/80 dark:border-rose-800 transition-colors cursor-pointer disabled:opacity-50"
              >
                {isCancellingActiveQuiz ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang hủy...</span>
                  </span>
                ) : (
                  <span>Hủy bài thi</span>
                )}
              </button>
              <button
                type="button"
                disabled={isCancellingActiveQuiz}
                onClick={handleResumeActiveQuiz}
                className="w-full sm:w-1/2 order-1 sm:order-2 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4A6B54] text-white font-bold text-xs shadow-md shadow-[#5B8267]/20 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Tiếp tục làm tiếp</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── Hot Toast Container (react-hot-toast tự động nổi trên màn hình cả khi cuộn chuột) ── */}
      <Toaster
        position="top-center"
        containerStyle={{
          zIndex: 999999,
        }}
        toastOptions={{
          duration: 4500,
          style: {
            borderRadius: "16px",
            background: "#1e293b",
            color: "#ffffff",
            fontSize: "13px",
            fontWeight: "600",
            padding: "12px 18px",
            boxShadow:
              "0 20px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.2)",
            maxWidth: "520px",
          },
          error: {
            style: {
              background: "#ffffff",
              color: "#0f172a",
              border: "2px solid #f43f5e",
              boxShadow:
                "0 20px 25px -5px rgba(244, 63, 94, 0.25), 0 8px 10px -6px rgba(0, 0, 0, 0.15)",
            },
            iconTheme: {
              primary: "#f43f5e",
              secondary: "#ffffff",
            },
          },
          success: {
            style: {
              background: "#ffffff",
              color: "#0f172a",
              border: "2px solid #5B8267",
              boxShadow:
                "0 20px 25px -5px rgba(91, 130, 103, 0.25), 0 8px 10px -6px rgba(0, 0, 0, 0.15)",
            },
            iconTheme: {
              primary: "#5B8267",
              secondary: "#ffffff",
            },
          },
        }}
      />
    </div>
  );
}