import {
  ActiveSubscriptionDto,
  AnalyticsPeriodDays,
  DailyReviewHeatmapPointDto,
  LearnerAnalyticsBundle,
  LearnerDashboardDto,
  LearnerProfileGoalDto,
  LearnerShadowingProgressDto,
  QuestionTypeDiagnosticDto,
  RecentFlashcardSessionDto,
  RecentQuizAttemptDto,
  SrsMetricsDto,
  UpcomingDueForecastPointDto,
} from "@/types/learner-analytics";

function formatLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function daysOffsetIsoDate(offsetDays: number): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  return formatLocalIsoDate(d);
}

function daysOffsetIsoTimestamp(offsetDays: number, hour: number, minute: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

/**
 * Deterministic 90-day SRS review heatmap ending today.
 * Guarantees 12-day active current streak and successCount <= reviewCount.
 */
function buildDailyReviewHeatmap(): DailyReviewHeatmapPointDto[] {
  const points: DailyReviewHeatmapPointDto[] = [];
  for (let i = 89; i >= 0; i--) {
    const date = daysOffsetIsoDate(-i);
    // Guarantee unbroken 12-day streak up to today
    if (i < 12) {
      const reviewCount = 24 + ((i * 11 + 7) % 34);
      const retentionRatio = 0.84 + ((i * 3) % 12) / 100;
      const successCount = Math.min(reviewCount, Math.round(reviewCount * retentionRatio));
      points.push({ date, reviewCount, successCount });
      continue;
    }

    // Occasional rest days before current streak
    const seed = (i * 17 + 13) % 19;
    if (seed === 0 || seed === 5 || seed === 11) {
      points.push({ date, reviewCount: 0, successCount: 0 });
      continue;
    }

    const reviewCount = 8 + ((i * 23 + 5) % 52);
    const retentionRatio = 0.78 + ((i * 7) % 18) / 100;
    const successCount = Math.min(reviewCount, Math.round(reviewCount * retentionRatio));
    points.push({ date, reviewCount, successCount });
  }
  return points;
}

/**
 * Deterministic 14-day upcoming due forecast starting from today.
 */
function buildUpcomingDueForecast(): UpcomingDueForecastPointDto[] {
  const baseCounts = [28, 22, 34, 19, 15, 27, 31, 14, 18, 25, 12, 16, 21, 9];
  return baseCounts.map((dueCount, idx) => ({
    date: daysOffsetIsoDate(idx),
    dueCount,
  }));
}

export const MOCK_PROFILE_GOAL: LearnerProfileGoalDto = {
  fullName: "Minh Anh",
  dailyLearningMinutes: 30,
  sessionDurationMinutes: 15,
  levelCode: "N3",
  levelName: "Trung cấp N3",
};

export const MOCK_SRS_METRICS: SrsMetricsDto = {
  totalDueCount: 38,
  dueTodayCount: 28,
  overdueCount: 10,
  totalActiveWords: 420,
  trueRetentionRate: 88.4,
  successfulReviewsLast30Days: 912,
  totalReviewsLast30Days: 1032,
  leechCount: 14,
  masteryRate: 44.3,
  masteredWordsCount: 186,
};

export const MOCK_ACTIVE_SUBSCRIPTION: ActiveSubscriptionDto = {
  id: "sub-manabu-001",
  status: "Active",
  startAt: daysOffsetIsoTimestamp(-19, 9, 0),
  endAt: daysOffsetIsoTimestamp(11, 23, 59),
  plan: {
    code: "MANABU",
    name: "Manabu",
    japaneseName: "学ぶ",
    billingCycle: "Monthly",
  },
  usages: [
    {
      id: "usage-video",
      featureCode: "VIDEO",
      featureName: "Nhập video phân tích",
      usedValue: 11,
      maxValue: 20,
      isOverLimit: false,
      periodStart: daysOffsetIsoTimestamp(-19, 0, 0),
      periodEnd: daysOffsetIsoTimestamp(11, 23, 59),
    },
    {
      id: "usage-chat",
      featureCode: "CHAT",
      featureName: "Hỏi đáp ngữ cảnh AI",
      usedValue: 84,
      maxValue: 100,
      isOverLimit: false,
      periodStart: daysOffsetIsoTimestamp(-19, 0, 0),
      periodEnd: daysOffsetIsoTimestamp(11, 23, 59),
    },
    {
      id: "usage-quiz",
      featureCode: "QUIZ",
      featureName: "Tạo bài kiểm tra Quiz",
      usedValue: 32,
      maxValue: 30,
      isOverLimit: true,
      periodStart: daysOffsetIsoTimestamp(-19, 0, 0),
      periodEnd: daysOffsetIsoTimestamp(11, 23, 59),
    },
    {
      id: "usage-character",
      featureCode: "CHARACTER",
      featureName: "Ký tự phân tích phụ đề",
      usedValue: 14200,
      maxValue: 30000,
      isOverLimit: false,
      periodStart: daysOffsetIsoTimestamp(-19, 0, 0),
      periodEnd: daysOffsetIsoTimestamp(11, 23, 59),
    },
  ],
};

export const MOCK_RECENT_QUIZ_ATTEMPTS: RecentQuizAttemptDto[] = [
  {
    id: "qa-101",
    mode: "SrsReview",
    status: "Completed",
    score: 90,
    totalItems: 20,
    answeredItems: 20,
    correctItems: 18,
    createdAt: daysOffsetIsoTimestamp(0, 8, 15),
    completedAt: daysOffsetIsoTimestamp(0, 8, 24),
  },
  {
    id: "qa-102",
    mode: "PracticeAll",
    status: "Completed",
    score: 75,
    totalItems: 16,
    answeredItems: 16,
    correctItems: 12,
    createdAt: daysOffsetIsoTimestamp(-1, 20, 10),
    completedAt: daysOffsetIsoTimestamp(-1, 20, 21),
  },
  {
    id: "qa-103",
    mode: "SrsReview",
    status: "Canceled",
    score: null,
    totalItems: 15,
    answeredItems: 4,
    correctItems: null,
    createdAt: daysOffsetIsoTimestamp(-2, 14, 5),
    completedAt: null,
  },
  {
    id: "qa-104",
    mode: "SrsReview",
    status: "Completed",
    score: 85,
    totalItems: 20,
    answeredItems: 20,
    correctItems: 17,
    createdAt: daysOffsetIsoTimestamp(-3, 19, 30),
    completedAt: daysOffsetIsoTimestamp(-3, 19, 41),
  },
  {
    id: "qa-105",
    mode: "PracticeAll",
    status: "Expired",
    score: null,
    totalItems: 10,
    answeredItems: 6,
    correctItems: null,
    createdAt: daysOffsetIsoTimestamp(-5, 11, 0),
    completedAt: null,
  },
];

export const MOCK_RECENT_FLASHCARD_SESSIONS: RecentFlashcardSessionDto[] = [
  {
    id: "fc-201",
    status: "Completed",
    totalItems: 25,
    completedItems: 25,
    createdAt: daysOffsetIsoTimestamp(0, 7, 40),
    completedAt: daysOffsetIsoTimestamp(0, 7, 52),
  },
  {
    id: "fc-202",
    status: "Completed",
    totalItems: 20,
    completedItems: 20,
    createdAt: daysOffsetIsoTimestamp(-1, 21, 5),
    completedAt: daysOffsetIsoTimestamp(-1, 21, 16),
  },
  {
    id: "fc-203",
    status: "InProgress",
    totalItems: 18,
    completedItems: 9,
    createdAt: daysOffsetIsoTimestamp(-2, 12, 30),
    completedAt: null,
  },
  {
    id: "fc-204",
    status: "Canceled",
    totalItems: 15,
    completedItems: 3,
    createdAt: daysOffsetIsoTimestamp(-3, 9, 15),
    completedAt: null,
  },
  {
    id: "fc-205",
    status: "Completed",
    totalItems: 30,
    completedItems: 30,
    createdAt: daysOffsetIsoTimestamp(-4, 20, 0),
    completedAt: daysOffsetIsoTimestamp(-4, 20, 17),
  },
];

export const MOCK_EMPTY_SHADOWING: LearnerShadowingProgressDto = {
  totalAttempts: 0,
  assessedAttempts: 0,
  cancelledAttempts: 0,
  totalRecordedSeconds: 0,
  totalLinesSubmitted: 0,
  skippedLinesCount: 0,
  skipRate: 0,
  averageOverallScore: null,
  averageAccuracyScore: null,
  averagePitchSimilarityScore: null,
  scoreTrend: [],
};

function buildPopulatedShadowing(days: AnalyticsPeriodDays): LearnerShadowingProgressDto {
  const allPoints: LearnerShadowingProgressDto["scoreTrend"] = [
    {
      attemptId: "sh-01",
      completedAt: daysOffsetIsoTimestamp(-26, 19, 20),
      materialName: "カフェでの注文 (Gọi món tại quán cà phê)",
      assessmentType: "Automated",
      overallScore: 71.5,
      accuracyScore: 76.0,
      pitchSimilarityScore: 67.2,
    },
    {
      attemptId: "sh-02",
      completedAt: daysOffsetIsoTimestamp(-21, 20, 10),
      materialName: "朝のニュース・天気予報 (Bản tin thời tiết sáng)",
      assessmentType: "Automated",
      overallScore: 74.8,
      accuracyScore: 79.4,
      pitchSimilarityScore: 70.1,
    },
    {
      attemptId: "sh-03",
      completedAt: daysOffsetIsoTimestamp(-17, 18, 45),
      materialName: "会議のキックオフ (Họp khởi động dự án)",
      assessmentType: "CuratorReevaluation",
      overallScore: 78.2,
      accuracyScore: 82.0,
      pitchSimilarityScore: 74.5,
    },
    {
      attemptId: "sh-04",
      completedAt: daysOffsetIsoTimestamp(-12, 21, 0),
      materialName: "駅での道案内 (Hỏi đường tại nhà ga)",
      assessmentType: "Automated",
      overallScore: 80.1,
      accuracyScore: 84.5,
      pitchSimilarityScore: 75.8,
    },
    {
      attemptId: "sh-05",
      completedAt: daysOffsetIsoTimestamp(-6, 19, 30),
      materialName: "日本企業での挨拶 (Chào hỏi trong công ty Nhật)",
      assessmentType: "Automated",
      overallScore: 83.4,
      accuracyScore: 86.2,
      pitchSimilarityScore: 80.6,
    },
    {
      attemptId: "sh-06",
      completedAt: daysOffsetIsoTimestamp(-3, 20, 15),
      materialName: "電話応対の基本 (Kỹ năng nghe điện thoại cơ bản)",
      assessmentType: "CuratorReevaluation",
      overallScore: 86.7,
      accuracyScore: 89.0,
      pitchSimilarityScore: 84.3,
    },
    {
      attemptId: "sh-07",
      completedAt: daysOffsetIsoTimestamp(-1, 18, 50),
      materialName: "週末の予定を話す (Trò chuyện kế hoạch cuối tuần)",
      assessmentType: "Automated",
      overallScore: 88.2,
      accuracyScore: 90.4,
      pitchSimilarityScore: 85.9,
    },
  ];

  const filteredPoints =
    days === 7
      ? allPoints.slice(-3)
      : days === 30
      ? allPoints
      : [
          {
            attemptId: "sh-00",
            completedAt: daysOffsetIsoTimestamp(-52, 19, 0),
            materialName: "自己紹介の練習 (Luyện giới thiệu bản thân)",
            assessmentType: "Automated" as const,
            overallScore: 66.4,
            accuracyScore: 71.0,
            pitchSimilarityScore: 61.8,
          },
          ...allPoints,
        ];

  const assessedAttempts = filteredPoints.length;
  const cancelledAttempts = days === 7 ? 1 : days === 30 ? 2 : 3;
  const totalAttempts = assessedAttempts + cancelledAttempts;
  const totalRecordedSeconds = days === 7 ? 640 : days === 30 ? 1620 : 2190;
  const totalLinesSubmitted = days === 7 ? 42 : days === 30 ? 112 : 148;
  const skippedLinesCount = days === 7 ? 2 : days === 30 ? 7 : 11;
  const skipRate = Number(((skippedLinesCount / totalLinesSubmitted) * 100).toFixed(1));

  const avg = (getter: (p: (typeof filteredPoints)[number]) => number) =>
    Number(
      (filteredPoints.reduce((acc, p) => acc + getter(p), 0) / assessedAttempts).toFixed(1)
    );

  return {
    totalAttempts,
    assessedAttempts,
    cancelledAttempts,
    totalRecordedSeconds,
    totalLinesSubmitted,
    skippedLinesCount,
    skipRate,
    averageOverallScore: avg((p) => p.overallScore),
    averageAccuracyScore: avg((p) => p.accuracyScore),
    averagePitchSimilarityScore: avg((p) => p.pitchSimilarityScore),
    scoreTrend: filteredPoints,
  };
}

function buildQuestionTypeDiagnostics(days: AnalyticsPeriodDays): QuestionTypeDiagnosticDto[] {
  const scale = days === 7 ? 0.35 : days === 30 ? 1 : 2.4;
  const shift = days === 7 ? 2.1 : days === 30 ? 0 : -1.8;

  const base: QuestionTypeDiagnosticDto[] = [
    {
      questionTypeCode: "WORD_TO_MEANING",
      questionTypeName: "Từ vựng → Nghĩa",
      answeredCount: Math.round(92 * scale),
      accuracyRate: Number(Math.min(98, 91.2 + shift).toFixed(1)),
      avgTimeSpentSeconds: 9.4,
      expectedDurationSeconds: 15,
    },
    {
      questionTypeCode: "KANJI_TO_READING",
      questionTypeName: "Kanji → Cách đọc",
      answeredCount: Math.round(78 * scale),
      accuracyRate: Number(Math.min(96, 84.6 + shift).toFixed(1)),
      avgTimeSpentSeconds: 12.1,
      expectedDurationSeconds: 15,
    },
    {
      questionTypeCode: "READING_TO_KANJI",
      questionTypeName: "Cách đọc → Kanji",
      answeredCount: Math.round(64 * scale),
      accuracyRate: Number(Math.max(58, 66.8 + shift).toFixed(1)),
      avgTimeSpentSeconds: 16.4,
      expectedDurationSeconds: 15,
    },
    {
      questionTypeCode: "TYPE_READING",
      questionTypeName: "Gõ cách đọc Kana",
      answeredCount: Math.round(58 * scale),
      accuracyRate: Number(Math.min(94, 79.3 + shift).toFixed(1)),
      avgTimeSpentSeconds: 18.2,
      expectedDurationSeconds: 20,
    },
    {
      questionTypeCode: "TEXT_CLOZE",
      questionTypeName: "Điền từ vào câu",
      answeredCount: Math.round(52 * scale),
      accuracyRate: Number(Math.min(92, 76.5 + shift).toFixed(1)),
      avgTimeSpentSeconds: 26.8,
      expectedDurationSeconds: 30,
    },
    {
      questionTypeCode: "VIDEO_CLOZE",
      questionTypeName: "Điền từ theo Video",
      answeredCount: Math.round(44 * scale),
      accuracyRate: Number(Math.min(90, 74.2 + shift).toFixed(1)),
      avgTimeSpentSeconds: 38.5,
      expectedDurationSeconds: 45,
    },
    {
      questionTypeCode: "AUDIO_DICTATION",
      questionTypeName: "Nghe chép chính tả",
      answeredCount: Math.round(36 * scale),
      accuracyRate: Number(Math.max(54, 62.4 + shift).toFixed(1)),
      avgTimeSpentSeconds: 48.2,
      expectedDurationSeconds: 45,
    },
  ];

  return base;
}

export function buildMockDashboard(
  days: AnalyticsPeriodDays,
  options?: { emptyShadowing?: boolean }
): LearnerDashboardDto {
  const periodFactor = days === 7 ? 0.3 : days === 30 ? 1 : 2.5;
  const srsCompleted = Math.max(4, Math.round(18 * periodFactor));
  const practiceCompleted = Math.max(2, Math.round(9 * periodFactor));

  const fcEasy = Math.round(198 * periodFactor);
  const fcHard = Math.round(64 * periodFactor);
  const fcForgot = Math.round(28 * periodFactor);

  return {
    periodDays: days,
    generatedAt: new Date().toISOString(),
    f1VideoStats: {
      personalVideos: {
        totalUploaded: 4,
        readyCount: 3,
        processingCount: 1,
        rejectedCount: 0,
        totalDurationSeconds: 2730,
        recentVideos: [
          {
            id: "90000000-0000-0000-0000-000000000001",
            title: "IT Daily Standup Meeting Jp",
            duration: "00:12:15",
            status: "Ready",
            categoryName: "Learning & Development",
            themeColor: "#FF5733",
            createdAt: "2026-11-18T10:00:00Z",
          },
          {
            id: "90000000-0000-0000-0000-000000000002",
            title: "Client Requirements Review",
            duration: "00:15:00",
            status: "Ready",
            categoryName: "Business & Finance",
            themeColor: "#5B8267",
            createdAt: "2026-11-19T14:30:00Z",
          },
          {
            id: "90000000-0000-0000-0000-000000000003",
            title: "Bug Triage & QA Discussion",
            duration: "00:18:15",
            status: "Processing",
            categoryName: "Learning & Development",
            themeColor: "#2E90D9",
            createdAt: "2026-11-20T08:15:00Z",
          },
        ],
        customSeriesCount: 2,
      },
      vocabularyHarvested: {
        totalWordsFromVideo: 57,
        percentageOfTotalSavedWords: 85.1,
        byCategory: [
          { categoryName: "Learning & Development", wordCount: 32, themeColor: "#FF5733" },
          { categoryName: "Business & Finance", wordCount: 18, themeColor: "#5B8267" },
          { categoryName: "Culture & Society", wordCount: 7, themeColor: "#E8A33D" },
        ],
      },
      comprehensionReadiness: {
        targetLevelCode: "N3",
        targetLevelName: "Trung cấp N3",
        knownWordsInLevel: 26,
        totalWordsInReadyVideos: 189,
        readinessPercentage: 82.1,
      },
    },
    srsAnalytics: {
      currentStreakDays: 12,
      longestStreakDays: 21,
      maturityBreakdown: {
        newCount: 46,
        learningCount: 74,
        youngCount: 114,
        masteredCount: 186,
        leechCount: 14,
      },
      dailyReviewHeatmap: buildDailyReviewHeatmap(),
      upcomingDueForecast: buildUpcomingDueForecast(),
    },
    knowledgeCoverage: {
      byProficiencyLevel: [
        { levelCode: "N5", levelName: "Sơ cấp N5", savedCount: 0, masteredCount: 0, masteryRate: 0 },
        { levelCode: "N4", levelName: "Sơ trung cấp N4", savedCount: 7, masteredCount: 0, masteryRate: 0 },
        { levelCode: "N3", levelName: "Trung cấp N3", savedCount: 38, masteredCount: 4, masteryRate: 10.5 },
        { levelCode: "N2", levelName: "Trung cao cấp N2", savedCount: 12, masteredCount: 0, masteryRate: 0 },
        { levelCode: "N1", levelName: "Cao cấp N1", savedCount: 0, masteredCount: 0, masteryRate: 0 },
      ],
      byKnowledgeType: [
        { knowledgeType: "Word", savedCount: 24, masteredCount: 1 },
        { knowledgeType: "Grammar", savedCount: 5, masteredCount: 1 },
        { knowledgeType: "Collocation", savedCount: 13, masteredCount: 1 },
        { knowledgeType: "Terminology", savedCount: 14, masteredCount: 1 },
        { knowledgeType: "ProperNoun", savedCount: 1, masteredCount: 0 },
      ],
      matrix: [
        // N5 (0)
        { levelCode: "N5", knowledgeType: "Word", savedCount: 0, masteredCount: 0 },
        { levelCode: "N5", knowledgeType: "Grammar", savedCount: 0, masteredCount: 0 },
        { levelCode: "N5", knowledgeType: "Collocation", savedCount: 0, masteredCount: 0 },
        { levelCode: "N5", knowledgeType: "Terminology", savedCount: 0, masteredCount: 0 },
        { levelCode: "N5", knowledgeType: "ProperNoun", savedCount: 0, masteredCount: 0 },
        // N4 (7 saved, 0 mastered)
        { levelCode: "N4", knowledgeType: "Word", savedCount: 4, masteredCount: 0 },
        { levelCode: "N4", knowledgeType: "Grammar", savedCount: 1, masteredCount: 0 },
        { levelCode: "N4", knowledgeType: "Collocation", savedCount: 1, masteredCount: 0 },
        { levelCode: "N4", knowledgeType: "Terminology", savedCount: 0, masteredCount: 0 },
        { levelCode: "N4", knowledgeType: "ProperNoun", savedCount: 1, masteredCount: 0 },
        // N3 (38 saved, 4 mastered)
        { levelCode: "N3", knowledgeType: "Word", savedCount: 15, masteredCount: 1 },
        { levelCode: "N3", knowledgeType: "Grammar", savedCount: 4, masteredCount: 1 },
        { levelCode: "N3", knowledgeType: "Collocation", savedCount: 10, masteredCount: 1 },
        { levelCode: "N3", knowledgeType: "Terminology", savedCount: 9, masteredCount: 1 },
        { levelCode: "N3", knowledgeType: "ProperNoun", savedCount: 0, masteredCount: 0 },
        // N2 (12 saved, 0 mastered)
        { levelCode: "N2", knowledgeType: "Word", savedCount: 5, masteredCount: 0 },
        { levelCode: "N2", knowledgeType: "Grammar", savedCount: 0, masteredCount: 0 },
        { levelCode: "N2", knowledgeType: "Collocation", savedCount: 2, masteredCount: 0 },
        { levelCode: "N2", knowledgeType: "Terminology", savedCount: 5, masteredCount: 0 },
        { levelCode: "N2", knowledgeType: "ProperNoun", savedCount: 0, masteredCount: 0 },
        // N1 (0)
        { levelCode: "N1", knowledgeType: "Word", savedCount: 0, masteredCount: 0 },
        { levelCode: "N1", knowledgeType: "Grammar", savedCount: 0, masteredCount: 0 },
        { levelCode: "N1", knowledgeType: "Collocation", savedCount: 0, masteredCount: 0 },
        { levelCode: "N1", knowledgeType: "Terminology", savedCount: 0, masteredCount: 0 },
        { levelCode: "N1", knowledgeType: "ProperNoun", savedCount: 0, masteredCount: 0 },
      ],
    },
    practicePerformance: {
      quizSummary: {
        totalCompletedAttempts: srsCompleted + practiceCompleted,
        averageScore: days === 7 ? 84.5 : days === 30 ? 81.8 : 79.4,
        byMode: [
          {
            mode: "SrsReview",
            completedCount: srsCompleted,
            averageScore: days === 7 ? 86.2 : days === 30 ? 83.4 : 81.1,
          },
          {
            mode: "PracticeAll",
            completedCount: practiceCompleted,
            averageScore: days === 7 ? 80.5 : days === 30 ? 78.6 : 76.2,
          },
        ],
      },
      quizScoreTrend: [
        { date: daysOffsetIsoDate(-6), mode: "SrsReview", attemptCount: 2, averageScore: 78 },
        { date: daysOffsetIsoDate(-5), mode: "PracticeAll", attemptCount: 1, averageScore: 74 },
        { date: daysOffsetIsoDate(-3), mode: "SrsReview", attemptCount: 2, averageScore: 85 },
        { date: daysOffsetIsoDate(-1), mode: "PracticeAll", attemptCount: 1, averageScore: 75 },
        { date: daysOffsetIsoDate(0), mode: "SrsReview", attemptCount: 1, averageScore: 90 },
      ],
      byQuestionType: buildQuestionTypeDiagnostics(days),
      flashcardSummary: {
        completedSessions: Math.max(5, Math.round(22 * periodFactor)),
        totalReviewedCards: fcEasy + fcHard + fcForgot,
        ratingDistribution: {
          Forgot: fcForgot,
          Hard: fcHard,
          Easy: fcEasy,
        },
      },
    },
    shadowingProgress: options?.emptyShadowing
      ? MOCK_EMPTY_SHADOWING
      : buildPopulatedShadowing(days),
  };
}

export function getMockLearnerAnalytics(
  days: AnalyticsPeriodDays,
  options?: { emptyShadowing?: boolean }
): LearnerAnalyticsBundle {
  return {
    srsMetrics: MOCK_SRS_METRICS,
    dashboard: buildMockDashboard(days, options),
    profile: MOCK_PROFILE_GOAL,
    activeSubscription: MOCK_ACTIVE_SUBSCRIPTION,
    recentQuizAttempts: MOCK_RECENT_QUIZ_ATTEMPTS,
    recentFlashcardSessions: MOCK_RECENT_FLASHCARD_SESSIONS,
  };
}
