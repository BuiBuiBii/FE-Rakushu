import { FlashcardRatingType } from "@/types/srs-api";

/**
 * Module cốt lõi SuperMemo-2 (SM-2 Spaced Repetition Engine) cho ứng dụng Rakushu
 * Thực thi thuần khiết (Pure Function) 100% theo đặc tả toán học Backend.
 */

export const SM2_DEFAULT_EF = 2.5;
export const SM2_MIN_EF = 1.3;

export interface Sm2Input {
  /** Số lần nhớ liên tiếp trước đó (int >= 0) */
  lastRepetitions: number;
  /** Khoảng cách ngày ôn tập trước đó (int >= 0) */
  lastInterval: number;
  /** Hệ số dễ nhớ Easiness Factor trước đó (double, mặc định 2.5) */
  lastFactor: number;
  /** Số lần quên từ trước đó (int >= 0) */
  lastLapses: number;
  /** Điểm chất lượng ghi nhớ (int: 1 - 5) */
  quality: number;
  /** Thời điểm tính toán hiện tại (mặc định UTC Now) */
  now?: Date | string | number;
}

export interface Sm2Output {
  // Trường PascalCase theo chuẩn đầu ra đặc tả Backend (.NET Record)
  Repetitions: number;
  Lapses: number;
  IntervalDays: number;
  EasinessFactor: number;
  NewStatus: "Learning" | "Review";
  DueAt: string;

  // Trường camelCase đồng bộ cho Frontend TypeScript
  repetitions: number;
  lapses: number;
  intervalDays: number;
  easinessFactor: number;
  newStatus: "Learning" | "Review";
  dueAt: string;
  /** Chỉ số ước lượng phần trăm độ nhớ (0 - 100%) phục vụ thẻ Độ nhớ trung bình */
  retentionScore: number;
}

/**
 * 1.1 Quy đổi đánh giá tự chọn trên Flashcard sang điểm Quality (1 - 5)
 * - "Forgot" (hoặc "again") -> quality = 1 (Quên hoàn toàn từ vựng)
 * - "Hard"   (hoặc "good")  -> quality = 3 (Nhớ khó khăn, vắt óc suy nghĩ)
 * - "Easy"   (hoặc "easy")  -> quality = 5 (Nhớ trôi chảy, phản xạ tự nhiên)
 */
export function mapFlashcardRatingToQuality(
  rating: FlashcardRatingType | "again" | "good" | "easy" | string
): 1 | 3 | 5 {
  const normalized = String(rating).trim().toLowerCase();
  if (normalized === "forgot" || normalized === "again" || normalized === "1") {
    return 1;
  }
  if (normalized === "hard" || normalized === "good" || normalized === "2" || normalized === "3") {
    return 3;
  }
  return 5;
}

/**
 * 1.2 Quy đổi kết quả trả lời câu hỏi Quiz và độ trễ phản xạ (elapsedMs) sang điểm Quality (1 - 5)
 * Theo quy chuẩn thuật toán SM-2 cập nhật:
 * - Bỏ trống / Trả lời sai -> quality = 1
 * - Đúng nhưng chậm (> 10s, tức elapsedMs > 10_000 ms) -> quality = 3
 * - Đúng vừa (5s - 10s, tức 5_000 <= elapsedMs <= 10_000 ms) -> quality = 4
 * - Đúng cực nhanh (< 5s, tức elapsedMs < 5_000 ms) -> quality = 5
 */
export function mapQuizAnswerToQuality(params: {
  isCorrect: boolean;
  isBlankOrUnsubmitted?: boolean;
  elapsedMs?: number | null;
}): 1 | 3 | 4 | 5 {
  if (params.isBlankOrUnsubmitted || !params.isCorrect) {
    return 1;
  }
  const elapsed =
    typeof params.elapsedMs === "number" && !Number.isNaN(params.elapsedMs) && params.elapsedMs >= 0
      ? params.elapsedMs
      : 8000;

  if (elapsed > 10000) {
    return 3;
  }
  if (elapsed >= 5000) {
    return 4;
  }
  return 5;
}

/**
 * 2. Hàm tính Hệ số Dễ nhớ mới (Easiness Factor - EF')
 * - Khởi tạo: EF_init = 2.5, giới hạn sàn: EF >= 1.3
 * - Khi quality >= 3: EF' = max(1.3, EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)))
 * - Khi quality < 3 : EF' = max(1.3, EF - 0.2)
 */
export function calculateNextEasinessFactor(lastFactor: number, quality: number): number {
  const baseEf =
    typeof lastFactor === "number" && !Number.isNaN(lastFactor) && lastFactor > 0
      ? lastFactor
      : SM2_DEFAULT_EF;
  const q = Math.min(5, Math.max(1, Math.round(quality)));

  let nextEf: number;
  if (q >= 3) {
    const diff = 5 - q;
    const delta = 0.1 - diff * (0.08 + diff * 0.02);
    nextEf = baseEf + delta;
  } else {
    nextEf = baseEf - 0.2;
  }

  // Làm tròn 4 chữ số thập phân để tránh sai số dấu phẩy động IEEE 754 (ví dụ 2.5 - 0.14 = 2.36)
  const rounded = Math.round(nextEf * 10000) / 10000;
  return Math.max(SM2_MIN_EF, rounded);
}

/**
 * Ước lượng chỉ số độ nhớ (Retention Score: 25% -> 100%) dựa trên trạng thái SM-2
 * Phục vụ hiển thị trực quan trên thẻ "Độ nhớ trung bình" tại trang /srs
 */
export function estimateRetentionScore(params: {
  repetitions: number;
  easinessFactor?: number;
  lapses?: number;
}): number {
  const reps = Math.max(0, params.repetitions || 0);
  const ef = params.easinessFactor && params.easinessFactor >= SM2_MIN_EF ? params.easinessFactor : SM2_DEFAULT_EF;
  const lapses = Math.max(0, params.lapses || 0);

  if (reps === 0) {
    // Nếu vừa bị quên (lapses > 0), điểm độ nhớ thấp hơn từ mới tinh
    return lapses > 0 ? Math.max(25, 35 - Math.min(10, lapses * 3)) : 40;
  }

  // Mỗi lần nhớ liên tiếp cộng 15%, cộng thưởng nhẹ theo hệ số EF so với mốc 2.5
  const efBonus = Math.round((ef - SM2_DEFAULT_EF) * 12);
  const rawScore = 45 + reps * 15 + efBonus;
  return Math.min(100, Math.max(30, rawScore));
}

/**
 * 3. Hàm thuần khiết (Pure Function) tính toán toàn bộ trạng thái SM-2 tiếp theo
 */
export function calculateSm2(input: Sm2Input): Sm2Output {
  const lastReps = Math.max(0, Math.floor(input.lastRepetitions || 0));
  const lastInterval = Math.max(0, Math.floor(input.lastInterval || 0));
  const lastLapses = Math.max(0, Math.floor(input.lastLapses || 0));
  const quality = Math.min(5, Math.max(1, Math.round(input.quality)));

  const nowDate =
    input.now instanceof Date
      ? new Date(input.now.getTime())
      : input.now !== undefined
      ? new Date(input.now)
      : new Date();

  const nextEf = calculateNextEasinessFactor(input.lastFactor, quality);

  let nextReps: number;
  let nextLapses: number;
  let nextInterval: number;
  let newStatus: "Learning" | "Review";

  if (quality < 3) {
    // Trường hợp 1: Học viên quên từ (quality < 3 - Fail)
    nextReps = 0;
    nextLapses = lastLapses + 1;
    nextInterval = 1;
    newStatus = "Learning";
  } else {
    // Trường hợp 2: Học viên nhớ từ (quality >= 3 - Pass)
    nextReps = lastReps + 1;
    nextLapses = lastLapses;

    if (nextReps === 1) {
      nextInterval = 1;
    } else if (nextReps === 2) {
      nextInterval = 6;
    } else {
      const baseInterval = lastInterval > 0 ? lastInterval : 6;
      nextInterval = Math.max(1, Math.round(baseInterval * nextEf));
    }

    newStatus = nextReps < 3 ? "Learning" : "Review";
  }

  const dueAtMs = nowDate.getTime() + nextInterval * 24 * 60 * 60 * 1000;
  const dueAtIso = new Date(dueAtMs).toISOString();
  const retentionScore = estimateRetentionScore({
    repetitions: nextReps,
    easinessFactor: nextEf,
    lapses: nextLapses,
  });

  return {
    Repetitions: nextReps,
    Lapses: nextLapses,
    IntervalDays: nextInterval,
    EasinessFactor: nextEf,
    NewStatus: newStatus,
    DueAt: dueAtIso,
    repetitions: nextReps,
    lapses: nextLapses,
    intervalDays: nextInterval,
    easinessFactor: nextEf,
    newStatus,
    dueAt: dueAtIso,
    retentionScore,
  };
}

/**
 * 4. Hàm tính SM-2 có khóa bảo vệ chống cộng dồn ngày 2 lần trong cùng 1 ngày
 * - Nếu từ vựng ĐÃ được nâng bậc SM-2 trong ngày hôm nay (alreadyAdvancedToday = true)
 *   và người học tiếp tục ôn nháp Flashcard hoặc làm lại Quiz (quality >= 3),
 *   hệ thống giữ nguyên Repetitions & IntervalDays của ngày hôm đó để không bị dồn ngày vọt lên 1 tháng.
 * - Ngược lại, nếu học viên làm sai / quên (quality < 3), vẫn cho phép hạ về Learning (1 ngày) để nhắc ôn.
 */
export function calculateSm2WithDailyGuard(
  input: Sm2Input & { alreadyAdvancedToday?: boolean }
): Sm2Output {
  if (input.alreadyAdvancedToday && input.quality >= 3) {
    const safeReps = Math.max(1, Math.floor(input.lastRepetitions || 1));
    const safeInterval = Math.max(1, Math.floor(input.lastInterval || 1));
    const safeEf =
      typeof input.lastFactor === "number" && input.lastFactor >= SM2_MIN_EF
        ? input.lastFactor
        : SM2_DEFAULT_EF;
    const safeLapses = Math.max(0, Math.floor(input.lastLapses || 0));
    const status: "Learning" | "Review" = safeReps < 3 ? "Learning" : "Review";
    const nowDate =
      input.now instanceof Date
        ? new Date(input.now.getTime())
        : input.now !== undefined
        ? new Date(input.now)
        : new Date();
    const dueAtIso = new Date(
      nowDate.getTime() + safeInterval * 24 * 60 * 60 * 1000
    ).toISOString();

    return {
      Repetitions: safeReps,
      Lapses: safeLapses,
      IntervalDays: safeInterval,
      EasinessFactor: safeEf,
      NewStatus: status,
      DueAt: dueAtIso,
      repetitions: safeReps,
      lapses: safeLapses,
      intervalDays: safeInterval,
      easinessFactor: safeEf,
      newStatus: status,
      dueAt: dueAtIso,
      retentionScore: estimateRetentionScore({
        repetitions: safeReps,
        easinessFactor: safeEf,
        lapses: safeLapses,
      }),
    };
  }

  return calculateSm2(input);
}

/**
 * 5. Bộ Unit Test tự động kiểm chứng 5 điều kiện biên bắt buộc của thuật toán SM-2
 * Có thể gọi trực tiếp trên trang /srs/demo hoặc trong quá trình kiểm thử.
 */
export interface Sm2TestCaseResult {
  id: number;
  name: string;
  passed: boolean;
  details: string;
}

export function runSm2UnitTests(): { allPassed: boolean; results: Sm2TestCaseResult[] } {
  const fixedNow = "2026-11-01T00:00:00.000Z";
  const results: Sm2TestCaseResult[] = [];

  // Test 1: Khởi tạo lần đầu (Repetitions = 0 -> 1, Interval = 1, Status = Learning)
  const t1 = calculateSm2({
    lastRepetitions: 0,
    lastInterval: 0,
    lastFactor: 2.5,
    lastLapses: 0,
    quality: 4,
    now: fixedNow,
  });
  results.push({
    id: 1,
    name: "Test 1: Khởi tạo lần đầu (Repetitions: 0 -> 1, Interval = 1 ngày)",
    passed:
      t1.Repetitions === 1 &&
      t1.IntervalDays === 1 &&
      t1.EasinessFactor === 2.5 &&
      t1.NewStatus === "Learning",
    details: `Rep=${t1.Repetitions}, Interval=${t1.IntervalDays}d, EF=${t1.EasinessFactor}, Status=${t1.NewStatus}`,
  });

  // Test 2: Bước nhảy lần 2 (Repetitions = 1 -> 2, Interval = 6 ngày, Status = Learning)
  const t2 = calculateSm2({
    lastRepetitions: 1,
    lastInterval: 1,
    lastFactor: 2.5,
    lastLapses: 0,
    quality: 5,
    now: fixedNow,
  });
  results.push({
    id: 2,
    name: "Test 2: Bước nhảy lần 2 (Repetitions: 1 -> 2, Interval = 6 ngày, EF = 2.6)",
    passed:
      t2.Repetitions === 2 &&
      t2.IntervalDays === 6 &&
      t2.EasinessFactor === 2.6 &&
      t2.NewStatus === "Learning",
    details: `Rep=${t2.Repetitions}, Interval=${t2.IntervalDays}d, EF=${t2.EasinessFactor}, Status=${t2.NewStatus}`,
  });

  // Test 3: Dãn cách lũy tiến lần 3 trở đi kèm làm tròn round(Interval * EF') & lên Review
  const t3 = calculateSm2({
    lastRepetitions: 2,
    lastInterval: 6,
    lastFactor: 2.6,
    lastLapses: 0,
    quality: 5,
    now: fixedNow,
  });
  // EF' = 2.6 + 0.1 = 2.7 -> Interval = round(6 * 2.7) = round(16.2) = 16
  results.push({
    id: 3,
    name: "Test 3: Lần 3 trở đi (Repetitions: 2 -> 3, Interval = round(6 * 2.7) = 16 ngày, Status = Review)",
    passed:
      t3.Repetitions === 3 &&
      t3.IntervalDays === 16 &&
      t3.EasinessFactor === 2.7 &&
      t3.NewStatus === "Review",
    details: `Rep=${t3.Repetitions}, Interval=${t3.IntervalDays}d, EF=${t3.EasinessFactor}, Status=${t3.NewStatus}`,
  });

  // Test 4: Rơi về sàn EF = 1.3 khi liên tục đánh giá thấp
  let efCursor = 1.5;
  for (let i = 0; i < 5; i++) {
    efCursor = calculateNextEasinessFactor(efCursor, 1);
  }
  results.push({
    id: 4,
    name: "Test 4: Giới hạn sàn EF >= 1.3 khi liên tục quên từ",
    passed: efCursor === 1.3,
    details: `EF sau 5 lần quên liên tiếp = ${efCursor} (Sàn = 1.3)`,
  });

  // Test 5: Cơ chế reset chuỗi khi Bỏ trống/Sai (quality = 1) & ngưỡng phản xạ Quiz (1, 3, 4, 5)
  const qWrong = mapQuizAnswerToQuality({ isCorrect: false, elapsedMs: 3000 });
  const qSlow = mapQuizAnswerToQuality({ isCorrect: true, elapsedMs: 12000 }); // > 10s -> 3
  const qMed = mapQuizAnswerToQuality({ isCorrect: true, elapsedMs: 8000 });   // 5s-10s -> 4
  const qFast = mapQuizAnswerToQuality({ isCorrect: true, elapsedMs: 3500 });  // < 5s -> 5
  const t5 = calculateSm2({
    lastRepetitions: 4,
    lastInterval: 25,
    lastFactor: 2.5,
    lastLapses: 1,
    quality: qWrong,
    now: fixedNow,
  });
  results.push({
    id: 5,
    name: "Test 5: Reset chuỗi khi trả lời sai (quality = 1 -> Rep = 0, Interval = 1d, Status = Learning) & Ngưỡng Quiz (1/3/4/5)",
    passed:
      qWrong === 1 &&
      qSlow === 3 &&
      qMed === 4 &&
      qFast === 5 &&
      t5.Repetitions === 0 &&
      t5.IntervalDays === 1 &&
      t5.Lapses === 2 &&
      t5.EasinessFactor === 2.3 &&
      t5.NewStatus === "Learning",
    details: `QuizQuality=[Sai:${qWrong}, >10s:${qSlow}, 5-10s:${qMed}, <5s:${qFast}] | Rep=${t5.Repetitions}, Interval=${t5.IntervalDays}d, Lapses=${t5.Lapses}, EF=${t5.EasinessFactor}, Status=${t5.NewStatus}`,
  });

  return {
    allPassed: results.every((r) => r.passed),
    results,
  };
}
