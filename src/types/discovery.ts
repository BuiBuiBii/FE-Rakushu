export type TagTheme = "green" | "blue" | "amber" | "red" | "cyan";

export interface VideoItem {
  id: string;
  title: string;
  duration?: string;
  tag: string; // Tên danh mục (content_categories.name)
  tagTheme: TagTheme;
  thumbnail: string;
  videoUrl?: string; // URL video phát nền
  seriesId?: string; // ID của series
  seriesSlug?: string; // Slug của series
  seriesName?: string; // Tên series nếu thuộc series (series.name)
  isCurator?: boolean; // Video do Curator tuyển chọn / đăng
  sourceType?: string; // Nguồn video (videos.source_type: youtube, upload, ...)
  description?: string; // Mô tả video (videos.description)
  videoCount?: number; // Deprecated: giữ lại để tương thích ngược nếu cần
  episodeCount?: number; // Số lượng bài học / video trong series
  isSeriesGroup?: boolean; // Thẻ đại diện gộp cho cả chuỗi series của Curator
  episodeTitles?: string[]; // Tiêu đề các tập để hỗ trợ tìm kiếm
  watchVideoId?: string; // ID của video đầu tiên trong chuỗi
  listeners?: string; // Deprecated: không có trong database schema
  categoryId?: string;
  totalVocabularyCount?: number | null; // Tổng số từ vựng phân biệt
  knownWordsCount?: number | null; // Số từ đã biết
  newWordsCount?: number | null; // Số từ mới
  knownRatio?: number | null; // Tỷ lệ từ đã biết (0 - 1)
  comprehensibilityScore?: number | null; // Độ phù hợp năng lực hiện tại (%)
  difficultyLabel?: "Ideal" | "Challenging" | "Review" | string | null; // Nhãn độ khó Krashen
  recommendationReason?: string; // Lý do đề xuất
  isCompleted?: boolean;
  matchesUserInterest?: boolean;
}

export interface VideoSection {
  id: string;
  title: string;
  iconType: "beginner" | "grammar" | "media" | "playlist";
  accentColor: "green" | "blue" | "amber" | "neutral";
  viewAllHref?: string;
  viewAllText?: string;
  seriesName?: string;
  seriesHref?: string;
  videos: VideoItem[];
}

export interface CategoryFilter {
  id: string;
  label: string;
  iconType: "all" | "beginner" | "podcast" | "tech" | "ai" | "news" | "inspiration";
}

export interface DayStatus {
  key: string;
  label: string;
  completed: boolean;
}

export interface InteractiveTaskStat {
  label: string;
  count: string;
  percentage: string;
  dotColor: "blue" | "green" | "amber";
}

export interface DetailedStreakData {
  days: number;
  currentXP: number;
  targetXP: number;
  completionPercentage: number;
  tasks: InteractiveTaskStat[];
  daysList: DayStatus[];
  footerTip: string;
}

export interface SavedVocabularyItem {
  id: string;
  word: string;
  reading: string;
  meaning: string;
  timestamp: string;
}

export type DiscoveryTab = "curated" | "my_videos" | "all" | "library" | "explore" | "shorts";

export interface HeroSubtitleToken {
  surface: string;
  reading?: string;
  isHighlighted?: boolean;
}

export interface HeroVideoData {
  id: string;
  title: string;
  japaneseTitle?: string;
  description: string;
  tag: string;
  duration: string;
  thumbnail: string;
  videoUrl?: string; // URL video phát nền
  subtitles: HeroSubtitleToken[];
  subtitleTranslation: string;
  currentTimestamp: string;
  seriesId?: string;
  seriesSlug?: string;
  isCurator?: boolean;
}
