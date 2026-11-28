import { SavedSrsWord } from "@/types/srs";
import { SavedItemScheduleDto } from "@/types/srs-api";
import { estimateRetentionScore } from "@/lib/sm2-engine";

export type WordHistorySource = "quiz" | "flashcard" | "immersion" | "saved";

export interface SrsWordHistoryEvent {
  id: string;
  wordId: string;
  wordText?: string;
  source: WordHistorySource;
  timestamp: string; // ISO string or readable date
  actionLabel: string; // VD: "Làm đúng câu hỏi Quiz", "Dời lịch ôn từ video"
  detailNote: string; // Giải thích cụ thể vì sao tăng/giảm, hoặc câu hỏi/video liên quan
  prevRetention: number;
  newRetention: number;
  deltaRetention: number; // +18, -20, 0
  prevIntervalDays: number;
  newIntervalDays: number;
  isPositive: boolean;
  sessionId?: string;
  reviewNumber?: number;
  quality?: number;
  easinessFactor?: number;
  repetitions?: number;
  lapses?: number;
  // Passive immersion defer metadata (when source === "immersion")
  adjustmentType?: string;
  bonusDays?: number;
  previousDueAt?: string;
  newDueAt?: string;
  boostNumber?: number;
  maxBoosts?: number;
  encounterCountInWindow?: number;
}

const WORD_HISTORY_STORAGE_KEY = "srs_word_history_logs_v1";

/**
 * Đọc toàn bộ lịch sử biến thiên của các từ vựng từ localStorage
 */
export function getStoredWordHistoryMap(): Record<string, SrsWordHistoryEvent[]> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(WORD_HISTORY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

/**
 * Ghi thêm sự kiện biến thiên mới cho 1 hoặc nhiều từ sau khi nộp Quiz hoặc Flashcard
 */
export function appendWordHistoryEvents(events: SrsWordHistoryEvent[]): void {
  if (typeof window === "undefined" || events.length === 0) return;
  try {
    const currentMap = getStoredWordHistoryMap();
    for (const ev of events) {
      if (!ev.wordId) continue;
      const list = Array.isArray(currentMap[ev.wordId]) ? currentMap[ev.wordId] : [];
      // Tránh ghi trùng cùng 1 sessionId + source trong vòng 5 giây
      const isDuplicate = list.some(
        (existing) =>
          existing.id === ev.id ||
          (existing.sessionId &&
            ev.sessionId &&
            existing.sessionId === ev.sessionId &&
            existing.source === ev.source)
      );
      if (!isDuplicate) {
        currentMap[ev.wordId] = [ev, ...list].slice(0, 15);
      }
    }
    localStorage.setItem(WORD_HISTORY_STORAGE_KEY, JSON.stringify(currentMap));
  } catch (err) {
    console.warn("Không thể lưu lịch sử biến thiên từ vựng:", err);
  }
}

function summarizeVariationEvents(allEvents: SrsWordHistoryEvent[]): {
  events: SrsWordHistoryEvent[];
  latestDelta: number;
  latestSource: WordHistorySource | null;
  latestReasonShort: string;
} {
  const latestReviewEvent = allEvents.find((e) => e.source === "quiz" || e.source === "flashcard");

  if (latestReviewEvent) {
    return {
      events: allEvents,
      latestDelta: latestReviewEvent.deltaRetention,
      latestSource: latestReviewEvent.source,
      latestReasonShort:
        latestReviewEvent.source === "quiz"
          ? latestReviewEvent.isPositive
            ? "Đúng Quiz"
            : "Sai Quiz"
          : latestReviewEvent.isPositive
          ? "Nhớ Flashcard"
          : "Quên Flashcard",
    };
  }

  return {
    events: allEvents,
    latestDelta: 0,
    latestSource: null,
    latestReasonShort: "Chưa ôn tập",
  };
}

/**
 * Xây dựng dòng thời gian biến thiên THẬT từ Audit Log của Backend (GET /api/srs/schedules/{savedItemId})
 */
export function buildTimelineFromBackendSchedule(
  word: SavedSrsWord,
  schedule: SavedItemScheduleDto
): {
  events: SrsWordHistoryEvent[];
  latestDelta: number;
  latestSource: WordHistorySource | null;
  latestReasonShort: string;
} {
  const rawHistory = Array.isArray(schedule.reviewHistory)
    ? [...schedule.reviewHistory].sort(
        (a, b) =>
          a.reviewNumber - b.reviewNumber ||
          new Date(a.reviewedAt).getTime() - new Date(b.reviewedAt).getTime()
      )
    : [];

  let prevRetention = 0;
  let prevIntervalDays = 1;
  const chronologicalEvents: SrsWordHistoryEvent[] = [];

  for (let i = 0; i < rawHistory.length; i++) {
    const h = rawHistory[i];
    const source: WordHistorySource = h.quizAttemptId
      ? "quiz"
      : h.flashcardSessionId
      ? "flashcard"
      : "quiz";
    const isPositive = h.quality >= 3;
    const newRetention = estimateRetentionScore({
      repetitions: h.repetitions,
      easinessFactor: h.easinessFactor,
      lapses: h.lapses,
    });
    const deltaRetention = i === 0 ? 0 : newRetention - prevRetention;

    let actionLabel = "";
    if (source === "flashcard") {
      actionLabel =
        h.quality >= 5
          ? `Đánh giá Dễ (Easy) trên Flashcard • Lần #${h.reviewNumber}`
          : h.quality >= 3
          ? `Đánh giá Khó (Hard) trên Flashcard • Lần #${h.reviewNumber}`
          : `Đánh giá Quên (Forgot) trên Flashcard • Lần #${h.reviewNumber}`;
    } else {
      actionLabel = isPositive
        ? `Làm đúng bài kiểm tra Quiz • Lần #${h.reviewNumber}`
        : `Làm sai câu hỏi Quiz • Lần #${h.reviewNumber}`;
    }

    const deltaInterval = h.intervalDays - prevIntervalDays;
    const intervalChangeStr =
      i === 0
        ? `Ôn lại sau: ${h.intervalDays} ngày`
        : `Ôn lại sau: ${prevIntervalDays}d → ${h.intervalDays}d (${deltaInterval >= 0 ? "+" : ""}${deltaInterval}d)`;

    const qText =
      h.quality >= 5
        ? "Phản xạ xuất sắc"
        : h.quality === 4
        ? "Nhớ tốt"
        : h.quality === 3
        ? "Nhớ chậm / Do dự"
        : "Chưa nhớ";
    const detailNote = `Đánh giá: ${qText} • ${intervalChangeStr} • Nhớ liên tiếp: ${h.repetitions} lần`;

    chronologicalEvents.push({
      id: `audit-${schedule.savedItemId}-${h.reviewNumber}-${h.reviewedAt}`,
      wordId: word.id,
      wordText: word.word,
      source,
      timestamp: h.reviewedAt,
      actionLabel,
      detailNote,
      prevRetention: i === 0 ? newRetention : prevRetention,
      newRetention,
      deltaRetention,
      prevIntervalDays,
      newIntervalDays: h.intervalDays,
      isPositive,
      sessionId: h.quizAttemptId || h.flashcardSessionId || undefined,
      reviewNumber: h.reviewNumber,
      quality: h.quality,
      easinessFactor: h.easinessFactor,
      repetitions: h.repetitions,
      lapses: h.lapses,
    });

    prevRetention = newRetention;
    prevIntervalDays = h.intervalDays;
  }

  const maxBoosts = schedule.maxConsecutivePassiveBoosts ?? 2;
  const boostEvents: SrsWordHistoryEvent[] = Array.isArray(schedule.boostHistory)
    ? schedule.boostHistory.map((b) => ({
        id: `boost-${b.id}`,
        wordId: word.id,
        wordText: word.word,
        source: "immersion" as const,
        timestamp: b.boostedAt,
        actionLabel: "Dời lịch ôn từ video",
        detailNote: `Nghe lặp lại ${b.encounterCountInWindow} lần trong video • Dời +${b.bonusDays} ngày`,
        prevRetention: 0,
        newRetention: 0,
        deltaRetention: 0,
        prevIntervalDays: 0,
        newIntervalDays: 0,
        isPositive: true,
        adjustmentType: b.adjustmentType,
        bonusDays: b.bonusDays,
        previousDueAt: b.previousDueAt,
        newDueAt: b.newDueAt,
        boostNumber: b.boostNumber,
        maxBoosts,
        encounterCountInWindow: b.encounterCountInWindow,
      }))
    : [];

  // Gộp chung các phiên ôn chủ động + các mốc dời lịch từ video, sắp xếp mới nhất lên đầu
  const allEvents = [...chronologicalEvents, ...boostEvents].sort((a, b) => {
    const timeDiff = new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
    if (timeDiff !== 0) return timeDiff;
    return (b.reviewNumber ?? 0) - (a.reviewNumber ?? 0);
  });

  return summarizeVariationEvents(allEvents);
}

/**
 * Tổng hợp danh sách lịch sử biến thiên hoàn chỉnh cho 1 từ vựng:
 * Kết hợp dữ liệu thực vừa làm (localStorage) + trạng thái SM-2 từ Backend + mốc lưu từ Video gốc
 */
export function buildWordVariationTimeline(word: SavedSrsWord): {
  events: SrsWordHistoryEvent[];
  latestDelta: number;
  latestSource: WordHistorySource | null;
  latestReasonShort: string;
} {
  const storedMap = getStoredWordHistoryMap();
  const directEvents = [
    ...(storedMap[word.id] || []),
    ...(word.word && storedMap[word.word] ? storedMap[word.word] : []),
  ];

  // Khử trùng lặp theo id
  const uniqueRecorded: SrsWordHistoryEvent[] = [];
  const seenIds = new Set<string>();
  for (const ev of directEvents) {
    if (!seenIds.has(ev.id)) {
      seenIds.add(ev.id);
      uniqueRecorded.push(ev);
    }
  }

  const reps = word.sm2State?.repetitions ?? 0;
  const intervalDays = word.sm2State?.intervalDays ?? 1;
  const currentRetention = word.sm2State?.retentionScore ?? 20;
  const hasLapsed = word.tags?.includes("Cần củng cố") || (word.sm2State?.easeFactor ?? 2.5) < 2.1;

  const syntheticEvents: SrsWordHistoryEvent[] = [];

  // Nếu từ đã có lịch sử ôn trên Backend (reps > 0 hoặc hasLapsed) nhưng chưa có trong localStorage máy hiện tại
  if (uniqueRecorded.length === 0) {
    if (hasLapsed) {
      const prevRet = Math.min(85, currentRetention + 22);
      syntheticEvents.push({
        id: `syn-lapse-${word.id}`,
        wordId: word.id,
        wordText: word.word,
        source: "quiz",
        timestamp: word.sm2State.lastReviewedDate || word.savedDate || new Date().toISOString(),
        actionLabel: "Chọn sai trong bài kiểm tra / Quên từ",
        detailNote: `Độ nhớ giảm từ ${prevRet}% xuống ${currentRetention}% • Hệ thống đưa về diện Cần củng cố (chu kỳ ${intervalDays} ngày).`,
        prevRetention: prevRet,
        newRetention: currentRetention,
        deltaRetention: currentRetention - prevRet,
        prevIntervalDays: Math.max(1, intervalDays * 2),
        newIntervalDays: intervalDays,
        isPositive: false,
      });
    } else if (reps >= 1) {
      // Tạo các mốc tăng trưởng theo số lần đúng liên tiếp (repetitions)
      const stepDelta = reps >= 3 ? 18 : 15;
      const prevRet = Math.max(20, currentRetention - stepDelta);
      const prevInterval = reps === 1 ? 0 : reps === 2 ? 1 : Math.max(1, Math.round(intervalDays / 2.2));
      syntheticEvents.push({
        id: `syn-rep-${word.id}-${reps}`,
        wordId: word.id,
        wordText: word.word,
        source: reps % 2 === 1 ? "quiz" : "flashcard",
        timestamp: word.sm2State.lastReviewedDate || word.savedDate || new Date().toISOString(),
        actionLabel:
          reps >= 3
            ? `Đạt mốc Ôn tập dài hạn (Lần đúng #${reps})`
            : `Vượt qua lượt ôn Đang học (${reps}/3)`,
        detailNote:
          reps >= 3
            ? `Trả lời chính xác giúp độ nhớ tăng +${currentRetention - prevRet}%, giãn chu kỳ ôn lên ${intervalDays} ngày.`
            : `Ghi nhớ tốt giúp tăng +${currentRetention - prevRet}% độ nhớ, tiến gần mốc thuộc vững (${reps}/3 lần đúng).`,
        prevRetention: prevRet,
        newRetention: currentRetention,
        deltaRetention: currentRetention - prevRet,
        prevIntervalDays: prevInterval,
        newIntervalDays: intervalDays,
        isPositive: true,
      });
    }
  }

  const allEvents = [...uniqueRecorded, ...syntheticEvents];
  return summarizeVariationEvents(allEvents);
}
