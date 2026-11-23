import {
  ShadowingAnalyticsDetailResponse,
  ShadowingAnalyticsPeriod,
  ShadowingHistoryItem,
} from "@/types/shadowing-analytics";

/**
 * Mock data for Shadowing Detail Analytics & History
 * Aligned with rakushu_db tables and LearnerShadowingProgressDto in learner-analytics.mock.ts
 */

export const MOCK_SHADOWING_HISTORY_ALL: ShadowingHistoryItem[] = [
  {
    attemptId: "att-sh-07",
    sessionId: "ses-sh-07",
    materialJapaneseName: "週末の予定を話す",
    materialName: "Kế hoạch cuối tuần",
    roleName: "Linh (Dev)",
    completedAt: "2026-11-20T18:50:00+07:00",
    durationSeconds: 190, // 3m 10s
    accuracyScore: 90.4,
    pitchScore: 85.9,
    overallScore: 88.2,
    assessmentType: "Automated",
  },
  {
    attemptId: "att-sh-06",
    sessionId: "ses-sh-06",
    materialJapaneseName: "電話応対の基本",
    materialName: "Kỹ năng nghe điện thoại cơ bản",
    roleName: "Tanaka (PM)",
    completedAt: "2026-11-18T20:15:00+07:00",
    durationSeconds: 245, // 4m 05s
    accuracyScore: 89.0,
    pitchScore: 84.3,
    overallScore: 86.7,
    assessmentType: "CuratorReevaluation",
  },
  {
    attemptId: "att-sh-05",
    sessionId: "ses-sh-05",
    materialJapaneseName: "日本企業での挨拶",
    materialName: "Chào hỏi trong công ty Nhật",
    roleName: "Kenji (Sub-leader)",
    completedAt: "2026-11-15T19:30:00+07:00",
    durationSeconds: 210, // 3m 30s
    accuracyScore: 86.2,
    pitchScore: 80.6,
    overallScore: 83.4,
    assessmentType: "Automated",
  },
  {
    attemptId: "att-sh-04",
    sessionId: "ses-sh-04",
    materialJapaneseName: "駅での道案内",
    materialName: "Hỏi đường tại nhà ga",
    roleName: "Sato (Passenger)",
    completedAt: "2026-11-12T21:00:00+07:00",
    durationSeconds: 260, // 4m 20s
    accuracyScore: 84.5,
    pitchScore: 75.8,
    overallScore: 80.1,
    assessmentType: "Automated",
  },
  {
    attemptId: "att-sh-03",
    sessionId: "ses-sh-03",
    materialJapaneseName: "会議のキックオフ",
    materialName: "Họp khởi động dự án",
    roleName: "Tanaka (PM)",
    completedAt: "2026-11-08T18:45:00+07:00",
    durationSeconds: 275, // 4m 35s
    accuracyScore: 82.0,
    pitchScore: 74.5,
    overallScore: 78.2,
    assessmentType: "CuratorReevaluation",
  },
  {
    attemptId: "att-sh-02",
    sessionId: "ses-sh-02",
    materialJapaneseName: "朝のニュース・天気予報",
    materialName: "Bản tin thời tiết sáng",
    roleName: "Yamada (Announcer)",
    completedAt: "2026-11-04T20:10:00+07:00",
    durationSeconds: 220, // 3m 40s
    accuracyScore: 79.4,
    pitchScore: 70.1,
    overallScore: 74.8,
    assessmentType: "Automated",
  },
  {
    attemptId: "att-sh-01",
    sessionId: "ses-sh-01",
    materialJapaneseName: "カフェでの注文",
    materialName: "Gọi món tại quán cà phê",
    roleName: "Linh (Customer)",
    completedAt: "2026-10-30T19:20:00+07:00",
    durationSeconds: 220, // 3m 40s
    accuracyScore: 76.0,
    pitchScore: 67.2,
    overallScore: 71.5,
    assessmentType: "Automated",
  },
  // Bài học thêm trong phạm vi "Tất cả" (lịch sử xa hơn)
  {
    attemptId: "att-sh-00",
    sessionId: "ses-sh-00",
    materialJapaneseName: "自己紹介の練習",
    materialName: "Luyện giới thiệu bản thân",
    roleName: "Linh (Newbie)",
    completedAt: "2026-10-15T19:00:00+07:00",
    durationSeconds: 195, // 3m 15s
    accuracyScore: 71.0,
    pitchScore: 61.8,
    overallScore: 66.4,
    assessmentType: "Automated",
  },
];

/**
 * Get Shadowing Analytics Detail Mock Response based on filter period
 */
export function getMockShadowingAnalytics(
  period: ShadowingAnalyticsPeriod = "30d"
): ShadowingAnalyticsDetailResponse {
  if (period === "7d") {
    // 7 ngày qua: lấy 3 bài gần nhất
    const history = MOCK_SHADOWING_HISTORY_ALL.slice(0, 3);
    const scoreTrend = [...history]
      .reverse()
      .map((item) => {
        const d = new Date(item.completedAt);
        const day = String(d.getDate()).padStart(2, "0");
        const month = String(d.getMonth() + 1).padStart(2, "0");
        return {
          date: `${day}/${month}`,
          overallScore: item.overallScore,
          accuracyScore: item.accuracyScore,
          pitchScore: item.pitchScore,
          materialName: item.materialJapaneseName
            ? `${item.materialJapaneseName} (${item.materialName})`
            : item.materialName,
          materialJapaneseName: item.materialJapaneseName,
          attemptId: item.attemptId,
        };
      });

    return {
      totalAttempts: 4,
      completedAttempts: 3,
      totalRecordedSeconds: 645, // ~10.7 phút
      completedLinesCount: 42,
      skippedLinesCount: 2,
      skipRatePercentage: 4.8, // 4.8% bỏ qua -> hoàn thành 95.2%
      averageOverallScore: 86.1,
      scoreTrend,
      history,
    };
  }

  if (period === "all") {
    // Tất cả: 8 bài hoàn thành, 3 bài hủy -> 11 bài
    const history = MOCK_SHADOWING_HISTORY_ALL;
    const scoreTrend = [...history]
      .reverse()
      .map((item) => {
        const d = new Date(item.completedAt);
        const day = String(d.getDate()).padStart(2, "0");
        const month = String(d.getMonth() + 1).padStart(2, "0");
        return {
          date: `${day}/${month}`,
          overallScore: item.overallScore,
          accuracyScore: item.accuracyScore,
          pitchScore: item.pitchScore,
          materialName: item.materialJapaneseName
            ? `${item.materialJapaneseName} (${item.materialName})`
            : item.materialName,
          materialJapaneseName: item.materialJapaneseName,
          attemptId: item.attemptId,
        };
      });

    const sumScore = history.reduce((acc, h) => acc + h.overallScore, 0);
    const avgScore = Number((sumScore / history.length).toFixed(1));
    const totalRecorded = history.reduce((acc, h) => acc + h.durationSeconds, 0);

    return {
      totalAttempts: 11,
      completedAttempts: 8,
      totalRecordedSeconds: totalRecorded,
      completedLinesCount: 165,
      skippedLinesCount: 13,
      skipRatePercentage: 7.4,
      averageOverallScore: avgScore,
      scoreTrend,
      history,
    };
  }

  // Mặc định: 30 ngày qua (khớp 100% với yêu cầu đề bài: 9 bài, 7 hoàn thành, 2 hủy, 27 phút, 80.4đ, 93.7%)
  const history = MOCK_SHADOWING_HISTORY_ALL.slice(0, 7);
  const scoreTrend = [...history]
    .reverse()
    .map((item) => {
      const d = new Date(item.completedAt);
      const day = String(d.getDate()).padStart(2, "0");
      const month = String(d.getMonth() + 1).padStart(2, "0");
      return {
        date: `${day}/${month}`,
        overallScore: item.overallScore,
        accuracyScore: item.accuracyScore,
        pitchScore: item.pitchScore,
        materialName: item.materialJapaneseName
          ? `${item.materialJapaneseName} (${item.materialName})`
          : item.materialName,
        materialJapaneseName: item.materialJapaneseName,
        attemptId: item.attemptId,
      };
    });

  return {
    totalAttempts: 9,
    completedAttempts: 7,
    totalRecordedSeconds: 1620, // 27 phút chính xác
    completedLinesCount: 105,
    skippedLinesCount: 7,
    skipRatePercentage: 6.3, // 105 câu đã đọc / 7 câu bỏ qua -> 93.7% hoàn thành
    averageOverallScore: 80.4,
    scoreTrend,
    history,
  };
}

export const MOCK_EMPTY_SHADOWING_DETAIL: ShadowingAnalyticsDetailResponse = {
  totalAttempts: 0,
  completedAttempts: 0,
  totalRecordedSeconds: 0,
  completedLinesCount: 0,
  skippedLinesCount: 0,
  skipRatePercentage: 0,
  averageOverallScore: 0,
  scoreTrend: [],
  history: [],
};
