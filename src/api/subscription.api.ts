import { axiosClient } from "./axios-client";
import {
  SubscriptionsResponse,
  SubscriptionItem,
  UpdateSubscriptionStatusRequest,
} from "@/types/subscription-api";

// Deduplication in-flight promise & short TTL cache
let mySubscriptionsPromise: Promise<SubscriptionsResponse> | null = null;
let cachedSubscriptionsData: { data: SubscriptionsResponse; timestamp: number } | null = null;
const SUBSCRIPTION_CACHE_TTL_MS = 3000; // 3 giây để chia sẻ giữa các component mount đồng thời

export const subscriptionApi = {
  /**
   * 1. GET /api/subscriptions/me
   * Lấy danh sách gói đăng ký và hạn mức sử dụng của học viên hiện tại
   * Tự động chống trùng lặp request (Request Deduplication & Cache)
   */
  getMySubscriptions: async (forceRefresh = false): Promise<SubscriptionsResponse> => {
    const now = Date.now();
    if (!forceRefresh && cachedSubscriptionsData && now - cachedSubscriptionsData.timestamp < SUBSCRIPTION_CACHE_TTL_MS) {
      return cachedSubscriptionsData.data;
    }

    if (!forceRefresh && mySubscriptionsPromise) {
      return mySubscriptionsPromise;
    }

    mySubscriptionsPromise = (async () => {
      try {
        const response = await axiosClient.get<SubscriptionsResponse>("/api/subscriptions/me");
        cachedSubscriptionsData = { data: response.data, timestamp: Date.now() };
        return response.data;
      } finally {
        mySubscriptionsPromise = null;
      }
    })();

    return mySubscriptionsPromise;
  },

  /**
   * Lấy gói đăng ký đang hoạt động đầu tiên (nếu có)
   */
  getActiveSubscription: async (forceRefresh = false): Promise<SubscriptionItem | null> => {
    try {
      const data = await subscriptionApi.getMySubscriptions(forceRefresh);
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
   * Xóa cache khi người dùng vừa thanh toán hoặc cập nhật trạng thái gói
   */
  clearCache: () => {
    cachedSubscriptionsData = null;
    mySubscriptionsPromise = null;
  },

  /**
   * 2. PATCH /api/subscriptions/{id}/status
   * Cập nhật trạng thái gói đăng ký (hủy, tạm dừng, kích hoạt lại)
   */
  updateSubscriptionStatus: async (
    id: string,
    payload: UpdateSubscriptionStatusRequest
  ): Promise<any> => {
    subscriptionApi.clearCache();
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
