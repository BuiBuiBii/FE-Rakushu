export interface ContentCategoryResponse {
  id: string;
  slug: string;
  code: string;
  name: string;
  japaneseName: string;
  description: string;
  displayOrder: number;
  themeColor?: string;
  badgeColor?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateContentCategoryRequest {
  slug?: string;
  code: string;
  name: string;
  japaneseName: string;
  displayOrder?: number;
  themeColor?: string;
  isActive?: boolean;
  description?: string;
}

export interface UpdateContentCategoryRequest {
  name: string;
  japaneseName: string;
  displayOrder?: number;
  themeColor?: string;
  isActive?: boolean;
  description?: string;
}

export interface CategoryFormErrors {
  code?: string;
  slug?: string;
  name?: string;
  japaneseName?: string;
  displayOrder?: string;
  themeColor?: string;
  description?: string;
}

export function validateCreateCategory(data: Partial<CreateContentCategoryRequest>): {
  isValid: boolean;
  errors: CategoryFormErrors;
} {
  const errors: CategoryFormErrors = {};

  // Validate Code
  if (!data.code || !data.code.trim()) {
    errors.code = "Mã thể loại (code) là bắt buộc.";
  } else if (!/^[a-zA-Z0-9_-]+$/.test(data.code.trim())) {
    errors.code = "Mã thể loại chỉ được chứa chữ cái, số, gạch nối (-) hoặc gạch dưới (_).";
  } else if (data.code.trim().length < 2) {
    errors.code = "Mã thể loại phải có ít nhất 2 ký tự.";
  } else if (data.code.trim().length > 50) {
    errors.code = "Mã thể loại không được vượt quá 50 ký tự.";
  }

  // Validate Slug if provided
  if (data.slug && data.slug.trim()) {
    if (!/^[a-z0-9-]+$/.test(data.slug.trim())) {
      errors.slug = "Slug chỉ được chứa chữ thường không dấu, số và gạch nối (-).";
    }
  }

  // Validate Name (Tiếng Việt)
  if (!data.name || !data.name.trim()) {
    errors.name = "Tên thể loại (tiếng Việt) không được để trống.";
  } else if (data.name.trim().length < 2) {
    errors.name = "Tên tiếng Việt phải có ít nhất 2 ký tự.";
  } else if (data.name.trim().length > 100) {
    errors.name = "Tên tiếng Việt không được vượt quá 100 ký tự.";
  }

  // Validate Japanese Name
  if (!data.japaneseName || !data.japaneseName.trim()) {
    errors.japaneseName = "Tên tiếng Nhật (Japanese Name) không được để trống.";
  } else if (data.japaneseName.trim().length > 100) {
    errors.japaneseName = "Tên tiếng Nhật không được vượt quá 100 ký tự.";
  }

  // Validate Display Order
  if (data.displayOrder !== undefined && data.displayOrder !== null) {
    const num = Number(data.displayOrder);
    if (isNaN(num) || num < 1 || !Number.isInteger(num)) {
      errors.displayOrder = "Thứ tự hiển thị phải là số nguyên dương (≥ 1).";
    }
  }

  // Validate Theme Color
  if (data.themeColor && data.themeColor.trim()) {
    if (!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(data.themeColor.trim())) {
      errors.themeColor = "Màu chủ đề phải là mã Hex hợp lệ (ví dụ: #5B8267).";
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateUpdateCategory(data: Partial<UpdateContentCategoryRequest>): {
  isValid: boolean;
  errors: CategoryFormErrors;
} {
  const errors: CategoryFormErrors = {};

  // Validate Name (Tiếng Việt)
  if (!data.name || !data.name.trim()) {
    errors.name = "Tên thể loại (tiếng Việt) không được để trống.";
  } else if (data.name.trim().length < 2) {
    errors.name = "Tên tiếng Việt phải có ít nhất 2 ký tự.";
  } else if (data.name.trim().length > 100) {
    errors.name = "Tên tiếng Việt không được vượt quá 100 ký tự.";
  }

  // Validate Japanese Name
  if (!data.japaneseName || !data.japaneseName.trim()) {
    errors.japaneseName = "Tên tiếng Nhật (Japanese Name) không được để trống.";
  } else if (data.japaneseName.trim().length > 100) {
    errors.japaneseName = "Tên tiếng Nhật không được vượt quá 100 ký tự.";
  }

  // Validate Display Order
  if (data.displayOrder !== undefined && data.displayOrder !== null) {
    const num = Number(data.displayOrder);
    if (isNaN(num) || num < 1 || !Number.isInteger(num)) {
      errors.displayOrder = "Thứ tự hiển thị phải là số nguyên dương (≥ 1).";
    }
  }

  // Validate Theme Color
  if (data.themeColor && data.themeColor.trim()) {
    if (!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(data.themeColor.trim())) {
      errors.themeColor = "Màu chủ đề phải là mã Hex hợp lệ (ví dụ: #5B8267).";
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface CategoryOrderCandidate {
  id: string;
  displayOrder?: number;
  name?: string;
  nameVi?: string;
  japaneseName?: string;
  nameJa?: string;
  code?: string;
}

/**
 * Chuẩn hóa giá trị nhập thứ tự hiển thị thể loại, luôn tối thiểu là 1
 */
export function normalizeCategoryDisplayOrderInput(rawValue: string): number {
  const parsed = Number.parseInt(rawValue, 10);
  return Number.isNaN(parsed) || parsed < 1 ? 1 : parsed;
}

/**
 * Tìm thể loại khác đang dùng trùng thứ tự hiển thị (displayOrder)
 */
export function findDuplicateCategoryDisplayOrder<T extends CategoryOrderCandidate>(
  categories: T[],
  displayOrder: number,
  excludeCategoryId?: string
): T | undefined {
  if (!Number.isFinite(displayOrder)) return undefined;
  return categories.find(
    (c) =>
      (!excludeCategoryId || c.id !== excludeCategoryId) &&
      (c.displayOrder ?? 1) === displayOrder
  );
}

/**
 * Tạo thông báo validation khi trùng thứ tự hiển thị thể loại
 */
export function getCategoryDuplicateOrderMessage(
  displayOrder: number,
  conflictingCategory: CategoryOrderCandidate
): string {
  const title =
    conflictingCategory.name ||
    conflictingCategory.nameVi ||
    conflictingCategory.japaneseName ||
    conflictingCategory.nameJa ||
    conflictingCategory.code;
  return `Thứ tự hiển thị #${displayOrder} đã được sử dụng bởi thể loại "${title}". Vui lòng chọn số khác.`;
}

/**
 * Gợi ý giá trị displayOrder chưa bị trùng khi tạo mới thể loại (tối thiểu là 1)
 */
export function getNextAvailableCategoryDisplayOrder<T extends CategoryOrderCandidate>(
  categories: T[]
): number {
  const usedOrders = new Set(categories.map((c) => c.displayOrder ?? 1));
  const candidate = Math.max(1, categories.length + 1);
  if (!usedOrders.has(candidate)) return candidate;
  const maxOrder = categories.reduce((max, c) => Math.max(max, c.displayOrder ?? 0), 0);
  return Math.max(1, maxOrder + 1);
}
