import { axiosClient } from "./axios-client";
import {
  SeriesResponse,
  CreateSeriesRequest,
  UpdateSeriesRequest,
  extractSeriesThumbnailKey,
} from "@/types/series";

export const seriesApi = {
  /**
   * 1. GET /api/series/me (Learner)
   * Lấy danh sách series thuộc sở hữu của Learner hiện tại
   */
  getMySeries: async (): Promise<SeriesResponse[]> => {
    const response = await axiosClient.get<unknown>("/api/series/me");
    const data = response.data;
    if (Array.isArray(data)) return data as SeriesResponse[];
    if (data && typeof data === "object") {
      if ("items" in data && Array.isArray((data as { items: unknown }).items)) {
        return (data as { items: SeriesResponse[] }).items;
      }
      if ("data" in data && Array.isArray((data as { data: unknown }).data)) {
        return (data as { data: SeriesResponse[] }).data;
      }
      if ("id" in data) {
        return [data as SeriesResponse];
      }
    }
    return [];
  },

  /**
   * 2. GET /api/series (Learner & Curator)
   * Lấy danh sách series chung
   */
  getAll: async (params?: Record<string, any>): Promise<SeriesResponse[]> => {
    const response = await axiosClient.get<unknown>("/api/series", { params });
    const data = response.data;
    if (Array.isArray(data)) return data as SeriesResponse[];
    if (data && typeof data === "object") {
      if ("items" in data && Array.isArray((data as { items: unknown }).items)) {
        return (data as { items: SeriesResponse[] }).items;
      }
      if ("data" in data && Array.isArray((data as { data: unknown }).data)) {
        return (data as { data: SeriesResponse[] }).data;
      }
    }
    return [];
  },

  /**
   * 3. GET /api/series/{id} (Allow Anonymous / Authenticated)
   * Lấy chi tiết series theo ID
   */
  getById: async (id: string): Promise<SeriesResponse> => {
    const response = await axiosClient.get<SeriesResponse>(`/api/series/${id}`);
    return response.data;
  },

  /**
   * 4. GET /api/series/{slug} (Allow Anonymous / Authenticated)
   * Lấy chi tiết series theo slug
   */
  getBySlug: async (slug: string): Promise<SeriesResponse> => {
    const response = await axiosClient.get<SeriesResponse>(`/api/series/${slug}`);
    return response.data;
  },

  /**
   * 5. POST /api/series (Learner & Curator)
   * Tạo series mới
   */
  create: async (data: CreateSeriesRequest): Promise<SeriesResponse> => {
    const response = await axiosClient.post<SeriesResponse>("/api/series", data);
    return response.data;
  },

  /**
   * 6. PUT /api/series/{id} (Learner & Curator)
   * Cập nhật thông tin series theo ID (UUID).
   * Ràng buộc nghiệp vụ: SourceType và slug không thể thay đổi và không nằm trong request body.
   * @param id UUID của series cần cập nhật
   * @param data Dữ liệu cập nhật theo schema Swagger UpdateSeriesRequest
   */
  update: async (
    id: string,
    data: UpdateSeriesRequest
  ): Promise<SeriesResponse> => {
    if (!id || !id.trim()) {
      throw new Error("ID chuỗi bài học không được để trống.");
    }
    const normalizedKey =
      data.thumbnailKey !== undefined
        ? extractSeriesThumbnailKey(data.thumbnailKey) || undefined
        : undefined;
    const sanitizedData: UpdateSeriesRequest = {
      ...data,
      thumbnailKey: normalizedKey,
    };
    const response = await axiosClient.put<SeriesResponse>(
      `/api/series/${encodeURIComponent(id.trim())}`,
      sanitizedData
    );
    return response.data;
  },

  /**
   * 7. DELETE /api/series/{id} (Learner & Curator)
   * Xóa một series theo ID (UUID).
   * Ràng buộc nghiệp vụ: Chỉ những chuỗi bài rỗng (chưa chứa video nào) mới có thể xóa.
   * @param id UUID của series cần xóa
   */
  delete: async (id: string): Promise<void> => {
    if (!id || !id.trim()) {
      throw new Error("ID chuỗi bài học không được để trống.");
    }
    await axiosClient.delete(`/api/series/${encodeURIComponent(id.trim())}`);
  },
};
