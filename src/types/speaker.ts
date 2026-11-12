/**
 * Types & Schema for Speaker / Character
 * OpenAPI Endpoints: /api/speakers & /api/videos/{videoId}/speakers
 */

export interface SpeakerDto {
  id: string; // uuid
  code?: string | null;
  name?: string | null;
  japaneseName?: string | null;
  avatarKey?: string | null;
  avatarUrl?: string | null; // Presigned read URL
  description?: string | null;
  themeColor?: string | null;
  createdAt?: string; // date-time
  updatedAt?: string; // date-time
}

export interface SpeakerDtoPaginatedList {
  items: SpeakerDto[] | null;
  pageNumber: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface GetSpeakersQuery {
  pageNumber?: number;
  pageSize?: number;
  searchTerm?: string;
}

export interface CreateSpeakerRequestDto {
  code?: string | null;
  name?: string | null;
  japaneseName?: string | null;
  avatarKey?: string | null;
  description?: string | null;
  themeColor?: string | null;
  videoId?: string | null;
}

export interface UpdateSpeakerRequestDto {
  code?: string | null;
  name?: string | null;
  japaneseName?: string | null;
  avatarKey?: string | null;
  description?: string | null;
  themeColor?: string | null;
}

export type { TranscriptSpeakerDto } from "./transcript-speaker";
