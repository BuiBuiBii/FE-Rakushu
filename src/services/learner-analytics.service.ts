import { axiosClient } from "@/api/axios-client";
import { profileApi } from "@/api/profile.api";
import { srsApi } from "@/api/srs.api";
import { videoTrackingApi } from "@/api/video-tracking.api";
import { summarizeWatchedVocabulary } from "./watched-vocabulary";
import {
  AnalyticsPeriodDays,
  LearnerAnalyticsBundle,
  LearnerDashboardDto,
  LearnerProfileGoalDto,
  SrsHeatmapResponseDto,
} from "@/types/learner-analytics";
import { QuestionTypeDetailResponse } from "@/types/quiz-evidence";

interface LearnerProfileResponse {
  fullName?: string;
  profile?: {
    dailyLearningMinutes?: number;
    sessionDurationMinutes?: number;
    level?: {
      code?: string;
      name?: string;
    };
  };
}

export interface FetchLearnerAnalyticsOptions {
  days: AnalyticsPeriodDays;
  forecastDays?: number;
  timeZone?: string;
  heatmapYear?: number;
}

const DEFAULT_FORECAST_DAYS = 14;
const DEFAULT_TIME_ZONE = "Asia/Ho_Chi_Minh";

function resolveClientTimeZone(explicit?: string): string {
  if (explicit && explicit.trim().length > 0) {
    return explicit.trim();
  }
  if (typeof Intl !== "undefined") {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || DEFAULT_TIME_ZONE;
  }
  return DEFAULT_TIME_ZONE;
}

function mapProfileGoal(res: LearnerProfileResponse | null): LearnerProfileGoalDto | null {
  if (!res) return null;
  return {
    fullName: res.fullName || "Học viên Rakushu",
    dailyLearningMinutes: res.profile?.dailyLearningMinutes ?? 30,
    sessionDurationMinutes: res.profile?.sessionDurationMinutes ?? 15,
    levelCode: res.profile?.level?.code ?? "N5",
    levelName: res.profile?.level?.name,
  };
}

export const learnerAnalyticsService = {
  async getWatchedVocabulary(totalSaved: number, signal: AbortSignal) {
    const history = await videoTrackingApi.getWatchHistory(signal);
    // GetWatchHistory checks only the first 500 active saved items.
    if (totalSaved <= 500 || !history.length) return summarizeWatchedVocabulary(history);

    const savedIds = new Set<string>();
    for (let page = 1; ; page++) {
      signal.throwIfAborted();
      const result = await srsApi.getSavedItemsPaged({ page, pageSize: 500, isActive: true });
      for (const item of result.items) {
        if (item.meaningId) savedIds.add(item.meaningId);
      }
      if (page >= result.totalPages) break;
    }
    return summarizeWatchedVocabulary(history, savedIds);
  },

  async getDashboard({
    days, forecastDays = DEFAULT_FORECAST_DAYS, timeZone, heatmapYear,
  }: FetchLearnerAnalyticsOptions): Promise<LearnerDashboardDto> {
    const { data } = await axiosClient.get<LearnerDashboardDto>("/api/analytics/learner/dashboard", {
      params: {
        days,
        forecastDays,
        timeZone: resolveClientTimeZone(timeZone),
        ...(heatmapYear ? { heatmapYear } : {}),
      },
    });
    if (data.periodDays !== days) throw new Error("Khoảng thời gian thống kê không khớp.");
    return data;
  },

  async getLearnerDashboardBundle(
    options: FetchLearnerAnalyticsOptions
  ): Promise<LearnerAnalyticsBundle> {
    const [srsMetrics, dashboardRes, profileRes] = await Promise.all([
      srsApi.getScheduleMetrics(),
      learnerAnalyticsService.getDashboard(options),
      profileApi.getProfile<LearnerProfileResponse>().catch(() => null),
    ]);

    return {
      srsMetrics,
      dashboard: dashboardRes,
      profile: mapProfileGoal(profileRes),
    };
  },

  async getSrsHeatmap(year: number, timeZone?: string): Promise<SrsHeatmapResponseDto> {
    const resolvedTz = resolveClientTimeZone(timeZone);
    const res = await axiosClient.get<SrsHeatmapResponseDto>(
      "/api/analytics/learner/srs-heatmap",
      {
        params: {
          year,
          timeZone: resolvedTz,
        },
      }
    );
    return res.data;
  },

  async getQuizDiagnostics(params?: {
    days?: number;
    questionTypeCode?: string;
    timeZone?: string;
    limit?: number;
  }): Promise<QuestionTypeDetailResponse> {
    const timeZone =
      params?.timeZone ||
      (typeof Intl !== "undefined"
        ? Intl.DateTimeFormat().resolvedOptions().timeZone
        : "") ||
      "Asia/Ho_Chi_Minh";
    const res = await axiosClient.get<QuestionTypeDetailResponse>(
      "/api/analytics/learner/quiz-diagnostics",
      {
        params: {
          ...(params?.days ? { days: params.days } : {}),
          ...(params?.questionTypeCode ? { questionTypeCode: params.questionTypeCode } : {}),
          timeZone,
          ...(params?.limit ? { limit: params.limit } : {}),
        },
      }
    );
    return res.data;
  },
};
