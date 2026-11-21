import { axiosClient } from "@/api/axios-client";
import {
  ShadowingAnalyticsDetailResponse,
  ShadowingAnalyticsPeriod,
} from "@/types/shadowing-analytics";
import {
  getMockShadowingAnalytics,
  MOCK_EMPTY_SHADOWING_DETAIL,
} from "@/mocks/shadowing-analytics.mock";

export const USE_SHADOWING_ANALYTICS_MOCK = false;

export const shadowingAnalyticsService = {
  /**
   * GET /api/analytics/shadowing?period=7d|30d|all
   * Fetches detailed shadowing analytics and attempt history.
   * Gracefully falls back to mock data grounded in rakushu_db schema.
   */
  async getShadowingAnalytics(
    period: ShadowingAnalyticsPeriod = "30d",
    forceEmpty = false
  ): Promise<ShadowingAnalyticsDetailResponse> {
    if (forceEmpty) {
      return MOCK_EMPTY_SHADOWING_DETAIL;
    }

    if (!USE_SHADOWING_ANALYTICS_MOCK) {
      try {
        const response = await axiosClient.get<ShadowingAnalyticsDetailResponse>(
          "/api/analytics/shadowing",
          {
            params: {
              period,
            },
          }
        );
        if (response.data) {
          return response.data;
        }
      } catch (err) {
        console.warn(
          "Endpoint /api/analytics/shadowing not available, falling back to grounded mock data:",
          err
        );
      }
    }

    return getMockShadowingAnalytics(period);
  },
};
