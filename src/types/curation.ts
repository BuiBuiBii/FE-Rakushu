export type TargetType =
  | "TranscriptSegment"
  | "LearningUnit"
  | "BankQuestion"
  | "ShadowingAttempt";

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
  startCharIndex?: number | null;
  endCharIndex?: number | null;
  selectedOovText?: string | null;
  videoSourceType?: string | null;
  targetHeadline?: string | null;
  targetSubline?: string | null;
  targetHighlightText?: string | null;
  isHeadlineJapanese?: boolean;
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
  mediaType?: string | null;
  mediaUrl?: string | null;
  mediaMetadata?: string | null;
  updatedAt?: string | null;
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
  startCharIndex?: number | null;
  endCharIndex?: number | null;
  selectedOovText?: string | null;
  videoSourceType?: string | null;
  shadowingSessionId?: string | null;
  shadowingSessionTitle?: string | null;
  shadowingMaterialName?: string | null;
  shadowingMaterialJapaneseName?: string | null;
  shadowingRoleName?: string | null;
  shadowingLearnerName?: string | null;
  shadowingOverallScore?: number | null;
  shadowingAccuracyScore?: number | null;
  shadowingPitchSimilarityScore?: number | null;
  shadowingOverallFeedback?: string | null;
  shadowingAssessedLineCount?: number | null;
  shadowingSkippedLineCount?: number | null;
  transcriptSpeakerId?: string | null;
  speakerId?: string | null;
  speakerLabel?: string | null;
  speakerName?: string | null;
  speakerJapaneseName?: string | null;
  speakerThemeColor?: string | null;
  mediaType?: string | null;
  mediaUrl?: string | null;
  mediaMetadata?: string | null;
  isActive?: boolean | null;
  isTargetRemoved?: boolean | null;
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
  videoSourceType?: string | null;
  transcriptSpeakerId?: string | null;
  speakerId?: string | null;
  speakerLabel?: string | null;
  speakerName?: string | null;
  speakerJapaneseName?: string | null;
  speakerThemeColor?: string | null;
  speakerAvatarUrl?: string | null;
}

export interface MeaningContextDto {
  knowledgeMeaningId: string;
  meaningId?: string;
  expression: string;
  reading: string | null;
  meaning: string;
}

export interface ShadowingAssessmentSummaryDto {
  assessmentId: string;
  type: "Automated" | "CuratorReevaluation" | string;
  overallScore: number | null;
  accuracyScore: number | null;
  pitchSimilarityScore: number | null;
  overallFeedback: string | null;
  createdAt: string;
}

export interface ShadowingAttemptContextDto {
  attemptId: string;
  sessionId: string;
  sessionTitle: string | null;
  materialName: string;
  materialJapaneseName: string | null;
  videoTitle: string | null;
  roleName: string | null;
  learnerName: string | null;
  attemptStatus: string;
  totalLinesCount: number;
  assessedLinesCount: number;
  skippedLinesCount: number;
  hasCuratorReevaluation: boolean;
  automatedAssessment: ShadowingAssessmentSummaryDto | null;
  curatorAssessment: ShadowingAssessmentSummaryDto | null;
  startedAt: string;
  completedAt: string | null;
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
    shadowingContext?: ShadowingAttemptContextDto | null;
  } | null;
  questionContext: BankQuestionContextDto | null;
  videoContext: VideoLearningUnitContextDto | null;
  meaningContext: MeaningContextDto | null;
  shadowingContext?: ShadowingAttemptContextDto | null;
  reportedSnapshot?: CurationTargetSnapshotDto | null;
  resolvedSnapshot?: CurationTargetSnapshotDto | null;
  startCharIndex?: number | null;
  endCharIndex?: number | null;
  selectedOovText?: string | null;
  videoSourceType?: string | null;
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
  startCharIndex?: number | null;
  endCharIndex?: number | null;
  selectedOovText?: string | null;
  videoSourceType?: string | null;
  shadowingSessionId?: string | null;
  shadowingAttemptId?: string | null;
  shadowingMaterialName?: string | null;
  shadowingRoleName?: string | null;
  shadowingOverallScore?: number | null;
  shadowingAccuracyScore?: number | null;
  shadowingPitchSimilarityScore?: number | null;
  shadowingOverallFeedback?: string | null;
  hasCuratorReevaluation?: boolean | null;
  shadowingContext?: ShadowingAttemptContextDto | null;
  transcriptSpeakerId?: string | null;
  speakerId?: string | null;
  speakerLabel?: string | null;
  speakerName?: string | null;
  speakerJapaneseName?: string | null;
  speakerThemeColor?: string | null;
  speakerAvatarUrl?: string | null;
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
  resolvedSnapshot?: CurationTargetSnapshotDto | null;
  startCharIndex?: number | null;
  endCharIndex?: number | null;
  selectedOovText?: string | null;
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
  startCharIndex?: number;
  endCharIndex?: number;
}

export interface SubmitIssueResponse {
  id: string;
}

export type CuratorOovStatStatus =
  | "Open"
  | "Collecting"
  | "Pending"
  | "InReview"
  | "Resolved"
  | "Dismissed"
  | "All";

export interface CuratorOovStatDto {
  videoId: string;
  videoTitle: string;
  segmentId: string;
  startTimeSeconds: number;
  timestampFormatted: string;
  sentenceJp: string;
  subtitleVn: string | null;
  startCharIndex: number;
  endCharIndex: number;
  oovText: string;
  reportCount: number;
  uniqueLearnerCount: number;
  activeReportId: string | null;
  reportStatus: "Collecting" | "Pending" | "InReview" | "Resolved" | "Dismissed" | string;
  firstReportedAt: string;
  lastReportedAt: string;
  sampleFeedbacks: string[];
}

export interface GetCuratorOovStatsParams {
  videoId?: string;
  status?: CuratorOovStatStatus;
  search?: string;
  page?: number;
  pageSize?: number;
}
