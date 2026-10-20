export type JLPTLevel = "N5" | "N4" | "N3" | "N2" | "N1";

export type TimeFilterScope = "month" | "year" | "all";

export interface TimeFilterOption {
  scope: TimeFilterScope;
  month?: number; // 1-12
  year?: number;  // e.g. 2026
  label?: string; // e.g. "Tháng 10, 2026"
}

export interface UserProfile {
  name: string;
  avatar: string;
  bio: string;
  currentLevel: JLPTLevel; // Khóa ngoại current_level_id liên kết tới proficiency_levels
  jlptTarget?: JLPTLevel; // Tùy chọn để tương thích ngược
  streakDays: number;
  rankBadge: string; // e.g. "Hạng Vàng"
  totalImmersionHours: number; // e.g. 348 giờ
  totalVocabLearned?: number; // e.g. 3420 từ
  totalShadowingCount?: number; // e.g. 48 lần shadowing với các learner khác
  joinedDate?: string;
  email?: string;
  interests?: string[]; // IDs of genres the user is interested in, e.g. ["anime", "vlog", "culture"]
  subscriptionPlan?: string; // e.g. "Immersion Pro"
  dailyLearningMinutes?: number;
  sessionDurationMinutes?: number;
}

export interface GenreWatchStat {
  id: string;
  name: string; // e.g. "Anime & Hoạt hình"
  japaneseName: string; // e.g. "アニメ・声優"
  videoCount: number; // e.g. 42
  timeMinutes: number; // e.g. 2832 minutes (47h 12m)
  timeFormatted: string; // e.g. "47 giờ 12 phút"
  percentage: number; // e.g. 38.1
  averageDuration: string; // e.g. "23 phút/video"
  completionRate?: number; // e.g. 92%
  accentColor: "matcha" | "sky" | "amber" | "gray" | "red";
  topics: string[]; // e.g. ["#Shounen", "#SliceOfLife", "#HoiThoaiN3"]
  lastWatchedText: string; // e.g. "Hôm nay, 09:15"
}

export interface CuratedCategoryVideo {
  id: string;
  title: string;
  japaneseTitle?: string;
  thumbnail: string;
  duration: string;
  jlptLevel: JLPTLevel;
  channelName: string;
  viewsText: string;
  videoHref: string;
  keyPhrases?: string[];
}

export interface CategoryWithCuratedVideos {
  id: string;
  name: string;
  japaneseName: string;
  description: string;
  learningFocus: string;
  tags: string[];
  accentColor: "matcha" | "sky" | "amber";
  curatedVideos: CuratedCategoryVideo[];
}

export interface VideoGenreInterest {
  id: string;
  name: string;
  japaneseName: string;
  description: string;
  isSelected: boolean;
  watchPercentage?: number;
  videoCount?: number;
  tags: string[];
  thumbnail: string;
  accentColor: "matcha" | "sky" | "amber";
}

export interface RecentlyWatchedVideo {
  id: string;
  title: string;
  thumbnail: string;
  duration: string; // e.g. "14:20"
  tags: {
    label: string;
    variant: "vlog" | "culture" | "news" | "anime" | "default";
  }[];
  progressPercent?: number; // e.g. 65
  isCompleted?: boolean;
  lastWatched?: string;
  videoHref?: string;
}

export interface GenreWatchedVideo {
  id: string;
  genreId: string;
  title: string;
  japaneseTitle?: string;
  thumbnail: string;
  duration: string;
  channelName?: string;
  jlptLevel?: string;
  tags?: {
    label: string;
    variant: "vlog" | "culture" | "news" | "anime" | "default";
  }[];
  progressPercent?: number;
  isCompleted?: boolean;
  lastWatched?: string;
  videoHref?: string;
}

export interface SavedVideo {
  id: string;
  title: string;
  japaneseTitle?: string;
  thumbnail: string;
  duration: string;
  channelName?: string;
  jlptLevel?: string;
  genre: string;
  savedDate: string;
  seriesId?: string;
  videoHref?: string;
}

export interface LearnerSeries {
  id: string;
  title: string;
  description: string;
  coverThumbnail: string;
  tags: string[];
  createdAt: string;
  videoIds: string[];
  accentColor?: "matcha" | "sky" | "amber";
}

export interface DailySessionActivity {
  id: string;
  name: string;
  category: "video" | "srs" | "shadowing" | "grammar";
  minutes: number;
  percentage: number;
  color: string;
  details: string;
}

export interface DailySessionData {
  date: string;
  totalMinutes: number;
  targetMinutes: number;
  completedSessions: number;
  wordsLearned: number;
  activities: DailySessionActivity[];
}

export interface ContentCategoryItem {
  id: string;
  slug?: string;
  code: string;
  name: string;
  japaneseName?: string;
  description?: string;
  displayOrder?: number;
  themeColor?: string;
  badgeColor?: string;
  icon?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ContentCategoriesResponse {
  items: ContentCategoryItem[];
  [key: string]: unknown;
}

export interface ProficiencyLevelItem {
  id: string;
  code: string;
  name: string;
  japaneseName?: string;
  sortOrder?: number;
  isActive?: boolean;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateProfileInterestItem {
  contentCategoryId?: string;
  priority: number;
  categoryCode?: string;
}

export interface CreateProfileRequest {
  levelId: string;
  levelCode?: string;
  dailyLearningMinutes?: number;
  sessionDurationMinutes?: number;
  interests: CreateProfileInterestItem[];
  avatarKey?: string;
}

export interface RoleInfo {
  id: string;
  code: string;
  name: string;
}

export interface LevelInfo {
  id: string;
  code: string;
  name: string;
  japaneseName?: string;
  description?: string;
}

export interface ContentCategoryInfo {
  id: string;
  slug?: string;
  code?: string;
  name: string;
  japaneseName?: string;
  themeColor?: string;
  description?: string;
}

export interface LearnerInterestItem {
  id: string;
  priority: number;
  content: ContentCategoryInfo;
}

export interface LearnerProfileDetail {
  id: string;
  avatar?: string;
  dailyLearningMinutes?: number;
  sessionDurationMinutes?: number;
  level?: LevelInfo;
  interests?: LearnerInterestItem[];
  [key: string]: unknown;
}

export interface LearnerProfileResponse {
  id: string;
  fullName: string;
  email: string;
  status: string;
  createdAt?: string;
  updatedAt?: string;
  role?: RoleInfo;
  profile?: LearnerProfileDetail;
  [key: string]: unknown;
}

export type ProfileResponse = LearnerProfileResponse;


