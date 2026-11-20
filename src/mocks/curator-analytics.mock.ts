import {
  CuratorDashboardBundleDto,
  CuratorPeriodDays,
  OovTrendPointDto,
  ReportTrendPointDto,
  UrgentTaskItemDto,
} from "@/types/curator-analytics";

function daysOffsetIso(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split("T")[0];
}

function buildOovTrend(days: CuratorPeriodDays): OovTrendPointDto[] {
  const count = days === 7 ? 7 : days === 30 ? 15 : 24;
  const points: OovTrendPointDto[] = [];

  for (let i = count - 1; i >= 0; i--) {
    const step = Math.floor((days / count) * i);
    const date = daysOffsetIso(-step);
    const detected = 6 + ((i * 7 + 3) % 9);
    const approved = Math.max(1, Math.round(detected * (0.72 + (i % 5) * 0.04)));
    const filtered = Math.max(0, detected - approved - (i % 2));

    points.push({
      date,
      detectedCount: detected,
      approvedCount: approved,
      asrArtifactsFiltered: filtered,
    });
  }

  return points;
}

function buildReportsTrend(days: CuratorPeriodDays): ReportTrendPointDto[] {
  const weeks = days === 7 ? 4 : days === 30 ? 6 : 12;
  const list: ReportTrendPointDto[] = [];

  for (let i = weeks; i >= 1; i--) {
    const newReports = 5 + ((i * 3 + 2) % 7);
    const resolved = Math.max(2, Math.round(newReports * (0.8 + (i % 3) * 0.08)));
    list.push({
      periodLabel: `Tuần ${weeks - i + 1}`,
      newReportsCount: newReports,
      resolvedReportsCount: resolved,
    });
  }

  return list;
}

const MOCK_URGENT_TASKS: UrgentTaskItemDto[] = [
  {
    id: "task-rep-1024",
    type: "report",
    typeLabel: "Báo cáo phụ đề",
    title: "Sai đáp án ngân hàng câu hỏi N3 #Q-204",
    subtitle: "Câu ngữ pháp 「場合によっては」 · 5 học viên cùng upvote",
    priority: "high",
    createdAt: "2026-11-18T10:15:00Z",
    targetHref: "/curator/reports/REP-1024",
  },
  {
    id: "task-vid-042",
    type: "video",
    typeLabel: "Kiểm duyệt video",
    title: "ビジネスメールの基本マナー (Kỹ năng email công sở)",
    subtitle: "Whisper ASR đã xong · 42 câu thoại cần thẩm định Kuromoji",
    priority: "high",
    createdAt: "2026-11-18T08:30:00Z",
    targetHref: "/curator/videos",
  },
  {
    id: "task-oov-002",
    type: "oov",
    typeLabel: "Từ mới OOV",
    title: "Xác thực từ lóng: 「エモい」 (emoi)",
    subtitle: "Xuất hiện 28 lần trong các video Anime · Độ tin cậy AI: 96%",
    priority: "medium",
    createdAt: "2026-11-17T16:45:00Z",
    targetHref: "/curator/oov-queue",
  },
  {
    id: "task-shw-019",
    type: "shadowing",
    typeLabel: "Tái thẩm định nói",
    title: "Học viên Minh Anh yêu cầu chấm lại bài: 「カフェでの注文」",
    subtitle: "AI chấm 71.5đ · Học viên khiếu nại phát âm từ 「ホットコーヒー」",
    priority: "medium",
    createdAt: "2026-11-17T14:20:00Z",
    targetHref: "/curator/shadowing",
  },
  {
    id: "task-rep-1021",
    type: "report",
    typeLabel: "Báo cáo phụ đề",
    title: "Lệch mốc thời gian phân đoạn 04:12 video phỏng vấn",
    subtitle: "Phụ đề hiện sớm 1.8s so với giọng nói nhân vật",
    priority: "low",
    createdAt: "2026-11-16T19:00:00Z",
    targetHref: "/curator/reports",
  },
];

export function getMockCuratorAnalytics(days: CuratorPeriodDays): CuratorDashboardBundleDto {
  const periodMultiplier = days === 7 ? 0.35 : days === 30 ? 1 : 2.6;

  const totalDetected = Math.round(68 * periodMultiplier);
  const approvedCount = Math.round(52 * periodMultiplier);
  const rejectedCount = Math.round(10 * periodMultiplier);
  const inReviewCount = Math.max(3, Math.round(6 * periodMultiplier));

  return {
    periodDays: days,
    generatedAt: new Date().toISOString(),
    workload: {
      pendingVideosCount: 5,
      totalVideosUnderReview: 14,
      pendingOovCount: 12,
      highConfidenceOovCount: 8,
      pendingReportsCount: 4,
      urgentReportsCount: 2,
      pendingShadowingReevalCount: 6,
      draftQuestionsCount: 18,
    },
    oovAnalytics: {
      totalDetected,
      approvedCount,
      rejectedCount,
      inReviewCount,
      aiPrecisionRate: 91.5,
      trend: buildOovTrend(days),
      byCategory: [
        { categoryCode: "anime", categoryName: "Anime & Hoạt họa", count: Math.round(28 * periodMultiplier), percentage: 41.2, color: "#5B8267" },
        { categoryCode: "vlog", categoryName: "Đời sống & Vlog", count: Math.round(18 * periodMultiplier), percentage: 26.5, color: "#2E90D9" },
        { categoryCode: "gaming", categoryName: "Trò chơi & Esports", count: Math.round(10 * periodMultiplier), percentage: 14.7, color: "#E8A33D" },
        { categoryCode: "business", categoryName: "Thương mại & Công sở", count: Math.round(7 * periodMultiplier), percentage: 10.3, color: "#0D9488" },
        { categoryCode: "news", categoryName: "Thời sự & Tin tức", count: Math.round(5 * periodMultiplier), percentage: 7.3, color: "#64748B" },
      ],
    },
    reportsAnalytics: {
      totalReports: Math.round(36 * periodMultiplier),
      pendingReports: 4,
      resolvedReports: Math.round(30 * periodMultiplier),
      resolutionRate: 88.2,
      avgResolutionHours: 4.2,
      byCategory: [
        { code: "TimestampDesync", label: "Lệch mốc thời gian", count: Math.round(14 * periodMultiplier), percentage: 38.9, color: "#2E90D9" },
        { code: "Mistranslation", label: "Dịch nghĩa chưa chuẩn", count: Math.round(10 * periodMultiplier), percentage: 27.8, color: "#5B8267" },
        { code: "WrongKanji", label: "Sai chữ Hán / Kanji", count: Math.round(6 * periodMultiplier), percentage: 16.7, color: "#E8A33D" },
        { code: "WrongAnswerKey", label: "Đáp án câu hỏi Quiz", count: Math.round(4 * periodMultiplier), percentage: 11.1, color: "#E11D48" },
        { code: "Other", label: "Khác", count: Math.round(2 * periodMultiplier), percentage: 5.5, color: "#94A3B8" },
      ],
      trend: buildReportsTrend(days),
    },
    questionBankAnalytics: {
      totalActiveMeanings: 420,
      meaningsWithQuestions: 358,
      coverageRate: 85.2,
      totalQuestions: 780,
      publishedQuestions: 762,
      draftQuestions: 18,
      byQuestionType: [
        { typeCode: "WORD_TO_MEANING", typeName: "Từ vựng → Nghĩa", questionCount: 168, mediaEnrichedCount: 84, shareRate: 21.5 },
        { typeCode: "KANJI_TO_READING", typeName: "Kanji → Cách đọc", questionCount: 142, mediaEnrichedCount: 0, shareRate: 18.2 },
        { typeCode: "READING_TO_KANJI", typeName: "Cách đọc → Kanji", questionCount: 118, mediaEnrichedCount: 0, shareRate: 15.1 },
        { typeCode: "TYPE_READING", typeName: "Gõ cách đọc Kana", questionCount: 110, mediaEnrichedCount: 20, shareRate: 14.1 },
        { typeCode: "TEXT_CLOZE", typeName: "Điền từ vào câu", questionCount: 96, mediaEnrichedCount: 15, shareRate: 12.3 },
        { typeCode: "VIDEO_CLOZE", typeName: "Điền từ theo Video", questionCount: 82, mediaEnrichedCount: 82, shareRate: 10.5 },
        { typeCode: "AUDIO_DICTATION", typeName: "Nghe chép chính tả", questionCount: 64, mediaEnrichedCount: 64, shareRate: 8.3 },
      ],
    },
    shadowingAnalytics: {
      totalAssessedAttempts: 124,
      curatorReevaluatedCount: 22,
      automatedOnlyCount: 102,
      scoreComparison: [
        { metricKey: "overall", metricLabel: "Tổng điểm", automatedAvg: 81.6, curatorAvg: 78.4, gap: 3.2 },
        { metricKey: "accuracy", metricLabel: "Độ chính xác", automatedAvg: 84.8, curatorAvg: 83.1, gap: 1.7 },
        { metricKey: "pitch", metricLabel: "Ngữ điệu Pitch", automatedAvg: 78.2, curatorAvg: 73.6, gap: 4.6 },
      ],
      recommendationNote: "AI có xu hướng chấm rộng lượng hơn Curator ở tiêu chí Pitch (+4.6đ). Khuyến nghị siết chặt ngưỡng DTW (Dynamic Time Warping) cho các âm rơi cuối câu.",
    },
    urgentTasks: MOCK_URGENT_TASKS,
  };
}
