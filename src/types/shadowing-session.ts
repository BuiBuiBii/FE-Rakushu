import type { ShadowingSessionInvitationDto } from "./shadowing-invitation";

export type ShadowingSessionVisibility = "Public" | "Private" | string;
export type ShadowingSessionStatus = "Scheduled" | "InProgress" | "Completed" | "Cancelled" | string;

export interface SessionUserDto {
  id: string;
  fullName?: string | null;
  email?: string | null;
}


export type ShadowingMaterialStatus = "Processing" | "Ready" | "Failed" | string;

export interface SessionVideoDto {
  id: string;
  title?: string | null;
  slug?: string | null;
  description?: string | null;
  duration: string;
}


export interface SessionMaterialDto {
  id: string;
  name?: string | null;
  status: ShadowingMaterialStatus;
  version: number;
  video?: SessionVideoDto | null;
}


export type SessionMemberJoinType = "Host" | "Invitation" | "PublicJoin" | string;

export interface SessionRoleDto {
  id: string;
  speakerId?: string | null;
  speakerName?: string | null;
  japaneseName?: string | null;
  avatarKey?: string | null;
  avatarUrl?: string | null;
  themeColor?: string | null;
}


export interface SessionMemberDto {
  id: string;
  user: SessionUserDto;
  joinType: SessionMemberJoinType;
  shadowingRoleId?: string | null;
  joinedAt: string;
  role?: SessionRoleDto | null;
}

export type ShadowingSessionMemberDto = SessionMemberDto;


export interface ShadowingSessionDto {
  id: string;
  title?: string | null;
  visibility: ShadowingSessionVisibility;
  status: ShadowingSessionStatus;
  scheduledStartAt: string;
  startedAt?: string | null;
  endedAt?: string | null;
  host: SessionUserDto;
  material: SessionMaterialDto;
  members?: SessionMemberDto[] | null;
  invitations?: ShadowingSessionInvitationDto[] | null;
  maxMemberNumbers: number;
  currentMemberNumbers: number;
}


export interface ShadowingSessionDtoPaginatedList {
  items?: ShadowingSessionDto[] | null;
  pageNumber: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface GetAllShadowingSessionsParams {
  status?: string;
  visibility?: string;
  hostId?: string;
  pageNumber?: number;
  pageSize?: number;
}

export type GetMyShadowingSessionsParams = GetAllShadowingSessionsParams;


export interface GetShadowingSessionMaterialParams {
  linePageNumber?: number;
  linePageSize?: number;
}

export type ShadowingAttemptStatus =
  | "InProgress"
  | "Completed"
  | "Assessed"
  | "Cancelled"
  | "Pending"
  | "Skipped"
  | "AttemptCancelled"
  | string;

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

export type ShadowingAttemptDetailDto = AttemptDetailDto;


export interface SessionProgressSummaryDto {
  totalLines: number;
  doneLines: number;
  progress: number;
}


export interface MaterialRoleSummaryDto {
  roleId: string;
  speakerId: string;
  sortOrder: number;
  totalLines: number;
}


export interface MaterialSummaryDto {
  materialId: string;
  roleCount: number;
  roles?: MaterialRoleSummaryDto[] | null;
}


export interface SessionOverviewDto {
  progress?: SessionProgressSummaryDto | null;
  material?: MaterialSummaryDto | null;
}

export type ShadowingSessionOverviewDto = SessionOverviewDto;


export interface SessionProgressLineDto {
  roleLineId: string;
  sortOrder: number;
  text?: string | null;
  startTime: string;
  endTime: string;
  roleId: string;
  memberId?: string | null;
  attemptId?: string | null;
  attemptStatus?: ShadowingAttemptStatus;
  state?: string | null;
  detail?: AttemptDetailDto | null;
}

export interface SessionProgressLineDtoPaginatedList {
  items?: SessionProgressLineDto[] | null;
  pageNumber: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface SessionProgressDto {
  overview?: SessionOverviewDto | null;
  lines?: SessionProgressLineDtoPaginatedList | null;
}

export interface GetShadowingSessionProgressParams {
  pageNumber?: number;
  pageSize?: number;
}

export interface CreateShadowingSessionRequestDto {
  materialId: string;
  title?: string | null;
  visibility?: ShadowingSessionVisibility | string | null;
  scheduledStartAt: string;
}

export interface ShadowingSessionRequestDto {
  title?: string | null;
  visibility?: ShadowingSessionVisibility | string | null;
  scheduledStartAt: string;
}


export type UpdateShadowingSessionRequestDto = ShadowingSessionRequestDto;



