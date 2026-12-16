"use client";

import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
  Suspense,
} from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import {
  ArrowLeft,
  Clock,
  CheckCircle2,
  Ban,
  Loader2,
  Sparkles,
  X,
  BookOpen,
  AlertTriangle,
  Film,
  Info,
} from "lucide-react";
import { FlashcardDeckSidebar } from "@/components/srs/flashcards/flashcard-deck-sidebar";
import {
  ImmersionVideoStudio,
  FlashcardStudioActions,
} from "@/components/srs/flashcards/immersion-video-studio";
import { srsApi } from "@/api/srs.api";
import {
  FlashcardRatingType,
  FlashcardSessionCardDto,
  FlashcardSessionDto,
  SkippedItemDto,
  SrsItemDto,
} from "@/types/srs-api";
import { getApiErrorMessage } from "@/lib/api-error";
import { getLocalDateKey } from "@/lib/srs-mapper";
import {
  estimateRetentionScore,
  mapFlashcardRatingToQuality,
} from "@/lib/sm2-engine";
import { appendWordHistoryEvents, SrsWordHistoryEvent } from "@/lib/srs-word-history";
import {
  clearPendingFlashcardLaunch,
  readPendingFlashcardLaunch,
  sanitizeSrsFlashcardsUrl,
} from "@/lib/srs-launch";
import {
  getImmersionFlashcardsForWordIds,
} from "@/services/srs-data";
import {
  batchGetVideoThumbnails,
  resolveVideoIdFromLesson,
} from "@/services/video-thumbnail-service";
import {
  ImmersionFlashcard,
  SM2Grade,
  VideoContextClip,
} from "@/types/srs";

function formatSecondsToMmSs(sec?: number): string {
  if (typeof sec !== "number" || Number.isNaN(sec) || sec < 0) return "00:00";
  const mins = Math.floor(sec / 60);
  const rem = Math.floor(sec % 60);
  return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

function formatSecondsToMmSsWithTenths(sec?: number): string {
  if (typeof sec !== "number" || Number.isNaN(sec) || sec < 0) return "00:00.0";
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  const whole = Math.floor(rem);
  const tenths = Math.round((rem - whole) * 10) % 10;
  return `${String(mins).padStart(2, "0")}:${String(whole).padStart(2, "0")}.${tenths}`;
}

// Khóa đồng bộ mức module để ngăn React 18 StrictMode bắn 2 request POST /api/srs/flashcard-sessions song song
let activeFlashcardSessionInitPromise: Promise<FlashcardSessionDto | null> | null = null;

function formatCountdownTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function parseTimeValueToSeconds(val?: number | string | null): number {
  if (typeof val === "number" && !Number.isNaN(val)) return Math.max(0, val);
  if (typeof val === "string" && val.trim()) {
    const parts = val.trim().split(":").map(Number);
    if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
      return parts[0] * 3600 + parts[1] * 60 + parts[2];
    }
    if (parts.length === 2 && parts.every((n) => !Number.isNaN(n))) {
      return parts[0] * 60 + parts[1];
    }
    const num = Number(val);
    if (!Number.isNaN(num)) return Math.max(0, num);
  }
  return 0;
}

function getFlashcardRatingLabel(rating: FlashcardRatingType): string {
  if (rating === "Forgot") return "QUÊN (Q1)";
  if (rating === "Hard") return "KHÓ (Q3)";
  return "DỄ (Q5)";
}

/**
 * Chuyển đổi thẻ FlashcardSessionCardDto từ Backend sang ImmersionFlashcard cho giao diện Studio
 */
function mapSessionCardDtoToImmersionCard(
  dto: FlashcardSessionCardDto,
  idx: number
): ImmersionFlashcard {
  const anyDto = dto as any;
  const cardId = dto.savedItemId || dto.id || anyDto.cardId || `fc-${idx + 1}`;
  const word = dto.expression || anyDto.word || "単語";
  const reading = dto.reading || word;
  const meaning = dto.meaning || "";
  const firstCtx =
    Array.isArray(dto.videoContexts) && dto.videoContexts.length > 0
      ? dto.videoContexts[0]
      : Array.isArray((dto as any).videoClips) && (dto as any).videoClips.length > 0
      ? (dto as any).videoClips[0]
      : Array.isArray((dto as any).contexts) && (dto as any).contexts.length > 0
      ? (dto as any).contexts[0]
      : Array.isArray((dto as any).clips) && (dto as any).clips.length > 0
      ? (dto as any).clips[0]
      : undefined;
  const rawStart = firstCtx?.startTime ?? dto.startTime ?? dto.video?.startTime;
  const rawEnd = firstCtx?.endTime ?? dto.endTime ?? dto.video?.endTime;
  const startSec = parseTimeValueToSeconds(rawStart);
  const parsedEnd = parseTimeValueToSeconds(rawEnd);
  const endSec = parsedEnd > startSec ? parsedEnd : startSec + 5;
  const startStamp = formatSecondsToMmSs(startSec);
  const endStamp = formatSecondsToMmSs(endSec);
  const loopStartStamp = formatSecondsToMmSsWithTenths(startSec);
  const loopEndStamp = formatSecondsToMmSsWithTenths(endSec);
  const subtitleJp =
    firstCtx?.originalSentence ||
    firstCtx?.subtitle?.originalText ||
    firstCtx?.originalText ||
    dto.originalText ||
    anyDto.originalSentence ||
    anyDto.japaneseText ||
    anyDto.subtitleJp ||
    `「${word}」`;
  const sentenceVi =
    firstCtx?.translatedSentence ||
    firstCtx?.subtitle?.translatedText ||
    firstCtx?.translatedText ||
    dto.translatedText ||
    anyDto.translatedSentence ||
    anyDto.vietnameseText ||
    anyDto.sentenceVi ||
    meaning;
  const videoTitle =
    firstCtx?.videoTitle ||
    firstCtx?.title ||
    dto.video?.title ||
    (dto.video as any)?.videoTitle ||
    anyDto.videoTitle ||
    "";
  const videoUrl =
    firstCtx?.videoUrl || dto.videoUrl || dto.video?.videoUrl || anyDto.sourceUrl;
  const thumbnail =
    anyDto.thumbnailUrl ||
    firstCtx?.thumbnailUrl ||
    "";

  const primaryStartTokenIndex =
    firstCtx?.subtitle?.startTokenIndex ??
    firstCtx?.startTokenIndex ??
    dto.startTokenIndex ??
    null;
  const primaryEndTokenIndex =
    firstCtx?.subtitle?.endTokenIndex ??
    firstCtx?.endTokenIndex ??
    dto.endTokenIndex ??
    null;

  const reps = dto.repetitions ?? 0;
  const ef = dto.easinessFactor ?? 2.5;
  const intervalDays = dto.intervalDays ?? 0;
  const retentionScore = estimateRetentionScore({
    repetitions: reps,
    easinessFactor: ef,
  });

  // Chuyển đổi mảng đa ngữ cảnh video (videoContexts[]) từ Backend thành videoClips[] để người học switch qua lại
  const rawContexts =
    Array.isArray(dto.videoContexts) && dto.videoContexts.length > 0
      ? dto.videoContexts
      : Array.isArray((dto as any).videoClips) && (dto as any).videoClips.length > 0
      ? (dto as any).videoClips
      : Array.isArray((dto as any).contexts) && (dto as any).contexts.length > 0
      ? (dto as any).contexts
      : Array.isArray((dto as any).clips) && (dto as any).clips.length > 0
      ? (dto as any).clips
      : [];

  const mappedMultiVideoClips: VideoContextClip[] | null =
    rawContexts.length > 0
      ? rawContexts.map((vc: any, clipIdx: number) => {
          const vcVid = vc.videoId || resolveVideoIdFromLesson(vc);
          const vcStartSec = parseTimeValueToSeconds(vc.startTime ?? vc.startTimeSeconds);
          const vcParsedEnd = parseTimeValueToSeconds(vc.endTime ?? vc.endTimeSeconds);
          const vcEndSec = vcParsedEnd > vcStartSec ? vcParsedEnd : vcStartSec + 5;
          const vcStartStamp = formatSecondsToMmSs(vcStartSec);
          const vcEndStamp = formatSecondsToMmSs(vcEndSec);
          const vcLoopStart = formatSecondsToMmSsWithTenths(vcStartSec);
          const vcLoopEnd = formatSecondsToMmSsWithTenths(vcEndSec);
          const vcTitle =
            vc.videoTitle ||
            vc.title ||
            `${videoTitle} (Cảnh ${clipIdx + 1})`;
          const vcOriginal =
            vc.originalSentence ||
            vc.subtitle?.originalText ||
            vc.originalText ||
            vc.subtitleJp ||
            subtitleJp;
          const vcTranslated =
            vc.translatedSentence ||
            vc.subtitle?.translatedText ||
            vc.translatedText ||
            vc.sentenceVi ||
            sentenceVi;
          const vcStartToken =
            vc.subtitle?.startTokenIndex ??
            vc.startTokenIndex ??
            primaryStartTokenIndex;
          const vcEndToken =
            vc.subtitle?.endTokenIndex ??
            vc.endTokenIndex ??
            primaryEndTokenIndex;

          const clipThumbnail =
            vc.thumbnailUrl ||
            vc.videoThumbnail ||
            vc.thumbnail ||
            thumbnail;

          return {
            id: vcVid
              ? `${cardId}-${vcVid}-${clipIdx}`
              : `${cardId}-clip-${clipIdx + 1}`,
            videoId: vcVid || undefined,
            videoTitle: vcTitle,
            seriesTitle: vcTitle.split("·")[0]?.trim() || `Video #${clipIdx + 1}`,
            videoThumbnail: clipThumbnail,
            videoUrl: vc.videoUrl || videoUrl,
            startTimeSeconds: vcStartSec,
            endTimeSeconds: vcEndSec,
            startTokenIndex: vcStartToken,
            endTokenIndex: vcEndToken,
            sourceType: "anime",
            clipInterval: `Clip ${vcStartStamp} - ${vcEndStamp}`,
            timestamp: vcStartStamp,
            loopStart: vcLoopStart,
            loopEnd: vcLoopEnd,
            subtitleJp: vcOriginal,
            sentenceTokens: [],
            sentenceRomaji: reading,
            sentenceVi: vcTranslated,
            characterSpeaker: vc.speakerName || vc.characterSpeaker || vc.speaker,
            transcriptSegmentId: vc.transcriptSegmentId,
            learningUnitId: vc.learningUnitId,
          };
        })
      : null;

  const existingRating = dto.rating || undefined;

  return {
    id: cardId,
    cardIndex: String(idx + 1).padStart(2, "0"),
    romaji: reading,
    word,
    reading,
    meaning,
    status: existingRating ? "completed" : "learning",
    statusLabel: existingRating ? getFlashcardRatingLabel(existingRating) : "ĐANG HỌC",
    rating: existingRating,
    clipInterval: `Clip ${startStamp} - ${endStamp}`,
    timestamp: startStamp,
    loopStart: loopStartStamp,
    loopEnd: loopEndStamp,
    videoTitle,
    videoThumbnail:
      mappedMultiVideoClips?.[0]?.videoThumbnail || thumbnail,
    videoUrl,
    startTimeSeconds: startSec,
    endTimeSeconds: endSec,
    startTokenIndex: primaryStartTokenIndex,
    endTokenIndex: primaryEndTokenIndex,
    subtitleJp,
    sentenceTokens: [],
    sentenceRomaji: reading,
    sentenceVi,
    deckName: "Phiên ôn tập Flashcard SRS",
    videoClips: mappedMultiVideoClips ?? [],
    sm2State: {
      repetitions: reps,
      easeFactor: ef,
      intervalDays,
      retentionScore,
    },
  };
}

function SrsFlashcardsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionIdParam = searchParams.get("sessionId");
  const wordsParam = searchParams.get("words");
  const statusParam = searchParams.get("status");
  const titleParam = searchParams.get("title");
  const sessionIdParamRef = useRef<string | null>(sessionIdParam);
  if (sessionIdParam) {
    sessionIdParamRef.current = sessionIdParam;
  }

  // Fallback deck khi chưa có phiên hoặc chạy ở chế độ xem trước
  const fallbackDeck = useMemo(() => {
    if (!wordsParam) return [];
    const selectedIds = wordsParam
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    return getImmersionFlashcardsForWordIds(selectedIds);
  }, [wordsParam]);

  // State quản lý phiên học Flashcard từ Backend (/api/srs/flashcard-sessions)
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isLoadingSession, setIsLoadingSession] = useState<boolean>(true);
  const [sessionLoadNotice, setSessionLoadNotice] = useState<string | null>(null);
  const [isSubmittingSession, setIsSubmittingSession] = useState<boolean>(false);
  const [isCancellingSession, setIsCancellingSession] = useState<boolean>(false);
  const [showCancelModal, setShowCancelModal] = useState<boolean>(false);
  const [showSubmitWarningModal, setShowSubmitWarningModal] = useState<boolean>(false);
  const [showConfirmSubmitModal, setShowConfirmSubmitModal] = useState<boolean>(false);
  const [skippedItems, setSkippedItems] = useState<SkippedItemDto[]>([]);
  const [showSkippedNoticeModal, setShowSkippedNoticeModal] = useState<boolean>(false);
  const [isMounted, setIsMounted] = useState<boolean>(false);

  // Đồng hồ đếm ngược 24 giờ của phiên Flashcard
  const [timeRemaining, setTimeRemaining] = useState<number>(86400);
  const [isExpired, setIsExpired] = useState<boolean>(false);
  const expireTimeMsRef = useRef<number | null>(null);
  const hasAutoExpiredRef = useRef<boolean>(false);
  const cardActiveStartRef = useRef<number>(Date.now());
  const cardElapsedTimesRef = useRef<Record<string, number>>({});
  // Lưu map savedItemId -> flashcard_session_item.id (itemId) phục vụ On-Demand Rating (POST/PUT .../items)
  const sessionItemIdMapRef = useRef<Record<string, string>>({});
  // Hàng đợi tuần tự theo savedItemId để tránh race condition khi học viên đổi rating nhanh liên tiếp
  const ratingQueueMapRef = useRef<Map<string, Promise<void>>>(new Map());
  const isTrappingBackRef = useRef<boolean>(false);
  const isExitingSessionRef = useRef<boolean>(false);

  const [deck, setDeck] = useState<ImmersionFlashcard[]>(fallbackDeck);
  const [selectedCardId, setSelectedCardId] = useState<string>(
    fallbackDeck[0]?.id || ""
  );
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const studioActionsRef = useRef<FlashcardStudioActions | null>(null);
  const [cardRatings, setCardRatings] = useState<
    Record<string, FlashcardRatingType>
  >({});

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Khởi tạo hoặc khôi phục phiên học Flashcard từ Backend
  const initFlashcardSession = useCallback(async () => {
    setIsLoadingSession(true);
    setSessionLoadNotice(null);
    setSkippedItems([]);
    setShowSkippedNoticeModal(false);
    setIsExpired(false);
    setIsFlipped(false);
    setCardRatings({});
    sessionItemIdMapRef.current = {};
    ratingQueueMapRef.current.clear();
    cardElapsedTimesRef.current = {};
    cardActiveStartRef.current = Date.now();

    const requestedSessionId = sessionIdParamRef.current;
    sessionIdParamRef.current = null;

    const pendingLaunch = requestedSessionId ? null : readPendingFlashcardLaunch();
    const rawIds = requestedSessionId
      ? []
      : pendingLaunch?.itemIds && pendingLaunch.itemIds.length > 0
      ? pendingLaunch.itemIds
      : wordsParam
      ? wordsParam
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    const isGuid = (val: string) =>
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        val
      );
    const validGuidIds = Array.from(new Set(rawIds.filter(isGuid)));

    // Nếu người dùng truyền toàn ID mẫu không phải UUID -> hiển thị bộ thẻ mẫu
    if (rawIds.length > 0 && validGuidIds.length === 0) {
      clearPendingFlashcardLaunch();
      sanitizeSrsFlashcardsUrl();
      setSessionId(null);
      setDeck(fallbackDeck);
      if (fallbackDeck[0]?.id) setSelectedCardId(fallbackDeck[0].id);
      setIsLoadingSession(false);
      return;
    }

    const applyLoadedSession = (session: FlashcardSessionDto) => {
      const sid = session.sessionId || session.id || null;
      setSessionId(sid);
      if (sid && typeof window !== "undefined") {
        localStorage.setItem("srs_active_flashcard_session_id", sid);
      }

      const currentSkipped = Array.isArray(session.skippedItems)
        ? session.skippedItems
        : [];
      setSkippedItems(currentSkipped);
      if (currentSkipped.length > 0) {
        setShowSkippedNoticeModal(true);
      }

      if (Array.isArray(session.cards) && session.cards.length > 0) {
        const restoredRatings: Record<string, FlashcardRatingType> = {};
        const restoredItemIdMap: Record<string, string> = {};
        session.cards.forEach((c) => {
          const savedId = c.savedItemId || c.id;
          if (savedId && c.rating) {
            restoredRatings[savedId] = c.rating;
          }
          if (savedId && c.itemId) {
            restoredItemIdMap[savedId] = c.itemId;
          }
        });
        sessionItemIdMapRef.current = restoredItemIdMap;
        setCardRatings(restoredRatings);

        const mappedCards = session.cards.map((c, i) =>
          mapSessionCardDtoToImmersionCard(c, i)
        );
        setDeck(mappedCards);
        const firstUnrated = mappedCards.find((c) => !c.rating);
        const initialCard = firstUnrated || mappedCards[0];
        setSelectedCardId(initialCard.id);
        setIsFlipped(Boolean(initialCard.rating));

        // Đồng bộ Thumbnail Video thật từ Backend (S3 Presigned)
        const videoIdsToFetch = new Set<string>();
        mappedCards.forEach((c) => {
          c.videoClips?.forEach((clip) => {
            const vid = clip.videoId || resolveVideoIdFromLesson(clip);
            if (vid) videoIdsToFetch.add(vid);
          });
        });

        if (videoIdsToFetch.size > 0) {
          batchGetVideoThumbnails(Array.from(videoIdsToFetch)).then(
            (thumbMap) => {
              setDeck((prevDeck) =>
                prevDeck.map((card) => {
                  const updatedClips = (card.videoClips || []).map((clip) => {
                    const vid = clip.videoId || resolveVideoIdFromLesson(clip);
                    if (vid && thumbMap[vid]) {
                      return {
                        ...clip,
                        videoThumbnail: thumbMap[vid],
                      };
                    }
                    return clip;
                  });
                  const firstThumb = updatedClips[0]?.videoThumbnail;
                  return {
                    ...card,
                    videoThumbnail: firstThumb || card.videoThumbnail,
                    videoClips: updatedClips,
                  };
                })
              );
            }
          );
        }
      } else {
        setDeck(fallbackDeck);
        if (fallbackDeck[0]?.id) setSelectedCardId(fallbackDeck[0].id);
      }

      const startMs = session.startedAt
        ? new Date(session.startedAt).getTime()
        : Date.now();
      const expireMs = session.expiresAt
        ? new Date(session.expiresAt).getTime()
        : startMs + 24 * 60 * 60 * 1000;
      expireTimeMsRef.current = expireMs;
      hasAutoExpiredRef.current = false;
      const remaining = Math.max(
        0,
        Math.floor((expireMs - Date.now()) / 1000)
      );
      setTimeRemaining(remaining > 0 ? remaining : 86400);
      setIsExpired(remaining <= 0);
    };

    const isNoVideoContextError = (e: any) => {
      const d = e?.response?.data;
      const code = String(d?.errorCode || d?.code || "");
      const detailLower = String(d?.detail || d?.message || "").toLowerCase();
      return (
        code === "FLASHCARD_SESSION.NO_LISTENED_VIDEO_CONTEXT" ||
        detailLower.includes("flashcard_session.no_listened_video_context") ||
        detailLower.includes("watched video segments")
      );
    };

    const showNoVideoContextBlocked = () => {
      const msg =
        "Các từ bạn chọn chưa có phân đoạn video nào bạn từng nghe nên chưa thể tạo phiên Flashcard. Hãy xem video chứa từ này hoặc chuyển sang ôn bằng Quiz nhé!";
      setDeck([]);
      setSelectedCardId("");
      setSessionLoadNotice(msg);
      setIsLoadingSession(false);
    };

    // Không hiển thị bộ thẻ cục bộ khi Backend từ chối phiên vì vi phạm quy tắc
    // chọn từ bắt buộc / giới hạn phiên; người học cần quay lại Sổ tay SRS để chọn lại.
    const getSessionPolicyErrorMessage = (e: any): string | null => {
      const d = e?.response?.data;
      const code = String(d?.errorCode || d?.code || "").toUpperCase();
      const detail = String(d?.detail || d?.message || "").toLowerCase();
      if (
        code === "FLASHCARD_SESSION.OVERDUE_ITEMS_REQUIRED" ||
        detail.includes("flashcard_session.overdue_items_required") ||
        detail.includes("mandatory overdue")
      ) {
        return "Phiên Flashcard phải bao gồm đủ các từ quá hạn bắt buộc. Vui lòng quay lại Sổ tay SRS để chọn lại.";
      }
      if (
        code === "FLASHCARD_SESSION.MAX_ITEMS_EXCEEDED" ||
        detail.includes("flashcard_session.max_items_exceeded") ||
        detail.includes("max_items_exceeded")
      ) {
        return "Danh sách từ vượt quá giới hạn tối đa của một phiên Flashcard. Vui lòng quay lại Sổ tay SRS để bỏ bớt từ.";
      }
      return null;
    };

    const showSessionPolicyBlocked = (e: any) => {
      const msg =
        getSessionPolicyErrorMessage(e) ||
        "Không thể tạo phiên Flashcard với danh sách từ đã chọn. Vui lòng quay lại Sổ tay SRS.";
      setDeck([]);
      setSelectedCardId("");
      setSessionLoadNotice(msg);
      setIsLoadingSession(false);
    };

    try {
      if (!activeFlashcardSessionInitPromise) {
        activeFlashcardSessionInitPromise = (async () => {
          let savedActiveId =
            requestedSessionId ||
            (typeof window !== "undefined"
              ? localStorage.getItem("srs_active_flashcard_session_id")
              : null);

          // 0. Nếu chưa có sessionId từ URL hoặc localStorage, truy vấn API chuẩn SRS 2.0: GET /api/srs/flashcard-sessions?status=InProgress
          if (!savedActiveId) {
            try {
              const activeList = await srsApi.getFlashcardSessions({
                status: "InProgress",
                pageNumber: 1,
                pageSize: 1,
              });
              const activeSummary = activeList.items?.[0];
              if (activeSummary?.id) {
                savedActiveId = activeSummary.id;
                if (typeof window !== "undefined") {
                  localStorage.setItem("srs_active_flashcard_session_id", activeSummary.id);
                }
              }
            } catch {}
          }

          // 1. Nếu đang có sessionId -> kiểm tra trạng thái thật trên Backend trước
          if (savedActiveId) {
            try {
              const existingSession = await srsApi.getFlashcardSession(
                savedActiveId
              );
              const expireMs = existingSession?.expiresAt
                ? new Date(existingSession.expiresAt).getTime()
                : existingSession?.startedAt
                ? new Date(existingSession.startedAt).getTime() + 24 * 60 * 60 * 1000
                : Infinity;
              const isSessionPastDue =
                !Number.isNaN(expireMs) && expireMs <= Date.now();
              const isStillInProgress =
                existingSession &&
                (!existingSession.status ||
                  existingSession.status === "InProgress") &&
                !isSessionPastDue;

              if (isStillInProgress) {
                // Nếu có cờ discardActive (học viên chọn hủy cũ để tạo mới) -> giải phóng phiên cũ
                if (pendingLaunch?.discardActive) {
                  await srsApi.deleteFlashcardSession(savedActiveId).catch(() => {});
                } else if (
                  (requestedSessionId || validGuidIds.length === 0) &&
                  Array.isArray(existingSession.cards) &&
                  existingSession.cards.length > 0
                ) {
                  return existingSession;
                } else {
                  // Mặc định hủy phiên cũ 1 lần duy nhất trước khi tạo phiên mới
                  await srsApi.deleteFlashcardSession(savedActiveId).catch(() => {});
                }
              } else if (existingSession?.status === "InProgress" && isSessionPastDue) {
                // Phiên đã quá hạn 24 giờ theo expiresAt -> chốt trạng thái Expired trước khi tạo phiên mới
                const waitMs = !Number.isNaN(expireMs)
                  ? Math.max(0, expireMs + 2000 - Date.now())
                  : 0;
                if (waitMs > 0) await new Promise((r) => setTimeout(r, waitMs));
                await srsApi.expireFlashcardSession(savedActiveId).catch(() => {});
              } else if (requestedSessionId) {
                setSessionLoadNotice(
                  "Phiên Flashcard bạn chọn đã kết thúc hoặc không còn hiệu lực."
                );
              }
              if (typeof window !== "undefined") {
                localStorage.removeItem("srs_active_flashcard_session_id");
              }
            } catch {
              if (typeof window !== "undefined") {
                localStorage.removeItem("srs_active_flashcard_session_id");
              }
            }
          }

          // 2. Xác định danh sách itemIds cần đưa vào phiên học Flashcard.
          // Chỉ tạo phiên từ danh sách người học đã chọn ở Sổ tay SRS (pending launch / URL),
          // không tự động lấy toàn bộ từ đến hạn khi vào trực tiếp /srs/flashcards.
          const targetItemIds = validGuidIds;
          if (targetItemIds.length === 0) {
            return null;
          }

          const createdSession = await srsApi.createFlashcardSession({
            itemIds: targetItemIds,
            discardActive: Boolean(pendingLaunch?.discardActive),
          });
          return createdSession;
        })().finally(() => {
          activeFlashcardSessionInitPromise = null;
          clearPendingFlashcardLaunch();
          sanitizeSrsFlashcardsUrl();
        });
      }

      const initResult = await activeFlashcardSessionInitPromise;
      if (!initResult) {
        if (fallbackDeck.length > 0) {
          setDeck(fallbackDeck);
          if (fallbackDeck[0]?.id) setSelectedCardId(fallbackDeck[0].id);
        } else {
          setDeck([]);
          setSelectedCardId("");
          setSessionLoadNotice(
            "Vui lòng quay lại Sổ tay SRS, chọn từ vựng và bấm nút bắt đầu Flashcard để tạo phiên ôn tập."
          );
        }
        setIsLoadingSession(false);
        return;
      }

      applyLoadedSession(initResult);
    } catch (err: any) {
      const status = err?.response?.status;
      const errData = err?.response?.data;
      const errCode = errData?.errorCode || errData?.code || "";
      const errDetailLower = String(errData?.detail || errData?.message || "").toLowerCase();

      // Phải kiểm tra INACTIVE_KNOWLEDGE_UNIT trước nhánh 409 bên dưới (vì .includes("active") khớp nhầm chuỗi "inactive")
      if (
        errCode === "FLASHCARD_SESSION.INACTIVE_KNOWLEDGE_UNIT" ||
        errDetailLower.includes("flashcard_session.inactive_knowledge_unit") ||
        errDetailLower.includes("currently inactive")
      ) {
        const msg =
          "Một số từ vựng bạn chọn hiện đang tạm ẩn hoặc ngừng sử dụng nên không thể bắt đầu phiên Flashcard. Vui lòng quay lại Sổ tay SRS để bỏ chọn hoặc xóa các từ này.";
        toast.error(msg, { id: "srs-flashcards-inactive", duration: 5000 });
        setDeck([]);
        setSelectedCardId("");
        setSessionLoadNotice(msg);
        setIsLoadingSession(false);
        return;
      }

      if (isNoVideoContextError(err)) {
        showNoVideoContextBlocked();
        return;
      }

      if (getSessionPolicyErrorMessage(err)) {
        showSessionPolicyBlocked(err);
        return;
      }

      // Xử lý tự động khi đang có phiên Flashcard dở dang (409 ACTIVE_SESSION_EXISTS)
      if (
        status === 409 ||
        errCode === "FLASHCARD_SESSION.ACTIVE_SESSION_EXISTS" ||
        String(errData?.message || errData?.detail || "")
          .toLowerCase()
          .includes("active")
      ) {
        let existingId: string | null =
          errData?.sessionId ||
          errData?.activeSessionId ||
          errData?.data?.sessionId ||
          null;
        if (!existingId && typeof errData?.detail === "string") {
          existingId =
            errData.detail.match(
              /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i
            )?.[0] || null;
        }
        if (!existingId && typeof errData?.message === "string") {
          existingId =
            errData.message.match(
              /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i
            )?.[0] || null;
        }
        if (!existingId && typeof window !== "undefined") {
          existingId = localStorage.getItem("srs_active_flashcard_session_id");
        }
        if (!existingId) {
          try {
            const activeList = await srsApi.getFlashcardSessions({
              status: "InProgress",
              pageNumber: 1,
              pageSize: 1,
            });
            const activeSummary = activeList.items?.[0];
            if (activeSummary?.id) {
              existingId = activeSummary.id;
            }
          } catch {}
        }

        if (existingId) {
          try {
            const resumed = await srsApi.getFlashcardSession(existingId);
            if (!resumed.status || resumed.status === "InProgress") {
              const resumedExpireMs = resumed.expiresAt
                ? new Date(resumed.expiresAt).getTime()
                : resumed.startedAt
                ? new Date(resumed.startedAt).getTime() + 24 * 60 * 60 * 1000
                : Infinity;
              const isResumedPastDue =
                !Number.isNaN(resumedExpireMs) && resumedExpireMs <= Date.now();

              if (isResumedPastDue) {
                const waitMs = Math.max(0, resumedExpireMs + 2000 - Date.now());
                if (waitMs > 0) await new Promise((r) => setTimeout(r, waitMs));
                await srsApi.expireFlashcardSession(existingId).catch(() => {});
                if (validGuidIds.length > 0) {
                  const freshSession = await srsApi.createFlashcardSession({
                    itemIds: validGuidIds,
                  });
                  applyLoadedSession(freshSession);
                } else {
                  applyLoadedSession(resumed);
                }
                setIsLoadingSession(false);
                return;
              }

              if (validGuidIds.length === 0) {
                applyLoadedSession(resumed);
                setIsLoadingSession(false);
                return;
              }
              await srsApi.deleteFlashcardSession(existingId);
              const freshSession = await srsApi.createFlashcardSession({
                itemIds: validGuidIds,
                discardActive: true,
              });
              applyLoadedSession(freshSession);
              setIsLoadingSession(false);
              return;
            } else if (typeof window !== "undefined") {
              localStorage.removeItem("srs_active_flashcard_session_id");
            }
          } catch (retryErr: any) {
            if (isNoVideoContextError(retryErr)) {
              showNoVideoContextBlocked();
              return;
            }
            if (getSessionPolicyErrorMessage(retryErr)) {
              showSessionPolicyBlocked(retryErr);
              return;
            }
            if (typeof window !== "undefined") {
              localStorage.removeItem("srs_active_flashcard_session_id");
            }
          }
        }
      }

      // Nếu Backend chưa có thẻ đến hạn hoặc ngoại tuyến -> nạp dữ liệu từ GET /api/srs/saved-items hoặc bộ thẻ fallback
      try {
        const items = (await srsApi.getSavedItems({ isActive: true })).filter(
          (it) => !it.isRevoked && it.isKnowledgeUnitActive !== false
        );
        const filteredItems =
          validGuidIds.length > 0
            ? items.filter((it) => {
                const id = "id" in it && it.id ? it.id : (it as any).cardId;
                return validGuidIds.includes(id);
              })
            : items;

        if (filteredItems.length > 0) {
          const mappedFromItems = filteredItems.map((it, idx) => {
            const id = "id" in it && it.id ? it.id : (it as any).cardId;
            return mapSessionCardDtoToImmersionCard(
              {
                savedItemId: id,
                expression: it.expression,
                reading: it.reading,
                meaning: it.meaning,
                originalText: (it as any).sentenceJp || `「${it.expression}」`,
                translatedText: (it as any).sentenceVi || it.meaning,
                repetitions: it.repetitions,
                intervalDays: it.intervalDays,
                easinessFactor: (it as any).easinessFactor ?? 2.5,
                videoContexts: it.videoContexts as any,
              },
              idx
            );
          });
          setDeck(mappedFromItems);
          setSelectedCardId(mappedFromItems[0].id);

          // Đồng bộ Thumbnail Video thật từ Backend (S3 Presigned) cho các thẻ nạp từ sổ tay
          const videoIdsToFetch = new Set<string>();
          mappedFromItems.forEach((c) => {
            c.videoClips?.forEach((clip) => {
              const vid = clip.videoId || resolveVideoIdFromLesson(clip);
              if (vid) videoIdsToFetch.add(vid);
            });
          });

          if (videoIdsToFetch.size > 0) {
            batchGetVideoThumbnails(Array.from(videoIdsToFetch)).then((thumbMap) => {
              setDeck((prevDeck) =>
                prevDeck.map((card) => {
                  const updatedClips = (card.videoClips || []).map((clip) => {
                    const vid = clip.videoId || resolveVideoIdFromLesson(clip);
                    if (vid && thumbMap[vid]) {
                      return { ...clip, videoThumbnail: thumbMap[vid] };
                    }
                    return clip;
                  });
                  return {
                    ...card,
                    videoThumbnail: updatedClips[0]?.videoThumbnail || card.videoThumbnail,
                    videoClips: updatedClips,
                  };
                })
              );
            });
          }
        } else {
          setDeck(fallbackDeck);
          if (fallbackDeck[0]?.id) setSelectedCardId(fallbackDeck[0].id);
        }
      } catch {
        setDeck(fallbackDeck);
        if (fallbackDeck[0]?.id) setSelectedCardId(fallbackDeck[0].id);
      }

      if (status && status !== 404) {
        setSessionLoadNotice(
          getApiErrorMessage(
            err,
            "Đang hiển thị chế độ ôn tập thẻ ghi nhớ trực tiếp."
          )
        );
      }
    } finally {
      setIsLoadingSession(false);
    }
  }, [wordsParam, fallbackDeck]);

  useEffect(() => {
    initFlashcardSession();
  }, [initFlashcardSession]);

  // Đồng hồ đếm ngược 24 giờ cho phiên học Flashcard
  useEffect(() => {
    if (!sessionId || isLoadingSession) return;

    const updateTimer = () => {
      if (!expireTimeMsRef.current) return;
      const remainingMs = expireTimeMsRef.current - Date.now();
      const remaining = Math.max(0, Math.floor(remainingMs / 1000));
      setTimeRemaining(remaining);
      if (remaining <= 0) {
        setIsExpired(true);
        if (typeof window !== "undefined") {
          localStorage.removeItem("srs_active_flashcard_session_id");
        }
        if (
          remainingMs <= -2000 &&
          !hasAutoExpiredRef.current &&
          !isSubmittingSession
        ) {
          hasAutoExpiredRef.current = true;
          srsApi.expireFlashcardSession(sessionId).catch(() => {});
        }
      }
    };

    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [sessionId, isLoadingSession, isSubmittingSession]);

  // Cảnh báo trình duyệt khi vô tình đóng tab / reload / gõ URL khác lúc phiên đang chạy
  useEffect(() => {
    if (!sessionId || isExpired || isSubmittingSession || isCancellingSession) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isExitingSessionRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [sessionId, isExpired, isSubmittingSession, isCancellingSession]);

  // Bắt nút Back trình duyệt khi đang học dở phiên Flashcard (InProgress)
  useEffect(() => {
    if (!sessionId || isExpired || isLoadingSession) return;

    if (!isTrappingBackRef.current) {
      window.history.pushState({ inFlashcards: true }, "", window.location.href);
      isTrappingBackRef.current = true;
    }

    const handlePopState = () => {
      if (isExitingSessionRef.current) return;
      isTrappingBackRef.current = false;
      setShowCancelModal(true);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [sessionId, isExpired, isLoadingSession]);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [autoPlayNext, setAutoPlayNext] = useState<boolean>(true);
  const [shortcutsEnabled, setShortcutsEnabled] = useState<boolean>(true);

  // Filter cards by search query
  const filteredCards = useMemo(() => {
    if (!searchQuery.trim()) return deck;
    const q = searchQuery.toLowerCase();
    return deck.filter(
      (c) =>
        c.romaji.toLowerCase().includes(q) ||
        c.word.toLowerCase().includes(q) ||
        c.reading.toLowerCase().includes(q) ||
        c.meaning.toLowerCase().includes(q)
    );
  }, [deck, searchQuery]);

  // Current active card
  const currentIndex = useMemo(() => {
    const idx = deck.findIndex((c) => c.id === selectedCardId);
    return idx !== -1 ? idx : 0;
  }, [deck, selectedCardId]);

  const currentCard = useMemo(() => {
    return deck[currentIndex] || deck[0];
  }, [deck, currentIndex]);

  const completedCount = useMemo(() => {
    return deck.filter((c) => c.status === "completed").length;
  }, [deck]);

  const recordCurrentCardElapsed = useCallback((cardId?: string) => {
    if (!cardId) return;
    const now = Date.now();
    const delta = now - cardActiveStartRef.current;
    if (delta > 0 && delta < 3600000) {
      cardElapsedTimesRef.current[cardId] =
        (cardElapsedTimesRef.current[cardId] || 0) + delta;
    }
    cardActiveStartRef.current = now;
  }, []);

  // Select card
  const handleSelectCard = (card: ImmersionFlashcard) => {
    recordCurrentCardElapsed(currentCard?.id);
    setSelectedCardId(card.id);
    setIsFlipped(Boolean(card.rating));
  };

  // Next / Previous
  const handlePrevious = useCallback(() => {
    if (currentIndex > 0) {
      recordCurrentCardElapsed(currentCard?.id);
      const prevCard = deck[currentIndex - 1];
      setSelectedCardId(prevCard.id);
      setIsFlipped(Boolean(prevCard.rating));
    }
  }, [currentIndex, deck, currentCard?.id, recordCurrentCardElapsed]);

  const handleNext = useCallback(() => {
    if (currentIndex < deck.length - 1) {
      recordCurrentCardElapsed(currentCard?.id);
      const nextCard = deck[currentIndex + 1];
      setSelectedCardId(nextCard.id);
      setIsFlipped(Boolean(nextCard.rating));
    }
  }, [currentIndex, deck, currentCard?.id, recordCurrentCardElapsed]);

  // Đồng bộ thống kê ôn tập vào localStorage & sessionStorage cho trang /srs
  const syncLocalReviewProgress = useCallback(
    (ratedMap: Record<string, FlashcardRatingType>) => {
      if (typeof window === "undefined") return;
      const ratedIds = Object.keys(ratedMap);
      if (ratedIds.length === 0) return;

      try {
        const todayStr = getLocalDateKey();
        const dailyKey = `srs_daily_stats_${todayStr}`;
        const rawDaily = localStorage.getItem(dailyKey);
        const parsedDaily = rawDaily ? JSON.parse(rawDaily) : {};

        const prevReviewed: string[] = Array.isArray(
          parsedDaily?.reviewedCardIds
        )
          ? parsedDaily.reviewedCardIds
          : [];
        const prevCorrect: string[] = Array.isArray(parsedDaily?.correctCardIds)
          ? parsedDaily.correctCardIds
          : [];
        const prevWrong: string[] = Array.isArray(parsedDaily?.wrongCardIds)
          ? parsedDaily.wrongCardIds
          : [];
        const prevQualities: Record<string, number> =
          parsedDaily?.cardQualities &&
          typeof parsedDaily.cardQualities === "object"
            ? { ...parsedDaily.cardQualities }
            : {};

        const newCorrectIds: string[] = [];
        const newWrongIds: string[] = [];
        const historyEvents: SrsWordHistoryEvent[] = [];
        const nowIso = new Date().toISOString();

        ratedIds.forEach((cid) => {
          const r = ratedMap[cid];
          const q = mapFlashcardRatingToQuality(r);
          prevQualities[cid] = q;
          if (q >= 3) {
            newCorrectIds.push(cid);
          } else {
            newWrongIds.push(cid);
          }

          const cardObj = deck.find((c) => c.id === cid);
          const prevRet = cardObj?.sm2State?.retentionScore ?? 45;
          const delta = r === "Easy" ? 18 : r === "Hard" ? 10 : -20;
          const nextRet = Math.max(20, Math.min(98, prevRet + delta));
          const prevInt = cardObj?.sm2State?.intervalDays || 1;
          const nextInt = r === "Forgot" ? 1 : r === "Hard" ? Math.max(1, prevInt) : Math.max(1, prevInt + 2);
          const ratingLabelVi = r === "Easy" ? "Dễ (Easy)" : r === "Hard" ? "Khó (Hard)" : "Quên (Forgot)";

          historyEvents.push({
            id: `fc-${todayStr}-${cid}`,
            wordId: cid,
            wordText: cardObj?.word,
            source: "flashcard",
            timestamp: nowIso,
            actionLabel: `Tự đánh giá "${ratingLabelVi}" trên Flashcard`,
            detailNote:
              q >= 3
                ? `Phiên Flashcard ngữ cảnh • Đánh giá "${ratingLabelVi}" giúp độ nhớ tăng +${Math.abs(delta)}% (${prevRet}% ➔ ${nextRet}%).`
                : `Phiên Flashcard ngữ cảnh • Đánh giá "Quên" làm độ nhớ giảm -${Math.abs(delta)}% (${prevRet}% ➔ ${nextRet}%), cần ôn củng cố lại.`,
            prevRetention: prevRet,
            newRetention: nextRet,
            deltaRetention: delta,
            prevIntervalDays: prevInt,
            newIntervalDays: nextInt,
            isPositive: q >= 3,
            sessionId: sessionId || undefined,
          });
        });

        appendWordHistoryEvents(historyEvents);

        const mergedReviewed = Array.from(
          new Set([...prevReviewed, ...ratedIds])
        );
        const mergedCorrect = Array.from(
          new Set(
            [...prevCorrect, ...newCorrectIds].filter(
              (id) => !newWrongIds.includes(id)
            )
          )
        );
        const mergedWrong = Array.from(
          new Set(
            [...prevWrong, ...newWrongIds].filter(
              (id) => !newCorrectIds.includes(id)
            )
          )
        );

        // Xác định số từ đến hạn (Due) có trong phiên Flashcard
        let baseDueIds: string[] = [];
        const rawBase = localStorage.getItem(`srs_daily_baseline_${todayStr}`);
        if (rawBase) {
          const parsedBase = JSON.parse(rawBase);
          if (Array.isArray(parsedBase?.dueCardIds)) {
            baseDueIds = parsedBase.dueCardIds;
          }
        }
        const dueReviewedInSession = ratedIds.filter((id) =>
          baseDueIds.includes(id)
        );
        const prevDueIds: string[] = Array.isArray(
          parsedDaily?.dueReviewedCardIds
        )
          ? parsedDaily.dueReviewedCardIds
          : [];
        const allDueReviewedIds = Array.from(
          new Set([...prevDueIds, ...dueReviewedInSession])
        );

        const accuracy = Math.round(
          (newCorrectIds.length / (ratedIds.length || 1)) * 100
        );

        localStorage.setItem(
          dailyKey,
          JSON.stringify({
            ...parsedDaily,
            date: todayStr,
            reviewed: mergedReviewed.length,
            dueReviewed: allDueReviewedIds.length,
            dueReviewedCardIds: allDueReviewedIds,
            reviewedCardIds: mergedReviewed,
            correctCardIds: mergedCorrect,
            wrongCardIds: mergedWrong,
            cardQualities: prevQualities,
            lastAccuracy: accuracy,
            timestamp: Date.now(),
          })
        );

        sessionStorage.setItem(
          "srs_last_flashcard_completed",
          JSON.stringify({
            reviewed: ratedIds.length,
            dueReviewed: dueReviewedInSession.length,
            dueReviewedCardIds: dueReviewedInSession,
            correct: newCorrectIds.length,
            accuracy,
            solidified: newCorrectIds.length,
            reviewedIds: ratedIds,
            reviewedCardIds: ratedIds,
            correctCardIds: newCorrectIds,
            wrongCardIds: newWrongIds,
            cardQualities: prevQualities,
            timestamp: Date.now(),
          })
        );
      } catch (err) {
        console.error("Lỗi khi lưu tiến độ ôn thẻ Flashcard:", err);
      }
    },
    [sessionId]
  );

  // Ghi nhận / Cập nhật đánh giá On-Demand lên Backend theo chuỗi tuần tự từng thẻ
  // (POST /api/srs/flashcard-sessions/{sessionId}/items hoặc PUT .../items/{itemId})
  const persistCardRatingOnDemand = useCallback(
    (activeSessionId: string, savedItemId: string, rating: FlashcardRatingType) => {
      const prevTask = ratingQueueMapRef.current.get(savedItemId) ?? Promise.resolve();
      const nextTask = prevTask
        .catch(() => {})
        .then(async () => {
          const existingItemId = sessionItemIdMapRef.current[savedItemId];
          if (existingItemId) {
            try {
              await srsApi.updateFlashcardSessionItem(activeSessionId, existingItemId, rating);
              return;
            } catch (err: any) {
              const errCode =
                err?.response?.data?.errorCode || err?.response?.data?.code || "";
              const errDetail = String(
                err?.response?.data?.detail || err?.response?.data?.message || ""
              ).toLowerCase();
              if (
                errCode === "FLASHCARD_SESSION.EXPIRED" ||
                errCode === "FLASHCARD_SESSION.NOT_IN_PROGRESS" ||
                errCode === "FLASHCARD_SESSION.SESSION_NOT_IN_PROGRESS" ||
                (err?.response?.status === 400 &&
                  (errDetail.includes("expired") || errDetail.includes("not in progress")))
              ) {
                setIsExpired(true);
                if (typeof window !== "undefined") {
                  localStorage.removeItem("srs_active_flashcard_session_id");
                }
                return;
              }
              console.warn(`Không thể cập nhật rating cho thẻ ${savedItemId}:`, err);
              toast.error(
                getApiErrorMessage(err, "Không thể lưu đánh giá thẻ lên máy chủ."),
                { id: `fc-rate-err-${savedItemId}` }
              );
              return;
            }
          }
          try {
            const createdItemId = await srsApi.createFlashcardSessionItem(activeSessionId, {
              savedItemId,
              rating,
            });
            if (createdItemId) {
              sessionItemIdMapRef.current[savedItemId] = createdItemId;
            }
          } catch (err: any) {
            const errCode =
              err?.response?.data?.errorCode || err?.response?.data?.code || "";
            const errDetail = String(
              err?.response?.data?.detail || err?.response?.data?.message || ""
            ).toLowerCase();
            if (
              errCode === "FLASHCARD_SESSION.EXPIRED" ||
              errCode === "FLASHCARD_SESSION.NOT_IN_PROGRESS" ||
              errCode === "FLASHCARD_SESSION.SESSION_NOT_IN_PROGRESS" ||
              (err?.response?.status === 400 &&
                (errDetail.includes("expired") || errDetail.includes("not in progress")))
            ) {
              setIsExpired(true);
              if (typeof window !== "undefined") {
                localStorage.removeItem("srs_active_flashcard_session_id");
              }
              return;
            }

            if (err?.response?.status === 409) {
              const latest = await srsApi.getFlashcardSession(activeSessionId);
              const matched = latest.cards?.find((c) => c.savedItemId === savedItemId);
              if (matched?.itemId) {
                sessionItemIdMapRef.current[savedItemId] = matched.itemId;
                await srsApi.updateFlashcardSessionItem(
                  activeSessionId,
                  matched.itemId,
                  rating
                );
                return;
              }
            }
            console.warn(`Không thể đồng bộ rating On-Demand cho thẻ ${savedItemId}:`, err);
            toast.error(
              getApiErrorMessage(err, "Không thể lưu đánh giá thẻ lên máy chủ."),
              { id: `fc-rate-err-${savedItemId}` }
            );
          }
        });

      ratingQueueMapRef.current.set(savedItemId, nextTask);
      return nextTask;
    },
    []
  );

  // Rate with SM-2 (Forgot Q1 | Hard Q3 | Easy Q5)
  const handleRate = useCallback(
    (grade: SM2Grade) => {
      if (isExpired || isSubmittingSession) return;
      const ratedCard = deck[currentIndex];
      if (!ratedCard) return;

      recordCurrentCardElapsed(ratedCard.id);

      const rating: FlashcardRatingType =
        grade === "again" ? "Forgot" : grade === "good" || grade === "hard" ? "Hard" : "Easy";
      const statusLabel = getFlashcardRatingLabel(rating);

      const nextRatings = {
        ...cardRatings,
        [ratedCard.id]: rating,
      };
      setCardRatings(nextRatings);

      // Mark card as completed in deck
      setDeck((prev) =>
        prev.map((item, idx) => {
          if (idx === currentIndex) {
            return {
              ...item,
              status: "completed",
              rating,
              statusLabel,
            };
          }
          return item;
        })
      );

      syncLocalReviewProgress(nextRatings);

      // Gọi On-Demand Rating lên Backend ngay khi chọn (nếu là phiên Backend thật)
      if (sessionId) {
        persistCardRatingOnDemand(sessionId, ratedCard.id, rating);
      }

      // Auto advance to next card if enabled
      if (autoPlayNext && currentIndex < deck.length - 1) {
        const nextCard = deck[currentIndex + 1];
        setSelectedCardId(nextCard.id);
        setIsFlipped(Boolean(nextCard.rating));
      }
    },
    [
      isExpired,
      isSubmittingSession,
      deck,
      currentIndex,
      recordCurrentCardElapsed,
      cardRatings,
      syncLocalReviewProgress,
      sessionId,
      persistCardRatingOnDemand,
      autoPlayNext,
    ]
  );

  // Xử lý khi bấm nút "Nộp bài / Hoàn tất" ở header (đồng bộ hoàn toàn với Quiz):
  const handleRequestSubmitSession = () => {
    if (isSubmittingSession) return;
    if (completedCount === 0) {
      setShowSubmitWarningModal(true);
      return;
    }

    setShowConfirmSubmitModal(true);
  };

  // Nộp kết quả phiên học Flashcard lên Backend (PATCH /api/srs/flashcard-sessions/{id}/submit)
  const handleSubmitFlashcardSession = async () => {
    if (isSubmittingSession) return;

    const ratedEntries = Object.entries(cardRatings);
    if (ratedEntries.length === 0) {
      toast.error(
        "Bạn chưa đánh giá thẻ nào (Quên / Khó / Dễ). Hãy đánh giá ít nhất 1 thẻ trước khi nộp nhé!"
      );
      return;
    }

    // Nếu không có sessionId Backend (chế độ xem mẫu) -> lưu local và quay về /srs
    if (!sessionId) {
      syncLocalReviewProgress(cardRatings);
      toast.success(
        `Đã ghi nhận ${ratedEntries.length}/${deck.length} thẻ từ vựng vừa ôn tập vào Sổ tay SRS!`
      );
      router.push("/srs");
      return;
    }

    setIsSubmittingSession(true);
    try {
      // 1. Đảm bảo toàn bộ rating On-Demand đang chạy dở đều đã lưu xong xuống Backend
      if (ratingQueueMapRef.current.size > 0) {
        await Promise.allSettled(Array.from(ratingQueueMapRef.current.values()));
      }

      // 2. Đồng bộ bù nếu có thẻ đã đánh giá nào chưa kịp tạo flashcard_session_item trên Backend
      const missingCards = deck.filter(
        (c) => cardRatings[c.id] && !sessionItemIdMapRef.current[c.id]
      );
      if (missingCards.length > 0) {
        await Promise.all(
          missingCards.map((c) =>
            persistCardRatingOnDemand(sessionId, c.id, cardRatings[c.id])
          )
        );
      }

      // Chỉ thống kê những thẻ thực sự đã được đánh giá
      const ratings = deck
        .filter((c) => Boolean(cardRatings[c.id]))
        .map((c) => ({
          savedItemId: c.id,
          rating: cardRatings[c.id],
        }));

      // 3. Nộp bài qua PATCH /api/srs/flashcard-sessions/{sessionId}/submit -> lấy GET .../result
      const submitRes = await srsApi.submitFlashcardSession(sessionId);
      syncLocalReviewProgress(cardRatings);

      if (typeof window !== "undefined") {
        localStorage.removeItem("srs_active_flashcard_session_id");
      }

      const easyCount = submitRes?.easyCount ?? ratings.filter((r) => r.rating === "Easy").length;
      const hardCount = submitRes?.hardCount ?? ratings.filter((r) => r.rating === "Hard").length;
      const forgotCount = submitRes?.forgotCount ?? ratings.filter((r) => r.rating === "Forgot").length;

      toast.success(
        `Hoàn tất phiên học Flashcard (${ratings.length}/${deck.length} từ đã đánh giá: ${easyCount} Dễ, ${hardCount} Khó, ${forgotCount} Quên)! Lịch ôn tập đã được cập nhật.`,
        { icon: "🎉", duration: 4500 }
      );
      isExitingSessionRef.current = true;
      router.push("/srs");
    } catch (err: any) {
      const errCode =
        err?.response?.data?.errorCode || err?.response?.data?.code || "";
      const errDetail = String(
        err?.response?.data?.detail || err?.response?.data?.message || ""
      ).toLowerCase();
      if (
        errCode === "FLASHCARD_SESSION.EXPIRED" ||
        errCode === "FLASHCARD_SESSION.NOT_IN_PROGRESS" ||
        errCode === "FLASHCARD_SESSION.SESSION_NOT_IN_PROGRESS" ||
        (err?.response?.status === 400 &&
          (errDetail.includes("expired") || errDetail.includes("not in progress")))
      ) {
        setIsExpired(true);
        if (typeof window !== "undefined") {
          localStorage.removeItem("srs_active_flashcard_session_id");
        }
        return;
      } else {
        toast.error(
          getApiErrorMessage(
            err,
            "Không thể nộp phiên học Flashcard. Vui lòng thử lại!"
          )
        );
      }
    } finally {
      setIsSubmittingSession(false);
    }
  };

  const handleDismissCancelModal = useCallback(() => {
    setShowCancelModal(false);
    if (!isTrappingBackRef.current && sessionId && !isExpired) {
      window.history.pushState({ inFlashcards: true }, "", window.location.href);
      isTrappingBackRef.current = true;
    }
  }, [sessionId, isExpired]);

  // Hủy phiên học Flashcard dở dang (DELETE /api/srs/flashcard-sessions/{sessionId} -> Canceled)
  const handleConfirmCancelSession = async () => {
    if (!sessionId) {
      setShowCancelModal(false);
      router.push("/srs");
      return;
    }

    setIsCancellingSession(true);
    try {
      const expireMs = expireTimeMsRef.current;
      const expiredNow =
        isExpired || (expireMs !== null && Date.now() >= expireMs);
      if (expiredNow) {
        const waitMs =
          expireMs !== null ? Math.max(0, expireMs + 2000 - Date.now()) : 0;
        if (waitMs > 0) await new Promise((r) => setTimeout(r, waitMs));
        await srsApi.expireFlashcardSession(sessionId);
      } else {
        await srsApi.deleteFlashcardSession(sessionId);
      }
      if (typeof window !== "undefined") {
        localStorage.removeItem("srs_active_flashcard_session_id");
      }
      toast.success(
        "Đã hủy phiên học Flashcard. Tiến trình ôn tập được bảo toàn nguyên vẹn!"
      );
      isExitingSessionRef.current = true;
      setShowCancelModal(false);
      router.push("/srs");
    } catch (err: any) {
      toast.error(
        getApiErrorMessage(err, "Không thể hủy phiên học Flashcard.")
      );
    } finally {
      setIsCancellingSession(false);
    }
  };

  // Global Keyboard Shortcuts
  useEffect(() => {
    if (!shortcutsEnabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (showSkippedNoticeModal) {
          setShowSkippedNoticeModal(false);
          return;
        }
        if (showCancelModal) {
          handleDismissCancelModal();
          return;
        }
        if (showConfirmSubmitModal) {
          setShowConfirmSubmitModal(false);
          return;
        }
        if (showSubmitWarningModal) {
          setShowSubmitWarningModal(false);
          return;
        }
      }

      // Ignore if typing in input, inside fullscreen video, or interacting with video player controls
      const targetEl = e.target instanceof HTMLElement ? e.target : null;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        targetEl?.closest("[data-video-player-controls]") ||
        (typeof document !== "undefined" && Boolean(document.fullscreenElement))
      ) {
        return;
      }

      if (
        showSkippedNoticeModal ||
        showCancelModal ||
        showConfirmSubmitModal ||
        showSubmitWarningModal ||
        isExpired ||
        (typeof document !== "undefined" && Boolean(document.querySelector('[role="dialog"]')))
      ) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        if (!isFlipped) {
          setIsFlipped(true);
        } else {
          studioActionsRef.current?.togglePlay();
        }
      } else if (e.key === "r" || e.key === "R") {
        if (isFlipped) {
          e.preventDefault();
          studioActionsRef.current?.replay();
        }
      } else if (e.key === "1") {
        if (isFlipped) {
          e.preventDefault();
          handleRate("again");
        }
      } else if (e.key === "2") {
        if (isFlipped) {
          e.preventDefault();
          handleRate("good");
        }
      } else if (e.key === "3") {
        if (isFlipped) {
          e.preventDefault();
          handleRate("easy");
        }
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        handlePrevious();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        handleNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    shortcutsEnabled,
    isFlipped,
    handleRate,
    handlePrevious,
    handleNext,
    handleDismissCancelModal,
    showSkippedNoticeModal,
    showCancelModal,
    showConfirmSubmitModal,
    showSubmitWarningModal,
    isExpired,
  ]);

  return (
    <div className="flex flex-col h-full bg-slate-100/70 dark:bg-slate-950 font-sans overflow-hidden">
      {/* Toaster thông báo toàn cục cho màn hình Flashcard (đồng bộ chuẩn SRS) */}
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

      {/* 0. Top Bar: Back to SRS Hub, Countdown Timer, Submit & Mode Switch */}
      <header className="w-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 z-20 shrink-0">
        <div className="w-full px-2.5 sm:px-4 lg:px-4 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
            <Link
              href="/srs"
              onClick={(e) => {
                if (sessionId && !isExpired && !isSubmittingSession) {
                  e.preventDefault();
                  setShowCancelModal(true);
                }
              }}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-[#5B8267] dark:hover:text-[#7ba989] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Trung tâm Ôn tập SRS</span>
              <span className="sm:hidden">SRS Hub</span>
            </Link>

            {/* Active Status Badge if selected */}
            {titleParam && (
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  statusParam === "overdue"
                    ? "bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
                    : statusParam === "dueToday"
                    ? "bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                    : statusParam === "weak"
                    ? "bg-pink-100 dark:bg-pink-950/70 text-pink-700 dark:text-pink-300 border border-pink-200 dark:border-pink-800"
                    : statusParam === "learning"
                    ? "bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
                    : statusParam === "mastered"
                    ? "bg-[#e2ede5] dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] border border-[#c7dccd] dark:border-[#7da78c]/55"
                    : "bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800"
                }`}
              >
                <span>
                  Chế độ: {titleParam} ({deck.length} từ)
                </span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
            {/* Nút Nộp bài thi / Hoàn tất (chỉ hiển thị khi có thẻ học) */}
            {!isExpired && deck.length > 0 && (
              <button
                type="button"
                onClick={handleRequestSubmitSession}
                disabled={isSubmittingSession}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold shadow-xs transition-all cursor-pointer active:scale-95 bg-[#5B8267] hover:bg-[#4A6B54] text-white disabled:opacity-50"
                title={`Nộp và cập nhật lịch ôn tập cho ${completedCount}/${deck.length} thẻ đã đánh giá`}
              >
                {isSubmittingSession ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                )}
                <span>
                  {isSubmittingSession
                    ? "Đang nộp..."
                    : `Nộp bài (${completedCount}/${deck.length})`}
                </span>
              </button>
            )}

            {/* Nút Hủy phiên học */}
            {sessionId && !isExpired && (
              <button
                type="button"
                onClick={() => setShowCancelModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold text-rose-600 dark:text-rose-400 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/70 border border-rose-200/90 dark:border-rose-800 shadow-2xs transition-colors cursor-pointer select-none"
                title="Hủy phiên học Flashcard hiện tại (bảo toàn lịch ôn tập)"
              >
                <Ban className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-500 shrink-0" />
                <span className="hidden sm:inline">Hủy phiên</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Cảnh báo khi phiên học Flashcard đã quá hạn 24 giờ (400 FLASHCARD_SESSION.EXPIRED) */}
      {isExpired && (
        <div className="mx-4 sm:mx-6 lg:mx-8 mt-3 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in duration-200 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <Clock className="w-5 h-5 text-rose-600 shrink-0 animate-pulse" />
            <div>
              <div className="font-bold text-sm text-rose-900 dark:text-rose-100">
                Phiên học Flashcard đã hết hạn (24 giờ)
              </div>
              <p className="text-xs text-rose-700 dark:text-rose-300 mt-0.5">
                Thời gian làm bài đã vượt quá 24 giờ. Kết quả những thẻ đã học được bảo toàn và cập nhật lịch ôn tập.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/srs"
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs text-center transition-colors shadow-xs"
            >
              Về Sổ tay SRS
            </Link>
          </div>
        </div>
      )}

      {/* 1. Main 3-Column Content Studio (Deck Sidebar | Flashcard Studio | Context Video Collection) */}
      {isLoadingSession ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center shadow-sm">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
          <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
            Đang khởi tạo phiên học Flashcard & tải ngữ cảnh video...
          </p>
        </div>
      ) : deck.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-4 text-center">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center shadow-sm">
            <Sparkles className="w-7 h-7 text-[#5B8267]" />
          </div>
          <div className="space-y-1.5 max-w-sm">
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
              Chưa có thẻ Flashcard để ôn tập
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {sessionLoadNotice ||
                "Sổ tay của bạn hiện chưa có từ vựng nào cần ôn tập. Hãy quay lại Sổ tay SRS để chọn từ ôn tập nhé!"}
            </p>
          </div>
          <div className="flex items-center justify-center gap-2.5 flex-wrap">
            <Link
              href="/srs"
              className="px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4A6B54] text-white text-xs font-bold transition-all shadow-md shadow-[#5B8267]/20"
            >
              Quay về Trung tâm SRS
            </Link>
            <Link
              href="/video_library"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold transition-all shadow-2xs"
            >
              <Film className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Khám phá thư viện Video</span>
            </Link>
          </div>
        </div>
      ) : (
        <main className="flex-1 min-h-0 w-full px-2.5 sm:px-4 lg:px-4 py-2 sm:py-2.5 flex flex-col lg:flex-row gap-3 overflow-y-auto lg:overflow-hidden">
          {/* Left Column: Cards Sidebar (order-2 on mobile, order-1 on desktop) */}
          <FlashcardDeckSidebar
            className="order-2 lg:order-1"
            cards={filteredCards}
            selectedCardId={currentCard?.id || ""}
            onSelectCard={handleSelectCard}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            completedCount={completedCount}
            skippedItems={skippedItems}
            onOpenSkippedNotice={() => setShowSkippedNoticeModal(true)}
          />

          {/* Center & Right Columns: Immersion Studio + Context Video Collection (order-1 on mobile, order-2 on desktop) */}
          <div className="order-1 lg:order-2 flex-1 min-w-0 lg:h-full flex flex-col overflow-visible lg:overflow-hidden gap-2">
            {sessionLoadNotice && (
              <div className="shrink-0 px-3.5 py-1.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/60 text-[11px] text-amber-800 dark:text-amber-300 flex items-center justify-between gap-2">
                <span>{sessionLoadNotice}</span>
                <button
                  type="button"
                  onClick={() => setSessionLoadNotice(null)}
                  className="p-0.5 rounded hover:bg-amber-100 dark:hover:bg-amber-900/40 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {currentCard && (
              <ImmersionVideoStudio
                card={currentCard}
                currentIndex={currentIndex}
                totalCards={deck.length}
                completedCount={completedCount}
                isFlipped={isFlipped}
                onToggleFlip={() => setIsFlipped((prev) => !prev)}
                actionsRef={studioActionsRef}
                onPrevious={handlePrevious}
                onNext={handleNext}
                onRate={handleRate}
              />
            )}
          </div>
        </main>
      )}

      {/* ── MODAL XÁC NHẬN TIẾP TỤC / HỦY PHIÊN FLASHCARD (DELETE /flashcard-sessions/{id}) ── */}
      {isMounted &&
        showCancelModal &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => !isCancellingSession && handleDismissCancelModal()}
            className="fixed inset-0 z-[99999] w-screen h-screen bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center space-y-4 shadow-2xl animate-in zoom-in-95 duration-200 my-auto"
            >
              <button
                type="button"
                disabled={isCancellingSession}
                onClick={handleDismissCancelModal}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/60 flex items-center justify-center shadow-md shadow-amber-500/10">
                <Clock className="w-6 h-6" />
              </div>

              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100">
                  Bạn đang học dở phiên Flashcard!
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                  Phiên học vẫn còn hiệu lực trong 24 giờ. Bạn muốn tiếp tục học hay hủy bỏ phiên này?
                </p>
              </div>

              <div className="flex items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleConfirmCancelSession}
                  disabled={isCancellingSession}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400 font-bold text-xs border border-rose-200/80 dark:border-rose-800 transition-colors cursor-pointer active:scale-95 disabled:opacity-50"
                >
                  {isCancellingSession ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang hủy...</span>
                    </>
                  ) : (
                    <span>Hủy phiên</span>
                  )}
                </button>
                <button
                  type="button"
                  disabled={isCancellingSession}
                  onClick={handleDismissCancelModal}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4A6B54] text-white font-bold text-xs shadow-md shadow-[#5B8267]/20 transition-colors cursor-pointer disabled:opacity-50"
                >
                  Tiếp tục học
                </button>
              </div>

              <div className="pt-0.5">
                <button
                  type="button"
                  disabled={isCancellingSession}
                  onClick={() => {
                    setShowCancelModal(false);
                    router.push("/srs");
                  }}
                  className="text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 underline underline-offset-4 cursor-pointer transition-colors"
                >
                  Tạm dừng & Quay về trang SRS
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* ── MODAL CẢNH BÁO CHƯA ĐÁNH GIÁ THẺ NÀO KHI NỘP BÀI ── */}
      {isMounted &&
        showSubmitWarningModal &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setShowSubmitWarningModal(false)}
            className="fixed inset-0 z-[99999] w-screen h-screen bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center space-y-4 shadow-2xl animate-in zoom-in-95 duration-200 my-auto"
            >
              <button
                type="button"
                onClick={() => setShowSubmitWarningModal(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/60 flex items-center justify-center shadow-md shadow-amber-500/10">
                <AlertTriangle className="w-6 h-6" />
              </div>

              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100">
                  Chưa thể nộp bài!
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                  Bạn chưa đánh giá thẻ nào (Quên / Khó / Dễ). Hãy đánh giá ít nhất 1 thẻ trước khi nộp bài nhé!
                </p>
              </div>

              <div className="pt-2 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => setShowSubmitWarningModal(false)}
                  className="w-full py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4A6B54] text-white font-bold text-xs shadow-xs transition-colors cursor-pointer active:scale-95"
                >
                  Tiếp tục ôn tập
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* ── POPUP XÁC NHẬN NỘP BÀI (ĐỒNG BỘ HOÀN TOÀN VỚI QUIZ) ── */}
      {isMounted &&
        showConfirmSubmitModal &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => !isSubmittingSession && setShowConfirmSubmitModal(false)}
            className="fixed inset-0 z-[99999] w-screen h-screen bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center space-y-4 shadow-2xl animate-in zoom-in-95 duration-200 my-auto"
            >
              {/* Nút tắt X ở góc trên bên phải popup */}
              <button
                type="button"
                disabled={isSubmittingSession}
                onClick={() => setShowConfirmSubmitModal(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
                title="Đóng popup (Esc)"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="space-y-1.5 pt-1">
                <h3 className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100">
                  {completedCount < deck.length
                    ? "Xác nhận nộp bài sớm?"
                    : "Hoàn tất phiên ôn tập!"}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                  {completedCount < deck.length ? (
                    <>
                      Bạn đã đánh giá{" "}
                      <strong className="text-[#5B8267] font-bold">
                        {completedCount}/{deck.length}
                      </strong>{" "}
                      thẻ từ vựng. Hệ thống sẽ chỉ cập nhật lịch ôn tập trên{" "}
                      <strong>{completedCount} thẻ đã đánh giá</strong>. Bạn có muốn nộp luôn không?
                    </>
                  ) : (
                    <>
                      Tuyệt vời! Bạn đã đánh giá đủ{" "}
                      <strong className="text-[#5B8267] font-bold">
                        {deck.length}/{deck.length}
                      </strong>{" "}
                      thẻ từ vựng. Bạn có muốn nộp bài để cập nhật ngay lịch ôn tập không?
                    </>
                  )}
                </p>
              </div>

              <div className="flex items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isSubmittingSession}
                  onClick={() => setShowConfirmSubmitModal(false)}
                  className="w-1/2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  Xem lại bài
                </button>
                <button
                  type="button"
                  disabled={isSubmittingSession}
                  onClick={() => {
                    setShowConfirmSubmitModal(false);
                    handleSubmitFlashcardSession();
                  }}
                  className="w-1/2 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4A6B54] text-white font-bold text-xs shadow-md shadow-[#5B8267]/20 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
                >
                  {isSubmittingSession ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang nộp...</span>
                    </>
                  ) : (
                    <span>Nộp bài ngay</span>
                  )}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* ── POPUP THÔNG BÁO TỪ VỰNG BỎ QUA DO CHƯA NGHE VIDEO (ĐỒNG BỘ VỚI QUIZ) ── */}
      {isMounted &&
        showSkippedNoticeModal &&
        skippedItems.length > 0 &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setShowSkippedNoticeModal(false)}
            className="fixed inset-0 z-[99999] w-screen h-screen bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 text-center space-y-4 shadow-2xl animate-in zoom-in-95 duration-200 my-auto"
            >
              <button
                type="button"
                onClick={() => setShowSkippedNoticeModal(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
                title="Đóng thông báo (Esc)"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 flex items-center justify-center mx-auto text-amber-600 dark:text-amber-400">
                <Info className="w-6 h-6" />
              </div>

              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100">
                  Thông báo phiên Flashcard
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                  Phiên Flashcard của bạn có{" "}
                  <strong className="text-amber-600 dark:text-amber-400 font-bold">
                    {skippedItems.length} từ vựng
                  </strong>{" "}
                  chưa có phân đoạn video nào bạn từng nghe nên đã được tạm bỏ qua:
                </p>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 max-h-36 overflow-y-auto space-y-1.5 text-left scrollbar-thin">
                {skippedItems.map((item, idx) => (
                  <div
                    key={`${item.expression}-${idx}`}
                    className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-200 py-0.5"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                      <span className="font-japanese font-semibold truncate">{item.expression}</span>
                      {item.reading && (
                        <span className="text-slate-400 text-[11px] shrink-0">({item.reading})</span>
                      )}
                    </div>
                    <span className="text-[10px] font-medium text-amber-700 dark:text-amber-300 bg-amber-100/70 dark:bg-amber-900/50 px-2 py-0.5 rounded-md border border-amber-200/50 dark:border-amber-800/50 shrink-0">
                      Chưa nghe video
                    </span>
                  </div>
                ))}
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal text-left">
                • Các từ này vẫn hiển thị ở cuối cột danh sách bên trái để bạn dễ theo dõi.
                <br />
                • Lịch ôn tập SM-2 của các từ này được bảo toàn nguyên vẹn. Hãy xem video chứa từ này để mở khóa Flashcard hoặc chuyển sang luyện tập bằng Quiz nhé!
              </p>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setShowSkippedNoticeModal(false)}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#5B8267] hover:bg-[#4A6B54] text-white font-bold text-xs sm:text-sm shadow-md shadow-[#5B8267]/20 transition-all cursor-pointer active:scale-95"
                >
                  Tôi đã hiểu
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

export default function SrsFlashcardsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
          <div className="w-8 h-8 rounded-full border-2 border-[#5B8267] border-t-transparent animate-spin" />
        </div>
      }
    >
      <SrsFlashcardsContent />
    </Suspense>
  );
}
