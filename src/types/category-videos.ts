import {
  GraduationCap,
  Briefcase,
  Film,
  Landmark,
  HeartPulse,
  Sparkles,
  Compass,
  Folder,
  type LucideIcon,
} from "lucide-react";

/**
 * TypeScript Interfaces for Category Videos Browser
 * Matches Backend C# DTO contracts from GET /api/content-categories and GET /api/videos/curated
 */

export interface ContentCategoryDto {
  id: string;
  name: string;
  japaneseName: string;
  description?: string;
  code: string;
  slug: string;
  themeColor?: string;
  badgeColor?: string;
}

export interface MediaAssetDto {
  id: string;
  storageKey: string;
  contentType: string;
  mediaType: string;
}

export interface SeriesDto {
  id: string;
  title: string;
  description?: string;
}

export interface VideoDetailDto {
  id: string;
  title: string;
  description?: string;
  duration: string; // e.g. "00:12:15"
  contentCategory: ContentCategoryDto;
  series?: SeriesDto;
  status: string;
  mediaAssets: MediaAssetDto[];
}

export interface PaginatedVideosResponse {
  items: VideoDetailDto[];
  pageNumber: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface CategoryMeta {
  vietnameseName: string;
  icon: string;
  isPopular: boolean;
}

export const CATEGORY_TRANSLATIONS: Record<string, CategoryMeta> = {
  "learning & development": {
    vietnameseName: "Học tập & Phát triển",
    icon: "📚",
    isPopular: true,
  },
  "business & finance": {
    vietnameseName: "Kinh doanh & Tài chính",
    icon: "💼",
    isPopular: true,
  },
  "entertainment & media": {
    vietnameseName: "Giải trí & Truyền thông",
    icon: "🎬",
    isPopular: true,
  },
  "culture & society": {
    vietnameseName: "Văn hóa & Xã hội",
    icon: "🏯",
    isPopular: true,
  },
  "science & nature": {
    vietnameseName: "Khoa học & Tự nhiên",
    icon: "🔬",
    isPopular: false,
  },
  "travel & tourism": {
    vietnameseName: "Du lịch & Khám phá",
    icon: "✈️",
    isPopular: false,
  },
  "health & wellness": {
    vietnameseName: "Sức khỏe & Đời sống",
    icon: "🌿",
    isPopular: false,
  },
  // Slugs
  "learning-development": {
    vietnameseName: "Học tập & Phát triển",
    icon: "📚",
    isPopular: true,
  },
  "business-finance": {
    vietnameseName: "Kinh doanh & Tài chính",
    icon: "💼",
    isPopular: true,
  },
  "entertainment-media": {
    vietnameseName: "Giải trí & Truyền thông",
    icon: "🎬",
    isPopular: true,
  },
  "culture-society": {
    vietnameseName: "Văn hóa & Xã hội",
    icon: "🏯",
    isPopular: true,
  },
  "science-nature": {
    vietnameseName: "Khoa học & Tự nhiên",
    icon: "🔬",
    isPopular: false,
  },
  "travel-tourism": {
    vietnameseName: "Du lịch & Khám phá",
    icon: "✈️",
    isPopular: false,
  },
  "travel": {
    vietnameseName: "Du lịch & Khám phá",
    icon: "✈️",
    isPopular: false,
  },
  "health-wellness": {
    vietnameseName: "Sức khỏe & Đời sống",
    icon: "🌿",
    isPopular: false,
  },
  // Japanese names
  "学習と開発": {
    vietnameseName: "Học tập & Phát triển",
    icon: "📚",
    isPopular: true,
  },
  "エンターテイメントとメディア": {
    vietnameseName: "Giải trí & Truyền thông",
    icon: "🎬",
    isPopular: true,
  },
  "ビジネスとファイナンス": {
    vietnameseName: "Kinh doanh & Tài chính",
    icon: "💼",
    isPopular: true,
  },
  "健康とウェルネス": {
    vietnameseName: "Sức khỏe & Đời sống",
    icon: "🌿",
    isPopular: false,
  },
  "文化と社会": {
    vietnameseName: "Văn hóa & Xã hội",
    icon: "🏯",
    isPopular: true,
  },
  "科学と自然": {
    vietnameseName: "Khoa học & Tự nhiên",
    icon: "🔬",
    isPopular: false,
  },
  "旅行と観光": {
    vietnameseName: "Du lịch & Khám phá",
    icon: "✈️",
    isPopular: false,
  },
  // Fallbacks if backend already returns Vietnamese
  "học tập & phát triển": {
    vietnameseName: "Học tập & Phát triển",
    icon: "📚",
    isPopular: true,
  },
  "kinh doanh & tài chính": {
    vietnameseName: "Kinh doanh & Tài chính",
    icon: "💼",
    isPopular: true,
  },
  "giải trí & truyền thông": {
    vietnameseName: "Giải trí & Truyền thông",
    icon: "🎬",
    isPopular: true,
  },
  "văn hóa & xã hội": {
    vietnameseName: "Văn hóa & Xã hội",
    icon: "🏯",
    isPopular: true,
  },
  "khoa học & tự nhiên": {
    vietnameseName: "Khoa học & Tự nhiên",
    icon: "🔬",
    isPopular: false,
  },
  "du lịch & khám phá": {
    vietnameseName: "Du lịch & Khám phá",
    icon: "✈️",
    isPopular: false,
  },
  "sức khỏe & đời sống": {
    vietnameseName: "Sức khỏe & Đời sống",
    icon: "🌿",
    isPopular: false,
  },
  "it & phát triển phần mềm": {
    vietnameseName: "IT & Phát triển phần mềm",
    icon: "💻",
    isPopular: true,
  },
  "họp hành & đàm phán": {
    vietnameseName: "Họp hành & Đàm phán",
    icon: "🤝",
    isPopular: true,
  },
  "giao tiếp công sở (business)": {
    vietnameseName: "Giao tiếp công sở (Business)",
    icon: "🏢",
    isPopular: true,
  },
  "đời sống & sinh hoạt nhật bản": {
    vietnameseName: "Đời sống & Sinh hoạt Nhật Bản",
    icon: "☕",
    isPopular: false,
  },
};

export function getCategoryVietnameseName(name?: string | null, fallbackKey?: string | null): string {
  if (name) {
    const key = name.trim().toLowerCase();
    if (CATEGORY_TRANSLATIONS[key]?.vietnameseName) {
      return CATEGORY_TRANSLATIONS[key].vietnameseName;
    }
  }
  if (fallbackKey) {
    const key = fallbackKey.trim().toLowerCase();
    if (CATEGORY_TRANSLATIONS[key]?.vietnameseName) {
      return CATEGORY_TRANSLATIONS[key].vietnameseName;
    }
  }
  return name || "";
}

export function getCategoryIcon(name?: string | null, fallbackKey?: string | null): string {
  if (name) {
    const key = name.trim().toLowerCase();
    if (CATEGORY_TRANSLATIONS[key]?.icon) {
      return CATEGORY_TRANSLATIONS[key].icon;
    }
  }
  if (fallbackKey) {
    const key = fallbackKey.trim().toLowerCase();
    if (CATEGORY_TRANSLATIONS[key]?.icon) {
      return CATEGORY_TRANSLATIONS[key].icon;
    }
  }
  return "📁";
}

export function isCategoryPopular(name?: string | null, fallbackKey?: string | null): boolean {
  if (name) {
    const key = name.trim().toLowerCase();
    if (key in CATEGORY_TRANSLATIONS) {
      return CATEGORY_TRANSLATIONS[key].isPopular;
    }
  }
  if (fallbackKey) {
    const key = fallbackKey.trim().toLowerCase();
    if (key in CATEGORY_TRANSLATIONS) {
      return CATEGORY_TRANSLATIONS[key].isPopular;
    }
  }
  return true;
}

/**
 * Trả về Icon Lucide chuẩn hóa cho thể loại nội dung (Đồng bộ tuyệt đối giữa thẻ danh mục bên trái và tiêu đề/thẻ video bên phải)
 */
export function getCategoryLucideIcon(name?: string | null, fallbackKey?: string | null): LucideIcon {
  const key = `${name || ""} ${fallbackKey || ""}`.trim().toLowerCase();
  
  if (key.includes("learning") || key.includes("học tập") || key.includes("phát triển") || key.includes("開発") || key.includes("学習")) {
    return GraduationCap;
  }
  if (key.includes("business") || key.includes("finance") || key.includes("kinh doanh") || key.includes("tài chính") || key.includes("ビジネス") || key.includes("ファイナンス")) {
    return Briefcase;
  }
  if (key.includes("entertainment") || key.includes("media") || key.includes("giải trí") || key.includes("truyền thông") || key.includes("エンターテインメント") || key.includes("メディア")) {
    return Film;
  }
  if (key.includes("culture") || key.includes("society") || key.includes("văn hóa") || key.includes("xã hội") || key.includes("文化") || key.includes("社会")) {
    return Landmark;
  }
  if (key.includes("health") || key.includes("wellness") || key.includes("sức khỏe") || key.includes("đời sống") || key.includes("健康") || key.includes("ウェルネス")) {
    return HeartPulse;
  }
  if (key.includes("science") || key.includes("nature") || key.includes("khoa học") || key.includes("tự nhiên") || key.includes("科学") || key.includes("自然")) {
    return Sparkles;
  }
  if (key.includes("travel") || key.includes("tourism") || key.includes("du lịch") || key.includes("khám phá") || key.includes("旅行") || key.includes("観光")) {
    return Compass;
  }

  return Folder;
}
