import { axiosClient } from "./axios-client";
import { ContentCategoryResponse } from "@/types/content-category";

export const contentCategoryApi = {
  /**
   * 1. GET /api/content-categories (Allow Anonymous)
   * Lấy toàn bộ danh sách danh mục nội dung
   */
  getAll: async (): Promise<ContentCategoryResponse[]> => {
    const response = await axiosClient.get<unknown>("/api/content-categories");
    const data = response.data;
    if (Array.isArray(data)) return data as ContentCategoryResponse[];
    if (data && typeof data === "object") {
      if ("items" in data && Array.isArray((data as { items: unknown }).items)) {
        return (data as { items: ContentCategoryResponse[] }).items;
      }
      if ("data" in data && Array.isArray((data as { data: unknown }).data)) {
        return (data as { data: ContentCategoryResponse[] }).data;
      }
      if ("id" in data) {
        return [data as ContentCategoryResponse];
      }
    }
    return [];
  },

  /**
   * 2. GET /api/content-categories/{id} (Curator)
   * Lấy chi tiết danh mục theo ID
   */
  getById: async (id: string): Promise<ContentCategoryResponse> => {
    const response = await axiosClient.get<ContentCategoryResponse>(
      `/api/content-categories/${id}`
    );
    return response.data;
  },

  /**
   * 3. GET /api/content-categories/{slug} (Allow Anonymous)
   * Lấy chi tiết danh mục theo slug
   */
  getBySlug: async (slug: string): Promise<ContentCategoryResponse> => {
    const response = await axiosClient.get<ContentCategoryResponse>(
      `/api/content-categories/${slug}`
    );
    return response.data;
  },
};
