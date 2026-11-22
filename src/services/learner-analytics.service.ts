import { axiosClient } from "@/api/axios-client";
import { profileApi } from "@/api/profile.api";
import { srsApi } from "@/api/srs.api";
import { getMockLearnerAnalytics } from "@/mocks/learner-analytics.mock";
import {
  ActiveSubscriptionDto,
  AnalyticsPeriodDays,
  KnowledgeUnitType,
  LearnerAnalyticsBundle,
  LearnerDashboardDto,
  LearnerProfileGoalDto,
  ProficiencyLevelCode,
  RecentFlashcardSessionDto,
  RecentQuizAttemptDto,
  SrsMetricsDto,
} from "@/types/learner-analytics";
import { LearnerProfileResponse } from "@/types/profile";
import { SubscriptionsResponse } from "@/types/subscription-api";

/**
 * Toggle between local mock data and real Backend API calls.
 * Switched to `false`: 4 Hero SRS cards, Profile, Subscriptions, Recent Attempts are 100% Live API!
 */
export const USE_MOCK_DATA = false;

export interface FetchLearnerAnalyticsOptions {
  days: AnalyticsPeriodDays;
  forecastDays?: number;
  timeZone?: string;
  /** Preview toggle used when USE_MOCK_DATA === true to test Shadowing Empty State */
  emptyShadowing?: boolean;
}

const DEFAULT_FORECAST_DAYS = 14;
const DEFAULT_TIME_ZONE = "Asia/Ho_Chi_Minh";

function mapActiveSubscription(res: SubscriptionsResponse | null): ActiveSubscriptionDto | null {
  const item = res?.items?.[0];
  if (!item) return null;

  // Nhóm theo featureCode và chỉ lấy 1 bản ghi hạn mức chu kỳ hiện tại (mới nhất / chưa hết hạn)
  const rawUsages = item.subscriptionUsages ?? [];
  const latestByFeature = new Map<string, (typeof rawUsages)[number]>();

  const sorted = [...rawUsages].sort((a, b) => {
    if (Boolean(a.isExpired) !== Boolean(b.isExpired)) {
      return a.isExpired ? 1 : -1;
    }
    const dateA = new Date(a.periodEnd || a.periodStart || 0).getTime();
    const dateB = new Date(b.periodEnd || b.periodStart || 0).getTime();
    return dateB - dateA;
  });

  for (const u of sorted) {
    const code = (u.feature?.code ?? "").toUpperCase();
    if (!code) continue;
    if (!latestByFeature.has(code)) {
      latestByFeature.set(code, u);
    }
  }

  return {
    id: item.id,
    status: item.status,
    startAt: item.startAt,
    endAt: item.endAt,
    plan: {
      code: item.plan?.code ?? "",
      name: item.plan?.name ?? "Gói học viên",
      japaneseName: item.plan?.japaneseName,
      billingCycle: item.plan?.billingCycle ?? "Monthly",
    },
    usages: Array.from(latestByFeature.values()).map((u) => ({
      id: u.id,
      featureCode: u.feature?.code ?? "",
      featureName: u.feature?.name ?? u.feature?.code ?? "",
      usedValue: u.usedValue ?? 0,
      maxValue: u.maxValue ?? 0,
      isOverLimit: Boolean(u.isOverLimit),
      periodStart: u.periodStart,
      periodEnd: u.periodEnd,
    })),
  };
}

function mapProfileGoal(res: LearnerProfileResponse | null): LearnerProfileGoalDto {
  return {
    fullName: res?.fullName || "Học viên Rakushu",
    dailyLearningMinutes: res?.profile?.dailyLearningMinutes ?? 30,
    sessionDurationMinutes: res?.profile?.sessionDurationMinutes ?? 15,
    levelCode: res?.profile?.level?.code ?? "N5",
    levelName: res?.profile?.level?.name,
  };
}

export const learnerAnalyticsService = {
  async getLearnerDashboardBundle(
    options: FetchLearnerAnalyticsOptions
  ): Promise<LearnerAnalyticsBundle> {
    const {
      days,
      forecastDays = DEFAULT_FORECAST_DAYS,
      timeZone = DEFAULT_TIME_ZONE,
      emptyShadowing = false,
    } = options;

    if (USE_MOCK_DATA) {
      // Subtle delay so Loading Skeleton states can be verified smoothly
      await new Promise((resolve) => setTimeout(resolve, 360));
      const mockBundle = getMockLearnerAnalytics(days, { emptyShadowing });

      // 1. Luôn kết nối API thật lấy Mục tiêu học tập từ identity.profiles
      try {
        const realProfile = await profileApi.getProfile<LearnerProfileResponse>();
        if (realProfile) {
          mockBundle.profile = mapProfileGoal(realProfile);
        }
      } catch {
        // Giữ fallback nếu chưa đăng nhập
      }

      // 2. KHÔNG DÙNG MOCK DATA CHO 4 THẺ HERO SRS — LUÔN GỌI LIVE API GET /api/srs/schedules/metrics
      try {
        const realMetrics = await srsApi.getScheduleMetrics();
        if (realMetrics) {
          mockBundle.srsMetrics = realMetrics;
        }
      } catch (err) {
        console.warn("Không thể tải chỉ số SRS thời gian thực từ /api/srs/schedules/metrics:", err);
      }

      // 3. KHÔNG DÙNG MOCK DATA CHO GÓI CƯỚC — LUÔN GỌI LIVE API GET /api/subscriptions/me
      try {
        const subRes = await axiosClient.get<SubscriptionsResponse>("/api/subscriptions/me", {
          params: { status: "Active", pageSize: 1 },
        });
        if (subRes.data) {
          mockBundle.activeSubscription = mapActiveSubscription(subRes.data);
        }
      } catch (err) {
        console.warn("Không thể tải gói cước thời gian thực từ /api/subscriptions/me:", err);
      }

      // 4. Đồng bộ Độ phủ kiến thức với Trang chi tiết (/statistics/coverage)
      try {
        const coverageStats = await srsApi.getCoverageStatistics();
        if (coverageStats && Array.isArray(coverageStats.byLevel) && Array.isArray(coverageStats.byType)) {
          const levelNameMap: Record<string, string> = {
            N5: "Sơ cấp N5",
            N4: "Sơ trung cấp N4",
            N3: "Trung cấp N3",
            N2: "Trung cao cấp N2",
            N1: "Cao cấp N1",
          };
          mockBundle.dashboard.knowledgeCoverage = {
            byProficiencyLevel: coverageStats.byLevel.map((lvl) => ({
              levelCode: lvl.level as ProficiencyLevelCode,
              levelName: levelNameMap[lvl.level] || lvl.level,
              savedCount: lvl.totalSaved,
              masteredCount: lvl.masteredCount,
              masteryRate: lvl.masteryRate,
            })),
            byKnowledgeType: coverageStats.byType.map((t) => ({
              knowledgeType: t.type as KnowledgeUnitType,
              savedCount: t.totalSaved,
              masteredCount: t.masteredCount,
            })),
            matrix: (coverageStats.matrix ?? []).map((c) => ({
              levelCode: c.jlptLevel as ProficiencyLevelCode,
              knowledgeType: c.knowledgeType as KnowledgeUnitType,
              savedCount: c.totalSaved,
              masteredCount: c.masteredCount,
            })),
          };
        }
      } catch (err) {
        console.warn("Không thể đồng bộ độ phủ kiến thức:", err);
      }

      return mockBundle;
    }

    // Fallback mock bundle ready in case any endpoint is under development
    const fallbackMock = getMockLearnerAnalytics(days, { emptyShadowing });

    // LIVE + NEED APIs called in parallel with graceful error resilience
    const [
      srsMetrics,
      subscriptionRes,
      attemptsRes,
      flashcardsRes,
      profileRes,
      dashboardRes,
    ] = await Promise.all([
      // [LIVE API] GET /api/srs/schedules/metrics
      (srsApi.getScheduleMetrics() as Promise<SrsMetricsDto>).catch(() => fallbackMock.srsMetrics),
      // [LIVE API] GET /api/subscriptions/me?status=Active&pageSize=1
      axiosClient
        .get<SubscriptionsResponse>("/api/subscriptions/me", {
          params: { status: "Active", pageSize: 1 },
        })
        .then((r) => r.data)
        .catch(() => null),
      // [LIVE API] GET /api/srs/attempts?pageSize=5
      srsApi.getAttempts({ pageNumber: 1, pageSize: 5 }).catch(() => null),
      // [LIVE API] GET /api/srs/flashcard-sessions?pageSize=5
      srsApi.getFlashcardSessions({ pageNumber: 1, pageSize: 5 }).catch(() => null),
      // [LIVE API] GET /api/profile
      profileApi.getProfile<LearnerProfileResponse>().catch(() => null),
      // [NEED API] GET /api/analytics/learner/dashboard
      axiosClient
        .get<LearnerDashboardDto>("/api/analytics/learner/dashboard", {
          params: { days, forecastDays, timeZone },
        })
        .then((r) => r.data)
        .catch(() => fallbackMock.dashboard),
    ]);

    const recentQuizAttempts: RecentQuizAttemptDto[] = (attemptsRes?.items ?? []).map((a) => ({
      id: a.id,
      mode: a.mode ?? "SrsReview",
      status: a.status ?? "Completed",
      score: a.score ?? null,
      totalItems: a.totalItems,
      answeredItems: a.answeredItems,
      correctItems: a.correctItems ?? null,
      createdAt: a.createdAt,
      completedAt: a.completedAt ?? null,
    }));

    const recentFlashcardSessions: RecentFlashcardSessionDto[] = (
      flashcardsRes?.items ?? []
    ).map((s) => ({
      id: s.id,
      status: s.status ?? "Completed",
      totalItems: s.totalItems,
      completedItems: s.completedItems,
      createdAt: s.createdAt,
      completedAt: s.completedAt ?? null,
    }));

    // Đồng bộ Độ phủ kiến thức với Trang chi tiết (/statistics/coverage)
    try {
      const coverageStats = await srsApi.getCoverageStatistics();
      if (coverageStats && Array.isArray(coverageStats.byLevel) && Array.isArray(coverageStats.byType) && dashboardRes) {
        const levelNameMap: Record<string, string> = {
          N5: "Sơ cấp N5",
          N4: "Sơ trung cấp N4",
          N3: "Trung cấp N3",
          N2: "Trung cao cấp N2",
          N1: "Cao cấp N1",
        };
        dashboardRes.knowledgeCoverage = {
          byProficiencyLevel: coverageStats.byLevel.map((lvl) => ({
            levelCode: lvl.level as ProficiencyLevelCode,
            levelName: levelNameMap[lvl.level] || lvl.level,
            savedCount: lvl.totalSaved,
            masteredCount: lvl.masteredCount,
            masteryRate: lvl.masteryRate,
          })),
          byKnowledgeType: coverageStats.byType.map((t) => ({
            knowledgeType: t.type as KnowledgeUnitType,
            savedCount: t.totalSaved,
            masteredCount: t.masteredCount,
          })),
          matrix: (coverageStats.matrix ?? []).map((c) => ({
            levelCode: c.jlptLevel as ProficiencyLevelCode,
            knowledgeType: c.knowledgeType as KnowledgeUnitType,
            savedCount: c.totalSaved,
            masteredCount: c.masteredCount,
          })),
        };
      }
    } catch {
      // Giữ nguyên fallback nếu có lỗi
    }

    return {
      srsMetrics,
      dashboard: dashboardRes,
      profile: mapProfileGoal(profileRes),
      activeSubscription: mapActiveSubscription(subscriptionRes),
      recentQuizAttempts,
      recentFlashcardSessions,
    };
  },
};
