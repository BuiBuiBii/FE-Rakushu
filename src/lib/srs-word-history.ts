import { SavedSrsWord } from "@/types/srs";
import { formatVideoLessonTitle } from "@/services/video-thumbnail-service";

export type WordHistorySource = "quiz" | "flashcard" | "saved";

export interface SrsWordHistoryEvent {
  id: string;
  wordId: string;
  wordText?: string;
  source: WordHistorySource;
  timestamp: string; // ISO string or readable date
  actionLabel: string; // VD: "Làm đúng câu hỏi Quiz", "Đánh giá Quên trên Flashcard", "Lưu từ Video bài học"
  detailNote: string; // Giải thích cụ thể vì sao tăng/giảm, hoặc câu hỏi/video liên quan
  prevRetention: number;
  newRetention: number;
  deltaRetention: number; // +18, -20, 0
  prevIntervalDays: number;
  newIntervalDays: number;
  isPositive: boolean;
  sessionId?: string;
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
  const lessonInfo = formatVideoLessonTitle(word.videoTitle);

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
            ? `Trả lời chính xác giúp độ nhớ tăng +${ currentRetention - prevRet }%, giãn chu kỳ ôn lên ${intervalDays} ngày.`
            : `Ghi nhớ tốt giúp tăng +${ currentRetention - prevRet }% độ nhớ, tiến gần mốc thuộc vững (${reps}/3 lần đúng).`,
        prevRetention: prevRet,
        newRetention: currentRetention,
        deltaRetention: currentRetention - prevRet,
        prevIntervalDays: prevInterval,
        newIntervalDays: intervalDays,
        isPositive: true,
      });
    }
  }

  // Mốc gốc: Lưu từ vựng từ Video bài học
  const baseRetention = 20;
  const originEvent: SrsWordHistoryEvent = {
    id: `origin-${word.id}`,
    wordId: word.id,
    wordText: word.word,
    source: "saved",
    timestamp: word.savedDate || new Date().toISOString(),
    actionLabel: "Lưu vào sổ tay từ Video bài học",
    detailNote: `Trích xuất từ "${lessonInfo.displayTitle}" tại mốc ${word.timestamp || "00:00"} (Khởi tạo độ nhớ ban đầu ${baseRetention}%).`,
    prevRetention: 0,
    newRetention: baseRetention,
    deltaRetention: baseRetention,
    prevIntervalDays: 0,
    newIntervalDays: 1,
    isPositive: true,
  };

  const allEvents = [...uniqueRecorded, ...syntheticEvents, originEvent];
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
    latestSource: "saved",
    latestReasonShort: "Mới lưu",
  };
}
