import { SubtitleReport, ReportMetrics } from "@/types/curator";

export const MOCK_SUBTITLE_REPORTS: SubtitleReport[] = [
  {
    id: "REP-1024",
    ticketCode: "#REP-1024",
    targetSurface: "BankQuestion",
    targetDetail: "Ngân hàng câu hỏi · N3 - Câu hỏi #Q-204: 「...đáp án...」",
    errorCategoryCode: "WrongAnswerKey",
    sourceEntityId: "2000000000000001",
    videoId: "vid-quiz-108",
    videoTitle: "Ngân hàng đề thi JLPT N3",
    videoThumbnail: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=640&q=80",
    videoDurationFormatted: "25:00",
    videoTimestamp: 210.0,
    timestampFormatted: "03:30",
    targetToken: 'Từ/ngữ pháp 「場合によっては」 có ý nghĩa là gì?',
    originalSubtitleJp: "正解は3番です。",
    originalSubtitleVn: "Đáp án đúng là số 3.",
    suggestedCorrectionVn: "Đáp án đúng phải là số 2 hoặc chấp nhận phương án C theo ngữ cảnh tương đương.",
    reportedReason: "Lựa chọn C cũng là nghĩa đúng trong tiếng Việt, mong ban biên tập xem xét.",
    reportCategory: "other",
    priority: "high",
    status: "pending",
    reporterName: "Trần Bảo Nam",
    reporterLevel: "Học viên",
    upvotesCount: 5,
    createdAt: "2026-11-01T08:30:00Z",
    questionData: {
      questionTitle: "Từ/ngữ pháp 「場合によっては」 có ý nghĩa là gì?",
      options: [
        { key: "A", text: "Tùy trường hợp, có khi...", isCurrentAnswer: true },
        { key: "B", text: "Nếu có điều gì (xảy ra)..." },
        { key: "C", text: "Tùy theo hoàn cảnh, đôi lúc...", reportedCount: 2 },
      ],
    },
    learnerFeedbacks: [
      {
        id: "fb-1",
        reporterName: "Nguyễn Văn A",
        timeFormatted: "01/11 10:20",
        userSelection: "chọn C",
        comment: "Lựa chọn C cũng là nghĩa đúng trong tiếng Việt, mong ban biên tập xem",
      },
      {
        id: "fb-2",
        reporterName: "Trần Thị B",
        timeFormatted: "01/11 11:05",
        userSelection: "chọn C",
        comment: "Đáp án C đúng hơn sao chọn lại bị báo sai ạ?",
      },
      {
        id: "fb-3",
        reporterName: "Phạm Quốc D",
        timeFormatted: "01/11 14:15",
        userSelection: "chọn C",
        comment: "Cả hai cách diễn đạt A và C đều dùng phổ biến trong giao tiếp thương mại BJT.",
      },
    ],
    historyTimeline: [
      { id: "h-1", timeFormatted: "01/11 10:20", actionText: "Ticket được tạo" },
      { id: "h-2", timeFormatted: "01/11 14:15", actionText: "Báo cáo thứ 3" },
    ],
  },
  {
    id: "REP-1023",
    ticketCode: "#REP-1023",
    targetSurface: "LearningUnit",
    targetDetail: "Video · Quy trình phát triển phần mềm IT 01:25 - Cụm từ 「システム開発」",
    errorCategoryCode: "IncorrectMatching",
    sourceEntityId: "LU-77402",
    assignedCurator: "Minh",
    videoId: "vid-biz-204",
    videoTitle: "Quy trình phát triển phần mềm IT Nhật Bản",
    videoThumbnail: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=640&q=80",
    videoDurationFormatted: "12:40",
    videoTimestamp: 85.0,
    timestampFormatted: "01:25",
    targetToken: "システム開発",
    originalSubtitleJp: "来週から新しいシステム開発の案件が始まります。",
    originalSubtitleVn: "Từ tuần sau sẽ bắt đầu dự án phát triển hệ thống mới.",
    suggestedCorrectionVn: "Cụm từ này bị bôi đen lẹm sang chữ kế bên ở giây thứ 85, hệ thống match thiếu âm đầu.",
    reportedReason: "Cụm từ này bị bôi đen lẹm sang chữ kế bên ở giây thứ 85.",
    reportCategory: "other",
    priority: "medium",
    status: "in_review",
    reporterName: "Lê Thu Hằng",
    reporterLevel: "Học viên",
    upvotesCount: 3,
    createdAt: "2026-11-01T10:15:00Z",
    learnerFeedbacks: [
      {
        id: "fb-11",
        reporterName: "Lê Thu Hằng",
        timeFormatted: "01/11 10:15",
        comment: "Cụm từ này bị bôi đen lẹm sang chữ kế bên ở giây thứ 85, hệ thống match thiếu âm đầu.",
      },
      {
        id: "fb-12",
        reporterName: "Vũ Nhật Linh",
        timeFormatted: "01/11 11:30",
        comment: "Cần tách riêng từ 'システム' và '開発' để người học dễ tra từ điển.",
      },
    ],
    historyTimeline: [
      { id: "h-11", timeFormatted: "01/11 10:15", actionText: "Ticket được tạo" },
      { id: "h-12", timeFormatted: "01/11 11:00", actionText: "Minh đã nhận xử lý" },
    ],
  },
  {
    id: "REP-1019",
    ticketCode: "#REP-1019",
    targetSurface: "Meaning",
    targetDetail: "Từ vựng · Business Domain - Thuật ngữ 「場合によっては」",
    errorCategoryCode: "UnclearMeaning",
    sourceEntityId: "VOCAB-9921",
    assignedCurator: "Minh",
    videoId: "vid-biz-201",
    videoTitle: "Kính ngữ & Giao tiếp thương mại",
    videoThumbnail: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=640&q=80",
    videoDurationFormatted: "18:10",
    videoTimestamp: 145.0,
    timestampFormatted: "02:25",
    targetToken: "場合によっては",
    originalSubtitleJp: "場合によっては、日程を変更することも可能です。",
    originalSubtitleVn: "Tùy theo trường hợp thì cũng có thể đổi lịch.",
    suggestedCorrectionVn: "Trong một số tình huống cụ thể, chúng tôi vẫn có thể linh hoạt đổi lịch trình.",
    reportedReason: "Bản dịch hiện tại nghĩa chưa được sáng rõ trong môi trường thương mại B2B.",
    reportCategory: "mistranslation",
    priority: "medium",
    status: "in_review",
    reporterName: "Hoàng Minh",
    reporterLevel: "Học viên",
    upvotesCount: 4,
    createdAt: "2026-10-31T14:20:00Z",
    learnerFeedbacks: [
      {
        id: "fb-21",
        reporterName: "Hoàng Minh",
        timeFormatted: "31/10 14:20",
        comment: "Bản dịch hiện tại nghĩa chưa được sáng rõ trong môi trường thương mại B2B.",
      },
      {
        id: "fb-22",
        reporterName: "Phạm Hải",
        timeFormatted: "31/10 16:10",
        comment: "Nên làm rõ sắc thái lịch thiệp của cụm từ này trong giao tiếp doanh nghiệp.",
      },
    ],
    historyTimeline: [
      { id: "h-21", timeFormatted: "31/10 14:20", actionText: "Ticket được tạo" },
      { id: "h-22", timeFormatted: "31/10 16:30", actionText: "Minh đã nhận xử lý" },
    ],
  },
  {
    id: "REP-1011",
    ticketCode: "#REP-1011",
    targetSurface: "LearningUnit",
    targetDetail: "Đơn vị học · N4 - Bài học Kính ngữ nhập môn 02:40",
    errorCategoryCode: "CutoffContext",
    sourceEntityId: "LU-88001",
    assignedCurator: "Lan",
    videoId: "vid-edu-099",
    videoTitle: "Bài học Kính ngữ nhập môn N4",
    videoThumbnail: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=640&q=80",
    videoDurationFormatted: "15:20",
    videoTimestamp: 160.0,
    timestampFormatted: "02:40",
    targetToken: "Bài học Kính ngữ nhập môn",
    originalSubtitleJp: "よろしくお願いいたします。",
    originalSubtitleVn: "Rất mong nhận được sự giúp đỡ của quý vị.",
    suggestedCorrectionVn: "Chỉnh mốc thời gian hiển thị chậm lại 2.5 giây.",
    reportedReason: "Mốc thời gian phụ đề và bài học chạy nhanh hơn âm thanh giọng đọc khoảng 2.5s.",
    reportCategory: "timing_mismatch",
    priority: "low",
    status: "accepted",
    reporterName: "Phạm Quốc Cường",
    reporterLevel: "Học viên",
    upvotesCount: 3,
    createdAt: "2026-10-30T16:00:00Z",
    reviewedAt: "2026-10-31T09:00:00Z",
    curatorNotes: "Đã căn chỉnh lại mốc thời gian khớp với khẩu hình diễn giả.",
    learnerFeedbacks: [
      {
        id: "fb-31",
        reporterName: "Phạm Quốc Cường",
        timeFormatted: "30/10 16:00",
        comment: "Mốc thời gian phụ đề và bài học chạy nhanh hơn âm thanh giọng đọc khoảng 2.5s.",
      },
    ],
    historyTimeline: [
      { id: "h-31", timeFormatted: "30/10 16:00", actionText: "Ticket được tạo" },
      { id: "h-32", timeFormatted: "31/10 09:00", actionText: "Lan đã xử lý hoàn tất" },
    ],
  },
  {
    id: "REP-1008",
    ticketCode: "#REP-1008",
    targetSurface: "Video",
    targetDetail: "Video · Trò chuyện cùng VTuber 01:22 - Tiếng lóng 「草生える」",
    errorCategoryCode: "UnclearMeaning",
    videoId: "vid-yt-042",
    videoTitle: "Trò chuyện hài hước cùng VTuber Hololive #42",
    videoThumbnail: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=640&q=80",
    videoDurationFormatted: "14:20",
    videoTimestamp: 82.5,
    timestampFormatted: "01:22",
    targetToken: "草生える",
    originalSubtitleJp: "そんなの草生えるに決まってんだろｗｗ",
    originalSubtitleVn: "Cái đó chắc chắn là cỏ sẽ mọc rồi haha",
    suggestedCorrectionJp: "そんなの草生えるに決まってんだろｗｗ",
    suggestedCorrectionVn: "Cái đó buồn cười không chịu nổi luôn ấy chứ haha",
    reportedReason: "Từ '草生える' là tiếng lóng xuất phát từ chữ 'w' (warau = cười), nghĩa là buồn cười vỡ bụng.",
    reportCategory: "mistranslation",
    priority: "urgent",
    status: "pending",
    reporterName: "Nguyễn Minh Tuấn",
    reporterLevel: "Học viên",
    upvotesCount: 24,
    createdAt: "2026-10-29T08:30:00Z",
  },
  {
    id: "REP-1005",
    ticketCode: "#REP-1005",
    targetSurface: "Meaning",
    targetDetail: "Từ vựng · Slang & Giới trẻ - Từ 「ワンチャン」",
    errorCategoryCode: "CutoffContext",
    videoId: "vid-vlog-108",
    videoTitle: "Vlog dạo phố Shibuya - Phỏng vấn ngẫu nhiên",
    videoThumbnail: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=640&q=80",
    videoDurationFormatted: "09:45",
    videoTimestamp: 145.0,
    timestampFormatted: "02:25",
    targetToken: "ワンチャン",
    originalSubtitleJp: "ワンチャン明日雨降らないかもね",
    originalSubtitleVn: "Có khi ngày mai trời không mưa đâu",
    suggestedCorrectionVn: "Biết đâu chừng / Có khả năng ngày mai trời không mưa đâu",
    reportedReason: "Phụ đề xuất hiện sớm 3 giây so với âm thanh khẩu hình người nói.",
    reportCategory: "timing_mismatch",
    priority: "high",
    status: "pending",
    reporterName: "Lê Hoàng Yến",
    reporterLevel: "Học viên",
    upvotesCount: 16,
    createdAt: "2026-10-28T14:15:00Z",
  },
  {
    id: "REP-1002",
    ticketCode: "#REP-1002",
    targetSurface: "Meaning",
    targetDetail: "Từ vựng · Keigo Business - Chữ Kanji 「気配り」",
    errorCategoryCode: "TypoOrFormatError",
    videoId: "vid-biz-204",
    videoTitle: "Kính ngữ Keigo và quy tắc phỏng vấn Shinsotsu",
    videoThumbnail: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=640&q=80",
    videoDurationFormatted: "18:10",
    videoTimestamp: 210.0,
    timestampFormatted: "03:30",
    targetToken: "気配り",
    originalSubtitleJp: "面接官に対する気割りが最も大切です。",
    originalSubtitleVn: "Sự tinh tế, chu đáo đối với người phỏng vấn là quan trọng nhất.",
    suggestedCorrectionJp: "面接官に対する気配りが最も大切です。",
    suggestedCorrectionVn: "Sự tinh tế, chu đáo đối với người phỏng vấn là quan trọng nhất.",
    reportedReason: "Chữ Hán viết nhầm '気割り' thành '気配り'.",
    reportCategory: "wrong_spelling",
    priority: "medium",
    status: "pending",
    reporterName: "Đỗ Quốc Bảo",
    reporterLevel: "Học viên",
    upvotesCount: 9,
    createdAt: "2026-10-28T10:00:00Z",
  },
  {
    id: "REP-0998",
    ticketCode: "#REP-0998",
    targetSurface: "Video",
    targetDetail: "Video · Review Anime Mùa Thu 05:54 - Tiếng lóng 「沼る」",
    errorCategoryCode: "UnclearMeaning",
    videoId: "vid-anime-089",
    videoTitle: "Review Anime Mùa Thu: Top 5 siêu phẩm cốt truyện",
    videoThumbnail: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=640&q=80",
    videoDurationFormatted: "12:05",
    videoTimestamp: 354.0,
    timestampFormatted: "05:54",
    targetToken: "沼る",
    originalSubtitleJp: "このアニメは一度見たら完全に沼るぞ",
    originalSubtitleVn: "Bộ anime này mà xem một lần là rơi hoàn toàn xuống đầm lầy đấy",
    suggestedCorrectionVn: "Bộ anime này mà xem một lần là lụy/u mê không dứt ra được đâu",
    reportedReason: "Dịch sai nghĩa bóng của tiếng lóng '沼る' (numaru).",
    reportCategory: "mistranslation",
    priority: "high",
    status: "pending",
    reporterName: "Phạm Thảo Vy",
    reporterLevel: "Học viên",
    upvotesCount: 31,
    createdAt: "2026-10-27T19:20:00Z",
  },
];

export const INITIAL_REPORT_METRICS: ReportMetrics = {
  pendingCount: 14,
  acceptedCount: 28,
  rejectedCount: 6,
  urgentCount: 3,
  avgResolutionTimeHours: 2.4,
  acceptanceRatePercent: 84,
};

const STORAGE_KEY = "rakushu_curator_reports_v5";

export function loadReportsFromStorage(): SubtitleReport[] {
  if (typeof window === "undefined") return MOCK_SUBTITLE_REPORTS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(MOCK_SUBTITLE_REPORTS));
      return MOCK_SUBTITLE_REPORTS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : MOCK_SUBTITLE_REPORTS;
  } catch (e) {
    console.error("Failed to load reports from localStorage", e);
    return MOCK_SUBTITLE_REPORTS;
  }
}

export function saveReportsToStorage(reports: SubtitleReport[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
  } catch (e) {
    console.error("Failed to save reports to localStorage", e);
  }
}

export function getReportById(id: string): SubtitleReport | null {
  const all = loadReportsFromStorage();
  return all.find((r) => r.id === id || r.ticketCode === id || r.ticketCode === `#${id}`) || null;
}

export function updateReportInStorage(updated: SubtitleReport): void {
  const all = loadReportsFromStorage();
  const next = all.map((r) => (r.id === updated.id ? updated : r));
  saveReportsToStorage(next);
}
