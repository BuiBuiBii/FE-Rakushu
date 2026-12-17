import { axiosClient } from "./axios-client";
import {
  AdminDashboardAnalyticsDto,
  AdminDashboardPeriod,
} from "@/types/admin-dashboard";
import {
  getTranscriptionStats,
  parseCategoryCount,
  parseMaterialsAnalytics,
} from "@/services/materials-analytics";
import { DEFAULT_ANALYTICS_TIMEZONE } from "@/lib/analytics-formatters";

export const adminAnalyticsApi = {
  /**
   * GET /api/analytics/admin/dashboard
   * Server-aggregated Admin dashboard metrics across full DB tables.
   */
  getAdminDashboard: async (
    period: AdminDashboardPeriod = "month",
    timeZone: string = DEFAULT_ANALYTICS_TIMEZONE,
    signal?: AbortSignal
  ): Promise<AdminDashboardAnalyticsDto> => {
    const response = await axiosClient.get<AdminDashboardAnalyticsDto>(
      "/api/analytics/admin/dashboard",
      {
        params: {
          period,
          timeZone: timeZone || DEFAULT_ANALYTICS_TIMEZONE,
        },
        signal,
      }
    );
    return response.data;
  },

  getMaterialsAnalytics: async (daysWindow = 7, signal?: AbortSignal) => {
    const response = await axiosClient.get<unknown>("/api/analytics/admin/materials", {
      params: { daysWindow },
      signal,
    });
    return parseMaterialsAnalytics(response.data);
  },

  // contentCategoryApi.getAll() returns only the first page's items.
  getCategoryCount: async (signal?: AbortSignal) => {
    const response = await axiosClient.get<unknown>("/api/content-categories", { signal });
    return parseCategoryCount(response.data);
  },

  getVideoTranscriptionStats: async (signal?: AbortSignal) => {
    const response = await axiosClient.get<unknown>("/api/processing-job-logs", {
      params: { targetType: "Video", jobType: "Transcription" },
      signal,
    });
    return getTranscriptionStats(response.data);
  },
};
