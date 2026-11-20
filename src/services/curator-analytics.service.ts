import { axiosClient } from "@/api/axios-client";
import { srsApi } from "@/api/srs.api";
import { videoApi } from "@/api/video.api";
import { getMockCuratorAnalytics } from "@/mocks/curator-analytics.mock";
import {
  CuratorDashboardBundleDto,
  CuratorPeriodDays,
} from "@/types/curator-analytics";

export const USE_MOCK_DATA = true;

export const curatorAnalyticsService = {
  async getCuratorAnalytics(days: CuratorPeriodDays): Promise<CuratorDashboardBundleDto> {
    if (USE_MOCK_DATA) {
      // Simulate subtle loading delay for skeleton test
      await new Promise((resolve) => setTimeout(resolve, 360));
      return getMockCuratorAnalytics(days);
    }

    try {
      // Gọi song song các live API sẵn có của Curator
      const [pendingVideosRes, bankQuestionsRes, dashboardRes] = await Promise.allSettled([
        videoApi.getAllVideos({ status: "Pending", pageSize: 50 }),
        srsApi.getAllQuestions(false),
        axiosClient
          .get<CuratorDashboardBundleDto>("/api/curator/analytics/dashboard", {
            params: { days },
          })
          .then((r) => r.data),
      ]);

      if (dashboardRes.status === "fulfilled" && dashboardRes.value) {
        return dashboardRes.value;
      }

      // Fallback kết hợp giữa dữ liệu thật và mock khi endpoint tổng hợp chưa hoàn thiện
      const mockBundle = getMockCuratorAnalytics(days);

      if (pendingVideosRes.status === "fulfilled" && pendingVideosRes.value?.items) {
        mockBundle.workload.pendingVideosCount = pendingVideosRes.value.items.length;
      }

      if (bankQuestionsRes.status === "fulfilled" && bankQuestionsRes.value?.stats) {
        mockBundle.workload.draftQuestionsCount = bankQuestionsRes.value.stats.draft;
        mockBundle.questionBankAnalytics.totalQuestions = bankQuestionsRes.value.stats.total;
        mockBundle.questionBankAnalytics.draftQuestions = bankQuestionsRes.value.stats.draft;
        mockBundle.questionBankAnalytics.publishedQuestions = bankQuestionsRes.value.stats.published;
      }

      return mockBundle;
    } catch (err) {
      console.warn("Lỗi khi tải dữ liệu Curator Analytics thời gian thực, fallback về mock:", err);
      return getMockCuratorAnalytics(days);
    }
  },
};
