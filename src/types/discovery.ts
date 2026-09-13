export type TagTheme = "green" | "blue" | "amber" | "red" | "cyan";

export interface VideoItem {
  id: string;
  title: string;
  videoCount: number;
  duration?: string;
  listeners: string;
  tag: string;
  tagTheme: TagTheme;
  thumbnail: string;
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
