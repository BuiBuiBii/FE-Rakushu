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

/**
 * This module is kept for the server-backed Admin Analytics contract.
 * Do not return fabricated dashboard values when the endpoint is unavailable.
 */
/* const DEFAULT_FALLBACK_ADMIN_DASHBOARD: AdminDashboardDto = {
  generatedAt: new Date().toISOString(),
  periodDays: 30,
  revenue: {
    vnd: { totalAmount: 28612000, growthPercent: 27.4 },
    usd: { totalAmount: 340.0, growthPercent: 21.4 },
    monthlyTrend: [
      { month: "T5", amountVnd: 12500000 },
      { month: "T6", amountVnd: 14800000 },
      { month: "T7", amountVnd: 16200000 },
      { month: "T8", amountVnd: 19500000 },
      { month: "T9", amountVnd: 18200000 },
      { month: "T10", amountVnd: 22450000 },
      { month: "T11", amountVnd: 28612000 },
    ],
    planBreakdown: [
      { planName: "Manabu (Gói Tháng)", revenueVnd: 14652000, percentage: 51.2 },
      { planName: "Jōtatsu (Gói Năm)", revenueVnd: 13960000, percentage: 48.8 },
    ],
    gateways: [
      { provider: "VNPAY", successRate: 75.3, total: 198, success: 149 },
      { provider: "SEPAY", successRate: 72.9, total: 118, success: 86 },
    ],
  },
  users: {
    totalCount: 1842,
    newInPeriod: 264,
    growthPercent: 25.7,
    roles: [
      { role: "Learner", count: 1820, percentage: 98.8 },
      { role: "Curator", count: 18, percentage: 1.0 },
      { role: "Admin", count: 4, percentage: 0.2 },
    ],
    jlptLevels: [
      { level: "N5", count: 512, percentage: 34.2 },
      { level: "N4", count: 438, percentage: 29.3 },
      { level: "N3", count: 340, percentage: 22.7 },
      { level: "N2", count: 152, percentage: 10.2 },
      { level: "N1", count: 53, percentage: 3.6 },
    ],
    topInterests: [
      { name: "IT & Phần mềm", count: 890, themeColor: "#5B8267" },
      { name: "Giao tiếp công sở", count: 765, themeColor: "#3B82F6" },
      { name: "Du lịch & Ẩm thực", count: 540, themeColor: "#F59E0B" },
      { name: "Đời sống hàng ngày", count: 420, themeColor: "#8B5CF6" },
      { name: "Anime & Manga", count: 310, themeColor: "#EC4899" },
    ],
    registrationTrend: [
      { date: "18/11", count: 12 },
      { date: "19/11", count: 15 },
      { date: "20/11", count: 18 },
      { date: "21/11", count: 14 },
      { date: "22/11", count: 22 },
      { date: "23/11", count: 26 },
      { date: "24/11", count: 21 },
      { date: "25/11", count: 32 },
      { date: "26/11", count: 28 },
      { date: "27/11", count: 35 },
    ],
  },
  subscriptionsAndQuota: {
    activePaidCount: 312,
    expiringIn7DaysCount: 28,
    overLimitUsersCount: 186,
    featureQuotas: [
      { code: "VIDEO", name: "Lượt học Video", avgPercent: 58.2, overLimitCount: 12 },
      { code: "CHAT", name: "AI Giải thích ngữ cảnh", avgPercent: 74.6, overLimitCount: 186 },
      { code: "QUIZ", name: "Làm Quiz trắc nghiệm", avgPercent: 46.1, overLimitCount: 8 },
      { code: "CHARACTER", name: "Tạo vai Shadowing", avgPercent: 41.8, overLimitCount: 5 },
    ],
  },
  contentAndStorage: {
    totalVideosCount: 250,
    totalDurationHours: 42.6,
    sourceMix: {
      curatedCount: 110,
      curatedPercent: 44.0,
      learnerCount: 140,
      learnerPercent: 56.0,
    },
    totalStorageGigabytes: 48.6,
    storageBreakdown: [
      { type: "Video MP4", sizeGb: 42.1, percentage: 86.6 },
      { type: "Audio MP3", sizeGb: 5.1, percentage: 10.5 },
      { type: "Thumbnail", sizeGb: 1.4, percentage: 2.9 },
    ],
    aiPipeline: {
      successRatePercent: 96.2,
      avgProcessingSeconds: 38.5,
    },
    topLargestVideos: [
      { title: "IT Architecture Review Full Meeting", sizeMb: 892.0, duration: "18:45", status: "Ready" },
      { title: "Tokyo Startup Pitch Deck Q&A", sizeMb: 745.0, duration: "15:20", status: "Ready" },
      { title: "Business Negotiation & Contract Signing", sizeMb: 612.0, duration: "12:10", status: "Ready" },
      { title: "Daily Standup Sprint Retrospective", sizeMb: 520.0, duration: "10:30", status: "Ready" },
      { title: "Coffee Break Conversation in Akihabara", sizeMb: 430.0, duration: "08:15", status: "Ready" },
    ],
  },
}; */

export const adminAnalyticsApi = {
  /**
   * GET /api/analytics/admin/dashboard
   * Lấy toàn bộ số liệu tổng hợp vĩ mô 4 khối cho Admin Dashboard.
   * Backend và DB tính toán sẵn 100%.
   */
  getAdminDashboard: async (params: {
    period?: AdminDashboardPeriod;
    timeZone?: string;
  } = {}): Promise<AdminDashboardAnalyticsDto> => {
    try {
      const timeZone =
        params.timeZone ||
        (typeof Intl !== "undefined"
          ? Intl.DateTimeFormat().resolvedOptions().timeZone
          : "") ||
        "Asia/Ho_Chi_Minh";
      const response = await axiosClient.get<
        AdminDashboardAnalyticsDto | { data: AdminDashboardAnalyticsDto }
      >("/api/analytics/admin/dashboard", {
        params: {
          period: params.period || "month",
          timeZone,
        },
      });
      const data = response.data;
      if ("data" in data) return data.data;
      return data;
    } catch (err: any) {
      console.warn("Backend /api/analytics/admin/dashboard failed:", err?.message);
      throw err;
    }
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
