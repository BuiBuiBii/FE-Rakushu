"use client";

export interface PendingQuizLaunch {
  itemIds: string[];
  dueWordIds?: string[];
  mode?: "exam" | "practice";
  discardActive?: boolean;
  createdAt: number;
}

export interface PendingFlashcardLaunch {
  itemIds: string[];
  dueWordIds?: string[];
  discardActive?: boolean;
  createdAt: number;
}

const PENDING_QUIZ_LAUNCH_KEY = "srs_pending_quiz_launch";
const PENDING_QUIZ_RESUME_KEY = "srs_pending_quiz_resume_id";
const LAST_COMPLETED_QUIZ_ATTEMPT_KEY = "srs_last_completed_quiz_attempt_id";
const PENDING_FLASHCARD_LAUNCH_KEY = "srs_pending_flashcard_launch";
const LAUNCH_TTL_MS = 30 * 60 * 1000;

/**
 * Lưu cấu hình khởi tạo bài Quiz vào sessionStorage để tránh đưa danh sách UUID (?words=...) lên URL.
 */
export function savePendingQuizLaunch(config: {
  itemIds: string[];
  dueWordIds?: string[];
  mode?: "exam" | "practice";
  discardActive?: boolean;
}): void {
  if (typeof window === "undefined") return;
  const payload: PendingQuizLaunch = {
    itemIds: config.itemIds,
    dueWordIds: config.dueWordIds ?? [],
    mode: config.mode ?? "exam",
    ...(typeof config.discardActive === "boolean"
      ? { discardActive: config.discardActive }
      : {}),
    createdAt: Date.now(),
  };
  try {
    sessionStorage.setItem(PENDING_QUIZ_LAUNCH_KEY, JSON.stringify(payload));
    sessionStorage.setItem(
      "srs_current_quiz_due_ids",
      JSON.stringify(payload.dueWordIds)
    );
    sessionStorage.setItem("srs_quiz_session_started", String(Date.now()));
    sessionStorage.removeItem("srs_quiz_cancelled_at");
    sessionStorage.removeItem("srs_quiz_cancelled_words");
    sessionStorage.removeItem(PENDING_QUIZ_RESUME_KEY);
    sessionStorage.removeItem(LAST_COMPLETED_QUIZ_ATTEMPT_KEY);
  } catch {}
}

/**
 * Lưu attemptId cần tiếp tục làm bài vào sessionStorage để giữ URL /srs/quiz sạch (không lộ ?attemptId=...).
 */
export function savePendingQuizResume(attemptId: string): void {
  if (typeof window === "undefined" || !attemptId) return;
  try {
    sessionStorage.setItem(PENDING_QUIZ_RESUME_KEY, attemptId);
    sessionStorage.removeItem(LAST_COMPLETED_QUIZ_ATTEMPT_KEY);
  } catch {}
}

/**
 * Đọc và xóa attemptId chờ khôi phục từ sessionStorage.
 */
export function consumePendingQuizResume(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const id = sessionStorage.getItem(PENDING_QUIZ_RESUME_KEY);
    if (id) {
      sessionStorage.removeItem(PENDING_QUIZ_RESUME_KEY);
      return id;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Lưu attemptId của bài Quiz vừa hoàn tất trong phiên tab hiện tại để F5 ngay trên màn Quiz Result
 * vẫn khôi phục đúng kết quả mà không cần đưa ?attemptId=...&completed=true lên thanh địa chỉ.
 */
export function saveLastCompletedQuizAttemptId(attemptId: string): void {
  if (typeof window === "undefined" || !attemptId) return;
  try {
    sessionStorage.setItem(LAST_COMPLETED_QUIZ_ATTEMPT_KEY, attemptId);
  } catch {}
}

export function readLastCompletedQuizAttemptId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return sessionStorage.getItem(LAST_COMPLETED_QUIZ_ATTEMPT_KEY);
  } catch {
    return null;
  }
}

export function clearLastCompletedQuizAttemptId(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(LAST_COMPLETED_QUIZ_ATTEMPT_KEY);
  } catch {}
}

/**
 * Đọc cấu hình Quiz chờ khởi tạo từ sessionStorage.
 */
export function readPendingQuizLaunch(): PendingQuizLaunch | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(PENDING_QUIZ_LAUNCH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingQuizLaunch;
    if (
      !parsed ||
      !Array.isArray(parsed.itemIds) ||
      (parsed.createdAt && Date.now() - parsed.createdAt > LAUNCH_TTL_MS)
    ) {
      sessionStorage.removeItem(PENDING_QUIZ_LAUNCH_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearPendingQuizLaunch(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(PENDING_QUIZ_LAUNCH_KEY);
  } catch {}
}

/**
 * Lưu cấu hình khởi tạo phiên Flashcard vào sessionStorage để giữ URL sạch sẽ.
 */
export function savePendingFlashcardLaunch(config: {
  itemIds: string[];
  dueWordIds?: string[];
  discardActive?: boolean;
}): void {
  if (typeof window === "undefined") return;
  const payload: PendingFlashcardLaunch = {
    itemIds: config.itemIds,
    dueWordIds: config.dueWordIds ?? [],
    discardActive: Boolean(config.discardActive),
    createdAt: Date.now(),
  };
  try {
    sessionStorage.setItem(
      PENDING_FLASHCARD_LAUNCH_KEY,
      JSON.stringify(payload)
    );
    sessionStorage.setItem(
      "srs_current_quiz_due_ids",
      JSON.stringify(payload.dueWordIds)
    );
  } catch {}
}

/**
 * Đọc cấu hình Flashcard chờ khởi tạo từ sessionStorage.
 */
export function readPendingFlashcardLaunch(): PendingFlashcardLaunch | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(PENDING_FLASHCARD_LAUNCH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingFlashcardLaunch;
    if (
      !parsed ||
      !Array.isArray(parsed.itemIds) ||
      (parsed.createdAt && Date.now() - parsed.createdAt > LAUNCH_TTL_MS)
    ) {
      sessionStorage.removeItem(PENDING_FLASHCARD_LAUNCH_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearPendingFlashcardLaunch(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(PENDING_FLASHCARD_LAUNCH_KEY);
  } catch {}
}

/**
 * Dọn sạch thanh địa chỉ Quiz về /srs/quiz (không lộ ?attemptId=..., ?words=..., ?completed=true),
 * đồng bộ với /srs/flashcards.
 */
export function sanitizeSrsQuizUrl(_attemptId?: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (window.location.search) {
      window.history.replaceState(window.history.state, "", "/srs/quiz");
    }
  } catch {}
}

/**
 * Dọn thanh địa chỉ Flashcard về /srs/flashcards sạch sẽ.
 */
export function sanitizeSrsFlashcardsUrl(): void {
  if (typeof window === "undefined") return;
  try {
    if (window.location.search) {
      window.history.replaceState(window.history.state, "", "/srs/flashcards");
    }
  } catch {}
}
