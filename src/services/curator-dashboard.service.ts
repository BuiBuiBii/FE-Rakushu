import {
  curatorAnalyticsApi,
  CuratorDashboardApiResponse,
  CuratorHighErrorQuestionsResponseDto,
  CuratorSummaryResponse,
  GetCuratorHighErrorQuestionsParams,
} from "@/api/curator-analytics.api";

function resolveBrowserTimeZone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return tz && tz.trim().length > 0 ? tz : "Asia/Ho_Chi_Minh";
  } catch {
    return "Asia/Ho_Chi_Minh";
  }
}

export const curatorDashboardService = {
  /**
   * Fetch live PostgreSQL-backed Curator Dashboard analytics via a single API call.
   * Zero client-side mock fallbacks.
   */
  async getDashboardData(days: number = 30, signal?: AbortSignal): Promise<CuratorDashboardApiResponse> {
    const timeZone = resolveBrowserTimeZone();
    return curatorAnalyticsApi.getDashboard({ days, timeZone }, signal);
  },

  /**
   * Fetch lightweight database-wide Curator KPI counts for subpages & sidebar badges.
   */
  async getSummary(signal?: AbortSignal): Promise<CuratorSummaryResponse> {
    return curatorAnalyticsApi.getSummary(signal);
  },

  /**
   * Fetch paginated high-error questions for the Curator drill-down page.
   */
  async getHighErrorQuestions(
    params: GetCuratorHighErrorQuestionsParams = {},
    signal?: AbortSignal
  ): Promise<CuratorHighErrorQuestionsResponseDto> {
    const timeZone = params.timeZone ?? resolveBrowserTimeZone();
    return curatorAnalyticsApi.getHighErrorQuestions(
      {
        ...params,
        timeZone,
      },
      signal
    );
  },
};
