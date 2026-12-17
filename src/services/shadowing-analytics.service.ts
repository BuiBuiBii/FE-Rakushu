import { axiosClient } from "@/api/axios-client";
import {
  ShadowingAnalyticsDetailResponse,
  ShadowingAnalyticsPeriod,
} from "@/types/shadowing-analytics";

export interface GetShadowingAnalyticsOptions {
  period?: ShadowingAnalyticsPeriod;
  timeZone?: string;
  signal?: AbortSignal;
}

export const shadowingAnalyticsService = {
  /**
   * Lấy dữ liệu thống kê chuyên sâu cho module Shadowing từ Backend API thật.
   * Endpoint: GET /api/analytics/shadowing?period=7d|30d|90d|all&timeZone=...
   */
  getShadowingAnalytics: async (
    options?: GetShadowingAnalyticsOptions
  ): Promise<ShadowingAnalyticsDetailResponse> => {
    const period = options?.period ?? "30d";
    const resolvedTimeZone =
      options?.timeZone ??
      (typeof Intl !== "undefined"
        ? Intl.DateTimeFormat().resolvedOptions().timeZone
        : "Asia/Ho_Chi_Minh");

    const res = await axiosClient.get<ShadowingAnalyticsDetailResponse>(
      "/api/analytics/shadowing",
      {
        params: {
          period,
          timeZone: resolvedTimeZone || "Asia/Ho_Chi_Minh",
        },
        signal: options?.signal,
      }
    );

    return res.data;
  },
};
