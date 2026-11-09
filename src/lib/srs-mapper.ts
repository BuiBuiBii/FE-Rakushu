import { SavedSrsWord, VideoContextClip } from "@/types/srs";
import { SrsCardDto, SrsItemDto, parseTimeSpanToSeconds } from "@/types/srs-api";
import { estimateRetentionScore } from "@/lib/sm2-engine";
import {
  formatVideoLessonTitle,
  REAL_BACKEND_WORD_VIDEO_MAP,
} from "@/services/video-thumbnail-service";

/**
 * Kiểm tra một từ có phải là từ mới lưu hay không (chưa từng ôn tập hoặc làm quiz lần nào)
 */
export function isWordRecentlySaved(word: SavedSrsWord): boolean {
  return (
    word.sm2State.repetitions === 0 &&
    !word.sm2State.lastReviewedDate &&
    !word.tags?.includes("Đã từng ôn") &&
    !word.tags?.includes("Cần củng cố")
  );
}

/**
 * Chuyển đổi dữ liệu SrsCardDto hoặc SrsItemDto từ Backend sang SavedSrsWord cho giao diện
 */
export function mapSrsCardToSavedWord(
  card: SrsCardDto | SrsItemDto,
  dueCardIds?: Set<string>
): SavedSrsWord {
  const cardId = "id" in card && card.id ? card.id : (card as SrsCardDto).cardId;
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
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
    const diffDays = Math.max(
      1,
      Math.floor((startOfToday - dueDate.getTime()) / (24 * 60 * 60 * 1000))
    );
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
    "videoContexts" in card &&
    Array.isArray(card.videoContexts) &&
    card.videoContexts.length > 0
      ? card.videoContexts
      : "video" in card && card.video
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

      const origSentence =
        ctx.originalSentence || ctx.originalText || card.expression;
      const transSentence =
        ctx.translatedSentence || ctx.translatedText || card.meaning;

      return {
        id: `${cardId}-clip-${i + 1}`,
        videoId: ctx.videoId || ctx.id,
        videoTitle: ctx.videoTitle || ctx.title || "Video bài học",
        seriesTitle:
          (ctx.videoTitle || ctx.title || "").split("·")[0]?.trim() ||
          "Kho bài học",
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
    ("videoId" in card && (card as any).videoId
      ? (card as any).videoId
      : undefined) ||
    REAL_BACKEND_WORD_VIDEO_MAP[card.expression]?.videoId ||
    "default-video";

  const tags: string[] = [
    "SRS",
    cardReps === 0 && !hasLapsed ? "Chưa ôn lần nào" : `Ôn ${cardReps} lần`,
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
