/**
 * Feature 4.1 — Learner Statistics Dashboard (Rakushu)
 * TypeScript interfaces grounded 1-to-1 on rakushu_db tables and Backend API contracts.
 */

export type AnalyticsPeriodDays = 7 | 30 | 90;

export type ProficiencyLevelCode = "N5" | "N4" | "N3" | "N2" | "N1";

export type KnowledgeUnitType =
  | "Word"
  | "Collocation"
  | "Grammar"
  | "Terminology"
  | "ProperNoun";

export type QuizAttemptMode = "SrsReview" | "PracticeAll";

export type PracticeSessionStatus =
  | "InProgress"
  | "Completed"
  | "Expired"
  | "Canceled";

export type QuizQuestionTypeCode =
  | "WORD_TO_MEANING"
  | "KANJI_TO_READING"
  | "READING_TO_KANJI"
  | "TYPE_READING"
  | "TEXT_CLOZE"
  | "VIDEO_CLOZE"
  | "AUDIO_DICTATION";

export type FlashcardRatingKey = "Forgot" | "Hard" | "Easy";

export type ShadowingAssessmentType = "Automated" | "CuratorReevaluation";

export type SubscriptionPlanCode = "HAJIME" | "MANABU" | "JOTATSU";

export type SubscriptionStatus = "Active" | "Canceled" | "Expired";

export type SubscriptionFeatureCode = "VIDEO" | "CHAT" | "QUIZ" | "CHARACTER";

// ============================================================================
// 1. LIVE API: GET /api/srs/schedules/metrics
// ============================================================================

export interface SrsMetricsDto {
  totalDueCount: number;
  dueTodayCount: number;
  overdueCount: number;
  totalActiveWords: number;
  trueRetentionRate: number;
  successfulReviewsLast30Days: number;
  totalReviewsLast30Days: number;
  leechCount: number;
  masteryRate: number;
  masteredWordsCount: number;
}

// ============================================================================
// 2. NEED API: GET /api/analytics/learner/dashboard
// ============================================================================

export interface SrsMaturityBreakdownDto {
  newCount: number;
  learningCount: number;
  youngCount: number;
  masteredCount: number;
  leechCount: number;
}

export interface DailyReviewHeatmapPointDto {
  /** ISO date YYYY-MM-DD */
  date: string;
  reviewCount: number;
  successCount: number;
}

export interface UpcomingDueForecastPointDto {
  /** ISO date YYYY-MM-DD */
  date: string;
  dueCount: number;
}

export interface LearnerSrsAnalyticsDto {
  currentStreakDays: number;
  longestStreakDays: number;
  maturityBreakdown: SrsMaturityBreakdownDto;
  dailyReviewHeatmap: DailyReviewHeatmapPointDto[];
  upcomingDueForecast: UpcomingDueForecastPointDto[];
}

export interface ProficiencyLevelCoverageDto {
  levelCode: ProficiencyLevelCode;
  levelName: string;
  savedCount: number;
  masteredCount: number;
  masteryRate: number;
}

export interface KnowledgeTypeCoverageDto {
  knowledgeType: KnowledgeUnitType;
  savedCount: number;
  masteredCount: number;
}

export interface KnowledgeMatrixCellDto {
  levelCode: ProficiencyLevelCode;
  knowledgeType: KnowledgeUnitType;
  savedCount: number;
  masteredCount: number;
}

export interface LearnerKnowledgeCoverageDto {
  byProficiencyLevel: ProficiencyLevelCoverageDto[];
  byKnowledgeType: KnowledgeTypeCoverageDto[];
  matrix?: KnowledgeMatrixCellDto[];
  unclassifiedSaved?: number;
  unclassifiedMastered?: number;
  scope?: string;
  totalSaved?: number;
  totalMastered?: number;
  overallMasteryRate?: number;
}

export interface QuizModeSummaryDto {
  mode: QuizAttemptMode;
  completedCount: number;
  averageScore: number;
}

export interface QuizSummaryDto {
  totalCompletedAttempts: number;
  averageScore: number;
  totalAnsweredQuestions?: number;
  byMode: QuizModeSummaryDto[];
}

export interface QuizScoreTrendPointDto {
  date: string;
  mode: QuizAttemptMode;
  attemptCount: number;
  averageScore: number;
}

export interface QuizWeakWordDto {
  savedItemId?: string | null;
  word?: string;
  expression?: string;
  reading?: string | null;
  meaning: string;
  wrongCount: number;
  totalTimesTested?: number;
  avgTimeSeconds: number;
  statsTag: string;
}

export interface QuestionTypeDiagnosticDto {
  questionTypeCode: QuizQuestionTypeCode | string;
  questionTypeName: string;
  answeredCount: number;
  correctCount?: number;
  accuracyRate: number;
  avgTimeSpentSeconds: number;
  expectedDurationSeconds: number;
  weakWords?: QuizWeakWordDto[];
  performanceTier?: "EXCELLENT" | "GOOD" | "AVERAGE" | "WEAK" | string;
  isOverTime?: boolean;
}

export interface FlashcardSummaryDto {
  completedSessions: number;
  totalReviewedCards: number;
  ratingDistribution: Record<FlashcardRatingKey, number>;
}

export interface LearnerPracticePerformanceDto {
  quizSummary: QuizSummaryDto;
  quizScoreTrend: QuizScoreTrendPointDto[];
  byQuestionType: QuestionTypeDiagnosticDto[];
  flashcardSummary: FlashcardSummaryDto;
}

export interface ShadowingWeakWordDto {
  word: string;
  reading?: string | null;
  meaning?: string | null;
  score?: number | null;
  issueType: string;
  statsTag: string;
}

export interface ShadowingScoreTrendPointDto {
  attemptId: string;
  sessionId?: string;
  completedAt: string;
  materialName: string;
  assessmentType: ShadowingAssessmentType;
  overallScore: number;
  accuracyScore: number;
  pitchSimilarityScore: number;
  weakWords?: ShadowingWeakWordDto[];
}

export interface LearnerShadowingProgressDto {
  totalAttempts: number;
  assessedAttempts: number;
  cancelledAttempts: number;
  totalRecordedSeconds: number;
  totalLinesSubmitted: number;
  skippedLinesCount: number;
  skipRate: number;
  averageOverallScore: number | null;
  averageAccuracyScore: number | null;
  averagePitchSimilarityScore: number | null;
  scoreTrend: ShadowingScoreTrendPointDto[];
}

// ============================================================================
// 1b. F1 VIDEO LEARNING & CONTEXT STATS (material.* & knowledge.*)
// ============================================================================

export type VideoProcessingStatus =
  | "Draft"
  | "Pending"
  | "Processing"
  | "Reviewing"
  | "Ready"
  | "Rejected"
  | "Archived";

export interface F1PersonalRecentVideoDto {
  id: string;
  title: string;
  duration: string; // e.g. "00:12:15"
  status: VideoProcessingStatus | string;
  categoryName: string;
  themeColor?: string;
  createdAt: string;
}

export interface F1PersonalVideosDto {
  totalUploaded: number;
  readyCount: number;
  processingCount: number;
  rejectedCount: number;
  totalDurationSeconds: number;
  recentVideos: F1PersonalRecentVideoDto[];
  customSeriesCount: number;
}

export interface F1CategoryVocabHarvestDto {
  categoryName: string;
  wordCount: number;
  themeColor?: string;
}

export interface F1VocabularyHarvestedDto {
  totalWordsFromVideo: number;
  percentageOfTotalSavedWords: number;
  byCategory: F1CategoryVocabHarvestDto[];
}

export interface F1ComprehensionReadinessDto {
  targetLevelCode: ProficiencyLevelCode | string;
  targetLevelName: string;
  knownWordsInLevel: number;
  totalWordsInReadyVideos: number;
  readinessPercentage: number;
}

export interface F1VideoLearningStatsDto {
  personalVideos: F1PersonalVideosDto;
  vocabularyHarvested: F1VocabularyHarvestedDto;
  comprehensionReadiness: F1ComprehensionReadinessDto;
}

export interface VideoLearningSampleWordDto {
  expression: string;
  reading?: string | null;
  meaning: string;
}

export interface HarvestedVideoSummaryDto {
  id: string;
  title: string;
  savedWordsCount: number;
  sampleWords: VideoLearningSampleWordDto[];
}

export interface VideoTopicDistributionItemDto {
  id: string;
  name: string;
  count: number;
  percentage: number;
  themeColor?: string | null;
  slug?: string | null;
}

export interface JlptDistributionItemDto {
  level: string;
  count: number;
  percentage: number;
}

export interface F1VideoLearningSummaryDto {
  exploredVideosCount: number;
  avgWordsPerVideo: number;
  weeklyHarvestCount: number;
  weeklyGrowthCount: number;
  weeklyGrowthPercentage?: number | null;
  lastStudiedAt?: string | null;
  uploadedVideosCount: number;
  uploadedTotalDurationSeconds: number;
  aiReadyCount: number;
  aiProcessingCount: number;
  rejectedCount?: number;
  totalSavedWords: number;
  totalTopicsCount: number;
  topCategoryName: string;
  topCategoryPercentage: number;
  topicDistribution: VideoTopicDistributionItemDto[];
  jlptDistribution: JlptDistributionItemDto[];
  topVideos: HarvestedVideoSummaryDto[];
}

export interface LearnerDashboardDto {
  periodDays: AnalyticsPeriodDays;
  generatedAt: string;
  timeZone?: string | null;
  windowStartUtc?: string | null;
  windowEndUtc?: string | null;
  videoLearningSummary?: F1VideoLearningSummaryDto;
  f1VideoStats?: F1VideoLearningStatsDto;
  srsAnalytics: LearnerSrsAnalyticsDto;
  knowledgeCoverage: LearnerKnowledgeCoverageDto;
  practicePerformance: LearnerPracticePerformanceDto;
  shadowingProgress: LearnerShadowingProgressDto;
  masteryRatePercent?: number;
  leechRatePercent?: number;
  assessmentCompletionRate?: number;
  bestPerformingSkill?: string;
  retentionStatusLabel?: string;
}

// ============================================================================
// 3. LIVE APIs: Profile, Subscription, Recent Quiz & Flashcard History
// ============================================================================

export interface LearnerProfileGoalDto {
  fullName: string;
  dailyLearningMinutes: number;
  sessionDurationMinutes: number;
  levelCode: ProficiencyLevelCode | string;
  levelName?: string;
}

export interface SubscriptionUsageQuotaDto {
  id: string;
  featureCode: SubscriptionFeatureCode | string;
  featureName: string;
  usedValue: number;
  maxValue: number;
  isOverLimit: boolean;
  periodStart: string;
  periodEnd: string;
}

export interface ActiveSubscriptionDto {
  id: string;
  status: SubscriptionStatus | string;
  startAt: string;
  endAt: string;
  plan: {
    code: SubscriptionPlanCode | string;
    name: string;
    japaneseName?: string;
    billingCycle: string;
  };
  usages: SubscriptionUsageQuotaDto[];
}

export interface RecentQuizAttemptDto {
  id: string;
  mode: QuizAttemptMode | string;
  status: PracticeSessionStatus | string;
  score: number | null;
  totalItems: number;
  answeredItems: number;
  correctItems: number | null;
  createdAt: string;
  completedAt: string | null;
}

export interface RecentFlashcardSessionDto {
  id: string;
  status: PracticeSessionStatus | string;
  totalItems: number;
  completedItems: number;
  createdAt: string;
  completedAt: string | null;
}

export interface SrsHeatmapResponseDto {
  year: number;
  dailyReviewHeatmap: DailyReviewHeatmapPointDto[];
}

export interface LearnerAnalyticsBundle {
  srsMetrics: SrsMetricsDto;
  dashboard: LearnerDashboardDto;
  profile: LearnerProfileGoalDto | null;
  activeSubscription?: ActiveSubscriptionDto | null;
  recentQuizAttempts?: RecentQuizAttemptDto[];
  recentFlashcardSessions?: RecentFlashcardSessionDto[];
}
