import { axiosClient } from "./axios-client";
import {
  PlanFeature,
  CreateFeatureRequest,
  UpdateFeatureRequest,
} from "@/types/plan";

let featuresCache: Promise<PlanFeature[]> | null = null;

export const featureApi = {
  /**
   * 1. GET /api/features
   * Lấy danh sách tất cả tính năng (Admin)
   */
  getFeatures: async (forceRefresh = false): Promise<PlanFeature[]> => {
    if (!featuresCache || forceRefresh) {
      featuresCache = (async () => {
        try {
          const response = await axiosClient.get<PlanFeature[] | { items: PlanFeature[] }>("/api/features");
          const data = response.data;
          if (Array.isArray(data)) return data;
          if (data && Array.isArray((data as any).items)) {
            return (data as any).items;
          }
          return [];
        } catch (err) {
          featuresCache = null;
          throw err;
        }
      })();
    }
    return featuresCache;
  },

  /**
   * 2. GET /api/features/{id}
   * Lấy chi tiết một tính năng theo ID (Admin)
   */
  getFeatureById: async (id: string): Promise<PlanFeature> => {
    const response = await axiosClient.get<PlanFeature>(`/api/features/${id}`);
    return response.data;
  },

  /**
   * 3. POST /api/features
   * Tạo tính năng mới (Admin)
   */
  createFeature: async (payload: CreateFeatureRequest): Promise<PlanFeature> => {
    const response = await axiosClient.post<PlanFeature>("/api/features", payload);
    featuresCache = null;
    return response.data;
  },

  /**
   * 4. PUT /api/features/{id}
   * Cập nhật thông tin tính năng (Admin)
   */
  updateFeature: async (
    id: string,
    payload: UpdateFeatureRequest
  ): Promise<PlanFeature> => {
    const response = await axiosClient.put<PlanFeature>(`/api/features/${id}`, payload);
    featuresCache = null;
    return response.data;
  },

  /**
   * 5. DELETE /api/features/{id}
   * Xóa một tính năng (Admin)
   */
  deleteFeature: async (id: string): Promise<any> => {
    const response = await axiosClient.delete(`/api/features/${id}`);
    featuresCache = null;
    return response.data;
  },
};
