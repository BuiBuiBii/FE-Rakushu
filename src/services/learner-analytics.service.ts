import { axiosClient } from "@/api/axios-client";
import { profileApi } from "@/api/profile.api";
import { srsApi } from "@/api/srs.api";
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
  async getLearnerDashboardBundle(
    options: FetchLearnerAnalyticsOptions,
    signal?: AbortSignal
  ): Promise<LearnerAnalyticsBundle> {
    const {
      days,
      forecastDays = DEFAULT_FORECAST_DAYS,
      timeZone,
      heatmapYear,
    } = options;

    const resolvedTz = resolveClientTimeZone(timeZone);

    const [srsMetrics, dashboardRes, profileRes] = await Promise.all([
      srsApi.getScheduleMetrics(resolvedTz),
      axiosClient
        .get<LearnerDashboardDto>("/api/analytics/learner/dashboard", {
          params: {
            days,
            forecastDays,
            timeZone: resolvedTz,
            ...(heatmapYear ? { heatmapYear } : {}),
          },
          signal,
        })
        .then((res) => res.data),
      profileApi.getProfile<LearnerProfileResponse>().catch(() => null),
    ]);

    return {
      srsMetrics,
      dashboard: dashboardRes,
      profile: mapProfileGoal(profileRes),
    };
  },

  async getSrsHeatmap(
    year: number,
    timeZone?: string,
    signal?: AbortSignal
  ): Promise<SrsHeatmapResponseDto> {
    const resolvedTz = resolveClientTimeZone(timeZone);
    const res = await axiosClient.get<SrsHeatmapResponseDto>(
      "/api/analytics/learner/srs-heatmap",
      {
        params: {
          year,
          timeZone: resolvedTz,
        },
        signal,
      }
    );
    return res.data;
  },

  async getQuizDiagnostics(params?: {
    days?: number;
    questionTypeCode?: string;
    timeZone?: string;
    limit?: 5 | 10 | 20;
    signal?: AbortSignal;
  }): Promise<QuestionTypeDetailResponse> {
    const resolvedTz = resolveClientTimeZone(params?.timeZone);
    const res = await axiosClient.get<QuestionTypeDetailResponse>(
      "/api/analytics/learner/quiz-diagnostics",
      {
        params: {
          ...(params?.days ? { days: params.days } : {}),
          ...(params?.questionTypeCode ? { questionTypeCode: params.questionTypeCode } : {}),
          ...(params?.limit ? { limit: params.limit } : {}),
          timeZone: resolvedTz,
        },
        signal: params?.signal,
      }
    );
    return res.data;
  },
};
