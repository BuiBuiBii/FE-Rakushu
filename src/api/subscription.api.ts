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

      // Ưu tiên gói Active
      const active = data.items.find(
        (s) => s.status?.toLowerCase() === "active"
      );
      return active || data.items[0] || null;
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
};
