export type TagTheme = "green" | "blue" | "amber" | "red" | "cyan";

export interface VideoItem {
  id: string;
  title: string;
  duration?: string;
  tag: string; // Tên danh mục (content_categories.name)
  tagTheme: TagTheme;
  thumbnail: string;
  seriesName?: string; // Tên series nếu thuộc series (series.name)
  sourceType?: string; // Nguồn video (videos.source_type: youtube, upload, ...)
  description?: string; // Mô tả video (videos.description)
  videoCount?: number; // Deprecated: giữ lại để tương thích ngược nếu cần
  listeners?: string; // Deprecated: không có trong database schema
  categoryId?: string;
}

export interface VideoSection {
  id: string;
  title: string;
  iconType: "beginner" | "grammar" | "media" | "playlist";
  accentColor: "green" | "blue" | "amber" | "neutral";
  viewAllHref?: string;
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

export type DiscoveryTab = "library" | "explore" | "shorts";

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
  subtitles: HeroSubtitleToken[];
  subtitleTranslation: string;
  currentTimestamp: string;
}
