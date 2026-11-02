import type {
  ContentCategory,
  ProcessingPolicy,
  AsrModelType,
  TokenizerEngine,
  SplitMode,
} from "@/types/curator";
import type { ContentCategoryResponse } from "@/types/content-category";

export type CategoryWithPolicies = ContentCategory & {
  status: "active" | "draft";
  policies: ProcessingPolicy[];
};

export const INITIAL_CATEGORIES_DATA: CategoryWithPolicies[] = [
  {
    id: "c1",
    code: "anime",
    nameJa: "アニメ",
    nameVi: "Anime & Hoạt họa",
    description:
      "Các tập phim Anime, phim hoạt hình Nhật Bản và phỏng vấn diễn viên lồng tiếng (Seiyuu). Ngôn ngữ giao tiếp tự nhiên, nhiều khẩu ngữ và từ lóng giới trẻ.",
    badgeColor: "#E8A33D",
    icon: "🎬",
    activePoliciesCount: 2,
    totalVideosCount: 38,
    createdAt: "2024-01-15T08:30:00.000Z",
    updatedAt: "2024-03-20T14:15:00.000Z",
    status: "active",
    policies: [
      {
        id: "p1_1",
        name: "Anime Slang Whisper Pipeline",
        categoryId: "c1",
        asrConfig: {
          modelType: "whisper-large-v3",
          temperature: 0.2,
          initialPrompt: "アニメ、若者言葉、口語表現",
          noSpeechThreshold: 0.1,
          language: "ja",
        },
        nlpConfig: {
          engine: "ginza-electra",
          splitMode: "C",
          includeFurigana: true,
          enableRomaji: false,
        },
        slangSensitivity: "high",
        targetProficiency: "all",
        isDefault: true,
        status: "active",
      },
      {
        id: "p1_2",
        name: "Anime Drama Dialogue Fast-DTW Pipeline",
        categoryId: "c1",
        asrConfig: {
          modelType: "whisper-medium",
          temperature: 0.15,
          initialPrompt: "日常会話、感情表現、日常ドラマ",
          noSpeechThreshold: 0.08,
          language: "ja",
        },
        nlpConfig: {
          engine: "ginza-electra",
          splitMode: "B",
          includeFurigana: true,
          enableRomaji: true,
        },
        slangSensitivity: "medium",
        targetProficiency: "N3",
        isDefault: false,
        status: "active",
      },
    ],
  },
  {
    id: "c2",
    code: "news",
    nameJa: "ニュース",
    nameVi: "Tin tức thời sự",
    description:
      "Bản tin NHK News, truyền hình Tokyo và phân tích kinh tế chính luận. Ngôn ngữ chuẩn mực (Hyojungo), phát âm rõ ràng, giàu từ vựng Hán tự và kính ngữ lịch sự.",
    badgeColor: "#2E90D9",
    icon: "📺",
    activePoliciesCount: 1,
    totalVideosCount: 26,
    createdAt: "2024-01-18T10:00:00.000Z",
    updatedAt: "2024-03-22T09:40:00.000Z",
    status: "active",
    policies: [
      {
        id: "p2_1",
        name: "NHK Formal Keigo Policy",
        categoryId: "c2",
        asrConfig: {
          modelType: "whisper-medium",
          temperature: 0.1,
          initialPrompt: "NHKニュース、標準語、敬語、公的発表",
          noSpeechThreshold: 0.05,
          language: "ja",
        },
        nlpConfig: {
          engine: "sudachi-py",
          splitMode: "B",
          includeFurigana: true,
          enableRomaji: false,
        },
        slangSensitivity: "low",
        targetProficiency: "N2",
        isDefault: true,
        status: "active",
      },
    ],
  },
  {
    id: "c3",
    code: "vlog",
    nameJa: "ビデオブログ",
    nameVi: "Vlog Đời sống & Du lịch",
    description:
      "Nhật ký video đời sống thường nhật, khám phá ẩm thực đường phố và phố xá Tokyo. Ngữ điệu tự nhiên, câu thoại ngắn gọn và tình huống giao tiếp thực tế.",
    badgeColor: "#5B8267",
    icon: "📹",
    activePoliciesCount: 1,
    totalVideosCount: 21,
    createdAt: "2024-02-01T11:20:00.000Z",
    updatedAt: "2024-03-25T16:00:00.000Z",
    status: "active",
    policies: [
      {
        id: "p3_1",
        name: "Casual Vlog Everyday Pipeline",
        categoryId: "c3",
        asrConfig: {
          modelType: "faster-whisper-japanese",
          temperature: 0.3,
          initialPrompt: "日常会話、街歩き、グルメ、カジュアル",
          noSpeechThreshold: 0.2,
          language: "ja",
        },
        nlpConfig: {
          engine: "ginza-electra",
          splitMode: "A",
          includeFurigana: true,
          enableRomaji: true,
        },
        slangSensitivity: "medium",
        targetProficiency: "N4",
        isDefault: true,
        status: "active",
      },
    ],
  },
  {
    id: "c4",
    code: "business",
    nameJa: "ビジネス会話",
    nameVi: "Tiếng Nhật Thương mại",
    description:
      "Hội thoại đàm phán doanh nghiệp, quy tắc email Keigo và văn hóa công sở Nhật Bản. Chuyên sâu về kính ngữ Tôn kính ngữ (Sonkeigo) và Khiêm nhường ngữ (Kenjougo).",
    badgeColor: "#7C3AED",
    icon: "💼",
    activePoliciesCount: 2,
    totalVideosCount: 29,
    createdAt: "2024-02-10T14:00:00.000Z",
    updatedAt: "2024-03-26T11:30:00.000Z",
    status: "active",
    policies: [
      {
        id: "p4_1",
        name: "Business Negotiation Keigo Engine",
        categoryId: "c4",
        asrConfig: {
          modelType: "whisper-large-v3",
          temperature: 0.12,
          initialPrompt: "ビジネス敬語、商談、謙譲語、尊敬語、丁寧語",
          noSpeechThreshold: 0.08,
          language: "ja",
        },
        nlpConfig: {
          engine: "sudachi-py",
          splitMode: "C",
          includeFurigana: true,
          enableRomaji: false,
        },
        slangSensitivity: "low",
        targetProficiency: "N1",
        isDefault: true,
        status: "active",
      },
      {
        id: "p4_2",
        name: "Corporate Meeting Minutes Formal Policy",
        categoryId: "c4",
        asrConfig: {
          modelType: "whisper-medium",
          temperature: 0.08,
          initialPrompt: "会議議事録、公的報告、発表会",
          noSpeechThreshold: 0.05,
          language: "ja",
        },
        nlpConfig: {
          engine: "sudachi-py",
          splitMode: "C",
          includeFurigana: true,
          enableRomaji: false,
        },
        slangSensitivity: "low",
        targetProficiency: "N1",
        isDefault: false,
        status: "active",
      },
    ],
  },
  {
    id: "c5",
    code: "culture",
    nameJa: "伝統文化",
    nameVi: "Văn hóa & Truyền thống",
    description:
      "Phim tài liệu trà đạo, lễ hội Matsuri, lịch sử thời Edo và các loại hình nghệ thuật truyền thống Nhật Bản.",
    badgeColor: "#E86A92",
    icon: "🏯",
    activePoliciesCount: 1,
    totalVideosCount: 8,
    createdAt: "2024-02-28T09:15:00.000Z",
    updatedAt: "2024-03-15T08:00:00.000Z",
    status: "draft",
    policies: [
      {
        id: "p5_1",
        name: "Traditional Arts & Documentary Pipeline",
        categoryId: "c5",
        asrConfig: {
          modelType: "whisper-large-v3",
          temperature: 0.18,
          initialPrompt: "茶道、歴史、伝統文化、古典",
          noSpeechThreshold: 0.1,
          language: "ja",
        },
        nlpConfig: {
          engine: "ginza-electra",
          splitMode: "C",
          includeFurigana: true,
          enableRomaji: false,
        },
        slangSensitivity: "low",
        targetProficiency: "N2",
        isDefault: true,
        status: "draft",
      },
    ],
  },
  {
    id: "c6",
    code: "gaming",
    nameJa: "ゲーム・ネット俗語",
    nameVi: "Gaming & Internet Slang",
    description:
      "Video livestream game, bình luận giải đấu eSports và meme thịnh hành. Chứa mật độ cao tiếng lóng internet, từ viết tắt và khẩu ngữ mạng xã hội.",
    badgeColor: "#0D9488",
    icon: "🎮",
    activePoliciesCount: 1,
    totalVideosCount: 16,
    createdAt: "2024-03-01T10:00:00.000Z",
    updatedAt: "2024-03-20T10:00:00.000Z",
    status: "active",
    policies: [
      {
        id: "p6_1",
        name: "Gaming & Net-slang Whisper Pipeline",
        categoryId: "c6",
        asrConfig: {
          modelType: "whisper-large-v3",
          temperature: 0.25,
          initialPrompt: "ゲーム実況、ネットスラング、配信、草生える、バズる",
          noSpeechThreshold: 0.15,
          language: "ja",
        },
        nlpConfig: {
          engine: "ginza-electra",
          splitMode: "C",
          includeFurigana: true,
          enableRomaji: false,
        },
        slangSensitivity: "high",
        targetProficiency: "all",
        isDefault: true,
        status: "active",
      },
    ],
  },
];

const STORAGE_KEY = "rakushu_curator_categories_v2";

export function loadCategoriesFromStorage(): CategoryWithPolicies[] {
  if (typeof window === "undefined") return INITIAL_CATEGORIES_DATA;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_CATEGORIES_DATA));
      return INITIAL_CATEGORIES_DATA;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_CATEGORIES_DATA;
  } catch (err) {
    console.error("Failed to load categories from localStorage:", err);
    return INITIAL_CATEGORIES_DATA;
  }
}

export function saveCategoriesToStorage(categories: CategoryWithPolicies[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(categories));
  } catch (err) {
    console.error("Failed to save categories to localStorage:", err);
  }
}

export function getCategoryByIdOrCode(identifier: string): CategoryWithPolicies | undefined {
  const categories = loadCategoriesFromStorage();
  const lower = identifier.toLowerCase();
  return categories.find((c) => c.id === identifier || c.code.toLowerCase() === lower);
}

export function updateCategoryInStorage(updated: CategoryWithPolicies): CategoryWithPolicies[] {
  const categories = loadCategoriesFromStorage();
  const idx = categories.findIndex((c) => c.id === updated.id || c.code.toLowerCase() === updated.code.toLowerCase());
  let next: CategoryWithPolicies[];
  if (idx >= 0) {
    next = [...categories];
    next[idx] = updated;
  } else {
    next = [updated, ...categories];
  }
  saveCategoriesToStorage(next);
  return next;
}

const DEFAULT_CATEGORY_VISUALS: Record<string, { icon: string; badgeColor: string }> = {
  anime: { icon: "🎬", badgeColor: "#E8A33D" },
  vlog: { icon: "📹", badgeColor: "#5B8267" },
  news: { icon: "📺", badgeColor: "#2E90D9" },
  business: { icon: "💼", badgeColor: "#7C3AED" },
  culture: { icon: "🏯", badgeColor: "#E86A92" },
  gaming: { icon: "🎮", badgeColor: "#10B981" },
  music: { icon: "🎵", badgeColor: "#E11D48" },
  podcast: { icon: "🎙️", badgeColor: "#0D9488" },
  food: { icon: "🍜", badgeColor: "#E8A33D" },
  education: { icon: "📚", badgeColor: "#2E90D9" },
  conversation: { icon: "🗣️", badgeColor: "#5B8267" },
  drama: { icon: "🎭", badgeColor: "#E86A92" },
};

const PALETTE_COLORS = [
  "#5B8267", "#2E90D9", "#E8A33D", "#E86A92", "#7C3AED",
  "#E11D48", "#10B981", "#0D9488", "#475569"
];

const PALETTE_ICONS = [
  "🎬", "📺", "📹", "💼", "🏯", "🌸", "🎮", "📚", "🎙️", "🍜", "📻", "🍵", "⛩️", "🍱", "🎌", "✈️"
];

export function mapBackendCategoryToWithPolicies(
  item: ContentCategoryResponse,
  localCache?: CategoryWithPolicies[]
): CategoryWithPolicies {
  const codeKey = (item.code || item.slug || "").toLowerCase();
  const existing = localCache?.find(
    (c) => c.id === item.id || c.code.toLowerCase() === codeKey
  );

  // Deterministic fallback based on code string
  const hash = Math.abs(
    codeKey.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0)
  );
  const fallbackColor = PALETTE_COLORS[hash % PALETTE_COLORS.length];
  const fallbackIcon = PALETTE_ICONS[hash % PALETTE_ICONS.length];

  const visual = DEFAULT_CATEGORY_VISUALS[codeKey] || {
    icon: fallbackIcon,
    badgeColor: fallbackColor,
  };

  return {
    id: item.id,
    code: item.code || item.slug,
    nameJa: item.japaneseName || existing?.nameJa || "",
    nameVi: item.name || existing?.nameVi || "",
    description: item.description ?? existing?.description ?? "",
    displayOrder: item.displayOrder ?? existing?.displayOrder ?? 0,
    badgeColor: existing?.badgeColor || visual.badgeColor,
    icon: existing?.icon || visual.icon,
    activePoliciesCount:
      existing?.activePoliciesCount ??
      (existing?.policies ? existing.policies.filter((p) => p.status === "active").length : 0),
    totalVideosCount: existing?.totalVideosCount ?? 0,
    createdAt: item.createdAt || existing?.createdAt || new Date().toISOString(),
    updatedAt: item.updatedAt || existing?.updatedAt || new Date().toISOString(),
    status: item.isActive ? "active" : "draft",
    policies: existing?.policies || [],
  };
}

export function mapBackendCategoriesList(
  items: ContentCategoryResponse[],
  localCache?: CategoryWithPolicies[]
): CategoryWithPolicies[] {
  return items.map((item) => mapBackendCategoryToWithPolicies(item, localCache));
}

