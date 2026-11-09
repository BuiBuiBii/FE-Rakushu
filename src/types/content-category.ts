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
    if (isNaN(Number(data.displayOrder)) || Number(data.displayOrder) < 0) {
      errors.displayOrder = "Thứ tự hiển thị phải là số nguyên không âm (≥ 0).";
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
    if (isNaN(Number(data.displayOrder)) || Number(data.displayOrder) < 0) {
      errors.displayOrder = "Thứ tự hiển thị phải là số nguyên không âm (≥ 0).";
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
