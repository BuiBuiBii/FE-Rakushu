import { SavedSrsWord, VideoContextClip } from "@/types/srs";
import { SrsItemDto, parseTimeSpanToSeconds } from "@/types/srs-api";
import { estimateRetentionScore } from "@/lib/sm2-engine";
import {
  REAL_BACKEND_WORD_VIDEO_MAP,
  getCachedVideoThumbnail,
} from "@/services/video-thumbnail-service";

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
  const hasDueAt = Boolean(card.dueAt);
  const dueDate = hasDueAt ? new Date(card.dueAt) : now;
  const isDue =
    isCardActive && hasDueAt
      ? dueCardIds
        ? dueCardIds.has(cardId)
        : dueDate.getTime() <= endOfToday
      : false;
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
  const hasLapsed = cardLapses > 0 || cardEf <= 1.3;
  const cardInterval =
    typeof card.intervalDays === "number" ? card.intervalDays : 1;

  const dayMs = 24 * 60 * 60 * 1000;
  let dueStatus: SavedSrsWord["dueStatus"] = "learning";
  let dueText = "Đang học";
  const isMastered = cardInterval >= 21 || cardReps >= 3;

  if (!isCardActive) {
    dueStatus = "learning";
    dueText = "Tạm ngưng";
  } else if (hasDueAt && dueDate.getTime() < startOfToday) {
    dueStatus = "overdue";
    const diffDays = Math.max(
      1,
      Math.floor((startOfToday - dueDate.getTime()) / dayMs)
    );
    dueText = `Quá hạn ${diffDays} ngày`;
  } else if (isDue) {
    dueStatus = "due_today";
    dueText = "Tới hạn";
  } else if (hasDueAt) {
    const daysLeft = Math.max(
      1,
      Math.ceil((dueDate.getTime() - startOfToday) / dayMs)
    );
    dueStatus = isMastered ? "solidified" : "learning";
    dueText = isMastered ? `Đã học (${daysLeft} ngày)` : `Còn ${daysLeft} ngày`;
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

  const tags: string[] = [
    "SRS",
    ...(hasLapsed && cardReps < 3 ? ["Cần củng cố"] : []),
  ];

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
    sm2State: {
      repetitions: cardReps,
      easeFactor: cardEf,
      intervalDays: cardInterval,
      retentionScore: retentionScore,
      lapses: cardLapses,
      nextReviewDate: card.dueAt || undefined,
    },
    isDue,
    dueStatus,
    dueText,
    tags,
  };
}
