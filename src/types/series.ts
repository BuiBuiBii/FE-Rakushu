export interface SeriesResponse {
  id: string;
  userId?: string;
  slug: string;
  name: string;
  japaneseName?: string;
  thumbnailKey?: string;
  description?: string;
  displayOrder?: number;
  sourceType?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Request body cho endpoint POST /api/series
 * Áp dụng cho cả Learner (Learner-sourced) & Curator (Curated series)
 */
export interface CreateSeriesRequest {
  slug: string;
  name: string;
  japaneseName?: string;
  thumbnailKey?: string;
  description?: string;
  displayOrder?: number;
  isActive?: boolean;
}

/**
 * Request body cho PUT /api/series/{id} (Learner & Curator)
 * Theo Swagger: slug và sourceType không thể thay đổi và không có trong request body.
 */
export interface UpdateSeriesRequest {
  name: string;
  japaneseName?: string;
  thumbnailKey?: string;
  description?: string;
  displayOrder?: number;
  isActive?: boolean;
}

export interface SeriesFormErrors {
  name?: string;
  slug?: string;
  japaneseName?: string;
  thumbnailKey?: string;
  displayOrder?: string;
  description?: string;
}

/**
 * Regex kiểm tra chỉ chứa ký tự tiếng Nhật (Hiragana, Katakana, Kanji, ký tự kéo dài ー, dấu phân cách ・, 、 và khoảng trắng)
 */
export const JAPANESE_CHARACTERS_REGEX = /^[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF\u3400-\u4DBF\u3000-\u303F\u30FC\s]+$/;

/**
 * Chuyển đổi tên tiêu đề chuỗi bài sang slug chuẩn URL không dấu
 */
export function toSeriesSlug(str: string): string {
  if (!str) return "";
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

/**
 * Validate dữ liệu đầu vào cho yêu cầu POST /api/series
 */
export function validateCreateSeries(data: Partial<CreateSeriesRequest>): {
  isValid: boolean;
  errors: SeriesFormErrors;
} {
  const errors: SeriesFormErrors = {};

  // 1. Validate name (Bắt buộc)
  if (!data.name || !data.name.trim()) {
    errors.name = "Không thể thiếu tên chuỗi bài học.";
  } else if (data.name.trim().length < 2) {
    errors.name = "Tên chuỗi bài học phải có ít nhất 2 ký tự.";
  } else if (data.name.trim().length > 150) {
    errors.name = "Tên chuỗi bài học không được vượt quá 150 ký tự.";
  }

  // 2. Validate slug (Bắt buộc hoặc tự sinh từ name)
  const effectiveSlug = (data.slug || "").trim();
  if (!effectiveSlug) {
    errors.slug = "Không thể thiếu đường dẫn định danh.";
  } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(effectiveSlug)) {
    errors.slug = "Đường dẫn định danh chỉ được chứa chữ thường không dấu (a-z), chữ số (0-9) và dấu gạch nối (-).";
  } else if (effectiveSlug.length > 150) {
    errors.slug = "Đường dẫn định danh không được vượt quá 150 ký tự.";
  }

  // 3. Validate japaneseName (Bắt buộc & chỉ ký tự tiếng Nhật)
  if (!data.japaneseName || !data.japaneseName.trim()) {
    errors.japaneseName = "Không thể thiếu tên tiếng Nhật.";
  } else if (!JAPANESE_CHARACTERS_REGEX.test(data.japaneseName.trim())) {
    errors.japaneseName = "Tên tiếng Nhật chỉ chấp nhận ký tự tiếng Nhật (Kanji, Hiragana, Katakana).";
  } else if (data.japaneseName.trim().length > 150) {
    errors.japaneseName = "Tên tiếng Nhật không được vượt quá 150 ký tự.";
  }

  // 4. Validate displayOrder (Tùy chọn, mặc định 1, tối thiểu 1)
  if (data.displayOrder !== undefined && data.displayOrder !== null) {
    const num = Number(data.displayOrder);
    if (isNaN(num) || num < 1 || !Number.isInteger(num)) {
      errors.displayOrder = "Thứ tự hiển thị phải là số nguyên dương (≥ 1).";
    }
  }

  // 5. Validate thumbnailKey (Bắt buộc)
  if (!data.thumbnailKey || !data.thumbnailKey.trim()) {
    errors.thumbnailKey = "Không thể thiếu ảnh bìa chuỗi bài học.";
  } else if (data.thumbnailKey.trim().length > 500) {
    errors.thumbnailKey = "Mã/Đường dẫn ảnh bìa không được vượt quá 500 ký tự.";
  }

  // 6. Validate description (Tùy chọn)
  if (data.description && data.description.trim().length > 2000) {
    errors.description = "Mô tả chuỗi bài học không được vượt quá 2000 ký tự.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Validate dữ liệu đầu vào cho yêu cầu PUT /api/series/{id}
 */
export function validateUpdateSeries(data: Partial<UpdateSeriesRequest>): {
  isValid: boolean;
  errors: SeriesFormErrors;
} {
  const errors: SeriesFormErrors = {};

  if (data.name !== undefined) {
    if (!data.name.trim()) {
      errors.name = "Không thể thiếu tên chuỗi bài học.";
    } else if (data.name.trim().length < 2) {
      errors.name = "Tên chuỗi bài học phải có ít nhất 2 ký tự.";
    } else if (data.name.trim().length > 150) {
      errors.name = "Tên chuỗi bài học không được vượt quá 150 ký tự.";
    }
  }

  if (data.japaneseName !== undefined) {
    if (!data.japaneseName.trim()) {
      errors.japaneseName = "Không thể thiếu tên tiếng Nhật.";
    } else if (!JAPANESE_CHARACTERS_REGEX.test(data.japaneseName.trim())) {
      errors.japaneseName = "Tên tiếng Nhật chỉ chấp nhận ký tự tiếng Nhật (Kanji, Hiragana, Katakana).";
    } else if (data.japaneseName.trim().length > 150) {
      errors.japaneseName = "Tên tiếng Nhật không được vượt quá 150 ký tự.";
    }
  }

  if (data.displayOrder !== undefined && data.displayOrder !== null) {
    const num = Number(data.displayOrder);
    if (isNaN(num) || num < 1 || !Number.isInteger(num)) {
      errors.displayOrder = "Thứ tự hiển thị phải là số nguyên dương (≥ 1).";
    }
  }

  if (data.thumbnailKey !== undefined && (!data.thumbnailKey || !data.thumbnailKey.trim())) {
    errors.thumbnailKey = "Không thể thiếu ảnh bìa chuỗi bài học.";
  } else if (data.thumbnailKey && data.thumbnailKey.trim().length > 500) {
    errors.thumbnailKey = "Mã/Đường dẫn ảnh bìa không được vượt quá 500 ký tự.";
  }

  if (data.description && data.description.trim().length > 2000) {
    errors.description = "Mô tả chuỗi bài học không được vượt quá 2000 ký tự.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Tìm series khác đang dùng trùng thứ tự hiển thị (displayOrder)
 */
export function findDuplicateSeriesDisplayOrder(
  seriesList: SeriesResponse[],
  displayOrder: number,
  excludeSeriesId?: string
): SeriesResponse | undefined {
  if (!Number.isFinite(displayOrder)) return undefined;
  return seriesList.find(
    (s) =>
      (!excludeSeriesId || s.id !== excludeSeriesId) &&
      (s.displayOrder ?? 0) === displayOrder
  );
}

/**
 * Tạo thông báo validation khi trùng thứ tự hiển thị series
 */
export function getSeriesDuplicateOrderMessage(
  displayOrder: number,
  conflictingSeries: SeriesResponse
): string {
  const title = conflictingSeries.name || conflictingSeries.japaneseName || conflictingSeries.slug;
  return `Thứ tự hiển thị #${displayOrder} đã được sử dụng bởi chuỗi bài "${title}". Vui lòng chọn số khác.`;
}

/**
 * Trích xuất object key ảnh bìa (ví dụ: "images/abc.jpg") từ presigned URL S3 hoặc URL đầy đủ.
 * Không trả về query string X-Amz-*, tên miền hay URL tạm cục bộ (blob:/data:).
 */
export function extractSeriesThumbnailKey(raw?: string | null): string {
  if (!raw || typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith("blob:") || trimmed.startsWith("data:")) {
    return "";
  }

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    try {
      const u = new URL(trimmed);
      let cleanPath = decodeURIComponent(u.pathname).replace(/^\/+/, "");
      if ((u.hostname === "s3.amazonaws.com" || u.hostname.startsWith("s3.")) && cleanPath.includes("/")) {
        cleanPath = cleanPath.replace(/^[^/]+\//, "");
      }
      return cleanPath;
    } catch {
      return "";
    }
  }

  return trimmed.split("?")[0].replace(/^\/+/, "");
}

/**
 * Chuẩn hóa giá trị nhập thứ tự hiển thị series, luôn tối thiểu là 1
 */
export function normalizeSeriesDisplayOrderInput(rawValue: string): number {
  const parsed = Number.parseInt(rawValue, 10);
  return Number.isNaN(parsed) || parsed < 1 ? 1 : parsed;
}

/**
 * Gợi ý giá trị displayOrder chưa bị trùng khi mở modal tạo mới series (tối thiểu là 1)
 */
export function getNextAvailableSeriesDisplayOrder(seriesList: SeriesResponse[]): number {
  const usedOrders = new Set(seriesList.map((s) => s.displayOrder ?? 0));
  const candidate = Math.max(1, seriesList.length + 1);
  if (!usedOrders.has(candidate)) return candidate;
  const maxOrder = seriesList.reduce((max, s) => Math.max(max, s.displayOrder ?? 0), 0);
  return Math.max(1, maxOrder + 1);
}
