export interface VideoContentCategory {
  id: string;
  slug: string;
  code: string;
  name: string;
  japaneseName: string;
  description: string;
  themeColor?: string;
  badgeColor?: string;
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
  level?: string | { id?: string; code?: string; name?: string };
  proficiency?: string;
  currentLevel?: string;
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
  thumbnail?: string;
  contentCategory?: VideoContentCategory | null;
  series?: VideoSeries | null;
  sortOrder?: number;
  sourceType: string;
  sourceUrl?: string;
  status: string; // "Draft" | "Importing" | "Moderating" | "Pending" | "Approved" | "Rejected" | "Published" | "Processing"
  rejectReason?: string | null;
  rejectionReason?: string;
  moderationReason?: string;
  failureReason?: string;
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
  sourceType?: string;
  sortAscending?: boolean;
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

export enum VideoStatus {
  Draft = 1,
  Pending = 2,
  Rejected = 3,
  Processing = 4,
  Reviewing = 5,
  Ready = 6,
  Archived = 7,
}

export type VideoStatusName =
  | "Draft"
  | "Pending"
  | "Rejected"
  | "Processing"
  | "Reviewing"
  | "Ready"
  | "Archived";

export type LearnerVideoStatusName =
  | VideoStatusName
  | "Importing"
  | "Moderating";

export const DEFAULT_VIDEO_REJECTION_REASON =
  "Video đã bị từ chối do vi phạm nội dung, ngôn ngữ không phù hợp hoặc chứa hình ảnh cấm không cho phép.";

export function resolveVideoRejectionReason(item: unknown): string {
  const rec = item as Record<string, unknown> | null | undefined;
  const raw =
    (typeof rec?.rejectReason === "string" && rec.rejectReason) ||
    (typeof rec?.rejectionReason === "string" && rec.rejectionReason) ||
    (typeof rec?.moderationReason === "string" && rec.moderationReason) ||
    (typeof rec?.failureReason === "string" && rec.failureReason) ||
    (typeof rec?.reason === "string" && rec.reason) ||
    "";
  return raw.trim() || DEFAULT_VIDEO_REJECTION_REASON;
}

export type VideoStatusType =
  | VideoStatusName
  | VideoStatus
  | number
  | string;

export interface UpdateVideoStatusRequest {
  newStatus: VideoStatusType;
  rejectionReason?: string;
}
export interface VideoFormErrors {
  title?: string;
  slug?: string;
  contentCategoryId?: string;
  seriesId?: string;
  sortOrder?: string;
  duration?: string;
  videoSource?: string;
  thumbnail?: string;
  description?: string;
  sourceUrl?: string;
}

export { toVideoSlug } from "@/lib/slug";


/**
 * Validate dữ liệu đầu vào cho yêu cầu POST /api/videos
 */
export function validateCreateVideo(data: Partial<CreateVideoRequest>): {
  isValid: boolean;
  errors: VideoFormErrors;
} {
  const errors: VideoFormErrors = {};

  // 1. Validate title (Bắt buộc)
  if (!data.title || !data.title.trim()) {
    errors.title = "Tiêu đề video không được để trống.";
  } else if (data.title.trim().length < 2) {
    errors.title = "Tiêu đề video phải có ít nhất 2 ký tự.";
  } else if (data.title.trim().length > 250) {
    errors.title = "Tiêu đề video không được vượt quá 250 ký tự.";
  }

  // 2. Validate slug (Bắt buộc)
  const effectiveSlug = (data.slug || "").trim();
  if (!effectiveSlug) {
    errors.slug = "Đường dẫn định danh (Slug) không được để trống.";
  } else if (
    !/^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/.test(effectiveSlug)
  ) {
    errors.slug =
      "Slug chỉ được chứa chữ thường không dấu (a-z), chữ số (0-9) và dấu gạch nối (-).";
  } else if (effectiveSlug.length > 250) {
    errors.slug = "Slug không được vượt quá 250 ký tự.";
  }

  // 3. Nguồn video: Phải có storageKeyOfVideo (nếu tải lên tệp) hoặc sourceUrl (nếu dùng link)
  if (!data.storageKeyOfVideo?.trim() && !data.sourceUrl?.trim()) {
    errors.videoSource =
      "Vui lòng tải lên tệp video hoặc cung cấp liên kết video nguồn.";
  }

  // 4. Validate sourceUrl nếu có nhập
  if (data.sourceUrl && data.sourceUrl.trim()) {
    try {
      new URL(data.sourceUrl.trim());
    } catch {
      errors.sourceUrl = "Đường dẫn liên kết nguồn không đúng định dạng URL.";
    }
  }

  // 5. Validate sortOrder (Tùy chọn, mặc định 0)
  if (data.sortOrder !== undefined && data.sortOrder !== null) {
    const num = Number(data.sortOrder);
    if (isNaN(num) || num < 0 || !Number.isInteger(num)) {
      errors.sortOrder = "Thứ tự sắp xếp phải là số nguyên không âm (≥ 0).";
    }
  }

  // 6. Validate description (Tùy chọn)
  if (data.description && data.description.trim().length > 4000) {
    errors.description = "Mô tả video không được vượt quá 4000 ký tự.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

