/**
 * Dịch vụ đề xuất video dựa trên mức độ vừa sức và vốn từ vựng tích lũy của học viên
 * 
 * Nguyên lý học tập tự nhiên:
 * Người học tiếp thu ngôn ngữ tốt nhất khi nội dung chứa phần lớn từ vựng đã quen thuộc (khoảng 80%)
 * để duy trì phản xạ nghe trôi chảy, kết hợp với một lượng vừa phải từ vựng mới (khoảng 15% - 20%)
 * để mở rộng trình độ mà không gây quá tải hay chán nản.
 */

export interface RecommendedVideoFit {
  id: string;
  videoId: string;
  title: string;
  japaneseTitle: string;
  thumbnail: string;
  duration: string;
  durationFormatted: string;
  targetLevel: string;
  categoryName: string;
  totalWords: number;
  knownWordsCount: number;
  knownWordsPercent: number;
  newWordsCount: number;
  newWordsPercent: number;
  fitScorePercent: number;
  fitCategory: "optimal" | "too_hard" | "too_easy";
  fitBadgeText: string;
  reasons: string[];
  evaluationNote: string;
  sampleKnownWords: Array<{ word: string; meaning: string }>;
  sampleNewWords: Array<{ word: string; reading: string; meaning: string; level: string }>;
}

export const MOCK_RECOMMENDED_VIDEOS: RecommendedVideoFit[] = [
  // ── 1. Video Đề Xuất Tối Ưu: Vlog dạo phố Tokyo (N3 -> N2) ──
  // 30 từ vựng: 24 từ quen thuộc (80%), 6 từ mới chuẩn N3/N2 (20%). Phù hợp 95%
  {
    id: "rec-vlog-tokyo-n3",
    videoId: "52000000-0000-0000-0000-000000000006", // Liên kết tới bài học có sẵn
    title: "Vlog dạo phố Tokyo: Khám phá ẩm thực và đời sống thường nhật",
    japaneseTitle: "東京の街歩きと下町グルメ散歩 VLOG",
    thumbnail: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?q=80&w=800&auto=format&fit=crop",
    duration: "12:40",
    durationFormatted: "12 phút 40 giây",
    targetLevel: "N3 - N2",
    categoryName: "Văn hóa & Đời sống",
    totalWords: 30,
    knownWordsCount: 24,
    knownWordsPercent: 80,
    newWordsCount: 6,
    newWordsPercent: 20,
    fitScorePercent: 95,
    fitCategory: "optimal",
    fitBadgeText: "Vừa sức lý tưởng",
    reasons: [
      "24 từ quen thuộc giúp bạn luyện phản xạ nghe tự nhiên",
      "6 từ mới lý tưởng để nâng trình N3 lên N2",
    ],
    evaluationNote:
      "Video có tỷ lệ cân bằng lý tưởng cho giai đoạn hiện tại. 80% từ quen thuộc giúp bạn theo dõi mạch câu chuyện liền mạch, kết hợp 20% từ mới để nâng cao vốn từ tự nhiên.",
    sampleKnownWords: [
      { word: "散歩", meaning: "Đi dạo phố" },
      { word: "雰囲気", meaning: "Bầu không khí" },
      { word: "おすすめ", meaning: "Món ăn gợi ý" },
      { word: "注文", meaning: "Gọi món" },
      { word: "駅前", meaning: "Khu vực trước ga" },
      { word: "賑やか", meaning: "Náo nhiệt, nhộn nhịp" },
    ],
    sampleNewWords: [
      { word: "情緒", reading: "じょうちょ", meaning: "Nét phong tình, cảm xúc cổ kính", level: "N2" },
      { word: "穴場", reading: "あなば", meaning: "Địa điểm thú vị ít người biết", level: "N2" },
      { word: "こだわり", reading: "こだわり", meaning: "Sự tỉ mỉ, tâm huyết với món ăn", level: "N2" },
      { word: "老舗", reading: "しにせ", meaning: "Cửa hàng gia truyền lâu đời", level: "N2" },
      { word: "堪能", reading: "たんのう", meaning: "Thưởng thức trọn vẹn hương vị", level: "N1" },
      { word: "風情", reading: "ふぜい", meaning: "Phong vị tao nhã, nét đẹp xưa", level: "N1" },
    ],
  },

  // ── 2. Video Quá Khó: Bản tin tài chính (N1) ──
  // 40 từ vựng: 10 từ quen (25%), 30 từ mới nâng cao (75%). Cảnh báo quá sức
  {
    id: "rec-news-economy-n1",
    videoId: "52000000-0000-0000-0000-000000000003",
    title: "Bản tin tài chính: Dự báo lạm phát và chính sách tiền tệ Nhật Bản",
    japaneseTitle: "経済ニュース：物価動向と金融緩和策の行方",
    thumbnail: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?q=80&w=800&auto=format&fit=crop",
    duration: "18:20",
    durationFormatted: "18 phút 20 giây",
    targetLevel: "N1",
    categoryName: "Kinh tế & Thời sự",
    totalWords: 40,
    knownWordsCount: 10,
    knownWordsPercent: 25,
    newWordsCount: 30,
    newWordsPercent: 75,
    fitScorePercent: 35,
    fitCategory: "too_hard",
    fitBadgeText: "Thử thách cao",
    reasons: [
      "10 từ quen thuộc (chiếm 25% nội dung)",
      "30 từ mới nâng cao N1 (chiếm 75% nội dung)",
    ],
    evaluationNote:
      "Quá khó, dễ gây nản. Video chứa mật độ từ vựng chuyên ngành tài chính và cấu trúc câu phức tạp ở trình độ N1, chưa phù hợp với lộ trình học hiện tại.",
    sampleKnownWords: [
      { word: "銀行", meaning: "Ngân hàng" },
      { word: "会社", meaning: "Công ty" },
      { word: "発表", meaning: "Thông báo, công bố" },
      { word: "国民", meaning: "Người dân" },
    ],
    sampleNewWords: [
      { word: "金融緩和", reading: "きんゆうかんわ", meaning: "Chính sách nới lỏng tiền tệ", level: "N1" },
      { word: "物価動向", reading: "ぶっかどうこう", meaning: "Biến động chỉ số giá cả", level: "N1" },
      { word: "為替介入", reading: "かわせかいにゅう", meaning: "Can thiệp thị trường ngoại hối", level: "N1" },
      { word: "金利引き上げ", reading: "きんりひきあげ", meaning: "Nâng lãi suất điều hành", level: "N1" },
    ],
  },

  // ── 3. Video Quá Dễ: Hoạt hình thiếu nhi (N5) ──
  // 25 từ vựng: 24 từ quen (99%), 1 từ mới đơn giản (1%). Đánh giá quá cơ bản
  {
    id: "rec-anime-kids-n5",
    videoId: "52000000-0000-0000-0000-000000000005",
    title: "Hoạt hình gia đình: Buổi dã ngoại cuối tuần tại công viên",
    japaneseTitle: "こどもアニメ：たのしい週末のピクニック",
    thumbnail: "https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=800&auto=format&fit=crop",
    duration: "06:30",
    durationFormatted: "06 phút 30 giây",
    targetLevel: "N5",
    categoryName: "Hoạt hình & Thiếu nhi",
    totalWords: 25,
    knownWordsCount: 24,
    knownWordsPercent: 99,
    newWordsCount: 1,
    newWordsPercent: 1,
    fitScorePercent: 60,
    fitCategory: "too_easy",
    fitBadgeText: "Quá cơ bản",
    reasons: [
      "24 từ đã quen thuộc (chiếm 99% nội dung)",
      "Chỉ có 1 từ mới đơn giản (chiếm 1% nội dung)",
    ],
    evaluationNote:
      "Quá dễ, không giúp nâng cao trình độ. Phần lớn từ vựng bạn đều đã làm chủ từ các bài học trước, thích hợp để giải trí nhẹ nhàng nhưng ít mang lại thử thách mới.",
    sampleKnownWords: [
      { word: "公園", meaning: "Công viên" },
      { word: "友達", meaning: "Bạn bè" },
      { word: "遊ぶ", meaning: "Vui chơi" },
      { word: "お弁当", meaning: "Cơm hộp" },
      { word: "天気", meaning: "Thời tiết" },
    ],
    sampleNewWords: [
      { word: "水たまり", reading: "みずたまり", meaning: "Vũng nước mưa", level: "N4" },
    ],
  },
];

export const videoRecommendationService = {
  /**
   * Lấy video đề xuất tối ưu nhất cho học viên
   */
  getOptimalRecommendation(): RecommendedVideoFit {
    return MOCK_RECOMMENDED_VIDEOS.find((v) => v.fitCategory === "optimal") || MOCK_RECOMMENDED_VIDEOS[0];
  },

  /**
   * Lấy toàn bộ danh sách phân tích mức độ vừa sức của các video
   */
  getAllEvaluatedVideos(): RecommendedVideoFit[] {
    return MOCK_RECOMMENDED_VIDEOS;
  },
};

