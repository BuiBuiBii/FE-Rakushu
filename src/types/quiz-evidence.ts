/**
 * Module Phân tích 7 Dạng câu hỏi Quiz & Bảng từ vựng bằng chứng (Evidence-based UI)
 */

export interface QuestionTypeSummary {
  code: string;
  name: string;
  expectedDurationSeconds: number;
  totalAnswered: number;
  correctCount: number;
  accuracyRate: number; // 0 - 100%
  avgTimeSpentSeconds: number;
  isWeakest: boolean;
  performanceTier?: "EXCELLENT" | "GOOD" | "AVERAGE" | "WEAK" | string;
  isOverTime?: boolean;
}

export interface QuestionTypeWordEvidence {
  savedItemId: string; // ID dùng để điều hướng sang /srs/detail/[savedItemId]
  expression: string;  // Ví dụ: 週末
  reading?: string | null;     // Ví dụ: しゅうまつ
  meaning: string;     // Ví dụ: cuối tuần
  totalTimesTested: number;
  correctCount: number;
  wrongCount: number;
  avgTimeSeconds: number;
}

export interface QuestionTypeDetailResponse {
  typesOverview: QuestionTypeSummary[];
  wordsByType?: Record<string, QuestionTypeWordEvidence[]>;
  selectedTypeWords: QuestionTypeWordEvidence[];
  defaultSelectedWeakestTypeId?: string | null;
  periodDays?: number | null;
  timeZone?: string | null;
  windowStartUtc?: string | null;
  windowEndUtc?: string | null;
  topWrongWords?: QuestionTypeWordEvidence[] | null;
  topWrongWordsTotalCount?: number;
  topWrongWordsHasMore?: boolean;
  topWrongWordsLimit?: number;
}
