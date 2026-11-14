export type SessionInvitationStatus =
  | "Pending"
  | "Accepted"
  | "Rejected"
  | "Expired"
  | "Revoked"
  | string;

export type ShadowingInvitationStatus = SessionInvitationStatus;

export interface ShadowingSessionInvitationDto {
  id: string;
  sessionId: string;
  sessionTitle?: string | null;
  sessionScheduledStartAt?: string | null;
  hostId: string;
  learnerId: string;
  status?: SessionInvitationStatus | null;
  sentAt: string;
  expiredAt: string;
  responsedAt?: string | null;
}


export interface ShadowingSessionInvitationDtoPaginatedList {
  items?: ShadowingSessionInvitationDto[] | null;
  pageNumber: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface GetMyShadowingSessionInvitationsParams {
  status?: string;
  pageNumber?: number;
  pageSize?: number;
}

export interface CreateInvitationsRequestDto {
  learnerIds?: string[] | null;
}

export interface UpdateInvitationRequestDto {
  learnerId: string;
}

export interface RespondInvitationRequestDto {
  status?: SessionInvitationStatus | string | null;
}





