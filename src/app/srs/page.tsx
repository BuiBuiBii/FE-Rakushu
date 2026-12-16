"use client";

import React, { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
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
  Calendar,
  Clock,
  Video,
  Volume2,
  Check,
  RotateCcw,
  PlayCircle,
  Play,
  HelpCircle,
  Home,
  ShieldCheck,
  Compass,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  ArrowDown,
  ArrowUp,
  Minus,
  Trash2,
  Loader2,
  Activity,
} from "lucide-react";
import {
  savePendingFlashcardLaunch,
  savePendingQuizLaunch,
  savePendingQuizResume,
} from "@/lib/srs-launch";
import {
  batchGetVideoThumbnails,
  formatVideoLessonTitle,
} from "@/services/video-thumbnail-service";
import { SavedSrsWord, VideoContextClip } from "@/types/srs";
import { SrsWordBentoGrid } from "@/components/srs/selection/srs-word-bento-grid";
import { SrsVocabularyFilterBar } from "@/components/srs/selection/srs-vocabulary-filter-bar";
import {
  CollectionOptionInput,
  buildCollectionFacets,
  buildJlptFacets,
  buildKnowledgeTypeFacets,
  filterSavedSrsWords,
} from "@/lib/srs-vocabulary-filter";
import {
  getMandatoryOverdueWords,
  getRemainingSelectionSlots,
  getSelfSelectedWordIds,
} from "@/lib/srs-session-policy";
import { knowledgeCollectionApi } from "@/api/knowledge-collection.api";
import { SrsReviewHeatmapCard } from "@/components/analytics/srs-review-heatmap-card";
import { SrsTopDueWordsCard } from "@/components/analytics/srs-top-due-words-card";
import {
  SrsMiniColumnChart,
  SrsRetentionGauge,
  SrsDonutChart,
  MiniBarItem,
} from "@/components/srs/srs-kpi-mini-charts";
import { SrsSpotlightFlipCard } from "@/components/srs/srs-spotlight-flip-card";
import { SrsSubNav } from "@/components/srs/srs-sub-nav";
import { EmbeddedVideoClip } from "@/components/srs/quiz/embedded-video-clip";
import { srsApi } from "@/api/srs.api";
import { SrsDashboardMetricsDto, SrsItemDto } from "@/types/srs-api";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  mapSrsCardToSavedWord,
  evaluateWordDueStatus,
  getLocalDateKey,
  isSrsWordUnavailable,
} from "@/lib/srs-mapper";
import {
  DEFAULT_SRS_PAGE_SIZE,
  getCachedSrsPageSize,
  setCachedSrsPageSize,
  getCachedSpotlightIndex,
  setCachedSpotlightIndex,
  resetSrsPageSizeCache,
  markSrsInternalNavigation,
  handleSrsPageUnmount,
} from "@/lib/srs-page-size-cache";
import { cn } from "@/lib/utils";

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

// Helper format khoảng thời gian clip video (ví dụ: 00:07 - 00:13 theo API trả về)
function formatClipTimeRange(clip?: VideoContextClip | null): string {
  if (!clip) return "00:00";
  // 1. Ưu tiên tính từ startTimeSeconds và endTimeSeconds (dữ liệu số chính xác nhất từ backend)
  if (typeof clip.startTimeSeconds === "number" && typeof clip.endTimeSeconds === "number") {
    const fmt = (sec: number) => {
      const m = Math.floor(sec / 60);
      const s = Math.floor(sec % 60);
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    };
    return `${fmt(clip.startTimeSeconds)} - ${fmt(clip.endTimeSeconds)}`;
  }
  // 2. Nếu có clipInterval dạng "Clip 00:07 - 00:13" hoặc "00:07 - 00:13"
  if (clip.clipInterval) {
    const clean = clip.clipInterval.replace(/^Clip\s*/i, "").trim();
    if (clean.includes("-")) return clean;
  }
  // 3. Nếu có loopStart và loopEnd
  if (clip.loopStart && clip.loopEnd) {
    const s = clip.loopStart.split(".")[0];
    const e = clip.loopEnd.split(".")[0];
    return `${s} - ${e}`;
  }
  return clip.timestamp || "00:00";
}

export default function SrsUnifiedHubPage() {
  const router = useRouter();
  const [words, setWords] = useState<SavedSrsWord[]>([]);
  const [dashboardMetrics, setDashboardMetrics] = useState<SrsDashboardMetricsDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedWordIds, setSelectedWordIds] = useState<string[]>([]);
  type SrsFilterMode = "all" | "due" | "leech" | "mastered";
  type SrsSortByMode = "saved" | "due" | "leech" | "mastered" | "alphabetical";
  type SrsSortOrder = "asc" | "desc";

  const [activeFilter, setActiveFilter] = useState<SrsFilterMode>("all");
  const [sortBy, setSortBy] = useState<SrsSortByMode>("saved");
  const [sortOrder, setSortOrder] = useState<SrsSortOrder>("desc");
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const categoryDropdownRef = useRef<HTMLDivElement | null>(null);
  const isDueOnlyTab = activeFilter === "due";
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>("ALL");
  const [selectedKnowledgeType, setSelectedKnowledgeType] = useState<string>("ALL");
  const [selectedJlptLevel, setSelectedJlptLevel] = useState<string>("ALL");
  const [collections, setCollections] = useState<CollectionOptionInput[]>([]);
  const spotlightEnrichedIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    let active = true;
    knowledgeCollectionApi
      .getKnowledgeCollections({ pageNumber: 1, pageSize: 100 })
      .then((res) => {
        if (!active || !res?.items) return;
        setCollections(
          res.items.map((item) => ({
            id: item.id,
            code: item.code,
            name: item.name,
          }))
        );
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, []);
  const [spotlightIndex, setSpotlightIndex] = useState<number>(() => getCachedSpotlightIndex());
  const [spotlightDirection, setSpotlightDirection] = useState<1 | -1>(1);
  const [isSpotlightFlipped, setIsSpotlightFlipped] = useState<boolean>(false);
  const [isSpotlightHovered, setIsSpotlightHovered] = useState<boolean>(false);
  const [bentoPageSize, setBentoPageSize] = useState<number>(() => getCachedSrsPageSize());

  const handleBentoPageSizeChange = useCallback((nextSize: number) => {
    setBentoPageSize(nextSize);
    setCachedSrsPageSize(nextSize);
  }, []);

  // Lắng nghe sự kiện chuyển tab trình duyệt hoặc rời khỏi trang SRS để tự động reset về 8 thẻ
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        resetSrsPageSizeCache();
        setBentoPageSize(DEFAULT_SRS_PAGE_SIZE);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      handleSrsPageUnmount();
    };
  }, []);
  const [previewWord, setPreviewWord] = useState<SavedSrsWord | null>(null);
  const [currentClipIndex, setCurrentClipIndex] = useState<number>(0);
  const [isLoadingPreviewVideo, setIsLoadingPreviewVideo] = useState<boolean>(false);
  const [isMounted, setIsMounted] = useState<boolean>(false);
  const [quizCompletedInfo, setQuizCompletedInfo] = useState<QuizCompletedInfo | null>(null);
  const [todayReviewedCount, setTodayReviewedCount] = useState<number>(0);
  const [todayDueReviewedCount, setTodayDueReviewedCount] = useState<number>(0);
  const [isCountAnimating, setIsCountAnimating] = useState<boolean>(false);
  const [deletedCardIds, setDeletedCardIds] = useState<string[]>([]);
  const [confirmDeleteModal, setConfirmDeleteModal] = useState<boolean>(false);
  const [pendingSingleDeleteWord, setPendingSingleDeleteWord] = useState<SavedSrsWord | null>(null);

  // State phiên Quiz & Flashcard đang làm dở (InProgress < 60 phút) khi vào trang SRS
  const [activeQuizAttemptId, setActiveQuizAttemptId] = useState<string | null>(null);
  const [activeQuizMeta, setActiveQuizMeta] = useState<{
    answeredItems?: number;
    totalItems?: number;
    expiresAt?: string;
  } | null>(null);
  const [activeFlashcardSessionId, setActiveFlashcardSessionId] = useState<string | null>(null);
  const [activeFlashcardMeta, setActiveFlashcardMeta] = useState<{
    totalItems?: number;
    expiresAt?: string;
  } | null>(null);
  const [activeModalKind, setActiveModalKind] = useState<"quiz" | "flashcard" | null>(null);
  const [isCancellingActiveQuiz, setIsCancellingActiveQuiz] = useState<boolean>(false);
  const [isCancellingActiveFlashcard, setIsCancellingActiveFlashcard] = useState<boolean>(false);

  // State quản lý Toast thông báo chọn lọc danh mục (Chống spam, tự động thu lại sau 3s)
  interface FilterToastState {
    id: number;
    filter: SrsFilterMode;
    isActivating: boolean;
  }
  const [activeFilterToast, setActiveFilterToast] = useState<FilterToastState | null>(null);
  const filterToastTimerRef = useRef<NodeJS.Timeout | null>(null);
  const filterToastCounterRef = useRef<number>(0);

  // State quản lý Toast hoàn thành Quiz (Framer Motion trượt trên xuống, nền tối cao cấp đồng bộ 4 thẻ SRS)
  interface QuizCompletedToastState {
    id: number;
    message: string;
  }
  const [quizCompletedToast, setQuizCompletedToast] = useState<QuizCompletedToastState | null>(null);
  const quizCompletedToastTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (filterToastTimerRef.current) {
        clearTimeout(filterToastTimerRef.current);
      }
      if (quizCompletedToastTimerRef.current) {
        clearTimeout(quizCompletedToastTimerRef.current);
      }
    };
  }, []);

  // Đóng dropdown danh mục khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        categoryDropdownRef.current &&
        !categoryDropdownRef.current.contains(e.target as Node)
      ) {
        setIsCategoryDropdownOpen(false);
      }
    };
    if (isCategoryDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isCategoryDropdownOpen]);

  useEffect(() => {
    setIsMounted(true);

    if (typeof window === "undefined") return;

    const isSessionNotExpired = (expiresAt?: string, createdAt?: string): boolean => {
      const expireMs = expiresAt
        ? new Date(expiresAt).getTime()
        : createdAt
        ? new Date(createdAt).getTime() + 60 * 60 * 1000
        : Infinity;
      return Number.isNaN(expireMs) || expireMs > Date.now();
    };

    // Kiểm tra song song cả Quiz và Flashcard InProgress còn hạn 60 phút trên Backend SRS 2.0
    Promise.allSettled([
      srsApi.getAttempts({ status: "InProgress", pageNumber: 1, pageSize: 1 }),
      srsApi.getFlashcardSessions({ status: "InProgress", pageNumber: 1, pageSize: 1 }),
    ]).then(([quizRes, fcRes]) => {
      let validQuizId: string | null = null;
      let validFcId: string | null = null;

      if (quizRes.status === "fulfilled") {
        const activeAttempt = quizRes.value?.items?.[0];
        if (
          activeAttempt?.id &&
          isSessionNotExpired(activeAttempt.expiresAt, activeAttempt.createdAt)
        ) {
          validQuizId = activeAttempt.id;
          setActiveQuizAttemptId(activeAttempt.id);
          setActiveQuizMeta({
            answeredItems: activeAttempt.answeredItems,
            totalItems: activeAttempt.totalItems,
            expiresAt: activeAttempt.expiresAt,
          });
          try {
            localStorage.setItem("srs_active_attempt_id", activeAttempt.id);
            sessionStorage.setItem("srs_active_attempt_id", activeAttempt.id);
          } catch {}
        } else {
          if (activeAttempt?.id) {
            const pastDueMs = activeAttempt.expiresAt
              ? Date.now() - new Date(activeAttempt.expiresAt).getTime()
              : 2000;
            const delayMs =
              !Number.isNaN(pastDueMs) && pastDueMs < 2000
                ? 2000 - Math.max(0, pastDueMs)
                : 0;
            if (delayMs > 0) {
              setTimeout(() => {
                srsApi.expireAttempt(activeAttempt.id).catch(() => {});
              }, delayMs);
            } else {
              srsApi.expireAttempt(activeAttempt.id).catch(() => {});
            }
            try {
              localStorage.removeItem(`srs_attempt_details_${activeAttempt.id}`);
            } catch {}
          }
          try {
            localStorage.removeItem("srs_active_attempt_id");
            sessionStorage.removeItem("srs_active_attempt_id");
            localStorage.removeItem("srs_active_quiz_snapshot");
            localStorage.removeItem("srs_active_quiz_answers");
          } catch {}
          setActiveQuizAttemptId(null);
          setActiveQuizMeta(null);
        }
      }

      if (fcRes.status === "fulfilled") {
        const activeFc = fcRes.value?.items?.[0];
        if (
          activeFc?.id &&
          isSessionNotExpired(activeFc.expiresAt, activeFc.createdAt)
        ) {
          validFcId = activeFc.id;
          setActiveFlashcardSessionId(activeFc.id);
          setActiveFlashcardMeta({
            totalItems: activeFc.totalItems,
            expiresAt: activeFc.expiresAt,
          });
          try {
            localStorage.setItem("srs_active_flashcard_session_id", activeFc.id);
          } catch {}
        } else {
          if (activeFc?.id) {
            const pastDueMs = activeFc.expiresAt
              ? Date.now() - new Date(activeFc.expiresAt).getTime()
              : 2000;
            const delayMs =
              !Number.isNaN(pastDueMs) && pastDueMs < 2000
                ? 2000 - Math.max(0, pastDueMs)
                : 0;
            if (delayMs > 0) {
              setTimeout(() => {
                srsApi.expireFlashcardSession(activeFc.id).catch(() => {});
              }, delayMs);
            } else {
              srsApi.expireFlashcardSession(activeFc.id).catch(() => {});
            }
          }
          try {
            localStorage.removeItem("srs_active_flashcard_session_id");
          } catch {}
          setActiveFlashcardSessionId(null);
          setActiveFlashcardMeta(null);
        }
      }

      // Lưu lại ID bài thi / phiên học dở dang để hiển thị Banner và kiểm tra khi người dùng bấm làm Quiz mới,
      // KHÔNG tự động bật popup chặn màn hình khi mới vào trang SRS.
      setActiveModalKind(null);
    });

    // Tải danh sách từ đã xóa
    try {
      const rawDeleted = localStorage.getItem("srs_deleted_card_ids");
      if (rawDeleted) setDeletedCardIds(JSON.parse(rawDeleted));
    } catch {}

    // 1. Tải dữ liệu ôn tập trong ngày hôm nay từ localStorage (lưu giữ suốt 24h của ngày đó)
    const todayStr = getLocalDateKey();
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
    let isFromFlashcard = false;
    let isFromQuiz = false;

    const rawQuiz = sessionStorage.getItem("srs_last_quiz_completed");
    const rawFlashcard = sessionStorage.getItem("srs_last_flashcard_completed");

    if (rawQuiz) {
      try {
        const parsed = JSON.parse(rawQuiz);
        if (Date.now() - (parsed.timestamp || 0) < 180000) {
          quizData = parsed;
          isFromQuiz = true;
        }
      } catch (e) {
        console.error(e);
      }
      sessionStorage.removeItem("srs_last_quiz_completed");
    } else if (rawFlashcard) {
      try {
        const parsed = JSON.parse(rawFlashcard);
        if (Date.now() - (parsed.timestamp || 0) < 180000) {
          quizData = parsed;
          isFromFlashcard = true;
        }
      } catch (e) {
        console.error(e);
      }
      sessionStorage.removeItem("srs_last_flashcard_completed");
    }

    // Fallback qua search params nếu có
    const params = new URLSearchParams(window.location.search);
    if (!quizData && params.get("quiz_completed") === "true") {
      const parsedReviewed = parseInt(params.get("reviewed") ?? "", 10);
      const parsedDue = parseInt(params.get("due_reviewed") ?? "", 10);
      const parsedCorrect = parseInt(params.get("correct") ?? "", 10);
      const parsedAcc = parseInt(params.get("accuracy") ?? "", 10);
      const parsedSolid = parseInt(params.get("solidified") ?? "", 10);

      const reviewedVal = Number.isNaN(parsedReviewed) ? 0 : Math.max(0, parsedReviewed);
      const correctVal = Number.isNaN(parsedCorrect) ? 0 : Math.max(0, parsedCorrect);
      const accuracyVal = Number.isNaN(parsedAcc)
        ? reviewedVal > 0
          ? Math.round((correctVal / reviewedVal) * 100)
          : 0
        : Math.max(0, Math.min(100, parsedAcc));

      quizData = {
        reviewed: reviewedVal,
        dueReviewed: Number.isNaN(parsedDue) ? 0 : Math.max(0, parsedDue),
        correct: correctVal,
        accuracy: accuracyVal,
        solidified: Number.isNaN(parsedSolid) ? 0 : Math.max(0, parsedSolid),
      };
      isFromQuiz = true;
      const url = new URL(window.location.href);
      url.searchParams.delete("quiz_completed");
      url.searchParams.delete("reviewed");
      url.searchParams.delete("correct");
      url.searchParams.delete("accuracy");
      url.searchParams.delete("solidified");
      url.searchParams.delete("due_reviewed");
      window.history.replaceState({}, "", url.pathname);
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

      // Hiển thị toast thông báo kết quả Quiz theo chuẩn trượt Framer Motion của SRS (nền tối #151f28, viền matcha #5B8267, trượt lên xuống)
      if (isFromQuiz) {
        const wrongCount = Math.max(0, quizData.reviewed - quizData.correct);
        const msg = `Hoàn tất bài Quiz (${quizData.reviewed} câu: ${quizData.correct} Đúng, ${wrongCount} Sai)! Lịch ôn tập đã được cập nhật.`;
        if (quizCompletedToastTimerRef.current) {
          clearTimeout(quizCompletedToastTimerRef.current);
        }
        setQuizCompletedToast({
          id: Date.now(),
          message: msg,
        });
        quizCompletedToastTimerRef.current = setTimeout(() => {
          setQuizCompletedToast(null);
          quizCompletedToastTimerRef.current = null;
        }, 5000);
      }

      const timer = setTimeout(() => {
        setIsCountAnimating(false);
      }, 2500);

      return () => clearTimeout(timer);
    } else {
      setTodayReviewedCount(dailyReviewed);
      setTodayDueReviewedCount(dailyDueReviewed);
    }
  }, []);

  // Tiếp tục làm tiếp bài thi dở dang (Chuyển vào trang quiz với URL sạch /srs/quiz)
  const handleResumeActiveQuiz = () => {
    setActiveModalKind(null);
    markSrsInternalNavigation();
    if (activeQuizAttemptId) {
      savePendingQuizResume(activeQuizAttemptId);
    }
    router.push("/srs/quiz");
  };

  // Hủy bài thi dở dang để giải phóng khóa (SRS 2.0: DELETE /api/srs/attempts/{attemptId})
  const handleCancelActiveQuiz = async (andStartNew?: boolean) => {
    setIsCancellingActiveQuiz(true);
    const toastId = toast.loading(
      andStartNew ? "Đang hủy bài cũ và mở bài mới..." : "Đang giải phóng bài thi dở dang..."
    );
    try {
      if (activeQuizAttemptId) {
        const expireMs = activeQuizMeta?.expiresAt
          ? new Date(activeQuizMeta.expiresAt).getTime()
          : Infinity;
        if (!Number.isNaN(expireMs) && expireMs <= Date.now()) {
          const waitMs = Math.max(0, expireMs + 2000 - Date.now());
          if (waitMs > 0) await new Promise((r) => setTimeout(r, waitMs));
          await srsApi.expireAttempt(activeQuizAttemptId);
        } else {
          await srsApi.deleteAttempt(activeQuizAttemptId);
        }
      }

      if (typeof window !== "undefined") {
        if (activeQuizAttemptId) {
          localStorage.removeItem(`srs_attempt_details_${activeQuizAttemptId}`);
        }
        localStorage.removeItem("srs_active_attempt_id");
        sessionStorage.removeItem("srs_active_attempt_id");
        localStorage.removeItem("srs_active_quiz_snapshot");
        localStorage.removeItem("srs_active_quiz_answers");
      }
      if (typeof window !== "undefined") {
        if (!andStartNew) {
          sessionStorage.setItem("srs_quiz_cancelled_at", String(Date.now()));
        } else {
          sessionStorage.removeItem("srs_quiz_cancelled_at");
        }
        sessionStorage.removeItem("srs_quiz_session_started");
      }
      setActiveQuizAttemptId(null);
      setActiveQuizMeta(null);
      setActiveModalKind((curr) => (curr === "quiz" ? null : curr));

      if (andStartNew) {
        const targetWords = getSelectedAvailableWords();
        if (targetWords.length === 0) {
          toast.error("Đã hủy bài thi cũ. Không có từ vựng khả dụng để bắt đầu bài mới!", { id: toastId });
          return;
        }
        if (maxItemsPerSession > 0 && targetWords.length > maxItemsPerSession) {
          toast.error(
            `Không thể mở bài mới: đã chọn ${targetWords.length} từ, vượt giới hạn ${maxItemsPerSession} từ/phiên.`,
            { id: toastId }
          );
          return;
        }
        const uniqueIds = Array.from(new Set(targetWords.map((w) => w.id)));
        const dueWordIds = targetWords
          .filter((w) => w.isDue || w.dueStatus === "due_today" || w.dueStatus === "overdue")
          .map((w) => w.id);

        savePendingQuizLaunch({
          itemIds: uniqueIds,
          dueWordIds,
          mode: "exam",
          discardActive: true,
        });
        toast.success("Đã hủy bài cũ, đang chuyển vào bài thi mới!", { id: toastId });
        markSrsInternalNavigation();
        router.push("/srs/quiz");
      } else {
        toast.success("Đã hủy bài thi dở dang thành công! Phiên ôn tập của bạn đã được giải phóng.", { id: toastId });
      }
    } catch (err: any) {
      console.error("Lỗi khi hủy bài thi dở dang từ trang SRS:", err);
      toast.error("Không thể hủy bài thi. Vui lòng thử lại!", { id: toastId });
    } finally {
      setIsCancellingActiveQuiz(false);
    }
  };

  // Tiếp tục phiên Flashcard đang học dở
  const handleResumeActiveFlashcard = () => {
    setActiveModalKind(null);
    markSrsInternalNavigation();
    router.push("/srs/flashcards");
  };

  // Hủy phiên Flashcard dở dang (SRS 2.0: DELETE /api/srs/flashcard-sessions/{sessionId} hoặc discardActive)
  const handleCancelActiveFlashcard = async (andStartNew: boolean = false) => {
    setIsCancellingActiveFlashcard(true);
    const toastId = toast.loading(
      andStartNew
        ? "Đang hủy phiên cũ & chuẩn bị phiên Flashcard mới..."
        : "Đang giải phóng phiên Flashcard dở dang..."
    );
    try {
      if (activeFlashcardSessionId) {
        const expireMs = activeFlashcardMeta?.expiresAt
          ? new Date(activeFlashcardMeta.expiresAt).getTime()
          : Infinity;
        if (!Number.isNaN(expireMs) && expireMs <= Date.now()) {
          const waitMs = Math.max(0, expireMs + 2000 - Date.now());
          if (waitMs > 0) await new Promise((r) => setTimeout(r, waitMs));
          await srsApi.expireFlashcardSession(activeFlashcardSessionId);
        } else {
          await srsApi.deleteFlashcardSession(activeFlashcardSessionId);
        }
      }
      if (typeof window !== "undefined") {
        localStorage.removeItem("srs_active_flashcard_session_id");
      }
      setActiveFlashcardSessionId(null);
      setActiveFlashcardMeta(null);
      setActiveModalKind((curr) => (curr === "flashcard" ? null : curr));

      if (andStartNew) {
        const targetWords = getSelectedAvailableWords();
        if (targetWords.length === 0) {
          toast.error("Đã hủy phiên cũ. Không có từ vựng khả dụng để ôn Flashcard mới!", { id: toastId });
          return;
        }
        if (maxItemsPerSession > 0 && targetWords.length > maxItemsPerSession) {
          toast.error(
            `Không thể mở phiên mới: đã chọn ${targetWords.length} từ, vượt giới hạn ${maxItemsPerSession} từ/phiên.`,
            { id: toastId }
          );
          return;
        }
        const uniqueIds = Array.from(new Set(targetWords.map((w) => w.id)));
        const dueWordIds = targetWords
          .filter((w) => w.isDue || w.dueStatus === "due_today" || w.dueStatus === "overdue")
          .map((w) => w.id);

        savePendingFlashcardLaunch({
          itemIds: uniqueIds,
          dueWordIds,
          discardActive: true,
        });
        toast.success("Đã hủy phiên cũ, đang chuyển vào phiên Flashcard mới!", { id: toastId });
        markSrsInternalNavigation();
        router.push("/srs/flashcards");
      } else {
        toast.success("Đã hủy phiên Flashcard dở dang thành công! Phiên học đã được giải phóng.", { id: toastId });
      }
    } catch (err: any) {
      console.error("Lỗi khi hủy phiên Flashcard dở dang:", err);
      toast.error("Không thể hủy phiên Flashcard. Vui lòng thử lại!", { id: toastId });
    } finally {
      setIsCancellingActiveFlashcard(false);
    }
  };

  const handleSortByChange = useCallback((newSortBy: SrsSortByMode) => {
    setSortBy(newSortBy);
    if (newSortBy === "saved") setSortOrder("desc");
    else if (newSortBy === "due") setSortOrder("asc");
    else if (newSortBy === "leech") setSortOrder("desc");
    else if (newSortBy === "mastered") setSortOrder("desc");
    else if (newSortBy === "alphabetical") setSortOrder("asc");
    setIsCategoryDropdownOpen(false);
  }, []);

  const toggleSortOrder = useCallback(() => {
    setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
  }, []);

  const handleOpenPreviewVideo = useCallback(async (word: SavedSrsWord) => {
    setPreviewWord(word);
    setCurrentClipIndex(0);

    const hasRealVideoUrl = word.videoClips?.some((c) => Boolean(c.videoUrl));
    if (hasRealVideoUrl || !word.id) {
      setIsLoadingPreviewVideo(false);
      return;
    }

    setIsLoadingPreviewVideo(true);
    try {
      const detail = await srsApi.getSavedItemById(word.id);
      if (!detail || !detail.videoContexts || detail.videoContexts.length === 0) {
        const emptyFields = (target: SavedSrsWord): SavedSrsWord => ({
          ...target,
          videoId: "",
          videoTitle: "",
          timestamp: "",
          videoCount: 0,
          videoClips: [],
        });
        setPreviewWord((curr) => (curr && curr.id === word.id ? emptyFields(curr) : curr));
        setWords((prevWords) =>
          prevWords.map((w) => (w.id === word.id ? emptyFields(w) : w))
        );
        return;
      }

      const mappedDetail = mapSrsCardToSavedWord(detail);
      const mergeVideoFields = (target: SavedSrsWord): SavedSrsWord => ({
        ...target,
        videoId: mappedDetail.videoId || target.videoId,
        videoTitle: mappedDetail.videoTitle || target.videoTitle,
        timestamp: mappedDetail.timestamp || target.timestamp,
        videoThumbnail: mappedDetail.videoThumbnail || target.videoThumbnail,
        videoCount: mappedDetail.videoCount,
        videoClips: mappedDetail.videoClips,
      });

      setPreviewWord((curr) => (curr && curr.id === word.id ? mergeVideoFields(curr) : curr));
      setWords((prevWords) =>
        prevWords.map((w) => (w.id === word.id ? mergeVideoFields(w) : w))
      );

      // Bổ sung thumbnail nếu SrsItemVideoContextDto chưa trả sẵn
      const videoIds = Array.from(
        new Set(
          (mappedDetail.videoClips?.map((c) => c.videoId) || []).filter(
            (id): id is string =>
              typeof id === "string" &&
              id.length > 0 &&
              id !== "default-video" &&
              !id.startsWith("mock-")
          )
        )
      );
      if (videoIds.length > 0) {
        batchGetVideoThumbnails(videoIds).then((thumbMap) => {
          const applyThumbs = (target: SavedSrsWord): SavedSrsWord => ({
            ...target,
            videoThumbnail: thumbMap[target.videoId] || target.videoThumbnail,
            videoClips: target.videoClips?.map((c) => ({
              ...c,
              videoThumbnail:
                (c.videoId && thumbMap[c.videoId]) ||
                thumbMap[target.videoId] ||
                c.videoThumbnail,
            })),
          });
          setPreviewWord((curr) => (curr && curr.id === word.id ? applyThumbs(curr) : curr));
          setWords((prevWords) =>
            prevWords.map((w) => (w.id === word.id ? applyThumbs(w) : w))
          );
        });
      }
    } catch (err) {
      console.warn("Không thể tải videoContexts từ GET /api/srs/saved-items/{id}:", err);
    } finally {
      setIsLoadingPreviewVideo(false);
    }
  }, []);

  // Tính toán danh sách video clips cho từ đang xem (không tạo clip giả nếu người học chưa nghe segment nào)
  const activeClips: VideoContextClip[] = useMemo(() => {
    if (!previewWord) return [];
    if (previewWord.videoClips && previewWord.videoClips.length > 0) {
      return previewWord.videoClips;
    }
    return [];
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

  // Bộ nhớ đệm chi tiết từ vựng tránh gọi lại API nhiều lần trong cùng phiên làm việc
  const itemDetailCacheRef = useRef<Map<string, SrsItemDto>>(new Map());

  // Làm giàu thông tin video và hình thumbnail thực tế từ Backend S3 cho danh sách thẻ từ vựng
  const enrichSavedWordsWithVideoContext = useCallback(
    async (initialWords: SavedSrsWord[]) => {
      if (!initialWords || initialWords.length === 0) return;

      try {
        // Không gọi preload 15 video bài học cố định để tránh N+1 request trên Spotlight đầu tiên
        const lessonThumbMap: Record<string, string> = {};

        // Cập nhật ngay thumbnail cho những từ đã có videoId hợp lệ từ mapping hoặc clips
        setWords((prevWords) =>
          prevWords.map((w) => {
            const effectiveVideoId =
              (w.videoId && w.videoId !== "default-video" ? w.videoId : undefined) ||
              w.videoClips?.[0]?.videoId;

            if (effectiveVideoId && lessonThumbMap[effectiveVideoId]) {
              const matchedThumb = lessonThumbMap[effectiveVideoId];
              return {
                ...w,
                videoId: effectiveVideoId,
                videoThumbnail: w.videoThumbnail || matchedThumb,
                videoClips: w.videoClips?.map((c) => ({
                  ...c,
                  videoThumbnail:
                    (c.videoId && lessonThumbMap[c.videoId]) ||
                    matchedThumb ||
                    c.videoThumbnail,
                })),
              };
            }
            return w;
          })
        );

        // 2. Lấy chi tiết các từ chưa có videoClips từ GET /api/srs/saved-items/{id}
        const targetWords = initialWords.filter(
          (w) =>
            !w.videoClips ||
            w.videoClips.length === 0 ||
            w.videoId === "default-video" ||
            !w.videoThumbnail
        );
        if (targetWords.length === 0) return;

        // Xử lý song song theo từng đợt (chunks of 10) để bảo toàn hiệu năng
        const CHUNK_SIZE = 10;
        for (let i = 0; i < targetWords.length; i += CHUNK_SIZE) {
          const chunk = targetWords.slice(i, i + CHUNK_SIZE);
          const details = await Promise.all(
            chunk.map(async (word) => {
              if (itemDetailCacheRef.current.has(word.id)) {
                return itemDetailCacheRef.current.get(word.id)!;
              }
              try {
                const detail = await srsApi.getSavedItemById(word.id);
                if (detail) {
                  itemDetailCacheRef.current.set(word.id, detail);
                }
                return detail;
              } catch {
                return null;
              }
            })
          );

          // Thu thập thêm videoId mới nếu có
          const extraVideoIds = new Set<string>();
          details.forEach((d) => {
            d?.videoContexts?.forEach((v) => {
              if (v.videoId && !lessonThumbMap[v.videoId]) {
                extraVideoIds.add(v.videoId);
              }
            });
          });

          let currentThumbMap = lessonThumbMap;
          if (extraVideoIds.size > 0) {
            const fetched = await batchGetVideoThumbnails(Array.from(extraVideoIds));
            currentThumbMap = { ...lessonThumbMap, ...fetched };
          }

          // Cập nhật từng đợt vào state words để UI hiển thị mượt mà
          setWords((prevWords) =>
            prevWords.map((currentWord) => {
              const detail = details.find((d) => d && d.id === currentWord.id);
              if (!detail || !detail.videoContexts || detail.videoContexts.length === 0) {
                return currentWord;
              }
              const mapped = mapSrsCardToSavedWord(detail);
              const targetVideoId = mapped.videoId || currentWord.videoId;
              const thumbUrl =
                (targetVideoId && currentThumbMap[targetVideoId]) ||
                mapped.videoThumbnail ||
                currentWord.videoThumbnail;

              return {
                ...currentWord,
                videoId: targetVideoId,
                videoTitle: mapped.videoTitle || currentWord.videoTitle,
                timestamp: mapped.timestamp || currentWord.timestamp,
                videoThumbnail: thumbUrl,
                videoCount: mapped.videoCount || currentWord.videoCount,
                videoClips: mapped.videoClips?.map((c) => ({
                  ...c,
                  videoThumbnail:
                    (c.videoId && currentThumbMap[c.videoId]) ||
                    thumbUrl ||
                    c.videoThumbnail,
                })),
              };
            })
          );
        }
      } catch (enrichErr) {
        console.warn("Không thể tải đầy đủ videoContexts cho danh sách từ:", enrichErr);
      }
    },
    []
  );

  // Gọi API lấy danh sách thẻ thật từ Backend qua GET /api/srs/cards
  const fetchSrsCards = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    const now = new Date();
    const todayStr = getLocalDateKey(now);

    // Lấy danh sách ID thẻ đã ôn tập hôm nay từ localStorage và sessionStorage (phục vụ delta thống kê trong ngày)
    let reviewedCardIds: string[] = [];
    let dailyDueReviewed = 0;

    if (typeof window !== "undefined") {
      try {
        const rawDaily = localStorage.getItem(`srs_daily_stats_${todayStr}`);
        if (rawDaily) {
          const parsedDaily = JSON.parse(rawDaily);
          if (Array.isArray(parsedDaily?.reviewedCardIds)) reviewedCardIds.push(...parsedDaily.reviewedCardIds);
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
          if (dailyDueReviewed === 0 && parsedSession?.dueReviewed !== undefined) {
            dailyDueReviewed = parsedSession.dueReviewed;
          }
        }
      } catch {}
    }
    reviewedCardIds = Array.from(new Set(reviewedCardIds)).filter(
      (id) => typeof id === "string" && id.trim().length > 0
    );

    try {
      const [items, metrics, dueItems] = await Promise.all([
        srsApi.getSavedItems({
          isActive: true,
          pageSize: 500,
        }),
        srsApi.getScheduleMetrics().catch((err) => {
          console.warn("Could not load SRS schedule metrics from server:", err);
          return null;
        }),
        srsApi.getSavedItems({
          filter: "due",
          pageSize: 500,
        }).catch((err) => {
          console.warn("Could not load due items from server:", err);
          return [];
        }),
      ]);
      if (metrics) {
        setDashboardMetrics(metrics);
      }
      const dueCardIdSet =
        dueItems && dueItems.length > 0 ? new Set(dueItems.map((d) => d.id)) : undefined;
      const rawWords = items.map((card) => mapSrsCardToSavedWord(card, dueCardIdSet));

      setDeletedCardIds([]);
      try {
        localStorage.removeItem("srs_archived_card_ids");
        localStorage.removeItem("srs_deleted_card_ids");
      } catch {}

      // Lưu trữ daily baseline mốc ban đầu (khi chưa áp dụng ôn tập hôm nay)
      if (typeof window !== "undefined") {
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
            retention: metrics ? Math.round(metrics.trueRetentionRate) : baseRetention,
            mastered: metrics?.masteredWordsCount ?? rawWords.filter((w) => typeof w.sm2State?.intervalDays === "number" && w.sm2State.intervalDays >= 21).length,
            learning: metrics ? Math.max(0, metrics.totalActiveWords - metrics.masteredWordsCount) : rawWords.filter(
              (w) => (w.sm2State?.intervalDays ?? 0) < 21
            ).length,
            due: metrics?.totalDueCount ?? baseDueWords.length,
            dueCardIds: baseDueWords.map((w) => w.id),
          };
          localStorage.setItem(baselineKey, JSON.stringify(initialBase));
        } else if (localStorage.getItem(baselineKey)) {
          try {
            const parsed = JSON.parse(localStorage.getItem(baselineKey)!);
            // Sửa lỗi mốc ban đầu bị lưu 0 từ thành thạo dẫn tới nhảy +6 không chính xác
            if (metrics && parsed.mastered === 0 && metrics.masteredWordsCount > 0) {
              parsed.mastered = metrics.masteredWordsCount;
              localStorage.setItem(baselineKey, JSON.stringify(parsed));
            }
          } catch {}
        }
      }

      // Luôn tin cậy dữ liệu dueAt / trạng thái hạn ôn mới nhất từ Backend Database,
      // không ghi đè trạng thái hạn ôn của thẻ bằng thống kê localStorage để tránh lệch KPI với bộ lọc Hạn ôn.
      const mappedWords = rawWords;
      if (reviewedCardIds.length > 0) {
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

      // Chỉ tải thumbnail/video ngữ cảnh khi hiển thị Spotlight hoặc bấm "Xem clip", tránh tải N+1 trên danh sách từ vựng

      // Việc chọn sẵn từ quá hạn bắt buộc được áp dụng ngay khi danh sách từ và giới hạn phiên tải xong.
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

  // Danh sách từ vựng hợp lệ trong sổ tay (loại bỏ từ đã xóa)
  const activeWords = useMemo(
    () => words.filter((w) => !deletedCardIds.includes(w.id)),
    [words, deletedCardIds]
  );

  const maxItemsPerSession = Math.max(0, dashboardMetrics?.maxItemsPerSession ?? 30);
  const mandatoryOverdue = useMemo(
    () => getMandatoryOverdueWords(activeWords, maxItemsPerSession),
    [activeWords, maxItemsPerSession]
  );
  const mandatoryWordIds = mandatoryOverdue.mandatoryWordIds;
  const mandatoryWordIdSet = useMemo(
    () => new Set(mandatoryWordIds),
    [mandatoryWordIds]
  );
  const selfSelectedWordIds = useMemo(
    () => getSelfSelectedWordIds(selectedWordIds, mandatoryWordIds),
    [selectedWordIds, mandatoryWordIds]
  );
  const remainingSelectionSlots = getRemainingSelectionSlots(
    selectedWordIds.length,
    maxItemsPerSession
  );
  const isSelectionFull = remainingSelectionSlots === 0;

  // Từ quá hạn bắt buộc luôn được giữ trong phiên, kể cả khi đổi bộ lọc.
  // Đồng thời chuẩn hóa danh sách chọn theo giới hạn tối đa của phiên.
  useEffect(() => {
    setSelectedWordIds((prev) => {
      const mandatorySet = new Set(mandatoryWordIds);
      const selfSelectedIds = prev.filter((id) => !mandatorySet.has(id));
      const maxSelfSelected = maxItemsPerSession > 0
        ? Math.max(0, maxItemsPerSession - mandatoryWordIds.length)
        : selfSelectedIds.length;
      const nextSelectedIds = [
        ...mandatoryWordIds,
        ...selfSelectedIds.slice(0, maxSelfSelected),
      ];

      const isUnchanged =
        nextSelectedIds.length === prev.length &&
        nextSelectedIds.every((id, index) => id === prev[index]);
      return isUnchanged ? prev : nextSelectedIds;
    });
  }, [mandatoryWordIds, maxItemsPerSession]);

  const getSelectedAvailableWords = useCallback(() => {
    const selectedIdSet = new Set(selectedWordIds);
    return activeWords.filter(
      (w) => selectedIdSet.has(w.id) && !isSrsWordUnavailable(w)
    );
  }, [activeWords, selectedWordIds]);

  // Tự động bỏ chọn các từ không còn trong danh sách hiện tại hoặc đã tạm ẩn/ngừng sử dụng
  // để bộ đếm và danh sách gửi lên Backend luôn khớp nhau.
  useEffect(() => {
    const availableIds = new Set(
      activeWords.filter((w) => !isSrsWordUnavailable(w)).map((w) => w.id)
    );
    setSelectedWordIds((prev) => {
      const next = prev.filter((id) => availableIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [activeWords]);

  // Nhóm từ đến hạn & quá hạn phục vụ Hero Spotlight và chọn từ mặc định
  const { dueWords, overdueWords, dueTodayWords } = useMemo(() => {
    const overdue = activeWords.filter((w) => evaluateWordDueStatus(w).isOverdue);
    const dueToday = activeWords.filter((w) => evaluateWordDueStatus(w).isDueToday);
    const due = activeWords.filter((w) => {
      const ev = evaluateWordDueStatus(w);
      return ev.isOverdue || ev.isDueToday;
    });
    return { dueWords: due, overdueWords: overdue, dueTodayWords: dueToday };
  }, [activeWords]);

  // Danh sách từ trọng tâm sắp xếp theo thứ tự ưu tiên (Quá hạn hay quên -> Quá hạn -> Tới hạn hay quên -> Tới hạn)
  const spotlightWords = useMemo<SavedSrsWord[]>(() => {
    if (dueWords.length === 0) return [];

    const list: SavedSrsWord[] = [];
    const seen = new Set<string>();

    const overdueLeech = overdueWords.filter(
      (w) =>
        (w.sm2State?.lapses ?? 0) >= 8 ||
        (w.sm2State?.easeFactor && w.sm2State.easeFactor <= 1.3001)
    );
    const overdueNormal = overdueWords.filter(
      (w) =>
        (w.sm2State?.lapses ?? 0) < 8 &&
        (!w.sm2State?.easeFactor || w.sm2State.easeFactor > 1.3001)
    );
    const sortedOverdue = [
      ...overdueLeech,
      ...overdueNormal.sort((a, b) => {
        const aTime = a.dueAt ? new Date(a.dueAt).getTime() : 0;
        const bTime = b.dueAt ? new Date(b.dueAt).getTime() : 0;
        return aTime - bTime;
      }),
    ];
    for (const w of sortedOverdue) {
      if (!seen.has(w.id)) {
        list.push(w);
        seen.add(w.id);
      }
    }

    const dueTodayLeech = dueTodayWords.filter(
      (w) =>
        (w.sm2State?.lapses ?? 0) >= 8 ||
        (w.sm2State?.easeFactor && w.sm2State.easeFactor <= 1.3001)
    );
    for (const w of dueTodayLeech) {
      if (!seen.has(w.id)) {
        list.push(w);
        seen.add(w.id);
      }
    }

    const sortedDueToday = [...dueTodayWords]
      .filter(
        (w) =>
          (w.sm2State?.lapses ?? 0) < 8 &&
          (!w.sm2State?.easeFactor || w.sm2State.easeFactor > 1.3001)
      )
      .sort((a, b) => {
        const aSaved = a.savedAt
          ? new Date(a.savedAt).getTime()
          : a.savedDate
          ? new Date(a.savedDate).getTime()
          : 0;
        const bSaved = b.savedAt
          ? new Date(b.savedAt).getTime()
          : b.savedDate
          ? new Date(b.savedDate).getTime()
          : 0;
        return bSaved - aSaved;
      });

    for (const w of sortedDueToday) {
      if (!seen.has(w.id)) {
        list.push(w);
        seen.add(w.id);
      }
    }

    return list;
  }, [dueWords, overdueWords, dueTodayWords]);

  // Tự động chuyển thẻ Trọng tâm sau 5 giây nếu người dùng không tương tác (hover, lật xem biểu đồ hoặc đang mở video)
  useEffect(() => {
    if (
      spotlightWords.length <= 1 ||
      isSpotlightFlipped ||
      isSpotlightHovered ||
      Boolean(previewWord)
    ) {
      return;
    }

    const timer = setTimeout(() => {
      setSpotlightDirection(1);
      setSpotlightIndex((prev) => {
        const next = (prev + 1) % spotlightWords.length;
        setCachedSpotlightIndex(next);
        return next;
      });
    }, 5000);

    return () => clearTimeout(timer);
  }, [
    spotlightWords.length,
    spotlightIndex,
    isSpotlightFlipped,
    isSpotlightHovered,
    previewWord,
  ]);

  // Đảm bảo spotlightIndex không vượt quá độ dài danh sách từ trọng tâm khi dữ liệu thay đổi
  useEffect(() => {
    if (spotlightWords.length > 0 && spotlightIndex >= spotlightWords.length) {
      const clamped = Math.max(0, spotlightWords.length - 1);
      setSpotlightIndex(clamped);
      setCachedSpotlightIndex(clamped);
    }
  }, [spotlightWords.length, spotlightIndex]);

  useEffect(() => {
    if (spotlightWords.length === 0) return;
    const safeIdx =
      ((spotlightIndex % spotlightWords.length) + spotlightWords.length) %
      spotlightWords.length;
    const activeSpotlight = spotlightWords[safeIdx];
    if (!activeSpotlight) return;

    const needsEnrich =
      !activeSpotlight.videoThumbnail ||
      !activeSpotlight.videoClips ||
      activeSpotlight.videoClips.length === 0 ||
      activeSpotlight.videoId === "default-video";

    if (
      needsEnrich &&
      !itemDetailCacheRef.current.has(activeSpotlight.id) &&
      !spotlightEnrichedIdsRef.current.has(activeSpotlight.id)
    ) {
      spotlightEnrichedIdsRef.current.add(activeSpotlight.id);
      void enrichSavedWordsWithVideoContext([activeSpotlight]);
    }
  }, [spotlightWords, spotlightIndex, enrichSavedWordsWithVideoContext]);

  // Calculate comprehensive statistics
  const stats = useMemo(() => {
    const total = activeWords.length;
    const overdueCount = overdueWords.length;
    const dueTodayCount = dueTodayWords.length;
    const dueCount = dueWords.length;
    const masteredCount = dashboardMetrics?.masteredWordsCount ?? 0;
    const learningCount = Math.max(0, total - masteredCount);
    const avgRetention = Math.round(
      activeWords.reduce((acc, curr) => acc + curr.sm2State.retentionScore, 0) / (total || 1)
    );
    const totalRepetitions = activeWords.reduce((acc, curr) => acc + curr.sm2State.repetitions, 0);

    return {
      total,
      overdueCount,
      dueTodayCount,
      dueCount,
      learningCount,
      masteredCount,
      avgRetention,
      totalRepetitions,
    };
  }, [activeWords, dueWords, overdueWords, dueTodayWords, dashboardMetrics]);

  // Lưu trữ và duy trì Baseline của ngày hôm nay để so sánh tăng / giảm cho cả 4 thẻ
  const dailyBaseline = useMemo(() => {
    if (typeof window === "undefined" || activeWords.length === 0) return null;
    const todayStr = getLocalDateKey();
    const baselineKey = `srs_daily_baseline_${todayStr}`;
    try {
      const raw = localStorage.getItem(baselineKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (dashboardMetrics && parsed.mastered === 0 && dashboardMetrics.masteredWordsCount > 0) {
          parsed.mastered = dashboardMetrics.masteredWordsCount;
          localStorage.setItem(baselineKey, JSON.stringify(parsed));
        }
        return parsed;
      }
      // Khởi tạo baseline từ lúc bắt đầu ngày hôm nay
      const baseRetention = dashboardMetrics
        ? Math.round(dashboardMetrics.trueRetentionRate)
        : Math.round(
            activeWords.reduce((acc, curr) => acc + curr.sm2State.retentionScore, 0) / (activeWords.length || 1)
          );
      const initialBase = {
        date: todayStr,
        retention: baseRetention,
        mastered: dashboardMetrics?.masteredWordsCount ?? stats.masteredCount,
        learning: dashboardMetrics
          ? Math.max(0, dashboardMetrics.totalActiveWords - dashboardMetrics.masteredWordsCount)
          : stats.learningCount,
      };
      localStorage.setItem(baselineKey, JSON.stringify(initialBase));
      return initialBase;
    } catch {
      return null;
    }
  }, [activeWords.length, stats.masteredCount, stats.learningCount, dashboardMetrics]);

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
    activeWords.filter(
      (w) => (w.sm2State?.lapses ?? 0) >= 8 || (w.sm2State?.easeFactor ?? 2.5) <= 1.3001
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

  // Dữ liệu biểu đồ lấy 100% từ số liệu BE (GET /api/srs/schedules/metrics)
  const kpiChartsData = useMemo(() => {
    const normalWordCount = Math.max(0, effectiveTotalActive - effectiveLeechCount);
    const leechRate =
      effectiveTotalActive > 0
        ? Math.round((effectiveLeechCount / effectiveTotalActive) * 100)
        : 0;

    // Ô 4: 2 cột Đang học vs Thành thạo
    const masteryComparisonBars: MiniBarItem[] = [
      {
        label: "Đang học",
        count: effectiveLearningCount,
        color: "#94a3b8",
        tooltip: `Đang học / chưa đạt 21 ngày: ${effectiveLearningCount} từ`,
      },
      {
        label: "Thành thạo",
        count: effectiveMasteredCount,
        color: "#5B8267",
        tooltip: `Thành thạo chu kỳ > 21 ngày: ${effectiveMasteredCount} từ`,
      },
    ];

    return {
      masteryComparisonBars,
      normalWordCount,
      leechRate,
    };
  }, [
    effectiveTotalActive,
    effectiveLeechCount,
    effectiveLearningCount,
    effectiveMasteredCount,
  ]);

  const collectionFacets = useMemo(
    () => buildCollectionFacets(activeWords, collections),
    [activeWords, collections]
  );
  const knowledgeTypeFacets = useMemo(
    () => buildKnowledgeTypeFacets(activeWords),
    [activeWords]
  );
  const jlptFacets = useMemo(
    () => buildJlptFacets(activeWords),
    [activeWords]
  );
  const hasAnyFacetFilter =
    selectedCollectionId !== "ALL" ||
    selectedKnowledgeType !== "ALL" ||
    selectedJlptLevel !== "ALL";
  const hasAnyActiveFilter =
    activeFilter !== "all" || hasAnyFacetFilter || Boolean(searchQuery.trim());

  const handleResetVocabFilters = useCallback(() => {
    setSelectedCollectionId("ALL");
    setSelectedKnowledgeType("ALL");
    setSelectedJlptLevel("ALL");
  }, []);

  useEffect(() => {
    if (isLoading) return;
    if (
      selectedCollectionId !== "ALL" &&
      !collectionFacets.some((f) => f.value === selectedCollectionId)
    ) {
      setSelectedCollectionId("ALL");
    }
    if (
      selectedKnowledgeType !== "ALL" &&
      !knowledgeTypeFacets.some((f) => f.value === selectedKnowledgeType)
    ) {
      setSelectedKnowledgeType("ALL");
    }
    if (
      selectedJlptLevel !== "ALL" &&
      !jlptFacets.some((f) => f.value === selectedJlptLevel)
    ) {
      setSelectedJlptLevel("ALL");
    }
  }, [
    isLoading,
    selectedCollectionId,
    selectedKnowledgeType,
    selectedJlptLevel,
    collectionFacets,
    knowledgeTypeFacets,
    jlptFacets,
  ]);

  // Filter words by activeFilter & search query & sort by sortBy / sortOrder
  const filteredWords = useMemo(() => {
    let list = activeWords;

    // Bước 1: Lọc theo Bộ lọc KPI (activeFilter)
    if (activeFilter === "due") {
      list = list.filter((w) => {
        const ev = evaluateWordDueStatus(w);
        return ev.isOverdue || ev.isDueToday;
      });
    } else if (activeFilter === "leech") {
      list = list.filter(
        (w) => (w.sm2State?.lapses ?? 0) >= 8 || (w.sm2State?.easeFactor ?? 2.5) <= 1.3001
      );
    } else if (activeFilter === "mastered") {
      list = list.filter(
        (w) => typeof w.sm2State?.intervalDays === "number" && w.sm2State.intervalDays >= 21
      );
    }

    // Bước 1.5: Lọc theo Collection, Loại đơn vị kiến thức, Cấp độ JLPT
    if (hasAnyFacetFilter) {
      list = filterSavedSrsWords(list, {
        collectionId: selectedCollectionId,
        knowledgeType: selectedKnowledgeType,
        jlptLevel: selectedJlptLevel,
      });
    }

    // Bước 2: Lọc theo từ khóa tìm kiếm (searchQuery)
    if (searchQuery.trim()) {
      list = list.filter((w) => wordMatchesQuery(w, searchQuery));
    }

    // Bước 3: Sắp xếp danh sách theo sortBy và sortOrder độc lập
    return [...list].sort((a, b) => {
      // 1. Sắp xếp theo Bảng chữ cái
      if (sortBy === "alphabetical") {
        const readA = a.reading || a.word;
        const readB = b.reading || b.word;
        const comp = readA.localeCompare(readB, "ja");
        const res = comp !== 0 ? comp : a.word.localeCompare(b.word, "ja");
        return sortOrder === "asc" ? res : -res;
      }

      // 2. Sắp xếp theo Mức độ hay quên (leech)
      if (sortBy === "leech") {
        const lapseA = a.sm2State?.lapses ?? 0;
        const lapseB = b.sm2State?.lapses ?? 0;
        const efA = a.sm2State?.easeFactor ?? 2.5;
        const efB = b.sm2State?.easeFactor ?? 2.5;
        if (sortOrder === "desc") {
          // Khó / quên nhiều nhất lên đầu
          if (lapseA !== lapseB) return lapseB - lapseA;
          return efA - efB;
        } else {
          // Ít quên nhất lên đầu
          if (lapseA !== lapseB) return lapseA - lapseB;
          return efB - efA;
        }
      }

      // 3. Sắp xếp theo Hạn ôn (due)
      if (sortBy === "due") {
        const scoreA = getReviewUrgencyScore(a);
        const scoreB = getReviewUrgencyScore(b);
        // asc: đến hạn gấp / quá hạn lên đầu; desc: lịch ôn xa nhất lên đầu
        return sortOrder === "asc" ? scoreA - scoreB : scoreB - scoreA;
      }

      // 4. Sắp xếp theo Mức độ thành thạo (mastered)
      if (sortBy === "mastered") {
        const intA = a.sm2State?.intervalDays ?? 0;
        const intB = b.sm2State?.intervalDays ?? 0;
        const repA = a.sm2State?.repetitions ?? 0;
        const repB = b.sm2State?.repetitions ?? 0;
        if (sortOrder === "desc") {
          // Thành thạo cao nhất lên đầu
          if (intA !== intB) return intB - intA;
          return repB - repA;
        } else {
          // Thành thạo thấp nhất lên đầu
          if (intA !== intB) return intA - intB;
          return repA - repB;
        }
      }

      // 5. Mặc định: Sắp xếp theo Ngày lưu (saved)
      const timeA = a.savedAt ? new Date(a.savedAt).getTime() : 0;
      const timeB = b.savedAt ? new Date(b.savedAt).getTime() : 0;
      // desc: mới lưu nhất lên đầu; asc: cũ nhất lên đầu
      return sortOrder === "desc" ? timeB - timeA : timeA - timeB;
    });
  }, [
    activeWords,
    searchQuery,
    activeFilter,
    hasAnyFacetFilter,
    selectedCollectionId,
    selectedKnowledgeType,
    selectedJlptLevel,
    sortBy,
    sortOrder,
  ]);

  // Toggle single selection
  const handleToggleSelect = useCallback(
    (id: string) => {
      const target = activeWords.find((w) => w.id === id);
      if (target && isSrsWordUnavailable(target)) {
        toast.error(
          target.isRevoked
            ? "Ý nghĩa từ vựng này đã ngừng sử dụng, không thể chọn để ôn."
            : "Từ vựng này hiện đang tạm ẩn, tạm thời không thể chọn để ôn."
        );
        return;
      }

      if (mandatoryWordIdSet.has(id)) {
        toast(
          "Từ quá hạn này là từ bắt buộc ôn trong phiên hiện tại nên không thể bỏ chọn.",
          { id: "srs-mandatory-overdue-lock", icon: "🔒", duration: 3000 }
        );
        return;
      }

      if (selectedWordIds.includes(id)) {
        setSelectedWordIds((prev) => prev.filter((item) => item !== id));
        return;
      }

      if (maxItemsPerSession > 0 && selectedWordIds.length >= maxItemsPerSession) {
        toast.error(
          `Phiên ôn đã đủ ${maxItemsPerSession} từ. Hãy bỏ chọn từ tự chọn trước khi thêm từ khác.`,
          { id: "srs-session-full", duration: 3500 }
        );
        return;
      }

      setSelectedWordIds((prev) =>
        prev.includes(id) ? prev : [...prev, id]
      );
    },
    [activeWords, mandatoryWordIdSet, maxItemsPerSession, selectedWordIds]
  );

  // Quick preset: Chọn thêm toàn bộ các từ đang hiển thị theo bộ lọc / tìm kiếm hiện tại vào danh sách đã chọn (loại trừ từ tạm ẩn/ngừng sử dụng)
  const handleSelectFiltered = useCallback(() => {
    const filteredIds = filteredWords
      .filter((w) => !isSrsWordUnavailable(w))
      .map((w) => w.id);
    const selectedSet = new Set(selectedWordIds);
    const newIds = Array.from(new Set(filteredIds.filter((id) => !selectedSet.has(id))));

    if (newIds.length === 0) {
      toast("Tất cả từ phù hợp trong danh sách hiện tại đã được chọn.", {
        id: "srs-select-filtered-none",
        duration: 2500,
      });
      return;
    }

    if (maxItemsPerSession > 0) {
      const remaining = Math.max(0, maxItemsPerSession - selectedWordIds.length);
      if (newIds.length > remaining) {
        toast.error(
          remaining === 0
            ? `Phiên ôn đã đủ ${maxItemsPerSession} từ.`
            : `Chỉ còn ${remaining} chỗ trống (giới hạn ${maxItemsPerSession} từ/phiên). Hãy chọn thủ công các từ phù hợp hoặc bỏ bớt từ tự chọn.`,
          { id: "srs-select-filtered-full", duration: 4000 }
        );
        return;
      }
    }

    setSelectedWordIds((prev) => Array.from(new Set([...prev, ...newIds])));
  }, [filteredWords, maxItemsPerSession, selectedWordIds]);

  // Deselect only self-selected words; mandatory overdue words stay selected.
  const handleDeselectAll = useCallback(() => {
    setSelectedWordIds((prev) => prev.filter((id) => mandatoryWordIdSet.has(id)));
  }, [mandatoryWordIdSet]);

  const handleRequestSingleDelete = useCallback((word: SavedSrsWord) => {
    setPendingSingleDeleteWord(word);
    setConfirmDeleteModal(true);
  }, []);

  // Xử lý xác nhận xóa vĩnh viễn từ vựng đã chọn khỏi sổ tay (Gọi DELETE /api/srs/saved-items/{id})
  const handleConfirmDelete = useCallback(async () => {
    const targetIds = pendingSingleDeleteWord
      ? [pendingSingleDeleteWord.id]
      : [...selectedWordIds];
    if (targetIds.length === 0) return;
    const count = targetIds.length;

    const toastId = toast.loading(`Đang xóa ${count} từ vựng...`);
    try {
      const results = await Promise.allSettled(
        targetIds.map((id) => srsApi.deleteSavedItem(id))
      );
      const succeededIds = targetIds.filter((_, idx) => results[idx].status === "fulfilled");

      if (succeededIds.length > 0) {
        const succeededSet = new Set(succeededIds);
        setWords((prev) => prev.filter((w) => !succeededSet.has(w.id)));
        const nextDeleted = Array.from(new Set([...deletedCardIds, ...succeededIds]));
        setDeletedCardIds(nextDeleted);
        setSelectedWordIds((prev) => prev.filter((id) => !succeededSet.has(id)));

        try {
          localStorage.setItem("srs_deleted_card_ids", JSON.stringify(nextDeleted));
          window.dispatchEvent(new CustomEvent("srs_saved_items_changed"));
        } catch {}

        toast.success(
          `Đã xóa vĩnh viễn ${succeededIds.length}/${count} từ vựng cùng lịch ôn tập khỏi sổ tay SRS.`,
          { id: toastId, duration: 3500 }
        );
        srsApi
          .getScheduleMetrics()
          .then((metrics) => setDashboardMetrics(metrics))
          .catch(() => {});
      } else {
        const firstErr = (results[0] as PromiseRejectedResult)?.reason;
        toast.error(getApiErrorMessage(firstErr, "Không thể xóa từ vựng. Vui lòng thử lại!"), {
          id: toastId,
        });
      }
      setConfirmDeleteModal(false);
      setPendingSingleDeleteWord(null);
    } catch (err: any) {
      toast.error(getApiErrorMessage(err, "Lỗi khi xóa từ vựng."), { id: toastId });
      setConfirmDeleteModal(false);
      setPendingSingleDeleteWord(null);
    }
  }, [selectedWordIds, deletedCardIds, pendingSingleDeleteWord]);

  // Navigate to Flashcards Studio
  const handleStartFlashcards = useCallback(() => {
    const targetWords = getSelectedAvailableWords();

    if (targetWords.length === 0) {
      toast.error(
        "Vui lòng chọn ít nhất 1 từ vựng khả dụng để ôn Flashcard.",
        { id: "srs-flashcards-empty" }
      );
      return;
    }

    if (maxItemsPerSession > 0 && targetWords.length > maxItemsPerSession) {
      toast.error(
        `Bạn đã chọn ${targetWords.length} từ, vượt giới hạn tối đa ${maxItemsPerSession} từ/phiên ôn.`,
        { id: "srs-flashcards-max-items", duration: 4500 }
      );
      return;
    }

    if (activeFlashcardSessionId) {
      setActiveModalKind("flashcard");
      return;
    }

    const itemIds = Array.from(new Set(targetWords.map((w) => w.id)));
    // Xác định các từ thực sự thuộc nhóm CẦN ÔN (isDue hoặc dueStatus: due_today | overdue)
    const dueWordIds = targetWords
      .filter((w) => w.isDue || w.dueStatus === "due_today" || w.dueStatus === "overdue")
      .map((w) => w.id);

    savePendingFlashcardLaunch({ itemIds, dueWordIds });
    markSrsInternalNavigation();
    router.push("/srs/flashcards");
  }, [getSelectedAvailableWords, activeFlashcardSessionId, maxItemsPerSession, router]);

  const handlePracticeSingleFlashcard = useCallback(
    (word: SavedSrsWord) => {
      if (isSrsWordUnavailable(word)) {
        toast.error(
          word.isRevoked
            ? "Ý nghĩa từ vựng này đã ngừng sử dụng."
            : "Từ vựng này hiện đang tạm ẩn, tạm thời không thể ôn tập."
        );
        return;
      }
      const isWordDue =
        word.isDue || word.dueStatus === "due_today" || word.dueStatus === "overdue";
      savePendingFlashcardLaunch({
        itemIds: [word.id],
        dueWordIds: isWordDue ? [word.id] : [],
      });
      markSrsInternalNavigation();
      router.push("/srs/flashcards");
    },
    [router]
  );

  const handlePracticeSingleQuiz = useCallback(
    (word: SavedSrsWord) => {
      if (isSrsWordUnavailable(word)) {
        toast.error(
          word.isRevoked
            ? "Ý nghĩa từ vựng này đã ngừng sử dụng."
            : "Từ vựng này hiện đang tạm ẩn, tạm thời không thể làm Quiz."
        );
        return;
      }
      const uniqueIds = [word.id];
      const isWordDue =
        word.isDue || word.dueStatus === "due_today" || word.dueStatus === "overdue";

      if (activeQuizAttemptId) {
        setActiveModalKind("quiz");
        return;
      }

      savePendingQuizLaunch({
        itemIds: uniqueIds,
        dueWordIds: isWordDue ? [word.id] : [],
        mode: "exam",
      });
      markSrsInternalNavigation();
      router.push("/srs/quiz");
    },
    [activeQuizAttemptId, router]
  );

  // Navigate to Smart Quiz directly (Hỗ trợ báo lỗi qua react-hot-toast cả khi ở trên và khi cuộn xuống dưới)
  const handleStartQuiz = useCallback(
    (mode: "exam" | "practice" = "exam", triggerPosition: "top" | "bottom" = "top") => {
      const targetWords = getSelectedAvailableWords();
      const toastPosition = triggerPosition === "bottom" ? "bottom-center" : "top-center";

      if (targetWords.length === 0) {
        toast.error(
          "Vui lòng chọn ít nhất 1 từ vựng khả dụng để làm Quiz.",
          {
            id: "srs-quiz-empty",
            position: toastPosition,
          }
        );
        return;
      }

      if (maxItemsPerSession > 0 && targetWords.length > maxItemsPerSession) {
        toast.error(
          `Bạn đã chọn ${targetWords.length} từ, vượt giới hạn tối đa ${maxItemsPerSession} từ/phiên ôn.`,
          {
            id: "srs-quiz-max-items",
            position: toastPosition,
            duration: 4500,
          }
        );
        return;
      }

      if (activeQuizAttemptId) {
        setActiveModalKind("quiz");
        return;
      }

      const uniqueIds = Array.from(new Set(targetWords.map((w) => w.id)));

      // Xác định các từ thực sự thuộc nhóm CẦN ÔN (isDue hoặc dueStatus: due_today | overdue)
      const dueWordIds = targetWords
        .filter((w) => w.isDue || w.dueStatus === "due_today" || w.dueStatus === "overdue")
        .map((w) => w.id);

      savePendingQuizLaunch({
        itemIds: uniqueIds,
        dueWordIds,
        mode,
      });
      markSrsInternalNavigation();
      router.push("/srs/quiz");
    },
    [getSelectedAvailableWords, activeQuizAttemptId, maxItemsPerSession, router]
  );

  // Toast thông báo xuất hiện từ trên xuống, thu ngược từ dưới lên (3s), tự động thu lại khi bấm nút khác (chống spam)
  const showFilterToast = useCallback((filter: SrsFilterMode, isActivating: boolean) => {
    if (filterToastTimerRef.current) {
      clearTimeout(filterToastTimerRef.current);
      filterToastTimerRef.current = null;
    }

    filterToastCounterRef.current += 1;
    const toastId = filterToastCounterRef.current;

    setActiveFilterToast({
      id: toastId,
      filter,
      isActivating,
    });

    filterToastTimerRef.current = setTimeout(() => {
      setActiveFilterToast(null);
      filterToastTimerRef.current = null;
    }, 3000);
  }, []);

  return (
    <div
      className={cn(
        "space-y-4 sm:space-y-5 pt-1 animate-in fade-in duration-300 w-full flex-1 flex flex-col",
        selectedWordIds.length > 0 ? "pb-24 sm:pb-28" : "pb-4"
      )}
    >
      {/* ── Breadcrumb Root chuẩn Learner (2 cấp: Kho video › Ôn tập) ── */}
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
          Ôn tập
        </span>
      </nav>

      <SrsSubNav />

      {(() => {
        const overdueCount = dashboardMetrics?.overdueCount ?? 0;
        const maxOverdue = dashboardMetrics?.maxOverdueItemsBeforeSaveBlock ?? 0;
        const todaySaved = dashboardMetrics?.todaySavedCount ?? 0;
        const maxDaily = dashboardMetrics?.maxDailySavedItems ?? 0;
        const maxPerSession = dashboardMetrics?.maxItemsPerSession ?? 30;
        const isOverdueBlocked = maxOverdue > 0 && overdueCount >= maxOverdue;
        const isDailyBlocked = maxDaily > 0 && todaySaved >= maxDaily;

        if (!isOverdueBlocked && !isDailyBlocked) return null;

        return (
          <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 rounded-2xl border border-amber-300/80 dark:border-amber-700/70 bg-amber-50/90 dark:bg-amber-950/35 text-xs text-amber-900 dark:text-amber-200">
            <div className="flex items-start gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <div className="space-y-0.5">
                {isOverdueBlocked && (
                  <p className="font-semibold">
                    Đang tạm khóa lưu từ mới vì có{" "}
                    <strong>
                      {overdueCount}/{maxOverdue}
                    </strong>{" "}
                    từ quá hạn chưa ôn. Hãy ôn bớt để mở khóa lại!
                  </p>
                )}
                {isDailyBlocked && (
                  <p className="font-semibold">
                    Bạn đã đạt giới hạn lưu{" "}
                    <strong>
                      {todaySaved}/{maxDaily}
                    </strong>{" "}
                    từ trong ngày hôm nay.
                  </p>
                )}
              </div>
            </div>
            {maxPerSession > 0 && (
              <span className="px-2.5 py-1 rounded-full bg-white/80 dark:bg-slate-900/60 border border-amber-200 dark:border-amber-800/60 text-[11px] font-bold shrink-0">
                Tối đa {maxPerSession} từ/phiên
              </span>
            )}
          </div>
        );
      })()}

      {/* ── Khu vực Phía Trên: Tỉ lệ 5/12 Trái (Trọng tâm ôn tập) | 7/12 Phải (Tổng quan chỉ số) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch gap-4">
        {/* BƯỚC 4 — CỘT TRÁI: Hero Section 1 Thẻ Spotlight + Tự động chuyển 5s & Nút chuyển qua lại (Vòng lặp tuần hoàn) */}
        {(() => {
          const safeSpotlightIndex =
            spotlightWords.length > 0
              ? ((spotlightIndex % spotlightWords.length) + spotlightWords.length) % spotlightWords.length
              : 0;
          const activeSpotlightWord = spotlightWords[safeSpotlightIndex] || null;
          const canPrevSpotlight = spotlightWords.length > 1;
          const canNextSpotlight = spotlightWords.length > 1;

          return (
            <div
              onMouseEnter={() => setIsSpotlightHovered(true)}
              onMouseLeave={() => setIsSpotlightHovered(false)}
              className="lg:col-span-5 w-full min-w-0 lg:h-[316px] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs flex flex-col justify-between gap-2.5 overflow-hidden"
            >
              {/* Header của Hero Section + Nút chuyển qua lại giữa các từ trọng tâm */}
              <div className="shrink-0 flex items-center justify-between gap-2">
                <div className="min-w-0 flex items-center gap-2">
                  <h2 className="text-sm sm:text-base font-extrabold text-[#2d3436] dark:text-white leading-tight truncate">
                    Trọng tâm ôn tập hôm nay
                  </h2>
                </div>

                {spotlightWords.length > 0 ? (
                  <div className="inline-flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={!canPrevSpotlight}
                      onClick={() => {
                        setIsSpotlightFlipped(false);
                        setSpotlightDirection(-1);
                        setSpotlightIndex((prev) => {
                          const next = (prev - 1 + spotlightWords.length) % spotlightWords.length;
                          setCachedSpotlightIndex(next);
                          return next;
                        });
                      }}
                      className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 hover:border-[#5B8267] text-slate-600 dark:text-slate-200 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
                      title="Từ ưu tiên trước"
                      aria-label="Từ ưu tiên trước"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="min-w-[44px] text-center text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                      {safeSpotlightIndex + 1}/{spotlightWords.length}
                    </span>
                    <button
                      type="button"
                      disabled={!canNextSpotlight}
                      onClick={() => {
                        setIsSpotlightFlipped(false);
                        setSpotlightDirection(1);
                        setSpotlightIndex((prev) => {
                          const next = (prev + 1) % spotlightWords.length;
                          setCachedSpotlightIndex(next);
                          return next;
                        });
                      }}
                      className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 hover:border-[#5B8267] text-slate-600 dark:text-slate-200 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
                      title="Từ ưu tiên tiếp theo"
                      aria-label="Từ ưu tiên tiếp theo"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#e2ede5] dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] dark:border dark:border-[#7da78c]/45 text-[11px] font-bold shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Đã hoàn thành</span>
                  </div>
                )}
              </div>

              {/* 1 Thẻ Spotlight duy nhất với hiệu ứng trượt ngang mượt mà (Slide Carousel) */}
              {!activeSpotlightWord ? (
                <div className="flex-1 min-h-0 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center text-center p-4">
                  <CheckCircle2 className="w-8 h-8 text-[#5B8267] mb-1.5" />
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    Bạn đã hoàn thành hết mục tiêu cần ôn hôm nay!
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Hãy lưu thêm từ mới từ video bài học hoặc làm bài ôn tập tự do.
                  </p>
                </div>
              ) : (
                <div className="relative flex-1 min-h-0 overflow-hidden rounded-2xl">
                  <AnimatePresence initial={false} custom={spotlightDirection} mode="popLayout">
                    <motion.div
                      key={`spotlight-${activeSpotlightWord.id}`}
                      custom={spotlightDirection}
                      variants={{
                        enter: (dir: number) => ({
                          x: dir > 0 ? "100%" : "-100%",
                          opacity: 0.3,
                        }),
                        center: {
                          x: 0,
                          opacity: 1,
                        },
                        exit: (dir: number) => ({
                          x: dir > 0 ? "-100%" : "100%",
                          opacity: 0.3,
                        }),
                      }}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                      className="w-full h-full"
                    >
                      <SrsSpotlightFlipCard
                        item={activeSpotlightWord}
                        isSelected={selectedWordIds.includes(activeSpotlightWord.id)}
                        isMandatory={mandatoryWordIdSet.has(activeSpotlightWord.id)}
                        isSelectionFull={isSelectionFull}
                        onToggleSelect={handleToggleSelect}
                        onPreviewVideo={handleOpenPreviewVideo}
                        onFlipChange={setIsSpotlightFlipped}
                        onDeleteWord={handleRequestSingleDelete}
                      />
                    </motion.div>
                  </AnimatePresence>
                </div>
              )}
            </div>
          );
        })()}

        {/* Khối Gộp 4 Chỉ Số Thống Kê (Tỉ lệ 7/12 rộng rãi cho 4 thẻ căn giữa, đồng bộ chiều cao lg:h-[316px]) */}
        <div className="lg:col-span-7 w-full min-w-0 lg:h-[316px] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs flex flex-col justify-between gap-2.5 overflow-visible">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#a3c4ad] flex items-center justify-center">
                <BarChart3 className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs sm:text-sm font-black text-slate-800 dark:text-slate-100">
                Tổng quan chỉ số ôn tập
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Link
                href="/srs/history"
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/10 hover:bg-[#5B8267]/20 dark:bg-[#5B8267]/25 dark:hover:bg-[#5B8267]/35 text-[#5B8267] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/50 transition-colors"
                title="Xem lịch sử làm Quiz và phiên Flashcard"
              >
                <Clock className="w-3 h-3" />
                Lịch sử
              </Link>
              <span
                onClick={() => {
                  if (activeFilter !== "all") {
                    setActiveFilter("all");
                    showFilterToast("all", false);
                  }
                  setSortBy("saved");
                  setSortOrder("desc");
                  wordListRef.current?.scrollIntoView({ behavior: "smooth" });
                }}
                className={cn(
                  "px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer transition-colors",
                  activeFilter === "all"
                    ? "bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border-[#5B8267] dark:border-[#7da78c]/65"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700"
                )}
                title="Bấm để xem tất cả từ vựng"
              >
                Tổng: {effectiveTotalActive} từ
              </span>
            </div>
          </div>

          <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* Ô 1: Cần ôn tập */}
            {(() => {
              const hasOverdue = effectiveOverdueCount > 0 && effectiveDueCount > 0;
              return (
                <div
                  onClick={() => {
                    const nextFilter = activeFilter === "due" ? "all" : "due";
                    setActiveFilter(nextFilter);
                    if (nextFilter === "due") {
                      setSortBy("due");
                      setSortOrder("asc");
                    } else {
                      setSortBy("saved");
                      setSortOrder("desc");
                    }
                    showFilterToast("due", nextFilter === "due");
                    wordListRef.current?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className={cn(
                    "relative group min-w-0 rounded-2xl border p-3 flex flex-col justify-between gap-1 transition-all duration-200 cursor-pointer shadow-xs hover:shadow-md hover:-translate-y-0.5",
                    activeFilter === "due"
                      ? "ring-2 ring-amber-500 shadow-md bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700"
                      : "bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/60 hover:border-amber-400 dark:hover:border-amber-600 hover:bg-amber-100/40 dark:hover:bg-amber-950/50"
                  )}
                >
                  {/* Hàng trên: Tiêu đề Cần ôn tập bên trái & 2 phần Quá hạn / Tới Hạn đưa lên góc trên bên phải */}
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Flame className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 fill-current shrink-0" />
                      <span className="text-[11px] font-bold uppercase tracking-wide truncate text-amber-800 dark:text-amber-300">
                        Cần ôn tập
                      </span>
                    </div>

                    {effectiveDueCount > 0 && (
                      <div className="flex items-center gap-1 shrink-0">
                        {hasOverdue && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9.5px] font-mono font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/80 whitespace-nowrap">
                            <span>Quá hạn: {effectiveOverdueCount}</span>
                          </span>
                        )}
                        {effectiveDueTodayCount > 0 && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9.5px] font-mono font-bold bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 border border-amber-300/80 dark:border-amber-700 whitespace-nowrap">
                            <span>Tới Hạn: {effectiveDueTodayCount}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Hàng giữa: Số lượng từ cần ôn tập lớn & nổi bật */}
                  <div className="flex items-baseline gap-1.5 flex-wrap my-auto pt-1">
                    <span className="text-2xl sm:text-[26px] font-black font-mono leading-none text-amber-900 dark:text-amber-200">
                      {animatedDueCount}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      từ
                    </span>

                    {(todayDueReviewedCount > 0 ||
                      (quizCompletedInfo?.dueReviewed && quizCompletedInfo.dueReviewed > 0)) ? (
                      <span
                        className={cn(
                          "px-1.5 py-0.5 rounded-full text-[9.5px] font-mono font-bold bg-[#e2ede5] dark:bg-[#5B8267]/30 text-[#395342] dark:text-[#b5dec0] border border-[#a3c4ad] dark:border-[#7da78c]/55 inline-flex items-center gap-0.5",
                          isCountAnimating && "animate-bounce"
                        )}
                      >
                        <ArrowDown className="w-2.5 h-2.5 text-[#5B8267] dark:text-[#a3c4ad] shrink-0" />
                        -{todayDueReviewedCount || quizCompletedInfo?.dueReviewed}
                      </span>
                    ) : null}
                  </div>

                  {/* Phần mô tả dưới chân thẻ */}
                  <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate shrink-0 leading-tight">
                    {effectiveDueCount > 0
                      ? effectiveOverdueCount > 0
                        ? `Có ${effectiveOverdueCount} từ quá hạn, ${effectiveDueTodayCount} từ tới hạn`
                        : `Có ${effectiveDueTodayCount} từ tới hạn hôm nay`
                      : "Đã hoàn tất hôm nay"}
                  </p>
                </div>
              );
            })()}

            {/* Ô 2: Tỉ lệ nhớ thực tế (30 ngày) + Đồng hồ bán nguyệt lớn full chiều cao */}
            <div className="relative group min-w-0 rounded-2xl bg-sky-50/55 dark:bg-sky-950/20 border border-sky-200/80 dark:border-sky-800/60 px-3 py-2.5 flex items-stretch justify-between gap-2 transition-all duration-200 shadow-xs hover:shadow-md hover:-translate-y-0.5 hover:border-sky-300 dark:hover:border-sky-600 hover:bg-sky-100/40 dark:hover:bg-sky-950/40">
              <div className="min-w-0 flex-1 flex flex-col justify-between gap-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <BarChart3 className="w-3.5 h-3.5 text-[#2E90D9] dark:text-sky-400 shrink-0" />
                  <span className="text-[11px] font-bold text-[#2E90D9] dark:text-sky-300 uppercase tracking-wide truncate">
                    Tỉ lệ nhớ (30d)
                  </span>
                </div>

                <div className="flex items-baseline gap-1.5 flex-wrap my-auto">
                  <span className="text-2xl sm:text-[26px] font-black font-mono leading-none text-slate-900 dark:text-sky-100">
                    {animatedAvgRetention}%
                  </span>
                  {deltas.retentionDiff > 0 ? (
                    <span className="px-1.5 py-0.5 rounded-full text-[9.5px] font-mono font-bold bg-[#e2ede5] dark:bg-[#5B8267]/30 text-[#395342] dark:text-[#b5dec0] border border-[#a3c4ad] dark:border-[#7da78c]/55 inline-flex items-center gap-0.5">
                      <ArrowUp className="w-2.5 h-2.5 text-[#5B8267] dark:text-[#a3c4ad] shrink-0" />
                      +{deltas.retentionDiff}%
                    </span>
                  ) : deltas.retentionDiff < 0 ? (
                    <span className="px-1.5 py-0.5 rounded-full text-[9.5px] font-mono font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-700 inline-flex items-center gap-0.5">
                      <ArrowDown className="w-2.5 h-2.5 text-rose-600 shrink-0" />
                      {deltas.retentionDiff}%
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold text-[#5B8267] dark:text-[#a3c4ad]">
                      {animatedAvgRetention >= 80 ? "Rất tốt" : animatedAvgRetention >= 50 ? "Khá" : "Cần rèn"}
                    </span>
                  )}
                </div>

                <p className="text-[10.5px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-tight">
                  {dashboardMetrics && dashboardMetrics.totalReviewsLast30Days > 0
                    ? `Đúng ${dashboardMetrics.successfulReviewsLast30Days}/${dashboardMetrics.totalReviewsLast30Days} lượt ôn`
                    : "Mục tiêu chuẩn > 80%"}
                </p>
              </div>

              <div className="w-[152px] xl:w-[172px] h-[92px] self-center shrink-0 flex items-center justify-center">
                <SrsRetentionGauge
                  rate={animatedAvgRetention}
                  totalReviews={dashboardMetrics?.totalReviewsLast30Days ?? 0}
                  successfulReviews={dashboardMetrics?.successfulReviewsLast30Days ?? 0}
                />
              </div>
            </div>

            {/* Ô 3: Từ hay quên (Leech) + Vòng tròn Donut lớn full chiều cao */}
            {(() => {
              const hasLeech = effectiveLeechCount > 0;
              return (
                <div
                  onClick={() => {
                    const nextFilter = activeFilter === "leech" ? "all" : "leech";
                    setActiveFilter(nextFilter);
                    if (nextFilter === "leech") {
                      setSortBy("leech");
                      setSortOrder("desc");
                    } else {
                      setSortBy("saved");
                      setSortOrder("desc");
                    }
                    showFilterToast("leech", nextFilter === "leech");
                    wordListRef.current?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className={cn(
                    "relative group min-w-0 rounded-2xl border px-3 py-2.5 flex items-stretch justify-between gap-2 transition-all duration-200 cursor-pointer shadow-xs hover:shadow-md hover:-translate-y-0.5",
                    activeFilter === "leech"
                      ? "ring-2 ring-rose-500 shadow-md bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700"
                      : hasLeech
                      ? "bg-rose-50/60 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/60 hover:border-rose-300 dark:hover:border-rose-700 hover:bg-rose-100/40 dark:hover:bg-rose-950/50"
                      : "bg-slate-50/80 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-100/60"
                  )}
                >
                  <div className="min-w-0 flex-1 flex flex-col justify-between gap-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <AlertTriangle
                        className={cn(
                          "w-3.5 h-3.5 shrink-0",
                          hasLeech ? "text-rose-600 dark:text-rose-400" : "text-slate-400"
                        )}
                      />
                      <span
                        className={cn(
                          "text-[11px] font-bold uppercase tracking-wide truncate",
                          hasLeech ? "text-rose-700 dark:text-rose-300" : "text-slate-600 dark:text-slate-300"
                        )}
                      >
                        Từ hay quên
                      </span>
                    </div>

                    <div className="flex items-baseline gap-1.5 flex-wrap my-auto">
                      <span
                        className={cn(
                          "text-2xl sm:text-[26px] font-black font-mono leading-none",
                          hasLeech ? "text-rose-900 dark:text-rose-200" : "text-slate-900 dark:text-white"
                        )}
                      >
                        {animatedLeechCount}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        từ
                      </span>
                      {hasLeech ? (
                        <span className="px-1.5 py-0.5 rounded-full text-[9.5px] font-bold bg-rose-500 text-white">
                          Cảnh báo
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded-full text-[9.5px] font-bold bg-[#e2ede5] dark:bg-[#5B8267]/30 text-[#395342] dark:text-[#b5dec0] dark:border dark:border-[#7da78c]/45">
                          Tối ưu
                        </span>
                      )}
                    </div>

                    <p className="text-[10.5px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-tight">
                      Từ khó nhớ hoặc sai nhiều lần
                    </p>
                  </div>

                  <div className="w-[104px] xl:w-[116px] h-[94px] self-center shrink-0 flex items-center justify-center">
                    <SrsDonutChart
                      value={effectiveLeechCount}
                      total={effectiveTotalActive}
                      activeColor="#e11d48"
                      trackColorClass={
                        hasLeech
                          ? "stroke-rose-200/80 dark:stroke-rose-900/60"
                          : "stroke-[#5B8267]/30 dark:stroke-slate-700/80"
                      }
                      centerLabel={`${kpiChartsData.leechRate}%`}
                      centerSubLabel="tổng từ"
                      tooltip={`${effectiveLeechCount}/${effectiveTotalActive} từ hay quên`}
                    />
                  </div>
                </div>
              );
            })()}

            {/* Ô 4: Mức độ thành thạo + Biểu đồ 2 cột lớn hạ sát đáy */}
            <div
              onClick={() => {
                const nextFilter = activeFilter === "mastered" ? "all" : "mastered";
                setActiveFilter(nextFilter);
                if (nextFilter === "mastered") {
                  setSortBy("mastered");
                  setSortOrder("desc");
                } else {
                  setSortBy("saved");
                  setSortOrder("desc");
                }
                showFilterToast("mastered", nextFilter === "mastered");
                wordListRef.current?.scrollIntoView({ behavior: "smooth" });
              }}
              className={cn(
                "relative group min-w-0 rounded-2xl border px-3 py-2.5 flex items-stretch justify-between gap-2 transition-all duration-200 cursor-pointer shadow-xs hover:shadow-md hover:-translate-y-0.5",
                activeFilter === "mastered"
                  ? "ring-2 ring-[#5B8267] dark:ring-[#7da78c] shadow-md bg-[#f3f7f4] dark:bg-[#5B8267]/25 border-[#5B8267]/50 dark:border-[#7da78c]/65"
                  : "bg-[#f3f7f4]/70 dark:bg-[#5B8267]/15 border-[#c7dccd]/80 dark:border-[#7da78c]/45 hover:border-[#7da78c] dark:hover:border-[#a3c4ad]/70 hover:bg-[#e2ede5]/60 dark:hover:bg-[#5B8267]/25"
              )}
            >
              <div className="min-w-0 flex-1 flex flex-col justify-between gap-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#a3c4ad] shrink-0" />
                  <span className="text-[11px] font-bold text-[#5B8267] dark:text-[#b5dec0] uppercase tracking-wide truncate">
                    Thành thạo
                  </span>
                </div>

                <div className="flex items-baseline gap-1.5 flex-wrap my-auto">
                  <span className="text-2xl sm:text-[26px] font-black font-mono leading-none text-[#5B8267] dark:text-[#b5dec0]">
                    {animatedMasteryRate}%
                  </span>
                  {deltas.masteredDiff > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[9.5px] font-mono font-bold bg-[#e2ede5] dark:bg-[#5B8267]/35 text-[#395342] dark:text-[#b5dec0] inline-flex items-center">
                      +{deltas.masteredDiff}
                    </span>
                  )}
                </div>

                <p className="text-[10.5px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-tight">
                  Nhớ vững chu kỳ &gt; 21 ngày
                </p>
              </div>

              <div className="w-[156px] xl:w-[176px] h-[94px] self-end shrink-0 flex items-end justify-center">
                <SrsMiniColumnChart
                  items={kpiChartsData.masteryComparisonBars}
                  ariaLabel="So sánh số từ đang học và thành thạo"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Nhịp độ ôn tập SRS (Heatmap thu gọn) & Top 8 từ cần ôn tập ──────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch gap-4">
        <div className="lg:col-span-6 min-w-0 flex flex-col">
          <SrsReviewHeatmapCard />
        </div>
        <div className="lg:col-span-6 min-w-0 flex flex-col">
          <SrsTopDueWordsCard
            totalDueCount={effectiveDueCount}
            badgePrefix="Hôm nay:"
            showDateSubheader={false}
            hideCta
            compactRows
            refreshKey={deletedCardIds.length}
            className="rounded-3xl bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800"
          />
        </div>
      </div>

      {/* ── 3. Word List Management & Study Launcher ──────── */}
      <div
        ref={wordListRef}
        className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl shadow-sm overflow-visible transition-all duration-300 flex-1 flex flex-col"
      >
        {/* Sổ tay từ vựng Section Header + Bộ lọc dueOnly + Search Toolbar */}
        <div className="p-4 sm:px-6 sm:py-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3.5 border-b border-slate-100 dark:border-slate-800">
          {/* Bên trái: Tiêu đề + Tổng số từ + Bộ lọc dueOnly & Chọn nhanh */}
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-0">
            <div className="flex items-center gap-3 sm:shrink-0 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-[#5B8267]/10 text-[#5B8267] dark:bg-[#5B8267]/25 dark:text-[#a3c4ad] flex items-center justify-center shrink-0 shadow-xs">
                <Layers className="w-5 h-5" />
              </div>
              <div className="flex items-center gap-2.5 flex-wrap min-w-0">
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  Danh mục từ vựng trong sổ tay ôn tập
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shrink-0">
                  {hasAnyActiveFilter ? `${filteredWords.length}/${stats.total} từ vựng` : `${stats.total} từ vựng`}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 xl:flex-1 xl:min-w-[340px]">
              {/* Dropdown Phân loại & Sắp xếp danh mục từ vựng (Mới lưu, Cần ôn, Từ hay quên, Bảng chữ cái) */}
              <div ref={categoryDropdownRef} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setIsCategoryDropdownOpen((prev) => !prev)}
                  className={cn(
                    "inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs border select-none",
                    isCategoryDropdownOpen
                      ? "bg-white dark:bg-slate-800 border-[#5B8267] ring-2 ring-[#5B8267]/20 text-[#5B8267] dark:text-[#b5dec0]"
                      : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600"
                  )}
                  title="Chọn danh mục và kiểu sắp xếp từ vựng"
                >
                  <div className="flex items-center gap-1.5">
                    {sortBy === "saved" && (
                      <>
                        <Calendar className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#a3c4ad]" />
                        <span>Ngày lưu</span>
                      </>
                    )}
                    {sortBy === "due" && (
                      <>
                        <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        <span className="text-amber-700 dark:text-amber-300">Hạn ôn</span>
                      </>
                    )}
                    {sortBy === "leech" && (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                        <span className="text-rose-700 dark:text-rose-300">Mức độ hay quên</span>
                      </>
                    )}
                    {sortBy === "mastered" && (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#a3c4ad]" />
                        <span className="text-[#5B8267] dark:text-[#b5dec0]">Thành thạo</span>
                      </>
                    )}
                    {sortBy === "alphabetical" && (
                      <>
                        <ArrowDownWideNarrow className="w-3.5 h-3.5 text-indigo-500" />
                        <span className="text-indigo-600 dark:text-indigo-400">Bảng chữ cái</span>
                      </>
                    )}
                  </div>
                  <ChevronDown
                    className={cn(
                      "w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ml-0.5",
                      isCategoryDropdownOpen && "rotate-180 text-[#5B8267]"
                    )}
                  />
                </button>

                {/* Dropdown Menu Tiêu chí sắp xếp */}
                {isCategoryDropdownOpen && (
                  <div className="absolute left-0 top-full mt-1.5 z-50 w-60 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 shadow-xl p-1.5 space-y-1 animate-in fade-in zoom-in-95 duration-100">
                    <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Sắp xếp danh sách theo
                    </div>

                    {/* Ngày lưu */}
                    <button
                      type="button"
                      onClick={() => handleSortByChange("saved")}
                      className={cn(
                        "w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left transition-all cursor-pointer",
                        sortBy === "saved"
                          ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] font-bold"
                          : "text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-[#f3f7f4] dark:bg-[#5B8267]/20 flex items-center justify-center shrink-0">
                          <Calendar className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#a3c4ad]" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold">Ngày lưu</div>
                          <p className="text-[10px] text-slate-400 font-normal truncate">
                            Mới nhất hoặc cũ nhất
                          </p>
                        </div>
                      </div>
                      {sortBy === "saved" && (
                        <Check className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
                      )}
                    </button>

                    {/* Hạn ôn */}
                    <button
                      type="button"
                      onClick={() => handleSortByChange("due")}
                      className={cn(
                        "w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left transition-all cursor-pointer",
                        sortBy === "due"
                          ? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-bold"
                          : "text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-950/40 flex items-center justify-center shrink-0">
                          <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold">Hạn ôn</div>
                          <p className="text-[10px] text-slate-400 font-normal truncate">
                            Đến hạn gấp hoặc chu kỳ xa
                          </p>
                        </div>
                      </div>
                      {sortBy === "due" && (
                        <Check className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      )}
                    </button>

                    {/* Mức độ hay quên */}
                    <button
                      type="button"
                      onClick={() => handleSortByChange("leech")}
                      className={cn(
                        "w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left transition-all cursor-pointer",
                        sortBy === "leech"
                          ? "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-bold"
                          : "text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-rose-50 dark:bg-rose-950/40 flex items-center justify-center shrink-0">
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold">Mức độ hay quên</div>
                          <p className="text-[10px] text-slate-400 font-normal truncate">
                            Quên nhiều lần nhất hoặc ít nhất
                          </p>
                        </div>
                      </div>
                      {sortBy === "leech" && (
                        <Check className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                      )}
                    </button>

                    {/* Mức độ thành thạo */}
                    <button
                      type="button"
                      onClick={() => handleSortByChange("mastered")}
                      className={cn(
                        "w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left transition-all cursor-pointer",
                        sortBy === "mastered"
                          ? "bg-[#f3f7f4] dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] font-bold"
                          : "text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-[#f3f7f4] dark:bg-[#5B8267]/20 flex items-center justify-center shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#a3c4ad]" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold">Mức độ thành thạo</div>
                          <p className="text-[10px] text-slate-400 font-normal truncate">
                            Thành thạo cao nhất hoặc thấp nhất
                          </p>
                        </div>
                      </div>
                      {sortBy === "mastered" && (
                        <Check className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
                      )}
                    </button>

                    {/* Bảng chữ cái */}
                    <button
                      type="button"
                      onClick={() => handleSortByChange("alphabetical")}
                      className={cn(
                        "w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left transition-all cursor-pointer",
                        sortBy === "alphabetical"
                          ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-bold"
                          : "text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center shrink-0">
                          <ArrowDownWideNarrow className="w-3.5 h-3.5 text-indigo-500" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold">Bảng chữ cái</div>
                          <p className="text-[10px] text-slate-400 font-normal truncate">
                            Theo âm đọc Hiragana A → Z
                          </p>
                        </div>
                      </div>
                      {sortBy === "alphabetical" && (
                        <Check className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                      )}
                    </button>
                  </div>
                )}
              </div>

              {/* Chọn tất cả từ đang lọc */}
              <button
                type="button"
                onClick={handleSelectFiltered}
                disabled={isSelectionFull}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold border border-slate-200 dark:border-slate-700 transition-all cursor-pointer shadow-2xs active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 shrink-0 whitespace-nowrap"
                title={
                  isSelectionFull
                    ? `Phiên ôn đã đủ ${maxItemsPerSession} từ`
                    : hasAnyActiveFilter
                    ? "Chọn tất cả các từ đang hiển thị trên bảng theo bộ lọc hiện tại"
                    : "Chọn tất cả từ vựng trong sổ tay"
                }
              >
                <Check className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>
                  {isSelectionFull
                    ? `Đã đủ chỗ (${selectedWordIds.length}/${maxItemsPerSession})`
                    : hasAnyActiveFilter
                    ? `Chọn đang lọc (${filteredWords.filter((w) => !isSrsWordUnavailable(w)).length})`
                    : `Chọn tất cả (${filteredWords.filter((w) => !isSrsWordUnavailable(w)).length})`}
                </span>
              </button>

              {selfSelectedWordIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleDeselectAll}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer font-semibold shrink-0 whitespace-nowrap"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Bỏ chọn tự chọn ({selfSelectedWordIds.length})</span>
                </button>
              )}
            </div>
          </div>

          {/* Bên phải: Đang chọn (màn hình rộng) + Tìm kiếm */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0 xl:ml-auto xl:justify-end">
            <span className="hidden min-[1600px]:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] dark:border dark:border-[#7da78c]/45 text-xs font-bold shrink-0 tabular-nums">
              Đang chọn: {selectedWordIds.length} từ
              <span className="font-semibold opacity-80">
                ({mandatoryWordIds.length} bắt buộc + {selfSelectedWordIds.length} tự chọn)
              </span>
            </span>

            {/* Multi-field Intelligent Search Box */}
            <div className="relative w-full sm:w-64 lg:w-72 shrink-0">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm Hán tự, cách đọc, nghĩa..."
                className="w-full pl-9 pr-8 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 border border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-900 focus:border-[#5B8267] focus:ring-2 focus:ring-[#5B8267]/20 focus:outline-none transition-all shadow-2xs font-medium"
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
        </div>

        {/* Permanent Word List Content Area (Luôn mở cố định) */}
        <div className="p-4 sm:p-6 space-y-4 flex-1 flex flex-col">
          {!isLoading && activeWords.length > 0 && (
            <SrsVocabularyFilterBar
              collectionFacets={collectionFacets}
              knowledgeTypeFacets={knowledgeTypeFacets}
              jlptFacets={jlptFacets}
              selectedCollectionId={selectedCollectionId}
              selectedKnowledgeType={selectedKnowledgeType}
              selectedJlptLevel={selectedJlptLevel}
              onChangeCollectionId={setSelectedCollectionId}
              onChangeKnowledgeType={setSelectedKnowledgeType}
              onChangeJlptLevel={setSelectedJlptLevel}
              onResetFilters={handleResetVocabFilters}
              totalCount={activeWords.length}
              filteredCount={filteredWords.length}
            />
          )}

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
              ) : dueWords.length === 0 && isDueOnlyTab ? (
                <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6 text-[#5B8267]" />
                  </div>
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Tuyệt vời! Hiện tại không có từ vựng nào đến hạn ôn tập
                  </p>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Bạn đã hoàn thành các từ đến hạn ôn. Hãy chuyển sang xem tất cả từ vựng hoặc luyện tập tự do.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveFilter("all");
                      setSortBy("saved");
                      setSortOrder("desc");
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer mt-2"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Xem tất cả từ vựng</span>
                  </button>
                </div>
              ) : words.length === 0 ? (
                <div className="text-center py-20 bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl space-y-4 p-8 max-w-lg mx-auto shadow-2xs">
                  <div className="w-16 h-16 mx-auto rounded-3xl bg-[#f3f7f4] dark:bg-[#5B8267]/20 border border-[#c7dccd]/70 dark:border-[#7da78c]/50 flex items-center justify-center text-[#5B8267] dark:text-[#a3c4ad]">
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
                    <Search className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {searchQuery
                      ? `Không tìm thấy từ vựng nào phù hợp với "${searchQuery}"`
                      : "Không có từ vựng nào trong danh sách hiện tại"}
                  </p>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    {searchQuery
                      ? "Hãy thử xóa từ khóa tìm kiếm hoặc điều chỉnh bộ lọc."
                      : "Hãy thử đổi bộ lọc hoặc lưu thêm từ mới từ video bài học."}
                  </p>
                  {hasAnyActiveFilter && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveFilter("all");
                        handleResetVocabFilters();
                        setSearchQuery("");
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer mt-2"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Xóa tất cả bộ lọc</span>
                    </button>
                  )}
                </div>
              ) : (
                <SrsWordBentoGrid
                  words={filteredWords}
                  selectedWordIds={selectedWordIds}
                  mandatoryWordIds={mandatoryWordIds}
                  isSelectionFull={isSelectionFull}
                  onToggleSelect={handleToggleSelect}
                  onPreviewVideo={handleOpenPreviewVideo}
                  onPracticeFlashcard={handlePracticeSingleFlashcard}
                  onPracticeQuiz={handlePracticeSingleQuiz}
                  onDeleteWord={handleRequestSingleDelete}
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onToggleSortOrder={toggleSortOrder}
                  isDueOnlyTab={activeFilter === "due"}
                  pageSize={bentoPageSize}
                  onPageSizeChange={handleBentoPageSizeChange}
                  filterKey={`${activeFilter}|${selectedCollectionId}|${selectedKnowledgeType}|${selectedJlptLevel}|${searchQuery.trim()}|${sortBy}|${sortOrder}`}
                />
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
                  {selfSelectedWordIds.length > 0 && (
                    <button
                      type="button"
                      onClick={handleDeselectAll}
                      className="text-xs text-slate-500 hover:text-red-500 dark:text-slate-400 dark:hover:text-red-400 underline underline-offset-2 transition-colors cursor-pointer shrink-0 ml-1"
                    >
                      Bỏ chọn tự chọn
                    </button>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  <span className="font-semibold text-rose-600 dark:text-rose-400">
                    {mandatoryWordIds.length} bắt buộc
                  </span>
                  <span> + </span>
                  <span className="font-semibold text-[#5B8267] dark:text-[#a3c4ad]">
                    {selfSelectedWordIds.length} tự chọn
                  </span>
                  <span> • Bấm chọn 1 trong 2 phương thức ôn tập để bắt đầu ngay.</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5 w-full sm:w-auto shrink-0 flex-wrap">
              <button
                type="button"
                onClick={() => setConfirmDeleteModal(true)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl font-bold text-xs sm:text-sm text-rose-700 dark:text-rose-300 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 transition-all cursor-pointer shadow-xs active:scale-95"
                title="Xóa các từ đã chọn khỏi sổ tay"
              >
                <Trash2 className="w-4 h-4 text-rose-500" />
                <span>Xóa</span>
              </button>

              <button
                type="button"
                onClick={handleStartFlashcards}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2 sm:py-2.5 rounded-xl font-bold text-xs sm:text-sm text-slate-800 dark:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer shadow-xs active:scale-95"
              >
                <BookOpen className="w-4 h-4 text-[#5B8267]" />
                <span>Flashcard ({selectedWordIds.length})</span>
              </button>

              <button
                type="button"
                onClick={() => handleStartQuiz("exam", "bottom")}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl font-bold text-xs sm:text-sm text-white bg-[#5B8267] hover:bg-[#4a6b54] shadow-md shadow-[#5B8267]/25 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              >
                <BrainCircuit className="w-4 h-4" />
                <span>Quiz ({selectedWordIds.length})</span>
                <ArrowRight className="w-4 h-4 hidden sm:inline" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal Xem Nhanh Clip Video Ngữ Cảnh (Render bằng Portal vào document.body để che phủ 100% màn hình, không bị lỗi đè bởi Banner hay Sidebar) ── */}
      {isMounted && previewWord && createPortal(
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
                    {currentClip && (
                      <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-[#5B8267]/30 dark:border-[#7da78c]/50 shrink-0">
                        Video {currentClipIndex + 1}/{activeClips.length}
                      </span>
                    )}
                    {isLoadingPreviewVideo && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300 shrink-0">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        <span>Đang tải video...</span>
                      </span>
                    )}
                  </div>
                  {currentClip && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {currentClip.videoTitle} • Mốc thời gian:{" "}
                      <strong className="text-amber-500">{formatClipTimeRange(currentClip)}</strong>
                    </p>
                  )}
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
                {currentClip ? (
                  <div className="relative group/player">
                    <EmbeddedVideoClip
                      key={`${currentClip.id || `${previewWord.id}-${currentClipIndex}`}-${currentClip.videoUrl ? "live" : "init"}`}
                      clip={currentClip}
                      context={{
                        videoId: (currentClip as any).videoId || previewWord.videoId || "",
                        videoTitle: currentClip.videoTitle,
                        timestamp: currentClip.timestamp,
                        videoThumbnail: currentClip.videoThumbnail,
                        videoSrc: currentClip.videoUrl,
                        savedText: currentClip.subtitleJp || previewWord.word,
                        targetWord: previewWord.word,
                      }}
                      targetWord={previewWord.word}
                      autoPlay={false}
                    />
                  </div>
                ) : (
                  <div className="p-8 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-2">
                    <Video className="w-8 h-8 text-slate-400 mx-auto" />
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      Bạn chưa nghe phân đoạn video nào chứa từ này
                    </p>
                    <p className="text-xs text-slate-500">
                      Video ngữ cảnh sẽ hiển thị sau khi bạn xem một phân đoạn chứa từ &ldquo;{previewWord.word}&rdquo;.
                    </p>
                  </div>
                )}

                {/* Phần Ý nghĩa từ vựng chia theo bên cột Video (đã bỏ dòng Lịch sử ôn) */}
                <div className="px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                        {previewWord.word}
                      </span>
                      {previewWord.reading && previewWord.reading !== previewWord.word && (
                        <span className="text-xs font-semibold text-[#5B8267] dark:text-[#a3c4ad]">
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

                  {((currentClip as any)?.videoId || previewWord.videoId) && (
                    <Link
                      href={`/watch/${(currentClip as any)?.videoId || previewWord.videoId}`}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#5B8267] hover:bg-[#4a6b54] transition-all cursor-pointer shadow-xs shrink-0 self-start sm:self-auto"
                    >
                      <span>Xem đầy đủ tập phim</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              </div>

              {/* CỘT PHẢI: Kéo khung Bộ sưu tập cao ngang bằng 100% với cột bên trái (từ đỉnh video xuống đáy khung Ý nghĩa) */}
              {activeClips.length > 0 && (
              <div className="w-full lg:w-[330px] xl:w-[360px] shrink-0 lg:relative">
                <aside className="w-full lg:absolute lg:inset-0 h-full max-h-[380px] lg:max-h-none bg-slate-50/50 dark:bg-slate-800/30 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-3 sm:p-3.5 flex flex-col overflow-hidden">
                  {/* Header cột phải */}
                  <div className="pb-2.5 border-b border-slate-200/70 dark:border-slate-800 space-y-1.5 shrink-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-6 h-6 rounded-lg bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#a3c4ad] flex items-center justify-center shrink-0">
                          <Video className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                          Bộ sưu tập video ngữ cảnh
                        </span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] shrink-0">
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
                              {formatClipTimeRange(clip)}
                            </span>
                          </div>

                          {/* Clip Meta */}
                          <div className="space-y-1 min-w-0 w-full">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                Cảnh {idx + 1}
                              </span>
                            </div>

                            <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2 group-hover:text-[#5B8267] dark:group-hover:text-[#a3c4ad] transition-colors">
                              {clip.seriesTitle || clip.videoTitle.split("·")[0]?.trim()}
                            </h4>

                            {/* Hàng dưới cùng: Thời lượng Clip bên trái + Nhãn "Đang chọn" ở góc dưới phải */}
                            <div className="flex items-center justify-between gap-2 pt-1">
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono">
                                {clip.clipInterval || `Clip ${formatClipTimeRange(clip)}`}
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
              )}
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
          onClick={() => {
            setConfirmDeleteModal(false);
            setPendingSingleDeleteWord(null);
          }}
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

            <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {pendingSingleDeleteWord ? (
                <p>
                  Bạn có chắc chắn muốn xóa vĩnh viễn từ vựng{" "}
                  <strong>{pendingSingleDeleteWord.word}</strong> khỏi sổ tay ôn tập không?
                </p>
              ) : (
                <p>
                  Bạn có chắc chắn muốn xóa vĩnh viễn <strong>{selectedWordIds.length} từ vựng</strong> đã chọn khỏi sổ tay ôn tập không?
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmDeleteModal(false);
                  setPendingSingleDeleteWord(null);
                }}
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

      {/* ── Modal Xác Nhận Phiên Quiz / Flashcard Đang Làm Dở (< 60 phút) khi quay lại trang SRS ── */}
      {isMounted && activeModalKind !== null && typeof document !== "undefined" && (() => {
        const isQuiz = activeModalKind === "quiz";
        const isCancelling = isQuiz ? isCancellingActiveQuiz : isCancellingActiveFlashcard;
        const expiresAt = isQuiz ? activeQuizMeta?.expiresAt : activeFlashcardMeta?.expiresAt;
        const minsLeft = expiresAt
          ? Math.max(1, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 60000))
          : null;

        return createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => !isCancelling && setActiveModalKind(null)}
            className="fixed inset-0 z-[99999] w-screen h-screen bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center space-y-4 shadow-2xl animate-in zoom-in-95 duration-200 my-auto"
            >
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => setActiveModalKind(null)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
                title="Đóng popup (Esc)"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/60 flex items-center justify-center shadow-md shadow-amber-500/10">
                <Clock className="w-6 h-6" />
              </div>

              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100">
                  {isQuiz
                    ? "Bạn có bài thi đang diễn ra!"
                    : "Bạn có phiên Flashcard đang diễn ra!"}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                  {isQuiz
                    ? "Bạn có muốn tiếp tục làm bài thi này không? Nếu không, hệ thống sẽ hủy bài để giải phóng phiên làm bài cho bạn."
                    : "Bạn có muốn tiếp tục học phiên này không? Nếu không, hệ thống sẽ hủy phiên để giải phóng phiên học cho bạn."}
                </p>
              </div>

              <div className="flex items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={() =>
                    isQuiz
                      ? handleCancelActiveQuiz(selectedWordIds.length > 0)
                      : handleCancelActiveFlashcard(selectedWordIds.length > 0)
                  }
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400 font-bold text-xs border border-rose-200/80 dark:border-rose-800 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isCancelling ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang hủy...</span>
                    </>
                  ) : (
                    <span>
                      {selectedWordIds.length > 0
                        ? isQuiz
                          ? "Hủy cũ & Mở bài mới"
                          : "Hủy cũ & Học bài mới"
                        : isQuiz
                        ? "Hủy bài thi"
                        : "Hủy phiên học"}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={isQuiz ? handleResumeActiveQuiz : handleResumeActiveFlashcard}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4A6B54] text-white font-bold text-xs shadow-md shadow-[#5B8267]/20 transition-all cursor-pointer disabled:opacity-50"
                >
                  <span>{isQuiz ? "Tiếp tục làm bài" : "Tiếp tục học bài"}</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        );
      })()}

      {/* ── Hot Toast Container (react-hot-toast tự động nổi trên màn hình cả khi cuộn chuột) ── */}
      <Toaster
        position="top-center"
        containerStyle={{
          zIndex: 999999,
        }}
        toastOptions={{
          duration: 4500,
          className:
            "!inline-flex !items-center !gap-2 !px-5 !py-2.5 !rounded-full !text-sm !font-bold !font-sans !shadow-2xl !backdrop-blur-md !border !bg-white/98 !text-slate-800 !border-slate-200/90 dark:!bg-[#151f28]/98 dark:!text-slate-100 dark:!border-slate-700/90 dark:!shadow-black/70",
          success: {
            className:
              "!border-2 !border-[#5B8267] dark:!border-[#7da78c]/85 !shadow-[#5B8267]/20 dark:!shadow-[#27372e]/60",
            iconTheme: {
              primary: "#5B8267",
              secondary: "#ffffff",
            },
          },
          error: {
            className:
              "!border-2 !border-rose-400 dark:!border-rose-500/80 !shadow-rose-500/15 dark:!shadow-rose-950/40",
            iconTheme: {
              primary: "#f43f5e",
              secondary: "#ffffff",
            },
          },
        }}
      />

      {/* ── Toast Thông Báo Chọn Lọc Danh Mục & Hoàn Tất Quiz (Framer Motion: Trượt từ trên xuống, thu lại lên trên, nền tối) ── */}
      {isMounted &&
        typeof window !== "undefined" &&
        createPortal(
          <div className="fixed top-5 sm:top-6 left-0 right-0 z-[999999] pointer-events-none flex justify-center px-4">
            <AnimatePresence mode="wait">
              {activeFilterToast ? (
                <motion.div
                  key={`filter-toast-${activeFilterToast.id}`}
                  initial={{ opacity: 0, y: -40, scale: 0.92 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{
                    opacity: 0,
                    y: -40,
                    scale: 0.92,
                    transition: { duration: 0.16, ease: "easeInOut" },
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 420,
                    damping: 26,
                    mass: 0.8,
                  }}
                  className={cn(
                    "inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full border text-sm font-bold shadow-2xl pointer-events-auto",
                    "bg-white/95 text-slate-800 border-slate-200/90 shadow-slate-900/10 ring-1 ring-slate-900/5",
                    "dark:bg-[#151f28]/95 dark:text-slate-100 dark:border-slate-700/90 dark:shadow-black/70 dark:ring-white/10",
                    "backdrop-blur-md",
                    activeFilterToast.isActivating &&
                      activeFilterToast.filter === "due" &&
                      "border-amber-400 text-amber-950 dark:text-amber-200 dark:border-amber-500/80 shadow-amber-500/15 dark:shadow-amber-950/40",
                    activeFilterToast.isActivating &&
                      activeFilterToast.filter === "leech" &&
                      "border-rose-400 text-rose-950 dark:text-rose-200 dark:border-rose-500/80 shadow-rose-500/15 dark:shadow-rose-950/40",
                    activeFilterToast.isActivating &&
                      activeFilterToast.filter === "mastered" &&
                      "border-[#5B8267] text-[#5B8267] dark:text-[#b5dec0] dark:border-[#7da78c]/85 shadow-[#5B8267]/15 dark:shadow-[#27372e]/50"
                  )}
                >
                  {/* Icon tương ứng */}
                  {activeFilterToast.isActivating && activeFilterToast.filter === "due" ? (
                    <Flame className="w-4.5 h-4.5 text-amber-500 fill-amber-500/30 shrink-0" />
                  ) : activeFilterToast.isActivating && activeFilterToast.filter === "leech" ? (
                    <AlertTriangle className="w-4.5 h-4.5 text-rose-500 shrink-0" />
                  ) : activeFilterToast.isActivating && activeFilterToast.filter === "mastered" ? (
                    <CheckCircle2 className="w-4.5 h-4.5 text-[#5B8267] dark:text-[#a3c4ad] shrink-0" />
                  ) : (
                    <Layers className="w-4.5 h-4.5 text-[#5B8267] dark:text-[#a3c4ad] shrink-0" />
                  )}

                  {/* Nội dung thông báo */}
                  <span className="tracking-wide">
                    {activeFilterToast.isActivating && activeFilterToast.filter === "due"
                      ? `Đang chọn lọc: Cần ôn tập (${effectiveDueCount} từ)`
                      : activeFilterToast.isActivating && activeFilterToast.filter === "leech"
                      ? `Đang chọn lọc: Từ hay quên (${effectiveLeechCount} từ)`
                      : activeFilterToast.isActivating && activeFilterToast.filter === "mastered"
                      ? `Đang chọn lọc: Thành thạo (${stats.masteredCount} từ)`
                      : `Đã hiển thị tất cả (${effectiveTotalActive} từ vựng)`}
                  </span>

                  {/* Nút X tắt nhanh */}
                  <button
                    type="button"
                    onClick={() => setActiveFilterToast(null)}
                    className="ml-1 p-0.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Đóng thông báo"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              ) : quizCompletedToast ? (
                <motion.div
                  key={`quiz-completed-toast-${quizCompletedToast.id}`}
                  initial={{ opacity: 0, y: -40, scale: 0.92 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{
                    opacity: 0,
                    y: -40,
                    scale: 0.92,
                    transition: { duration: 0.16, ease: "easeInOut" },
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 420,
                    damping: 26,
                    mass: 0.8,
                  }}
                  className={cn(
                    "inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full border-2 text-sm font-bold shadow-2xl pointer-events-auto",
                    "bg-white/95 text-slate-800 border-[#5B8267] shadow-[#5B8267]/15 ring-1 ring-slate-900/5",
                    "dark:bg-[#151f28]/95 dark:text-slate-100 dark:border-[#7da78c]/85 dark:shadow-[#27372e]/60 dark:ring-white/10",
                    "backdrop-blur-md"
                  )}
                >
                  <span className="text-base select-none shrink-0">🎉</span>
                  <span className="tracking-wide text-slate-800 dark:text-slate-100">
                    {quizCompletedToast.message}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuizCompletedToast(null)}
                    className="ml-1 p-0.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                    title="Đóng thông báo"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>,
          document.body
        )}
    </div>
  );
}