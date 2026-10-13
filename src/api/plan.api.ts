import { axiosClient } from "./axios-client";
import { PlanItem, PlansResponse } from "@/types/plan";

let plansCache: Promise<PlanItem[]> | null = null;

export const planApi = {
  /**
   * 1. GET /api/plans
   * Lấy danh sách toàn bộ các gói dịch vụ (Allow Anonymous)
   * Tự động chống trùng lặp request (request deduplication)
   */
  getPlans: async (forceRefresh = false): Promise<PlanItem[]> => {
    if (!plansCache || forceRefresh) {
      plansCache = (async () => {
        try {
          const response = await axiosClient.get<PlanItem[] | PlansResponse>("/api/plans");
          const data = response.data;
          if (Array.isArray(data)) return data;
          if (data && Array.isArray((data as PlansResponse).items)) {
            return (data as PlansResponse).items!;
          }
          return [];
        } catch (err) {
          plansCache = null;
          throw err;
        }
      })();
    }
    return plansCache;
  },

  /**
   * 2. GET /api/plans/{id}
   * Lấy chi tiết một gói dịch vụ theo ID
   */
  getPlanById: async (planId: string): Promise<PlanItem> => {
    const response = await axiosClient.get<PlanItem>(`/api/plans/${planId}`);
    return response.data;
  },
};
