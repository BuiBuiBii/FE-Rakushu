import { CuratorReportSummaryDto, TargetType, ReportStatus } from "@/types/curation";
import { LearnerVideoItem } from "@/types/video-api";
import { BankQuestionDto } from "@/types/srs-api";
import { KnowledgeUnitDto } from "@/types/knowledge-unit";
import { KnowledgeCollectionDto } from "@/types/knowledge-collection";

/**
 * Types & Schema cho Màn hình Thống kê Kiểm định Ngôn ngữ (Curator Dashboard)
 * 100% Zero-Hallucination Policy: Ánh xạ 1:1 từ PostgreSQL rakushu_db
 * - curation.reports: Báo cáo khiếu nại (Pending, InReview, Resolved, Dismissed)
 * - material.videos: Kho video bài học (Ready, Reviewing, Pending, Draft)
 * - srs.questions: Ngân hàng câu hỏi trắc nghiệm (1 = Draft, 2 = Published)
 * - knowledge.knowledge_collections: Bộ sưu tập tri thức Master (Domain, General, Mixed, Word...)
 * - knowledge.knowledge_units: Kho từ vựng & đơn vị tri thức trong từ điển
 */

export interface CuratorWorkQueueKpis {
  pendingReportsCount: number;      // curation.reports (Pending + InReview)
  reportsPendingCount: number;      // curation.reports (Pending)
  reportsInReviewCount: number;     // curation.reports (InReview)
  pendingVideosCount: number;       // material.videos (Pending + Reviewing)
  videosPendingCount: number;       // material.videos (Pending)
  videosReviewingCount: number;     // material.videos (Reviewing)
  draftQuestionsCount: number;      // srs.questions (status = 1)
  pendingOovWordsCount: number;     // knowledge.knowledge_units (is_active = false)
}

// Alias for backward compatibility
export type CuratorActionQueueKpis = CuratorWorkQueueKpis & {
  inactiveOovCount: number;
  breakdown: {
    reportsPending: number;
    reportsInReview: number;
    videosPending: number;
    videosReviewing: number;
  };
};

export interface IssueCategoryBreakdown {
  category: string;
  categoryLabel: string;
  count: number;
  percent: number;
}

// Backward compatibility for ReportCategorySummary
export interface ReportCategorySummary {
  category: string;
  categoryLabel: string;
  targetType: TargetType | "KnowledgeMeaning";
  currentCount: number;
  threshold: number;
  isOverThreshold: boolean;
}

export interface ReportQueueItem {
  id: string;
  category: string;
  categoryLabel?: string;
  targetType: TargetType | "KnowledgeMeaning";
  targetTitle?: string | null;
  status: ReportStatus;
  createdAt: string;
}

export interface ContentHealthMetrics {
  totalReadyVideos: number;
  totalReviewingVideos: number;
  totalDraftVideos: number;
  totalVideos: number;
  readyPercentage: number;
  publishedQuestionsCount: number;
  draftQuestionsCount: number;
  totalQuestionsCount: number;
  publishedPercentage: number;
  lowConfidenceUnitsCount: number;
}

export interface CuratorReportsAnalytics {
  totalReports: number;
  resolvedCount: number;
  inReviewCount: number;
  pendingCount: number;
  dismissedCount: number;
  resolutionRatePercent: number;
  avgResolutionHours: number | null; // AVG(resolved_at - created_at) tính bằng giờ
  targetTypeDistribution: {
    learningUnitCount: number;
    learningUnitPercent: number;
    bankQuestionCount: number;
    bankQuestionPercent: number;
    knowledgeMeaningCount: number;
    knowledgeMeaningPercent: number;
  };
  categoriesBreakdown: IssueCategoryBreakdown[];
  isMockData?: boolean;
}

export interface CuratorVideosAnalytics {
  totalVideos: number;
  readyCount: number;
  reviewingCount: number;
  pendingCount: number;
  draftCount: number;
  readyPercentage: number;
  isMockData?: boolean;
}

export interface CuratorQuestionsQualityAnalytics {
  totalQuestions: number;
  publishedCount: number; // status = 2
  draftCount: number;     // status = 1
  publishedPercentage: number;
  activeKnowledgeUnitsCount: number;
  pendingKnowledgeUnitsCount: number;
  lowConfidenceUnitsCount: number;
  isMockData?: boolean;
}

/**
 * Thống kê Trung tâm Tri thức & Kho từ điển (Khớp 1:1 với /curator/knowledge?tab=dictionary)
 */
export interface CuratorKnowledgeAnalytics {
  totalCollections: number;
  activeCollectionsCount: number;
  inactiveCollectionsCount: number;
  activePercentage: number;
  totalKnowledgeUnits: number;
  scopeDistribution: {
    domainCount: number;
    generalCount: number;
    customCount: number;
    franchiseCount: number;
  };
  typeDistribution: {
    mixedCount: number;
    wordCount: number;
    terminologyCount: number;
    collocationCount: number;
    grammarCount: number;
  };
  isMockData?: boolean;
}

export interface CuratorEvidenceData {
  reports: CuratorReportSummaryDto[];
  videos: LearnerVideoItem[];
  draftQuestions: BankQuestionDto[];
  knowledgeCollections: KnowledgeCollectionDto[];
  pendingKnowledgeUnits: KnowledgeUnitDto[];
}

export interface CuratorDashboardData {
  kpis: CuratorWorkQueueKpis;
  reportsAnalytics: CuratorReportsAnalytics;
  videosAnalytics: CuratorVideosAnalytics;
  questionsQualityAnalytics: CuratorQuestionsQualityAnalytics;
  knowledgeAnalytics: CuratorKnowledgeAnalytics;
  evidence: CuratorEvidenceData;
}

// Backward compatibility alias
export interface CuratorDashboardResponse {
  kpis: CuratorActionQueueKpis;
  reportResolutionRate: number;
  avgResolutionHours: number;
  reportFunnel: {
    resolvedCount: number;
    resolvedPercent: number;
    inReviewCount: number;
    inReviewPercent: number;
    pendingCount: number;
    pendingPercent: number;
    total: number;
  };
  targetTypeDistribution: {
    learningUnitPercent: number;
    bankQuestionPercent: number;
    knowledgeMeaningPercent: number;
  };
  issueCategories: ReportCategorySummary[];
  contentHealth: ContentHealthMetrics;
  recentPendingReports: ReportQueueItem[];
}
