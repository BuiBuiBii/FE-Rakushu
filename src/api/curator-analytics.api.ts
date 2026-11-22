import { axiosClient } from "./axios-client";

export interface CuratorReportsSummaryCountsDto {
  totalReports: number;
  pendingCount: number;
  inReviewCount: number;
  resolvedCount: number;
  dismissedCount: number;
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
}

export interface CuratorQuestionBankSummaryCountsDto {
  totalQuestions: number;
  publishedCount: number;
  draftCount: number;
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
}

export interface CuratorStatusBreakdownDto {
  status: string;
  count: number;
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
}

export interface CuratorQuestionTypeBreakdownDto {
  questionTypeId: string;
  code: string;
  name: string;
  totalCount: number;
  publishedCount: number;
  draftCount: number;
}

export interface CuratorDraftQuestionItemDto {
  id: string;
  questionTypeCode: string;
  questionTypeName: string;
  promptText: string;
  knowledgeUnitExpression: string | null;
  mediaType: string;
  createdAt: string;
}

export interface CuratorQuestionBankAnalyticsDto {
  totalQuestions: number;
  publishedCount: number;
  draftCount: number;
  inactiveCount: number;
  mediaCount: number;
  withAudioCount: number;
  withVideoCount: number;
  withImageCount: number;
  textOnlyCount: number;
  periodCreatedCount: number;
  periodReviewedCount: number;
  typeDistribution: CuratorQuestionTypeBreakdownDto[];
  recentDraftQuestions: CuratorDraftQuestionItemDto[];
}

export interface CuratorCollectionTypeBreakdownDto {
  collectionType: string;
  totalCount: number;
  activeCount: number;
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

export interface CuratorDashboardApiResponse {
  periodDays: number;
  timeZone: string;
  generatedAt: string;
  reports: CuratorReportsAnalyticsDto;
  videos: CuratorVideosAnalyticsDto;
  questionBank: CuratorQuestionBankAnalyticsDto;
  knowledge: CuratorKnowledgeAnalyticsDto;
}

export interface GetCuratorDashboardParams {
  days?: number;
  timeZone?: string;
}

export const curatorAnalyticsApi = {
  /**
   * GET /api/analytics/curator/dashboard
   * Real-time aggregated analytics across Reports, Videos, Question Bank, and Knowledge
   */
  getDashboard: async (
    params: GetCuratorDashboardParams = {}
  ): Promise<CuratorDashboardApiResponse> => {
    const response = await axiosClient.get<CuratorDashboardApiResponse>(
      "/api/analytics/curator/dashboard",
      { params }
    );
    return response.data;
  },

  /**
   * GET /api/analytics/curator/summary
   * Lightweight database-wide KPI counts for Curator subpages & sidebar badges
   */
  getSummary: async (): Promise<CuratorSummaryResponse> => {
    const response = await axiosClient.get<CuratorSummaryResponse>(
      "/api/analytics/curator/summary"
    );
    return response.data;
  },
};
