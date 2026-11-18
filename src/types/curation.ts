export type TargetType = "LearningUnit" | "KnowledgeMeaning" | "BankQuestion";

export type ReportStatus = "Pending" | "InReview" | "Resolved" | "Dismissed";

export interface PaginatedList<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageNumber?: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface CuratorReportSummaryDto {
  id: string;
  reportId?: string;
  targetType: TargetType;
  targetId: string;
  targetTitle: string | null;
  category: string;
  status: ReportStatus;
  reportCount: number;
  createdAt: string;
  resolvedAt: string | null;
}

export interface LearnerReportFeedbackDto {
  id?: string;
  userId: string;
  userName: string;
  learnerFeedback: string | null;
  createdAt: string;
}

export interface QuestionAnswerOption {
  id?: string;
  text?: string;
}

export interface BankQuestionContextDto {
  id: string;
  questionId?: string;
  question: string;
  questionTitle?: string;
  questionTypeCode: string;
  answers: Array<string | QuestionAnswerOption>;
  answersJson?: string;
  correctAnswer: string;
  explanation: string | null;
  expression: string | null;
  reading: string | null;
  meaning: string | null;
}

export interface VideoLearningUnitContextDto {
  learningUnitId: string;
  videoId: string;
  videoTitle: string;
  videoThumbnail?: string | null;
  videoDurationFormatted: string | null;
  videoTimestamp: number;
  videoTimestampFormatted: string;
  adjustedTimestamp?: number;
  adjustedTimestampFormatted?: string;
  originalSubtitleJp: string;
  originalSubtitleVn: string | null;
  targetToken: string | null;
  expression: string | null;
  meaning: string | null;
}

export interface MeaningContextDto {
  knowledgeMeaningId: string;
  meaningId?: string;
  expression: string;
  reading: string | null;
  meaning: string;
}

export interface CuratorReportDetailDto {
  id: string;
  reportId?: string;
  targetType: TargetType;
  targetId: string;
  category: string;
  status: ReportStatus;
  reportCount: number;
  curatorNotes: string | null;
  createdAt: string;
  resolvedAt: string | null;
  feedbacks: LearnerReportFeedbackDto[];
  context?: {
    questionContext: BankQuestionContextDto | null;
    videoContext: VideoLearningUnitContextDto | null;
    meaningContext: MeaningContextDto | null;
  } | null;
  questionContext: BankQuestionContextDto | null;
  videoContext: VideoLearningUnitContextDto | null;
  meaningContext: MeaningContextDto | null;
}

export interface LearnerIssueHistoryDto {
  id: string;
  targetType: TargetType;
  targetId: string;
  targetTitle?: string | null;
  category: string;
  learnerFeedback: string | null;
  createdAt: string;
  reportId?: string | null;
  status: "Pending" | "Investigating" | "Resolved" | "Dismissed";
  reportStatus?: string;
}

export interface SubmitIssuePayload {
  targetType: TargetType;
  targetId: string;
  category: string;
  learnerFeedback?: string;
}

export interface SubmitIssueResponse {
  id: string;
}
