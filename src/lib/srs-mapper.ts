import { SavedSrsWord, VideoContextClip } from "@/types/srs";
import { SrsItemDto, parseTimeSpanToSeconds } from "@/types/srs-api";
import { estimateRetentionScore } from "@/lib/sm2-engine";
import {
  REAL_BACKEND_WORD_VIDEO_MAP,
  getCachedVideoThumbnail,
} from "@/services/video-thumbnail-service";

/**
 * Trả về khóa ngày theo múi giờ địa phương trình duyệt (YYYY-MM-DD),
 * tránh lệch 1 ngày vào khung 00:00–06:59 UTC+7 khi dùng toISOString().
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Chuyển đổi dữ liệu SrsItemDto (SavedItemSummaryDto / SavedItemDetailDto) sang SavedSrsWord.
 * Lưu ý: API list GET /api/srs/saved-items chỉ trả Summary (không có status, lastReviewedAt, videoContexts);
 * videoContexts chỉ được ánh xạ khi có dữ liệu chi tiết từ GET /api/srs/saved-items/{id}.
 */
export function mapSrsCardToSavedWord(
  card: SrsItemDto,
  dueCardIds?: Set<string>
): SavedSrsWord {
  const cardId = card.id;
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const endOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59,
    999
  ).getTime();
  const isCardActive = !("isActive" in card) || card.isActive !== false;
  const rawDueAt =
    card.dueAt ||
    (card as any).due_at ||
    (card as any).dueDate ||
    (card as any).nextReviewDate;
  const hasDueAt = Boolean(rawDueAt && String(rawDueAt).trim() !== "");
  const dueDate = hasDueAt ? new Date(rawDueAt) : null;
  const dueTime = dueDate && !isNaN(dueDate.getTime()) ? dueDate.getTime() : null;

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
  const cardInterval =
    typeof card.intervalDays === "number" ? card.intervalDays : 1;

  const dayMs = 24 * 60 * 60 * 1000;
  let isDue = false;
  let dueStatus: SavedSrsWord["dueStatus"] = "learning";
  let dueText = `Chưa tới hạn (${cardInterval} ngày)`;

  if (!isCardActive) {
    dueStatus = "learning";
    dueText = "Tạm ngưng";
    isDue = false;
  } else if (dueTime !== null) {
    if (dueTime < startOfToday && dueDate) {
      isDue = true;
      dueStatus = "overdue";
      const dueDayStart = new Date(
        dueDate.getFullYear(),
        dueDate.getMonth(),
        dueDate.getDate()
      ).getTime();
      const diffDays = Math.max(
        1,
        Math.round((startOfToday - dueDayStart) / dayMs)
      );
      dueText = `Quá hạn ${diffDays} ngày`;
    } else if (dueTime <= endOfToday || (dueCardIds && dueCardIds.has(cardId))) {
      isDue = true;
      dueStatus = "due_today";
      dueText = "Tới hạn";
    } else {
      isDue = false;
      dueStatus = "learning";
      const daysLeft = Math.max(
        1,
        Math.ceil((dueTime - endOfToday) / dayMs)
      );
      dueText = `Chưa tới hạn (${daysLeft} ngày)`;
    }
  } else {
    isDue = Boolean(dueCardIds && dueCardIds.has(cardId));
    dueStatus = isDue ? "due_today" : "learning";
    dueText = isDue ? "Tới hạn" : `Chưa tới hạn (${cardInterval} ngày)`;
  }

  // Ước lượng retention score dựa trên trạng thái SM-2 chuẩn (khi xem chi tiết có đủ số liệu)
  const retentionScore = estimateRetentionScore({
    repetitions: cardReps,
    easinessFactor: cardEf,
    lapses: cardLapses,
  });

  // Chỉ ánh xạ videoContexts khi lấy chi tiết từ GET /api/srs/saved-items/{id}
  let rawContexts =
    "videoContexts" in card &&
    Array.isArray(card.videoContexts) &&
    card.videoContexts.length > 0
      ? card.videoContexts
      : "video" in card && card.video
      ? [card.video]
      : [];

  // Fallback sang REAL_BACKEND_WORD_VIDEO_MAP nếu card là Summary chưa có videoContexts
  const refMap = REAL_BACKEND_WORD_VIDEO_MAP[card.expression];
  if (rawContexts.length === 0 && refMap) {
    const clips = refMap.clips || [
      {
        videoId: refMap.videoId,
        videoTitle: refMap.videoTitle,
        timestamp: refMap.timestamp,
        startTimeSeconds: refMap.startTimeSeconds,
        endTimeSeconds: refMap.endTimeSeconds,
        subtitleJp: refMap.subtitleJp,
        sentenceVi: refMap.sentenceVi,
      },
    ];
    rawContexts = clips.map((c) => ({
      videoId: c.videoId,
      videoTitle: c.videoTitle,
      startTime: `${Math.floor(c.startTimeSeconds / 60)}:${Math.floor(c.startTimeSeconds % 60)}`,
      endTime: `${Math.floor(c.endTimeSeconds / 60)}:${Math.floor(c.endTimeSeconds % 60)}`,
      originalSentence: c.subtitleJp,
      translatedSentence: c.sentenceVi,
    }));
  }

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

      const origSentence =
        ctx.originalSentence || ctx.originalText || card.expression;
      const transSentence =
        ctx.translatedSentence || ctx.translatedText || card.meaning;
      const targetVideoId = ctx.videoId || ctx.id;

      return {
        id: `${cardId}-clip-${i + 1}`,
        videoId: targetVideoId,
        videoTitle: ctx.videoTitle || ctx.title || "Video bài học",
        seriesTitle:
          (ctx.videoTitle || ctx.title || "").split("·")[0]?.trim() ||
          "Kho bài học",
        videoThumbnail:
          ctx.thumbnailUrl ||
          getCachedVideoThumbnail(targetVideoId) ||
          "",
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
        sentenceTokens: [
          {
            text: origSentence,
            isTargetWord: origSentence.includes(card.expression),
          },
        ],
        sentenceRomaji: card.reading,
        sentenceVi: transSentence,
        originalSentence: origSentence,
        translatedSentence: transSentence,
        transcriptSegmentId: ctx.transcriptSegmentId,
        learningUnitId: ctx.learningUnitId,
        sourceType: "anime" as const,
      };
    });
  }

  const firstClip = videoClips && videoClips.length > 0 ? videoClips[0] : null;
  const videoCount = videoClips?.length || 1;
  const videoTitle = firstClip?.videoTitle || "Video bài học";
  const timestamp = firstClip?.timestamp || "00:00";
  const videoId =
    firstClip?.videoId ||
    ("videoId" in card && (card as any).videoId
      ? (card as any).videoId
      : undefined) ||
    "default-video";
  const videoThumbnail =
    firstClip?.videoThumbnail ||
    getCachedVideoThumbnail(videoId) ||
    "";

  const tags: string[] = ["SRS"];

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
    savedDate:
      "savedAt" in card && card.savedAt
        ? card.savedAt.slice(0, 10)
        : card.dueAt
        ? card.dueAt.slice(0, 10)
        : new Date().toISOString().slice(0, 10),
    savedAt:
      "savedAt" in card && card.savedAt
        ? card.savedAt
        : card.dueAt
        ? card.dueAt
        : undefined,
    dueAt: rawDueAt ? String(rawDueAt) : undefined,
    sm2State: {
      repetitions: cardReps,
      easeFactor: cardEf,
      intervalDays: cardInterval,
      retentionScore: retentionScore,
      lapses: cardLapses,
      nextReviewDate: rawDueAt ? String(rawDueAt) : undefined,
    },
    isDue,
    dueStatus,
    dueText,
    tags,
    recentEncounterCount:
      typeof (card as any).recentEncounterCount === "number"
        ? (card as any).recentEncounterCount
        : 0,
    isRevoked: Boolean((card as any).isRevoked),
    isKnowledgeUnitActive:
      typeof (card as any).isKnowledgeUnitActive === "boolean"
        ? (card as any).isKnowledgeUnitActive
        : true,
  };
}

export function isSrsWordUnavailable(
  word: Pick<SavedSrsWord, "isRevoked" | "isKnowledgeUnitActive">
): boolean {
  return Boolean(word.isRevoked) || word.isKnowledgeUnitActive === false;
}

export interface WordDueEvaluation {
  isOverdue: boolean;
  isDueToday: boolean;
  overdueDays: number;
  daysLeft: number;
  dueText: string;
  status: "overdue" | "due_today" | "learning";
}

/**
 * Đánh giá chính xác trạng thái hạn ôn của thẻ từ vựng dựa trên mốc thời gian dueAt / nextReviewDate
 */
export function evaluateWordDueStatus(word: {
  dueAt?: string | null;
  dueStatus?: string | null;
  dueText?: string | null;
  isDue?: boolean | null;
  sm2State?: { nextReviewDate?: string | null; intervalDays?: number | null } | null;
}): WordDueEvaluation {
  const rawDueAt =
    word.dueAt ||
    word.sm2State?.nextReviewDate ||
    (word as any)?.dueDate ||
    (word as any)?.due_at;
  const dueDate = rawDueAt ? new Date(rawDueAt) : null;
  const dueTime =
    dueDate && !isNaN(dueDate.getTime()) ? dueDate.getTime() : null;

  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const endOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59,
    999
  ).getTime();
  const dayMs = 24 * 60 * 60 * 1000;

  // 1. Kiểm tra QUÁ HẠN: dueTime < startOfToday HOẶC word.dueStatus === "overdue"
  if (dueTime !== null && dueDate && dueTime < startOfToday) {
    const dueDayStart = new Date(
      dueDate.getFullYear(),
      dueDate.getMonth(),
      dueDate.getDate()
    ).getTime();
    const overdueDays = Math.max(
      1,
      Math.round((startOfToday - dueDayStart) / dayMs)
    );
    return {
      isOverdue: true,
      isDueToday: false,
      overdueDays,
      daysLeft: 0,
      dueText: `Quá hạn ${overdueDays} ngày`,
      status: "overdue",
    };
  }

  if (word.dueStatus === "overdue") {
    return {
      isOverdue: true,
      isDueToday: false,
      overdueDays: 1,
      daysLeft: 0,
      dueText:
        word.dueText && word.dueText.startsWith("Quá hạn")
          ? word.dueText
          : "Quá hạn 1 ngày",
      status: "overdue",
    };
  }

  // 2. Kiểm tra TỚI HẠN (hôm nay): dueTime <= endOfToday HOẶC word.isDue HOẶC word.dueStatus === "due_today"
  if (
    (dueTime !== null && dueTime <= endOfToday) ||
    word.isDue ||
    word.dueStatus === "due_today"
  ) {
    return {
      isOverdue: false,
      isDueToday: true,
      overdueDays: 0,
      daysLeft: 0,
      dueText: "Tới hạn",
      status: "due_today",
    };
  }

  // 3. CHƯA TỚI HẠN: dueTime > endOfToday
  const intervalDays =
    typeof word.sm2State?.intervalDays === "number"
      ? word.sm2State.intervalDays
      : 1;
  const daysLeft =
    dueTime !== null && dueTime > endOfToday
      ? Math.max(1, Math.ceil((dueTime - endOfToday) / dayMs))
      : intervalDays;

  return {
    isOverdue: false,
    isDueToday: false,
    overdueDays: 0,
    daysLeft,
    dueText: `Chưa tới hạn (${daysLeft} ngày)`,
    status: "learning",
  };
}
