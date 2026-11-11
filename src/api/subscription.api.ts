import { axiosClient } from "./axios-client";
import {
  SubscriptionsResponse,
  SubscriptionItem,
  UpdateSubscriptionStatusRequest,
} from "@/types/subscription-api";

export const subscriptionApi = {
  /**
   * 1. GET /api/subscriptions/me
   * Lấy danh sách gói đăng ký và hạn mức sử dụng của học viên hiện tại
   */
  getMySubscriptions: async (): Promise<SubscriptionsResponse> => {
    const response = await axiosClient.get<SubscriptionsResponse>("/api/subscriptions/me");
    return response.data;
  },

  /**
   * Lấy gói đăng ký đang hoạt động đầu tiên (nếu có)
   */
  getActiveSubscription: async (): Promise<SubscriptionItem | null> => {
    try {
      const data = await subscriptionApi.getMySubscriptions();
      if (!data || !data.items || data.items.length === 0) return null;

      // Chỉ lấy gói có trạng thái "Active" và chưa hết hạn (nếu có endAt)
      const now = Date.now();
      const active = data.items.find((s) => {
        const status = (s.status || "").toLowerCase();
        if (status !== "active") return false;
        if (s.endAt) {
          const end = new Date(s.endAt).getTime();
          if (!isNaN(end) && end < now) return false;
        }
        return true;
      });

      if (active) {
        // Nếu gói chưa có subscriptionUsages hoặc mảng rỗng, thử lấy chi tiết từ getSubscriptionById
        if (!active.subscriptionUsages || active.subscriptionUsages.length === 0) {
          try {
            const detailed = await subscriptionApi.getSubscriptionById(active.id);
            if (detailed?.subscriptionUsages && detailed.subscriptionUsages.length > 0) {
              return detailed;
            }
          } catch {
            // Nếu không có quyền hoặc endpoint admin, tiếp tục dùng active
          }
        }
      }

      return active || null;
    } catch (err) {
      console.error("Lỗi khi tải gói đăng ký cá nhân:", err);
      return null;
    }
  },

  /**
   * 2. PATCH /api/subscriptions/{id}/status
   * Cập nhật trạng thái gói đăng ký (hủy, tạm dừng, kích hoạt lại)
   */
  updateSubscriptionStatus: async (
    id: string,
    payload: UpdateSubscriptionStatusRequest
  ): Promise<any> => {
    const response = await axiosClient.patch(`/api/subscriptions/${id}/status`, payload);
    return response.data;
  },

  /**
   * 3. GET /api/subscriptions (Admin)
   * Lấy danh sách thuê bao của tất cả học viên
   */
  getAllSubscriptions: async (
    params?: import("@/types/subscription-api").AdminSubscriptionsQueryParams
  ): Promise<SubscriptionsResponse> => {
    // Backend không có danh sách pending cho thuê bao -> trả về danh sách rỗng (null / empty)
    if (params?.status?.toLowerCase() === "pending") {
      return {
        items: [],
        pageNumber: 1,
        totalPages: 0,
        totalCount: 0,
        hasPreviousPage: false,
        hasNextPage: false,
      };
    }

    try {
      const response = await axiosClient.get<SubscriptionsResponse>("/api/subscriptions", {
        params,
      });
      return response.data;
    } catch (err: any) {
      if (err?.response?.status === 400 || err?.response?.status === 404) {
        return {
          items: [],
          pageNumber: 1,
          totalPages: 0,
          totalCount: 0,
          hasPreviousPage: false,
          hasNextPage: false,
        };
      }
      throw err;
    }
  },

  /**
   * 4. GET /api/subscriptions/{id} (Admin)
   * Lấy thông tin chi tiết một gói thuê bao học viên
   */
  getSubscriptionById: async (id: string): Promise<SubscriptionItem> => {
    const response = await axiosClient.get<SubscriptionItem>(`/api/subscriptions/${id}`);
    return response.data;
  },
};
