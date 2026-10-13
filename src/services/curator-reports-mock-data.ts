import { SubtitleReport, ReportMetrics } from "@/types/curator";

export const MOCK_SUBTITLE_REPORTS: SubtitleReport[] = [
  {
    id: "rep-001",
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
    reportedReason: "Từ '草生える' (kusa haeru) là tiếng lóng xuất phát từ chữ cái 'w' (warau = cười), nghĩa là buồn cười vỡ bụng chứ không phải cỏ mọc đâu ạ! Dịch như cũ học viên mới sẽ hiểu sai ngữ cảnh.",
    reportCategory: "mistranslation",
    priority: "urgent",
    status: "pending",
    reporterName: "Nguyễn Minh Tuấn",
    reporterLevel: "Học viên",
    reporterAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=TuanNguyen",
    upvotesCount: 24,
    createdAt: "2026-09-26T08:30:00Z",
  },
  {
    id: "rep-002",
    videoId: "vid-vlog-108",
    videoTitle: "Vlog dạo phố Shibuya - Phỏng vấn ngẫu nhiên giới trẻ Tokyo",
    videoThumbnail: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=640&q=80",
    videoDurationFormatted: "09:45",
    videoTimestamp: 145.0,
    timestampFormatted: "02:25",
    targetToken: "ワンチャン",
    originalSubtitleJp: "ワンチャン明日雨降らないかもね",
    originalSubtitleVn: "Có khi ngày mai trời không mưa đâu",
    suggestedCorrectionVn: "Biết đâu chừng / Có khả năng ngày mai trời không mưa đâu",
    reportedReason: "Dòng phụ đề này xuất hiện quá sớm (lệch khoảng 3 giây trước khi bạn nữ trong video cất lời), khiến lúc luyện nghe Shadowing bị phân tâm và lệch nhịp.",
    reportCategory: "timing_mismatch",
    priority: "high",
    status: "pending",
    reporterName: "Lê Hoàng Yến",
    reporterLevel: "Học viên",
    reporterAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=HoangYen",
    upvotesCount: 16,
    createdAt: "2026-09-25T14:15:00Z",
  },
  {
    id: "rep-003",
    videoId: "vid-biz-204",
    videoTitle: "Kính ngữ Keigo và quy tắc ứng xử phỏng vấn xin việc Shinsotsu",
    videoThumbnail: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=640&q=80",
    videoDurationFormatted: "18:10",
    videoTimestamp: 210.0,
    timestampFormatted: "03:30",
    targetToken: "気配り",
    originalSubtitleJp: "面接官に対する気割りが最も大切です。",
    originalSubtitleVn: "Sự tinh tế, chu đáo đối với người phỏng vấn là quan trọng nhất.",
    suggestedCorrectionJp: "面接官に対する気配りが最も大切です。",
    suggestedCorrectionVn: "Sự tinh tế, chu đáo đối với người phỏng vấn là quan trọng nhất.",
    reportedReason: "Phụ đề chữ Hán viết sai chính tả '気割り' (sai kanji), từ đúng trong tiếng Nhật phải là '気配り' (kikubari - quan tâm, chu đáo). Cần sửa kanji để người học không gõ nhầm khi thi viết.",
    reportCategory: "wrong_spelling",
    priority: "medium",
    status: "pending",
    reporterName: "Đỗ Quốc Bảo",
    reporterLevel: "Học viên",
    reporterAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=QuocBao",
    upvotesCount: 9,
    createdAt: "2026-09-25T10:00:00Z",
  },
  {
    id: "rep-004",
    videoId: "vid-anime-089",
    videoTitle: "Review Anime Mùa Thu: Top 5 siêu phẩm cốt truyện lôi cuốn",
    videoThumbnail: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=640&q=80",
    videoDurationFormatted: "12:05",
    videoTimestamp: 354.0,
    timestampFormatted: "05:54",
    targetToken: "沼る",
    originalSubtitleJp: "このアニメは一度見たら完全に沼るぞ",
    originalSubtitleVn: "Bộ anime này mà xem một lần là rơi hoàn toàn xuống đầm lầy đấy",
    suggestedCorrectionVn: "Bộ anime này mà xem một lần là lụy/u mê không dứt ra được đâu",
    reportedReason: "Dịch sai nghĩa bóng của tiếng lóng '沼る' (numaru). Trong văn hóa Otaku và giới trẻ, numaru có nghĩa là đam mê cuồng nhiệt, lụy không thoát ra được chứ không phải đầm lầy nghĩa đen.",
    reportCategory: "mistranslation",
    priority: "high",
    status: "pending",
    reporterName: "Phạm Thảo Vy",
    reporterLevel: "Học viên",
    reporterAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=ThaoVy",
    upvotesCount: 31,
    createdAt: "2026-09-24T19:20:00Z",
  },
  {
    id: "rep-005",
    videoId: "vid-food-015",
    videoTitle: "Chương trình ẩm thực Osaka: Ăn sập thiên đường Dotonbori",
    videoThumbnail: "https://images.unsplash.com/photo-1541544741938-0af808871cc0?w=640&q=80",
    videoDurationFormatted: "16:40",
    videoTimestamp: 112.0,
    timestampFormatted: "01:52",
    targetToken: "ヤバい",
    originalSubtitleJp: "うわ、このたこ焼きのソース、ヤバいね！",
    originalSubtitleVn: "Uầy, cái sốt takoyaki này chết tiệt thật!",
    suggestedCorrectionVn: "Uầy, cái sốt takoyaki này đỉnh dã man / ngon kinh khủng luôn!",
    reportedReason: "Từ 'ヤバい' ở đây được dùng để khen ngợi món ăn ngon tột đỉnh, dịch thành 'chết tiệt' mang nghĩa thô tục và tiêu cực, không hợp với chương trình ẩm thực đại chúng.",
    reportCategory: "inappropriate_context",
    priority: "medium",
    status: "pending",
    reporterName: "Trần Anh Khoa",
    reporterLevel: "Học viên",
    reporterAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=AnhKhoa",
    upvotesCount: 12,
    createdAt: "2026-09-24T12:00:00Z",
  },
  {
    id: "rep-006",
    videoId: "vid-biz-311",
    videoTitle: "Email thương mại tiếng Nhật - Cách viết thư hẹn gặp và xin lỗi",
    videoThumbnail: "https://images.unsplash.com/photo-1521791136064-7986c2920216?w=640&q=80",
    videoDurationFormatted: "11:30",
    videoTimestamp: 418.0,
    timestampFormatted: "06:58",
    targetToken: "お伺いいたします",
    originalSubtitleJp: "明日、貴社へごお伺いいたします。",
    originalSubtitleVn: "Ngày mai tôi xin phép được đến thăm quý công ty.",
    suggestedCorrectionJp: "明日、貴社へお伺いいたします。",
    suggestedCorrectionVn: "Ngày mai tôi xin phép được đến thăm quý công ty.",
    reportedReason: "Đã dùng 'お伺い' là khiêm nhường ngữ rồi thì không thêm tiền tố 'ご' ở đầu ('ごお伺い' là lỗi thừa kính ngữ / 二重敬語 sai quy chuẩn đề thi JLPT N1/BJT).",
    reportCategory: "grammar_error",
    priority: "low",
    status: "pending",
    reporterName: "Vũ Nhật Linh",
    reporterLevel: "Học viên",
    reporterAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=NhatLinh",
    upvotesCount: 5,
    createdAt: "2026-09-23T16:40:00Z",
  },
  {
    id: "rep-007",
    videoId: "vid-mkt-501",
    videoTitle: "Chiến lược nội dung trên TikTok Nhật Bản thịnh hành",
    videoThumbnail: "https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=640&q=80",
    videoDurationFormatted: "08:15",
    videoTimestamp: 95.0,
    timestampFormatted: "01:35",
    targetToken: "バズる",
    originalSubtitleJp: "この企画は短期間でバズる可能性が高いです",
    originalSubtitleVn: "Dự án này có khả năng kêu vo ve trong thời gian ngắn",
    suggestedCorrectionVn: "Chiến dịch này có khả năng viral / bùng nổ mạng xã hội trong thời gian ngắn",
    reportedReason: "'バズる' là từ lóng chỉ sự viral, thịnh hành trên internet, dịch máy thành 'kêu vo ve' (buzz) là không chính xác.",
    reportCategory: "mistranslation",
    priority: "medium",
    status: "accepted",
    reporterName: "Hoàng Gia Huy",
    reporterLevel: "Học viên",
    reporterAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=GiaHuy",
    upvotesCount: 28,
    createdAt: "2026-09-22T09:00:00Z",
    reviewedAt: "2026-09-23T10:15:00Z",
    curatorNotes: "Đã sửa phụ đề video thành 'viral / bùng nổ mạng xã hội' và cập nhật vào kho tri thức.",
  },
  {
    id: "rep-008",
    videoId: "vid-cafe-003",
    videoTitle: "Daily Vlog: Một ngày làm việc tại quán cà phê phong cách Tokyo",
    videoThumbnail: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=640&q=80",
    videoDurationFormatted: "13:45",
    videoTimestamp: 180.0,
    timestampFormatted: "03:00",
    targetToken: "チルい",
    originalSubtitleJp: "テラス席の雰囲気がすごくチルいですね",
    originalSubtitleVn: "Không khí ở chỗ ngồi ngoài ban công thật là chill, thư thái",
    suggestedCorrectionVn: "Không gian chỗ ngồi ngoài ban công thật tao nhã, thanh bình cổ kính",
    reportedReason: "Nên dùng từ thuần Việt Hán Việt cổ điển thay vì giữ nguyên chữ 'chill'.",
    reportCategory: "other",
    priority: "low",
    status: "rejected",
    reporterName: "Ngô Văn Kiên",
    reporterLevel: "Học viên",
    reporterAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=VanKien",
    upvotesCount: 1,
    createdAt: "2026-09-21T15:20:00Z",
    reviewedAt: "2026-09-22T08:30:00Z",
    curatorNotes: "Từ 'チルい' là slang Gen Z mượn từ 'chill' tiếng Anh, bản dịch 'chill, thư thái' phản ánh chính xác nhất sắc thái người nói trong Vlog đời thường.",
  },
];

export const INITIAL_REPORT_METRICS: ReportMetrics = {
  pendingCount: 6,
  acceptedCount: 42,
  rejectedCount: 8,
  urgentCount: 3,
  avgResolutionTimeHours: 2.4,
  acceptanceRatePercent: 84,
};

// ─── LocalStorage Persistence Helpers ────────────────────────────────────────

const STORAGE_KEY = "rakushu_curator_reports_v1";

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
  return all.find((r) => r.id === id) || null;
}

export function updateReportInStorage(updated: SubtitleReport): void {
  const all = loadReportsFromStorage();
  const next = all.map((r) => (r.id === updated.id ? updated : r));
  saveReportsToStorage(next);
}
