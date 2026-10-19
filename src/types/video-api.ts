export interface VideoContentCategory {
  id: string;
  slug: string;
  code: string;
  name: string;
  japaneseName: string;
  description: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VideoSeries {
  id: string;
  userId: string;
  slug: string;
  name: string;
  japaneseName: string;
  thumbnailKey: string;
  description: string;
  displayOrder: number;
  sourceType: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VideoLearner {
  id: string;
  fullName: string;
  email: string;
}

export interface VideoMediaAsset {
  id: string;
  storageKey: string;
  contentType: string;
  mediaType: string;
}

export interface LearnerVideoItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  duration?: string;
  contentCategory?: VideoContentCategory | null;
  series?: VideoSeries | null;
  sortOrder?: number;
  sourceType: string;
  sourceUrl?: string;
  status: string; // "Draft" | "Pending" | "Approved" | "Rejected" | "Published" | "Processing"
  learner?: VideoLearner | null;
  mediaAssets?: VideoMediaAsset[];
  createdAt?: string;
  updatedAt?: string;
}

export interface GetLearnerVideosResponse {
  items: LearnerVideoItem[];
  pageNumber: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface GetLearnerVideosParams {
  pageNumber?: number;
  pageSize?: number;
  searchKey?: string;
  search?: string; // fallback alias
  contentCategoryId?: string;
  seriesId?: string;
  userId?: string;
  status?: string;
}

export type VideoSourceType =
  | "Curated"
  | "UploadedByLearner"
  | "ImportedFromExternal"
  | string;

export interface CreateVideoRequest {
  slug?: string;
  title: string;
  description?: string;
  duration?: string;
  contentCategoryId?: string;
  seriesId?: string;
  sortOrder?: number;
  sourceType?: VideoSourceType;
  sourceUrl?: string;
  storageKeyOfVideo?: string;
  storageKeyOfThumbnail?: string;
}

export interface UpdateVideoRequest {
  title: string;
  description?: string;
  contentCategoryId?: string;
  seriesId?: string;
  sortOrder?: number;
}

export type VideoStatusType =
  | "Draft"
  | "Pending"
  | "Approved"
  | "Rejected"
  | "Published"
  | "Processing"
  | string;

export interface UpdateVideoStatusRequest {
  newStatus: VideoStatusType;
}



