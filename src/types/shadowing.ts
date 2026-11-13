import { SpeakerDto } from "./speaker";

export interface ShadowingRoleDto {
  id: string;
  shadowingMaterialId: string;
  speakerId: string;
  sortOrder: number;
  speaker?: SpeakerDto | null;
}


export interface ShadowingRoleLineDto {
  id: string;
  shadowingRoleId: string;
  sortOrder: number;
  text?: string | null;
  startTime: string; // date-span (e.g. "00:00:01.000")
  endTime: string;   // date-span
  audioKey?: string | null;
  audioUrl?: string | null;
}

export interface ShadowingRoleLineDtoPaginatedList {
  items?: ShadowingRoleLineDto[] | null;
  pageNumber: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface ShadowingMaterialDto {
  id: string;
  name?: string | null;
  startTranscriptSegmentId: string;
  endTranscriptSegmentId: string;
  status?: string | null;
  videoId: string;
  version: number;
  createdAt: string;
  roles?: ShadowingRoleDto[] | null;
  roleLines?: ShadowingRoleLineDtoPaginatedList;
}

export interface ShadowingMaterialDtoPaginatedList {
  items?: ShadowingMaterialDto[] | null;
  pageNumber: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface GetShadowingMaterialsParams {
  pageNumber?: number;
  pageSize?: number;
  status?: string;
  linePageNumber?: number;
  linePageSize?: number;
}

export interface GetShadowingMaterialByIdParams {
  linePageNumber?: number;
  linePageSize?: number;
}

export interface CreateShadowingMaterialRequestDto {
  name?: string | null;
  startTranscriptSegmentId: string;
  endTranscriptSegmentId: string;
  speakerIds?: string[] | null;
}

export interface UpdateShadowingMaterialRequestDto {
  name?: string | null;
  startTranscriptSegmentId: string;
  endTranscriptSegmentId: string;
  speakerIds?: string[] | null;
}


export interface GetShadowingRoleLinesParams {
  pageNumber?: number;
  pageSize?: number;
}




