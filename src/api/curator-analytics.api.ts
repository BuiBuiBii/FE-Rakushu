import { axiosClient } from "./axios-client";

export interface CuratorReportsSummaryCountsDto {
  totalReports: number;
  pendingCount: number;
  inReviewCount: number;
  resolvedCount: number;
  dismissedCount: number;
  unresolvedReportsCount?: number;
}

export interface CuratorVideosSummaryCountsDto {
  totalVideos: number;
  readyCount: number;
  reviewingCount: number;
  pendingCount: number;
  processingCount: number;
  draftCount: number;
  rejectedCount: number;
  archivedCount: number;
  pendingReviewTotal?: number;
  otherStatusCount?: number;
  readyRatePercent?: number;
}

export interface CuratorQuestionBankSummaryCountsDto {
  totalQuestions: number;
  publishedCount: number;
  draftCount: number;
  publishedRatePercent: number;
  draftRatePercent: number;
  inactiveCount: number;
  mediaCount: number;
  withAudioCount: number;
  withVideoCount: number;
  withImageCount: number;
  textOnlyCount: number;
}

export interface CuratorKnowledgeSummaryCountsDto {
  totalCollections: number;
  activeCollectionsCount: number;
  inactiveCollectionsCount: number;
  totalKnowledgeUnits: number;
  activeUnitsCount: number;
  pendingUnitsCount: number;
  oovDetectedUnitsCount: number;
  pendingOovUnitsCount: number;
  unresolvedReportsCount?: number;
}

export interface CuratorSummaryResponse {
  generatedAt: string;
  reports: CuratorReportsSummaryCountsDto;
  videos: CuratorVideosSummaryCountsDto;
  questionBank: CuratorQuestionBankSummaryCountsDto;
  knowledge: CuratorKnowledgeSummaryCountsDto;
}

export interface CuratorReportDailyTrendPointDto {
  date: string;
  label: string;
  createdCount: number;
  resolvedCount: number;
  dismissedCount?: number;
  closedCount?: number;
}

export interface CuratorReportCategoryBreakdownDto {
  category: string;
  count: number;
}

export interface CuratorReportTargetTypeBreakdownDto {
  targetType: string;
  count: number;
}

export interface CuratorPriorityReportItemDto {
  id: string;
  targetType: string;
  targetId: string;
  category: string;
  status: string;
  reportCount: number;
  targetPreview: string | null;
  latestFeedback: string | null;
  createdAt: string;
  updatedAt: string;
  ageHours: number;
}

export interface CuratorReportsAnalyticsDto {
  totalReports: number;
  pendingCount: number;
  inReviewCount: number;
  resolvedCount: number;
  dismissedCount: number;
  periodNewCount: number;
  periodResolvedCount: number;
  avgResolutionHours: number | null;
  dailyTrend: CuratorReportDailyTrendPointDto[];
  categoryBreakdown: CuratorReportCategoryBreakdownDto[];
  targetTypeBreakdown: CuratorReportTargetTypeBreakdownDto[];
  priorityReports: CuratorPriorityReportItemDto[];
  unresolvedReportsCount?: number;
  periodDismissedCount?: number;
  periodClosedCount?: number;
}

export interface CuratorStatusBreakdownDto {
  status: string;
  count: number;
  percentage?: number;
}

export interface CuratorVideoQueueItemDto {
  id: string;
  title: string;
  status: string;
  sourceType: string;
  contentCategoryName: string | null;
  durationSeconds: number;
  unreviewedUnitsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CuratorVideosAnalyticsDto {
  totalVideos: number;
  readyCount: number;
  reviewingCount: number;
  pendingCount: number;
  processingCount: number;
  draftCount: number;
  rejectedCount: number;
  archivedCount: number;
  curatedCount: number;
  learnerUploadedCount: number;
  externalImportedCount: number;
  periodAddedCount: number;
  periodReadyCount: number;
  unreviewedTranscriptsCount: number;
  unreviewedLearningUnitsCount: number;
  lowConfidenceLearningUnitsCount: number;
  statusBreakdown: CuratorStatusBreakdownDto[];
  needsAttentionVideos: CuratorVideoQueueItemDto[];
  pendingReviewTotal?: number;
  otherStatusCount?: number;
  readyRatePercent?: number;
}

export interface CuratorQuestionTypeBreakdownDto {
  questionTypeId: string;
  code: string;
  name: string;
  totalCount: number;
  publishedCount: number;
  draftCount: number;
  draftPercent: number;
}

export interface CuratorDraftQuestionItemDto {
  id: string;
  questionTypeCode: string;
  questionTypeName: string;
  promptText: string;
  knowledgeUnitExpression: string | null;
  mediaType: string;
  createdAt: string;
  jlptLevel?: string | null;
}

export interface CuratorQuestionBankAnalyticsDto extends CuratorQuestionBankSummaryCountsDto {
  periodCreatedCount: number;
  periodReviewedCount: number;
  typeDistribution: CuratorQuestionTypeBreakdownDto[];
  recentDraftQuestions: CuratorDraftQuestionItemDto[];
}

export interface CuratorCollectionTypeBreakdownDto {
  collectionType: string;
  totalCount: number;
  activeCount: number;
  percentage?: number;
}

export interface CuratorCollectionSummaryItemDto {
  id: string;
  code: string;
  name: string;
  collectionType: string;
  scope: string;
  isActive: boolean;
  itemsCount: number;
  updatedAt: string;
}

export interface CuratorKnowledgeAnalyticsDto {
  totalCollections: number;
  activeCollectionsCount: number;
  inactiveCollectionsCount: number;
  totalKnowledgeUnits: number;
  activeUnitsCount: number;
  pendingUnitsCount: number;
  oovDetectedUnitsCount: number;
  pendingOovUnitsCount: number;
  lowConfidenceLearningUnitsCount: number;
  periodNewUnitsCount: number;
  collectionTypeDistribution: CuratorCollectionTypeBreakdownDto[];
  featuredCollections: CuratorCollectionSummaryItemDto[];
}

export interface CuratorLevelPerformanceDto {
  levelCode: string;
  answeredCount: number;
  correctCount: number;
  accuracyPercent: number;
  learnersCount: number;
}

export interface CuratorHighErrorQuestionItemDto {
  bankQuestionId: string;
  questionTypeCode: string;
  questionTypeName: string;
  promptText: string;
  knowledgeUnitExpression: string | null;
  knowledgeUnitReading: string | null;
  jlptLevel: string | null;
  totalAnswers: number;
  wrongAnswers: number;
  errorRatePercent: number;
  distinctLearnersWrong: number;
}

export interface CuratorLevelErrorCountDto {
  levelCode: string;
  questionCount: number;
}

export interface CuratorLearnerActivityAnalyticsDto {
  completedQuizAttempts: number;
  totalAnsweredItems: number;
  totalWrongItems: number;
  avgQuizAccuracyPercent: number;
  activeQuizLearnersCount: number;
  totalHighErrorQuestionsCount: number;
  levelBreakdown: CuratorLevelPerformanceDto[];
  levelErrorCounts: CuratorLevelErrorCountDto[];
  highErrorQuestions: CuratorHighErrorQuestionItemDto[];
}

export interface CuratorHighErrorQuestionsResponseDto {
  periodDays: number;
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  levelCounts: CuratorLevelErrorCountDto[];
  items: CuratorHighErrorQuestionItemDto[];
  timeZone?: string | null;
  windowStartUtc?: string | null;
  windowEndUtc?: string | null;
}

export interface CuratorDashboardApiResponse {
  periodDays: number;
  timeZone: string;
  generatedAt: string;
  windowStartUtc?: string | null;
  windowEndUtc?: string | null;
  reports: CuratorReportsAnalyticsDto;
  videos: CuratorVideosAnalyticsDto;
  questionBank: CuratorQuestionBankAnalyticsDto;
  knowledge: CuratorKnowledgeAnalyticsDto;
  learnerActivity?: (CuratorLearnerActivityAnalyticsDto & { totalCorrectItems?: number }) | null;
}

export interface GetCuratorDashboardParams {
  days?: number;
  timeZone?: string;
}

export type CuratorHighErrorSortBy = "errorRate" | "wrongAnswers" | "totalAnswers";

export interface GetCuratorHighErrorQuestionsParams {
  days?: number;
  timeZone?: string;
  level?: string;
  questionTypeCode?: string;
  search?: string;
  minAnswers?: number;
  sortBy?: CuratorHighErrorSortBy;
  page?: number;
  pageSize?: number;
}

export const curatorAnalyticsApi = {
  /**
   * GET /api/analytics/curator/dashboard
   * Real-time aggregated analytics across Reports, Videos, Question Bank, and Knowledge
   */
  getDashboard: async (
    params: GetCuratorDashboardParams = {},
    signal?: AbortSignal
  ): Promise<CuratorDashboardApiResponse> => {
    const response = await axiosClient.get<CuratorDashboardApiResponse>(
      "/api/analytics/curator/dashboard",
      { params, signal }
    );
    return response.data;
  },

  /**
   * GET /api/analytics/curator/summary
   * Lightweight database-wide KPI counts for Curator subpages & sidebar badges
   */
  getSummary: async (signal?: AbortSignal): Promise<CuratorSummaryResponse> => {
    const response = await axiosClient.get<CuratorSummaryResponse>(
      "/api/analytics/curator/summary",
      { signal }
    );
    return response.data;
  },

  /**
   * GET /api/analytics/curator/high-error-questions
   * Paginated drill-down list of high-error bank questions with JLPT level, question type, min-attempts, and search filters
   */
  getHighErrorQuestions: async (
    params: GetCuratorHighErrorQuestionsParams = {},
    signal?: AbortSignal
  ): Promise<CuratorHighErrorQuestionsResponseDto> => {
    const response = await axiosClient.get<CuratorHighErrorQuestionsResponseDto>(
      "/api/analytics/curator/high-error-questions",
      { params, signal }
    );
    return response.data;
  },
};
