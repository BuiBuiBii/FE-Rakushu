import { axiosClient } from "./axios-client";
import { 
  PlanItem, 
  PlansResponse, 
  CreatePlanRequest, 
  CreatePlanResponse,
  UpdatePlanRequest,
  UpdatePlanResponse,
  PlanEntitlement,
  CreateEntitlementRequest,
  UpdateEntitlementRequest,
} from "@/types/plan";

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

  /**
   * 3. POST /api/plans
   * Tạo gói đăng ký mới (Admin)
   */
  createPlan: async (payload: CreatePlanRequest): Promise<CreatePlanResponse> => {
    const response = await axiosClient.post<CreatePlanResponse>("/api/plans", payload);
    plansCache = null;
    return response.data;
  },

  /**
   * 4. PUT /api/plans/{id}
   * Cập nhật thông tin gói đăng ký (Admin)
   */
  updatePlan: async (planId: string, payload: UpdatePlanRequest): Promise<UpdatePlanResponse> => {
    const response = await axiosClient.put<UpdatePlanResponse>(`/api/plans/${planId}`, payload);
    plansCache = null;
    return response.data;
  },

  /**
   * 5. DELETE /api/plans/{id}
   * Xóa gói đăng ký (Admin). Không thể xóa gói đang có người đăng ký.
   */
  deletePlan: async (planId: string): Promise<any> => {
    const response = await axiosClient.delete(`/api/plans/${planId}`);
    plansCache = null;
    return response.data;
  },

  /**
   * 6. GET /api/plans/{planId}/entitlements
   * Lấy danh sách các quyền lợi/hạn mức tính năng của một gói (Admin)
   */
  getPlanEntitlements: async (planId: string): Promise<PlanEntitlement[]> => {
    const response = await axiosClient.get<PlanEntitlement[]>(`/api/plans/${planId}/entitlements`);
    return response.data;
  },

  /**
   * 7. POST /api/plans/{planId}/entitlements
   * Tạo quyền lợi mới cho gói (Admin)
   */
  createPlanEntitlement: async (
    planId: string,
    payload: CreateEntitlementRequest
  ): Promise<PlanEntitlement> => {
    const response = await axiosClient.post<PlanEntitlement>(
      `/api/plans/${planId}/entitlements`,
      payload
    );
    plansCache = null;
    return response.data;
  },

  /**
   * 8. PUT /api/plans/{planId}/entitlements/{id}
   * Cập nhật quyền lợi cho gói (Admin)
   */
  updatePlanEntitlement: async (
    planId: string,
    entitlementId: string,
    payload: UpdateEntitlementRequest
  ): Promise<PlanEntitlement> => {
    const response = await axiosClient.put<PlanEntitlement>(
      `/api/plans/${planId}/entitlements/${entitlementId}`,
      payload
    );
    plansCache = null;
    return response.data;
  },

  /**
   * 9. DELETE /api/plans/{planId}/entitlements/{id}
   * Xóa một quyền lợi khỏi gói (Admin)
   */
  deletePlanEntitlement: async (planId: string, entitlementId: string): Promise<any> => {
    const response = await axiosClient.delete(
      `/api/plans/${planId}/entitlements/${entitlementId}`
    );
    plansCache = null;
    return response.data;
  },
};

