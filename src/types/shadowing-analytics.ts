/**
 * Feature Shadowing Analytics — Detail Statistics & History Contract (Rakushu)
 * Grounded 1-to-1 on rakushu_db tables (shadowing_sessions, shadowing_attempts, shadowing_assessments)
 */

export interface ShadowingHistoryItem {
  attemptId: string;
  sessionId: string;
  materialName: string;
  materialJapaneseName?: string;
  roleName: string;
  completedAt: string;
  durationSeconds: number;
  accuracyScore: number;
  pitchScore: number;
  overallScore: number;
  assessmentType: "Automated" | "CuratorReevaluation";
}

export interface ShadowingScoreTrendPoint {
  date: string;
  overallScore: number;
  accuracyScore: number;
  pitchScore: number;
  materialName: string;
  materialJapaneseName?: string;
  attemptId?: string;
}

export interface ShadowingAnalyticsDetailResponse {
  totalAttempts: number;
  completedAttempts: number;
  totalRecordedSeconds: number;
  skipRatePercentage: number;
  averageOverallScore: number;
  scoreTrend: ShadowingScoreTrendPoint[];
  history: ShadowingHistoryItem[];
}

export type ShadowingAnalyticsPeriod = "7d" | "30d" | "all";

export interface ScoreGradeDistribution {
  pass: number;       // >= 80 (Đạt chuẩn / Good / Pass - Xanh lá)
  tier60To79: number; // 60 - 79 (Dưới 80 - Vàng)
  tier30To59: number; // 30 - 59 (Dưới 60 - Cam)
  under30: number;    // < 30 (Dưới 30 - Đỏ)
}
