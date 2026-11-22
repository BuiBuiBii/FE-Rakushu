import {
  CuratorReportSummaryDto,
  CuratorReportDetailDto,
  TargetType,
  ReportStatus,
} from "@/types/curation";

/**
 * Danh sách 12 báo cáo mẫu chất lượng cao cho Ban Giám tuyển (Curator)
 * Đại diện đầy đủ cho 3 đối tượng (LearningUnit, BankQuestion, TranscriptSegment)
 * và 3 trạng thái xử lý (Pending, InReview, Resolved).
 */
export const MOCK_CURATOR_REPORTS: CuratorReportSummaryDto[] = [
  {
    id: "REP-1024",
    reportId: "REP-1024",
    targetType: "BankQuestion",
    targetId: "2000000000000001",
    targetTitle: "Quiz N3 #Q-204 · Phân biệt ngữ pháp 「場合によっては」",
    category: "WrongAnswerKey",
    status: "Pending",
    reportCount: 5,
    createdAt: "2026-11-22T08:30:00.000Z",
    resolvedAt: null,
  },
  {
    id: "REP-1023",
    reportId: "REP-1023",
    targetType: "LearningUnit",
    targetId: "LU-77402",
    targetTitle: "Video Quy trình IT Nhật Bản · Cụm từ 「システム開発」 (01:25)",
    category: "IncorrectMatching",
    status: "InReview",
    reportCount: 3,
    createdAt: "2026-11-22T09:15:00.000Z",
    resolvedAt: null,
  },
  {
    id: "REP-1019",
    reportId: "REP-1019",
    targetType: "TranscriptSegment",
    targetId: "VOCAB-9921",
    targetTitle: "Kính ngữ Business · Câu 「日程を変更することも可能です」 (02:25)",
    category: "Mistranslation",
    status: "InReview",
    reportCount: 4,
    createdAt: "2026-11-22T10:00:00.000Z",
    resolvedAt: null,
  },
  {
    id: "REP-1011",
    reportId: "REP-1011",
    targetType: "LearningUnit",
    targetId: "LU-88001",
    targetTitle: "Video Kính ngữ nhập môn N4 · Khẩu hình câu 「よろしくお願いいたします」 (02:40)",
    category: "AudioVideoSync",
    status: "Resolved",
    reportCount: 3,
    createdAt: "2026-11-21T07:00:00.000Z",
    resolvedAt: "2026-11-21T09:30:00.000Z", // 2.5 giờ
  },
  {
    id: "REP-1008",
    reportId: "REP-1008",
    targetType: "TranscriptSegment",
    targetId: "TS-4410",
    targetTitle: "Video Trò chuyện VTuber #42 · Tiếng lóng giới trẻ 「草生える」 (01:22)",
    category: "Mistranslation",
    status: "Pending",
    reportCount: 12,
    createdAt: "2026-11-22T11:20:00.000Z",
    resolvedAt: null,
  },
  {
    id: "REP-1005",
    reportId: "REP-1005",
    targetType: "LearningUnit",
    targetId: "LU-0108",
    targetTitle: "Vlog dạo phố Shibuya · Phụ đề câu 「ワンチャン明日雨降らないかもね」 (02:25)",
    category: "SubtitleTranslationError",
    status: "InReview",
    reportCount: 6,
    createdAt: "2026-11-22T12:00:00.000Z",
    resolvedAt: null,
  },
  {
    id: "REP-1002",
    reportId: "REP-1002",
    targetType: "LearningUnit",
    targetId: "LU-0204",
    targetTitle: "Video Phỏng vấn Shinsotsu · Chữ Hán 「気配り」 viết nhầm thành 「気割」 (03:30)",
    category: "Typo",
    status: "Resolved",
    reportCount: 2,
    createdAt: "2026-11-20T10:00:00.000Z",
    resolvedAt: "2026-11-20T12:15:00.000Z", // 2.25 giờ
  },
  {
    id: "REP-0998",
    reportId: "REP-0998",
    targetType: "TranscriptSegment",
    targetId: "TS-0089",
    targetTitle: "Video Review Anime Mùa Thu · Tiếng lóng Otaku 「沼る」 (05:54)",
    category: "Mistranslation",
    status: "Resolved",
    reportCount: 8,
    createdAt: "2026-11-20T13:00:00.000Z",
    resolvedAt: "2026-11-20T16:00:00.000Z", // 3.0 giờ
  },
  {
    id: "REP-0995",
    reportId: "REP-0995",
    targetType: "BankQuestion",
    targetId: "2000000000000018",
    targetTitle: "Ngân hàng câu hỏi N2 #Q-189 · Mẫu câu 「～に際して」 và 「～にあたって」",
    category: "WrongAnswerKey",
    status: "Resolved",
    reportCount: 4,
    createdAt: "2026-11-19T08:30:00.000Z",
    resolvedAt: "2026-11-19T11:45:00.000Z", // 3.25 giờ
  },
  {
    id: "REP-0991",
    reportId: "REP-0991",
    targetType: "BankQuestion",
    targetId: "2000000000000025",
    targetTitle: "Ngân hàng câu hỏi N4 #Q-056 · Cách dùng trợ từ 「で」 chỉ nơi chốn hành động",
    category: "GrammarError",
    status: "Resolved",
    reportCount: 2,
    createdAt: "2026-11-19T14:00:00.000Z",
    resolvedAt: "2026-11-19T17:30:00.000Z", // 3.5 giờ
  },
  {
    id: "REP-0988",
    reportId: "REP-0988",
    targetType: "LearningUnit",
    targetId: "LU-0301",
    targetTitle: "Video Tin tức NHK Easy · Đơn vị từ vựng 「円安」 (Yên giảm giá) (01:10)",
    category: "IncorrectMatching",
    status: "Resolved",
    reportCount: 1,
    createdAt: "2026-11-18T09:00:00.000Z",
    resolvedAt: "2026-11-18T11:30:00.000Z", // 2.5 giờ
  },
  {
    id: "REP-0985",
    reportId: "REP-0985",
    targetType: "BankQuestion",
    targetId: "2000000000000033",
    targetTitle: "Ngân hàng câu hỏi N1 #Q-312 · Thành ngữ 4 chữ 四字熟語 「一期一会」",
    category: "WrongAnswerKey",
    status: "Pending",
    reportCount: 3,
    createdAt: "2026-11-22T13:45:00.000Z",
    resolvedAt: null,
  },
];

/**
 * Tạo chi tiết báo cáo mẫu để phục vụ xem thử trang /curator/reports/[id]
 */
export function getMockCuratorReportDetail(id: string): CuratorReportDetailDto {
  const summary =
    MOCK_CURATOR_REPORTS.find((r) => r.id === id || r.reportId === id) ||
    MOCK_CURATOR_REPORTS[0];

  const isQuiz = summary.targetType === "BankQuestion";
  const isVideo = summary.targetType === "LearningUnit" || summary.targetType === "TranscriptSegment";

  return {
    id: summary.id,
    reportId: summary.id,
    targetType: summary.targetType,
    targetId: summary.targetId,
    category: summary.category,
    status: summary.status,
    reportCount: summary.reportCount,
    curatorNotes: summary.status === "Resolved" ? "Đã kiểm tra đối chiếu ngữ cảnh và cập nhật bản dịch chuẩn." : null,
    createdAt: summary.createdAt,
    resolvedAt: summary.resolvedAt,
    feedbacks: [
      {
        id: "fb-1",
        userId: "user-101",
        userName: "Trần Bảo Nam (JLPT N3)",
        learnerFeedback: "Phần này theo em giải thích chưa rõ ràng hoặc đáp án có sự nhầm lẫn với cấu trúc tương tự.",
        createdAt: summary.createdAt,
      },
      {
        id: "fb-2",
        userId: "user-102",
        userName: "Nguyễn Thị Hương (JLPT N2)",
        learnerFeedback: "Em đồng ý với bạn trên, mong ban biên tập xem lại ngữ cảnh câu thoại này.",
        createdAt: summary.createdAt,
      },
    ],
    questionContext: isQuiz
      ? {
          id: summary.targetId,
          questionId: summary.targetId,
          question: summary.targetTitle || "Từ/ngữ pháp này có ý nghĩa gì trong câu?",
          questionTitle: summary.targetTitle || "Từ/ngữ pháp này có ý nghĩa gì trong câu?",
          questionTypeCode: "SINGLE_CHOICE",
          answers: [
            "A. Tùy theo hoàn cảnh, đôi lúc...",
            "B. Nếu có điều gì xảy ra...",
            "C. Nhất định phải hoàn thành...",
            "D. Không bao giờ xảy ra...",
          ],
          correctAnswer: "A",
          explanation: "場合によっては (Baai ni yotte wa) diễn đạt ý nghĩa: Tùy từng trường hợp/hoàn cảnh cụ thể.",
          expression: "場合によっては",
          reading: "ばあいによっては",
          meaning: "Tùy trường hợp",
          isActive: true,
        }
      : null,
    videoContext: isVideo
      ? {
          learningUnitId: summary.targetId,
          videoId: "vid-sample-01",
          videoTitle: summary.targetTitle || "Video bài học tiếng Nhật thực tế",
          videoDurationFormatted: "14:20",
          videoDurationSeconds: 860,
          videoTimestamp: 160,
          videoTimestampFormatted: "02:40",
          startTimeSeconds: 158,
          endTimeSeconds: 163,
          startTokenIndex: 0,
          endTokenIndex: 3,
          originalSubtitleJp: "よろしくお願いいたします。",
          originalSubtitleVn: "Rất mong nhận được sự giúp đỡ của quý vị.",
          targetToken: "よろしくお願いいたします",
          expression: "よろしくお願いいたします",
          meaning: "Rất mong nhận được sự giúp đỡ",
        }
      : null,
    meaningContext: null,
    reportedSnapshot: null,
  };
}
