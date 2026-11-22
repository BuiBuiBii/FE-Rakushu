/**
 * TypeScript Interfaces for Category Videos Browser
 * Matches Backend C# DTO contracts from GET /api/content-categories and GET /api/videos/curated
 */

export interface ContentCategoryDto {
  id: string;
  name: string;
  japaneseName: string;
  description?: string;
  code: string;
  slug: string;
  themeColor?: string;
  badgeColor?: string;
  icon?: string;
  isMinor?: boolean;
}

export interface MediaAssetDto {
  id: string;
  storageKey: string;
  contentType: string;
  mediaType: string;
}

export interface SeriesDto {
  id: string;
  title: string;
  description?: string;
}

export interface VideoDetailDto {
  id: string;
  title: string;
  description?: string;
  duration: string; // e.g. "00:12:15"
  contentCategory: ContentCategoryDto;
  series?: SeriesDto;
  status: string;
  mediaAssets: MediaAssetDto[];
}

export interface PaginatedVideosResponse {
  items: VideoDetailDto[];
  pageNumber: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}
