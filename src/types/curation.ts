export type TargetType = "TranscriptSegment" | "LearningUnit" | "BankQuestion";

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
  isActive?: boolean;
}

export interface CurationTargetSnapshotDto {
  targetType: TargetType | string;
  questionTitle?: string | null;
  questionTypeCode?: string | null;
  answers?: Array<string | QuestionAnswerOption>;
  answersJson?: string | null;
  correctAnswer?: string | null;
  explanation?: string | null;
  videoId?: string | null;
  videoTitle?: string | null;
  startTimeSeconds?: number | null;
  endTimeSeconds?: number | null;
  originalSentenceJp?: string | null;
  subtitleVn?: string | null;
  targetToken?: string | null;
  startTokenIndex?: number | null;
  endTokenIndex?: number | null;
  expression?: string | null;
  reading?: string | null;
  meaning?: string | null;
}

export interface VideoLearningUnitContextDto {
  learningUnitId: string;
  videoId: string;
  videoTitle: string;
  videoUrl?: string | null;
  videoThumbnail?: string | null;
  videoDurationSeconds?: number;
  videoDurationFormatted: string | null;
  videoTimestamp: number;
  videoTimestampFormatted: string;
  startTimeSeconds?: number;
  endTimeSeconds?: number;
  startTokenIndex?: number;
  endTokenIndex?: number;
  adjustedTimestamp?: number;
  adjustedTimestampFormatted?: string;
  originalSubtitleJp: string;
  originalSubtitleVn: string | null;
  targetToken: string | null;
  expression: string | null;
  reading?: string | null;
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
  reportedSnapshot?: CurationTargetSnapshotDto | null;
}

export interface LearnerTargetContextDto {
  questionTitle?: string | null;
  questionTypeCode?: string | null;
  answers?: Array<string | QuestionAnswerOption>;
  answersJson?: string | null;
  correctAnswer?: string | null;
  explanation?: string | null;
  videoId?: string | null;
  videoTitle?: string | null;
  videoUrl?: string | null;
  videoTimestampFormatted?: string | null;
  startTimeSeconds?: number | null;
  endTimeSeconds?: number | null;
  originalSentenceJp?: string | null;
  subtitleVn?: string | null;
  targetToken?: string | null;
  startTokenIndex?: number | null;
  endTokenIndex?: number | null;
  expression?: string | null;
  reading?: string | null;
  meaning?: string | null;
  isActive?: boolean | null;
}

export interface LearnerIssueHistoryDto {
  id: string;
  targetType: TargetType;
  targetId: string;
  targetTitle?: string | null;
  category: string;
  learnerFeedback: string | null;
  createdAt: string;
  resolvedAt?: string | null;
  curatorNotes?: string | null;
  reportId?: string | null;
  status: "Pending" | "Investigating" | "Resolved" | "Dismissed";
  reportStatus?: string;
  targetContext?: LearnerTargetContextDto | null;
  reportedSnapshot?: CurationTargetSnapshotDto | null;
}

export interface LearnerIssueSummaryDto {
  totalCount: number;
  pendingCount: number;
  investigatingCount: number;
  resolvedCount: number;
  dismissedCount: number;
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
