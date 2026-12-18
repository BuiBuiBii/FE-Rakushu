import { SessionOverviewDto, ShadowingAttemptStatus } from "./shadowing-session";

export interface AttemptDetailDto {
  id: string;
  attemptId: string;
  roleLineId: string;
  audioKey?: string | null;
  audioUrl?: string | null;
  durationMs?: number | null;
  isSkipped: boolean;
  submittedAt?: string | null;
}

export interface AttemptDetailDtoPaginatedList {
  items?: AttemptDetailDto[] | null;
  pageNumber: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface AttemptSummaryDto {
  id: string;
  sessionId: string;
  memberId: string;
  roleId?: string | null;
  status: ShadowingAttemptStatus;
  startedAt: string;
  completedAt?: string | null;
}

export interface AttemptListDto {
  overview?: SessionOverviewDto | null;
  attempts?: AttemptSummaryDto[] | null;
}

export interface MissingRoleLineDto {
  roleLineId: string;
  sortOrder: number;
  text?: string | null;
  startTime: string;
  endTime: string;
}


export interface AttemptViewDto {
  attempt: AttemptSummaryDto;
  details?: AttemptDetailDtoPaginatedList | null;
  missingLines?: MissingRoleLineDto[] | null;
}

export type ShadowingAssessmentType = "Automated" | "CuratorReevaluation" | string;

export interface AssessmentDetailDto {
  id: string;
  assessmentId: string;
  attemptDetailId: string;
  accuracyScore?: number | null;
  accuracyAssessmentResponse?: string | null;
  pitchSimilarityScore?: number | null;
  pitchSimilarityAssessmentResponse?: string | null;
  feedback?: string | null;
}

export interface AssessmentWithDetailsDto {
  id: string;
  attemptId: string;
  type: ShadowingAssessmentType;
  overallScore?: number | null;
  overallFeedback?: string | null;
  createdAt: string;
  details?: AssessmentDetailDto[] | null;
}

export interface AttemptWithAssessmentsDto {
  attempt: AttemptSummaryDto;
  details?: AttemptDetailDtoPaginatedList | null;
  missingLines?: MissingRoleLineDto[] | null;
  assessments?: AssessmentWithDetailsDto[] | null;
  hasActiveReevaluationReport?: boolean;
}

export interface GetShadowingAttemptParams {
  pageNumber?: number;
  pageSize?: number;
  isSkipped?: boolean;
}

export interface GetShadowingAttemptAssessmentsParams {
  pageNumber?: number;
  pageSize?: number;
  isSkipped?: boolean;
  memberId?: string;
}

export interface CreateAttemptDetailRequestDto {
  roleLineId: string;
  audioKey?: string | null;
  durationMs?: number | null;
  isSkipped?: boolean | null;
}

export interface ReevaluatedDetailInput {
  attemptDetailId: string;
  accuracyScore: number;
  accuracyAssessmentResponse?: string | null;
  pitchSimilarityScore?: number | null;
  pitchSimilarityAssessmentResponse?: string | null;
  feedback?: string | null;
}

export interface ReevaluateAssessmentRequestDto {
  overallFeedback?: string | null;
  details?: ReevaluatedDetailInput[] | null;
}

export interface ShadowingWordBreakdownDto {
  text: string;
  score: number;
  status: "good" | "warning" | "error" | string;
  errorType?: string | null;
  tag?: string | null;
}

export interface ShadowingAttemptLineAssessmentDto {
  attemptDetailId: string;
  roleLineId: string;
  sortOrder: number;
  lineText: string;
  vietnameseMeaning?: string | null;
  startTime: string;
  endTime: string;
  durationMs?: number | null;
  isSkipped: boolean;
  submittedAt?: string | null;
  userAudioUrl?: string | null;
  referenceAudioUrl?: string | null;
  accuracyScore?: number | null;
  pitchSimilarityScore?: number | null;
  feedback?: string | null;
  words: ShadowingWordBreakdownDto[];
}

export interface ShadowingAttemptAssessmentItemDto {
  assessmentId: string;
  assessmentType: ShadowingAssessmentType;
  overallScore?: number | null;
  averageAccuracyScore?: number | null;
  averagePitchSimilarityScore?: number | null;
  overallFeedback?: string | null;
  createdAt: string;
  lines: ShadowingAttemptLineAssessmentDto[];
}

export interface ShadowingAttemptAssessmentsResponseDto {
  attemptId: string;
  sessionId: string;
  materialName: string;
  materialJapaneseName?: string | null;
  videoTitle?: string | null;
  roleName: string;
  attemptStatus: string;
  startedAt: string;
  completedAt?: string | null;
  totalRecordedSeconds: number;
  completedLinesCount: number;
  skippedLinesCount: number;
  primaryAssessment?: ShadowingAttemptAssessmentItemDto | null;
  assessments: ShadowingAttemptAssessmentItemDto[];
  lines: ShadowingAttemptLineAssessmentDto[];
  reevaluationRequestStatus?:
    | "Pending"
    | "Investigating"
    | "Resolved"
    | "Dismissed"
    | null;
  reevaluationIssueId?: string | null;
  reevaluationReportId?: string | null;
}



