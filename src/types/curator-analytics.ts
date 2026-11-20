/**
 * Feature Curator — Operational & Quality Dashboard (Rakushu)
 * TypeScript interfaces grounded in rakushu_db tables (content, srs, shadowing, knowledge)
 */

export type CuratorPeriodDays = 7 | 30 | 90;

// ============================================================================
// 1. Dải KPI Hàng đợi nóng (Actionable Workload)
// ============================================================================

export interface CuratorWorkloadBacklogDto {
  /** Video ASR/Whisper xong đang chờ kiểm định phụ đề (status = Pending) */
  pendingVideosCount: number;
  totalVideosUnderReview: number;
  /** Từ mới & tiếng lóng phát hiện chờ thẩm định (status = pending) */
  pendingOovCount: number;
  highConfidenceOovCount: number;
  /** Báo cáo phụ đề học viên gửi chờ xử lý (status = pending) */
  pendingReportsCount: number;
  urgentReportsCount: number;
  /** Phiên/bài Shadowing chờ Curator tái thẩm định */
  pendingShadowingReevalCount: number;
  /** Câu hỏi ngân hàng đề SRS còn dạng nháp (status = Draft) */
  draftQuestionsCount: number;
}

// ============================================================================
// 2. Thống kê Thích ứng Từ mới OOV (Flow 4 OOV Metrics)
// ============================================================================

export interface OovTrendPointDto {
  date: string; // YYYY-MM-DD
  detectedCount: number;
  approvedCount: number;
  asrArtifactsFiltered: number; // Lỗi nghe nhầm / hallucination của ASR lọc bỏ
}

export interface OovCategoryDistributionDto {
  categoryCode: string;
  categoryName: string;
  count: number;
  percentage: number;
  color: string;
}

export interface CuratorOovAnalyticsDto {
  totalDetected: number;
  approvedCount: number;
  rejectedCount: number;
  inReviewCount: number;
  aiPrecisionRate: number; // % (VD: 91.5%)
  trend: OovTrendPointDto[];
  byCategory: OovCategoryDistributionDto[];
}

// ============================================================================
// 3. Phân tích Báo cáo Phụ đề từ Học viên (Learner Reports)
// ============================================================================

export type ReportErrorCategoryCode =
  | "WrongKanji"
  | "Mistranslation"
  | "TimestampDesync"
  | "WrongAnswerKey"
  | "Other";

export interface ReportCategoryBreakdownDto {
  code: ReportErrorCategoryCode | string;
  label: string;
  count: number;
  percentage: number;
  color: string;
}

export interface ReportTrendPointDto {
  periodLabel: string; // Tuần 1, Tuần 2...
  newReportsCount: number;
  resolvedReportsCount: number;
}

export interface CuratorReportsAnalyticsDto {
  totalReports: number;
  pendingReports: number;
  resolvedReports: number;
  resolutionRate: number; // % (VD: 86.4%)
  avgResolutionHours: number; // Giờ xử lý trung bình (VD: 4.5h)
  byCategory: ReportCategoryBreakdownDto[];
  trend: ReportTrendPointDto[];
}

// ============================================================================
// 4. Độ phủ Ngân hàng Câu hỏi SRS (Question Bank Quality)
// ============================================================================

export interface QuestionTypeCoverageDto {
  typeCode: string;
  typeName: string;
  questionCount: number;
  mediaEnrichedCount: number; // Số câu có kèm video clip hoặc audio
  shareRate: number; // %
}

export interface CuratorQuestionBankAnalyticsDto {
  totalActiveMeanings: number; // Tổng từ vựng học viên đang học trong hệ thống
  meaningsWithQuestions: number; // Số từ đã có ít nhất 1 câu hỏi
  coverageRate: number; // % độ phủ đề thi
  totalQuestions: number;
  publishedQuestions: number;
  draftQuestions: number;
  byQuestionType: QuestionTypeCoverageDto[];
}

// ============================================================================
// 5. Cân chỉnh Đánh giá Phát âm Shadowing (Shadowing Calibration)
// ============================================================================

export interface ShadowingScoreComparisonDto {
  metricKey: "overall" | "accuracy" | "pitch";
  metricLabel: string;
  automatedAvg: number; // Điểm trung bình do AI chấm tự động
  curatorAvg: number; // Điểm trung bình do Curator chấm lại
  gap: number; // automatedAvg - curatorAvg (+ là AI chấm lỏng hơn, - là AI chấm gắt hơn)
}

export interface CuratorShadowingAnalyticsDto {
  totalAssessedAttempts: number;
  curatorReevaluatedCount: number;
  automatedOnlyCount: number;
  scoreComparison: ShadowingScoreComparisonDto[];
  recommendationNote: string;
}

// ============================================================================
// 6. Hàng đợi tác nghiệp khẩn cấp cần giải quyết ngay (Action Items)
// ============================================================================

export interface UrgentTaskItemDto {
  id: string;
  type: "video" | "oov" | "report" | "shadowing";
  typeLabel: string;
  title: string;
  subtitle: string;
  priority: "high" | "medium" | "low";
  createdAt: string;
  targetHref: string;
}

// ============================================================================
// 7. Bundle tổng hợp trả về cho Dashboard
// ============================================================================

export interface CuratorDashboardBundleDto {
  periodDays: CuratorPeriodDays;
  generatedAt: string;
  workload: CuratorWorkloadBacklogDto;
  oovAnalytics: CuratorOovAnalyticsDto;
  reportsAnalytics: CuratorReportsAnalyticsDto;
  questionBankAnalytics: CuratorQuestionBankAnalyticsDto;
  shadowingAnalytics: CuratorShadowingAnalyticsDto;
  urgentTasks: UrgentTaskItemDto[];
}
