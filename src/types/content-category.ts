export interface ContentCategoryResponse {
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

export interface CreateContentCategoryRequest {
  code: string;
  name: string;
  japaneseName: string;
  description?: string;
  displayOrder?: number;
  isActive?: boolean;
}

export interface UpdateContentCategoryRequest {
  code?: string;
  name?: string;
  japaneseName?: string;
  description?: string;
  displayOrder?: number;
  isActive?: boolean;
}
