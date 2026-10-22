"use client";

import React, { useMemo } from "react";
import { Sparkles, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { JLPTLevel, ContentCategoryItem } from "@/types/profile";
import { LearningTimeLineChart } from "./learning-time-line-chart";
import { toSlug } from "@/lib/slug";

export interface CategoryItem {
  id: string;
  code: string;
  nameJa: string;
  nameVi: string;
  description: string;
  badgeColor: string;
  icon: string;
  totalVideosCount: number;
  series: {
    id: string;
    title: string;
    description: string;
    coverThumbnail: string;
    episodeCount: number;
    tags: string[];
    jlptLevel: JLPTLevel;
  }[];
  videos: {
    id: string;
    title: string;
    japaneseTitle: string;
    thumbnail: string;
    duration: string;
    channelName: string;
    jlptLevel: JLPTLevel;
    viewsText?: string;
  }[];
}

export const CATEGORIES_WITH_CONTENT: CategoryItem[] = [
  {
    id: "c1",
    code: "ENTERTAINMENT",
    nameJa: "アニメ・エンタメ",
    nameVi: "Anime & Giải trí",
    description:
      "Tuyển tập các đoạn đối thoại từ Jujutsu Kaisen, Frieren, Spy x Family để luyện Shadowing và bắt chước ngữ điệu nhân vật tự nhiên.",
    badgeColor: "#E8A33D",
    icon: "🎬",
    totalVideosCount: 38,
    series: [
      {
        id: "s-anime-1",
        title: "Hội thoại Anime & Tiếng lóng đời thường",
        description:
          "Tuyển tập các trích đoạn đối thoại giàu biểu cảm cảm xúc từ anime nổi tiếng giúp bắt chước ngữ điệu chân thực.",
        coverThumbnail:
          "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&auto=format&fit=crop&q=80",
        episodeCount: 12,
        tags: ["#Anime", "#HoiThoai", "#GiaoTiep"],
        jlptLevel: "N3",
      },
      {
        id: "s-anime-2",
        title: "Lồng tiếng Seiyuu & Kỹ thuật phát âm chuẩn",
        description:
          "Phân tích cách nhấn nhá cao độ (Pitch Accent) và cách nhả chữ của các diễn viên lồng tiếng hàng đầu Nhật Bản.",
        coverThumbnail:
          "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=800&auto=format&fit=crop&q=80",
        episodeCount: 8,
        tags: ["#Seiyuu", "#PitchAccent", "#PhatAm"],
        jlptLevel: "N2",
      },
    ],
    videos: [
      {
        id: "v-anime-1",
        title: "Luyện Shadowing qua Anime: Biểu cảm giao tiếp tự nhiên",
        japaneseTitle: "アニメで学ぶ自然な日常会話とリアクション表現",
        thumbnail:
          "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600&auto=format&fit=crop&q=80",
        duration: "04:33",
        channelName: "Anime Nihongo Hub",
        jlptLevel: "N3",
      },
      {
        id: "v-anime-2",
        title: "Từ lóng giới trẻ Nhật Bản trong Anime thịnh hành",
        japaneseTitle: "流行りのアニメから学ぶ若者言葉とスラング表現",
        thumbnail:
          "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=600&auto=format&fit=crop&q=80",
        duration: "06:15",
        channelName: "Seiyuu Talk JP",
        jlptLevel: "N3",
      },
      {
        id: "v-anime-3",
        title: "Phân tích ngữ điệu nhân vật: Frieren & Ngôn ngữ hoài niệm",
        japaneseTitle: "葬送のフリーレンに見る静かなイントネーション解説",
        thumbnail:
          "https://images.unsplash.com/photo-1563089145-599997674d42?w=600&auto=format&fit=crop&q=80",
        duration: "08:45",
        channelName: "Kyoto Immersion",
        jlptLevel: "N2",
      },
    ],
  },
  {
    id: "c2",
    code: "LEARNING",
    nameJa: "学習・ニュース",
    nameVi: "Học tập & Tin tức NHK",
    description:
      "Bản tin chính luận chuẩn giọng Tokyo (Hyojungo), bồi dưỡng từ vựng báo chí kinh tế, thời sự và kính ngữ trang trọng.",
    badgeColor: "#2E90D9",
    icon: "📺",
    totalVideosCount: 26,
    series: [
      {
        id: "s-news-1",
        title: "Bản tin thời sự NHK Hyojungo Chuyên đề",
        description:
          "Chuỗi bản tin chính luận chuẩn giọng Tokyo Hyojungo, bồi dưỡng vốn từ vựng thời sự chính trị và xã hội.",
        coverThumbnail:
          "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=800&auto=format&fit=crop&q=80",
        episodeCount: 15,
        tags: ["#NHKNews", "#ChinhLuan", "#Hyojungo"],
        jlptLevel: "N2",
      },
      {
        id: "s-news-2",
        title: "Kinh tế & Thị trường Nhật Bản TV Tokyo",
        description:
          "Phân tích chuyên sâu chuyển động kinh tế Nhật Bản, chính sách tài khóa và thị trường tiêu dùng.",
        coverThumbnail:
          "https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?w=800&auto=format&fit=crop&q=80",
        episodeCount: 10,
        tags: ["#KinhTe", "#ThiTruong", "#Keizai"],
        jlptLevel: "N1",
      },
    ],
    videos: [
      {
        id: "v-news-1",
        title: "NHK News: Xu hướng làm việc kết hợp (Hybrid) tại Tokyo",
        japaneseTitle: "NHKニュース：都内企業のハイブリッドワーク最前線",
        thumbnail:
          "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=600&auto=format&fit=crop&q=80",
        duration: "05:20",
        channelName: "NHK World Japan",
        jlptLevel: "N2",
      },
      {
        id: "v-news-2",
        title: "Thời sự ngắn: Trí tuệ nhân tạo AI trong lớp học Nhật Bản",
        japaneseTitle: "教育現場における生成AI活用の最新動向と課題",
        thumbnail:
          "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=600&auto=format&fit=crop&q=80",
        duration: "03:45",
        channelName: "Tokyo TV Morning",
        jlptLevel: "N3",
      },
      {
        id: "v-news-3",
        title: "Tài chính tiêu dùng: Tác động của đồng Yên lên đời sống người dân",
        japaneseTitle: "円安がもたらす生活への影響と物価高対策の現場",
        thumbnail:
          "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=600&auto=format&fit=crop&q=80",
        duration: "07:12",
        channelName: "Nikkei Insight",
        jlptLevel: "N1",
      },
    ],
  },
  {
    id: "c3",
    code: "TRAVEL",
    nameJa: "旅行・暮らし",
    nameVi: "Du lịch & Đời sống Vlog",
    description:
      "Tình huống thực tế khi đi quán cà phê, săn đồ vintage, đi siêu thị ban đêm tại Tokyo giúp tự tin giao tiếp khi sang Nhật.",
    badgeColor: "#5B8267",
    icon: "📹",
    totalVideosCount: 21,
    series: [
      {
        id: "s-vlog-1",
        title: "Vlog đời sống Tokyo & Giao tiếp thực tế",
        description:
          "Chuỗi vlog chân thực ghi lại nhịp sống thường nhật tại Tokyo: gọi món cà phê, đi tàu điện, mua sắm tiện lợi.",
        coverThumbnail:
          "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop&q=80",
        episodeCount: 14,
        tags: ["#TokyoLife", "#CafeVlog", "#DoiSong"],
        jlptLevel: "N4",
      },
      {
        id: "s-vlog-2",
        title: "Hành trình khám phá cố đô Kyoto & Tiếng Kansai",
        description:
          "Khám phá các ngõ hẻm cố đô Kyoto, ẩm thực đường phố và làm quen với ngữ điệu Kansai-ben ấm áp.",
        coverThumbnail:
          "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800&auto=format&fit=crop&q=80",
        episodeCount: 9,
        tags: ["#Kyoto", "#KansaiBen", "#DuLich"],
        jlptLevel: "N3",
      },
    ],
    videos: [
      {
        id: "v-vlog-1",
        title: "Một ngày làm việc của lập trình viên tại Shibuya, Tokyo",
        japaneseTitle: "渋谷で働くITエンジニアのリアルな1日ルーティン",
        thumbnail:
          "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=600&auto=format&fit=crop&q=80",
        duration: "12:10",
        channelName: "Tokyo Life Vlogs",
        jlptLevel: "N4",
      },
      {
        id: "v-vlog-2",
        title: "Đi siêu thị đêm Nhật Bản: Từ vựng thực phẩm & Quầy thu ngân",
        japaneseTitle: "夜の日本のスーパーで買い物：セルフレジと食材単語",
        thumbnail:
          "https://images.unsplash.com/photo-1542838132-92c53300491e?w=600&auto=format&fit=crop&q=80",
        duration: "08:30",
        channelName: "Japan Daily Walk",
        jlptLevel: "N5",
      },
      {
        id: "v-vlog-3",
        title: "Khám phá tiệm cà phê sách cổ tại phố Jimbocho, Tokyo",
        japaneseTitle: "神保町の古本カフェ巡りと心地よい読書タイム",
        thumbnail:
          "https://images.unsplash.com/photo-1521017432531-fbd92d768814?w=600&auto=format&fit=crop&q=80",
        duration: "10:45",
        channelName: "Tokyo Coffee Walk",
        jlptLevel: "N3",
      },
    ],
  },
  {
    id: "c4",
    code: "BUSINESS_FINANCE",
    nameJa: "ビジネス・金融",
    nameVi: "Kinh doanh & Thương mại",
    description:
      "Hội thoại đàm phán doanh nghiệp, quy tắc viết email Keigo, phong thái trao danh thiếp Meishi và văn hóa công sở Nhật.",
    badgeColor: "#7C3AED",
    icon: "💼",
    totalVideosCount: 29,
    series: [
      {
        id: "s-biz-1",
        title: "Tiếng Nhật thương mại & Đàm phán doanh nghiệp",
        description:
          "Quy tắc viết email Keigo chuẩn mực, phong thái trao danh thiếp và cách thức thương lượng hợp đồng.",
        coverThumbnail:
          "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&auto=format&fit=crop&q=80",
        episodeCount: 16,
        tags: ["#Keigo", "#ThuongMai", "#HopTac"],
        jlptLevel: "N1",
      },
      {
        id: "s-biz-2",
        title: "Văn hóa công sở & Kính ngữ thực chiến Hou-Ren-So",
        description:
          "Báo cáo, liên lạc và thảo luận chuẩn tác phong văn hóa doanh nghiệp Nhật Bản (Horenso).",
        coverThumbnail:
          "https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&auto=format&fit=crop&q=80",
        episodeCount: 12,
        tags: ["#Horenso", "#CongSo", "#Sonkeigo"],
        jlptLevel: "N2",
      },
    ],
    videos: [
      {
        id: "v-biz-1",
        title: "Hướng dẫn viết email công việc bằng Keigo chuẩn mực",
        japaneseTitle: "失敗しないビジネスメールの書き方と敬語マナー",
        thumbnail:
          "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600&auto=format&fit=crop&q=80",
        duration: "09:50",
        channelName: "Business Nihongo Pro",
        jlptLevel: "N2",
      },
      {
        id: "v-biz-2",
        title: "Kỹ năng trao danh thiếp và chào hỏi đối tác Nhật Bản",
        japaneseTitle: "第一印象を決める名刺交換の作法と挨拶フレーズ",
        thumbnail:
          "https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=600&auto=format&fit=crop&q=80",
        duration: "06:20",
        channelName: "Corporate Manner JP",
        jlptLevel: "N3",
      },
      {
        id: "v-biz-3",
        title: "Hội thoại đàm phán hợp đồng và xử lý tình huống khẩn cấp",
        japaneseTitle: "契約交渉における妥協点の見極めと対応話法",
        thumbnail:
          "https://images.unsplash.com/photo-1450133064473-71024230f91b?w=600&auto=format&fit=crop&q=80",
        duration: "14:15",
        channelName: "Keigo Master Class",
        jlptLevel: "N1",
      },
    ],
  },
  {
    id: "c5",
    code: "CULTURE_SOCIETY",
    nameJa: "伝統文化・社会",
    nameVi: "Văn hóa truyền thống & Trà đạo",
    description:
      "Khám phá tinh thần Trà đạo Urasenke, kiến trúc đền chùa cố đô Kyoto và nghệ thuật rèn kiếm Katana cùng nghệ nhân Shokunin.",
    badgeColor: "#BE123C",
    icon: "⛩️",
    totalVideosCount: 19,
    series: [
      {
        id: "s-cul-1",
        title: "Văn hóa truyền thống & Mỹ học Nhật Bản",
        description:
          "Khám phá tinh thần Trà đạo Urasenke, nghệ thuật cắm hoa Ikebana và triết lý Wabi-Sabi ngàn năm.",
        coverThumbnail:
          "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800&auto=format&fit=crop&q=80",
        episodeCount: 11,
        tags: ["#TraDao", "#Kyoto", "#WabiSabi"],
        jlptLevel: "N2",
      },
      {
        id: "s-cul-2",
        title: "Phong tục lễ hội Matsuri qua 4 mùa nước Nhật",
        description:
          "Lắng nghe những câu chuyện linh thiêng đằng sau các lễ hội lớn nhất từ Gion Matsuri đến Nebuta Matsuri.",
        coverThumbnail:
          "https://images.unsplash.com/photo-1528164344705-475426879c0d?w=800&auto=format&fit=crop&q=80",
        episodeCount: 8,
        tags: ["#Matsuri", "#BonOdori", "#TruyenThong"],
        jlptLevel: "N3",
      },
    ],
    videos: [
      {
        id: "v-cul-1",
        title: "Trải nghiệm nghi thức Trà đạo Urasenke tại Kyoto",
        japaneseTitle: "京都・裏千家茶道体験：一期一会の心とおもてなし",
        thumbnail:
          "https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=600&auto=format&fit=crop&q=80",
        duration: "07:40",
        channelName: "Tradition & Craft Japan",
        jlptLevel: "N3",
      },
      {
        id: "v-cul-2",
        title: "Nghệ thuật làm đồ gốm Kintsugi: Triết lý cái đẹp bất toàn",
        japaneseTitle: "金継ぎに見る不完全の美：壊れた器の再生技術",
        thumbnail:
          "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=600&auto=format&fit=crop&q=80",
        duration: "11:25",
        channelName: "Kyoto Artisans",
        jlptLevel: "N2",
      },
      {
        id: "v-cul-3",
        title: "Khám phá kiến trúc đền chùa Thần đạo Shinto nghìn năm tuổi",
        japaneseTitle: "千年の時を越える神社建築の秘密と参拝作法",
        thumbnail:
          "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=600&auto=format&fit=crop&q=80",
        duration: "08:50",
        channelName: "Shinto Discovery",
        jlptLevel: "N3",
      },
    ],
  },
  {
    id: "c6",
    code: "HEALTH_WELLNESS",
    nameJa: "健康・ウェルネス",
    nameVi: "Sức khỏe & Lối sống lành mạnh",
    description:
      "Chăm sóc sức khỏe theo phong cách Nhật Bản, thói quen ăn uống Washoku, dưỡng sinh và thuật ngữ y tế thường thức.",
    badgeColor: "#0D9488",
    icon: "🌿",
    totalVideosCount: 18,
    series: [
      {
        id: "s-health-1",
        title: "Dưỡng sinh & Ẩm thực trường thọ Nhật Bản",
        description:
          "Tìm hiểu văn hóa ẩm thực Washoku cân bằng dinh dưỡng, thói quen tắm Onsen và lối sống Ikigai.",
        coverThumbnail:
          "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=800&auto=format&fit=crop&q=80",
        episodeCount: 10,
        tags: ["#Health", "#Washoku", "#Onsen"],
        jlptLevel: "N3",
      },
    ],
    videos: [
      {
        id: "v-health-1",
        title: "Bí quyết sống khỏe của người Nhật: Chế độ ăn uống Ichiju-Sansai",
        japaneseTitle: "一汁三菜で健康に生きる：日本の伝統的な食生活",
        thumbnail:
          "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&auto=format&fit=crop&q=80",
        duration: "08:15",
        channelName: "Japan Health Life",
        jlptLevel: "N3",
      },
      {
        id: "v-health-2",
        title: "Từ vựng khám bệnh và mua thuốc tại nhà thuốc Nhật Bản",
        japaneseTitle: "ドラッグストアで役立つ薬の単語と症状の伝え方",
        thumbnail:
          "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=600&auto=format&fit=crop&q=80",
        duration: "06:40",
        channelName: "Medical Nihongo",
        jlptLevel: "N4",
      },
    ],
  },
  {
    id: "c7",
    code: "SCIENCE_NATURE",
    nameJa: "科学・自然",
    nameVi: "Khoa học & Tự nhiên Nhật Bản",
    description:
      "Khám phá công nghệ Shinkansen, robot AI, vũ trụ JAXA cùng thế giới sinh thái thiên nhiên phong phú của 4 mùa nước Nhật.",
    badgeColor: "#0284C7",
    icon: "🔬",
    totalVideosCount: 22,
    series: [
      {
        id: "s-sci-1",
        title: "Công nghệ tiên phong & Tương lai Nhật Bản",
        description:
          "Những sáng chế công nghệ đột phá, tàu đệm từ Maglev và robot hỗ trợ thế hệ mới.",
        coverThumbnail:
          "https://images.unsplash.com/photo-1507413245164-6160d8298b31?w=800&auto=format&fit=crop&q=80",
        episodeCount: 8,
        tags: ["#Science", "#Technology", "#Shinkansen"],
        jlptLevel: "N2",
      },
    ],
    videos: [
      {
        id: "v-sci-1",
        title: "Kỳ tích công nghệ tàu Shinkansen: An toàn tuyệt đối và tốc độ",
        japaneseTitle: "新幹線の安全性と定時運行を支える驚異の最新技術",
        thumbnail:
          "https://images.unsplash.com/photo-1507413245164-6160d8298b31?w=600&auto=format&fit=crop&q=80",
        duration: "10:12",
        channelName: "Science Tech Japan",
        jlptLevel: "N2",
      },
    ],
  },
];

export interface ProfileCategoryItem {
  id: string;
  code: string;
  slug: string;
  name?: string;
  nameJa: string;
  nameVi: string;
  description: string;
  badgeColor: string;
  themeColor: string;
  icon: string;
}

export const getCategoryColor = (cat: any): string => {
  if (!cat) return "#5B8267";
  if (cat.themeColor && typeof cat.themeColor === "string" && cat.themeColor.trim()) {
    return cat.themeColor.trim();
  }
  if (cat.badgeColor && typeof cat.badgeColor === "string" && cat.badgeColor.trim()) {
    return cat.badgeColor.trim();
  }
  const palette = [
    "#5B8267", "#2E90D9", "#E8A33D", "#E86A92", "#7C3AED", "#E11D48", "#10B981", "#0D9488", "#475569"
  ];
  const str = cat.slug || cat.code || cat.name || cat.nameVi || cat.id || "";
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return palette[Math.abs(hash) % palette.length];
};

export const getCategoryIcon = (codeOrName: string, icon?: string): string => {
  if (icon && typeof icon === "string" && icon.trim()) return icon.trim();
  const lower = (codeOrName || "").toLowerCase();
  if (lower.includes("anime") || lower.includes("entertainment") || lower.includes("hoạt họa") || lower.includes("giải trí")) return "🎬";
  if (lower.includes("learn") || lower.includes("học tập") || lower.includes("news") || lower.includes("tin tức")) return "📺";
  if (lower.includes("travel") || lower.includes("du lịch") || lower.includes("vlog") || lower.includes("life") || lower.includes("đời sống")) return "📹";
  if (lower.includes("biz") || lower.includes("business") || lower.includes("kinh doanh") || lower.includes("thương mại") || lower.includes("finance") || lower.includes("tài chính")) return "💼";
  if (lower.includes("culture") || lower.includes("văn hóa") || lower.includes("lịch sử") || lower.includes("society") || lower.includes("xã hội")) return "⛩️";
  if (lower.includes("health") || lower.includes("sức khỏe") || lower.includes("wellness") || lower.includes("ẩm thực") || lower.includes("lifestyle")) return "🌿";
  if (lower.includes("science") || lower.includes("khoa học") || lower.includes("nature") || lower.includes("tự nhiên")) return "🔬";
  if (lower.includes("tech") || lower.includes("công nghệ") || lower.includes("it")) return "💻";
  if (lower.includes("music") || lower.includes("âm nhạc") || lower.includes("art")) return "🎵";
  return "🏷️";
};

export const isCategorySelected = (cat: any, selectedIds: string[]) => {
  if (!selectedIds || selectedIds.length === 0) return false;
  return selectedIds.some((id) => {
    if (!id) return false;
    const cleanId = String(id).trim().toLowerCase();
    return (
      (cat.code && cleanId === String(cat.code).toLowerCase()) ||
      (cat.id && cleanId === String(cat.id).toLowerCase()) ||
      (cat.slug && cleanId === String(cat.slug).toLowerCase()) ||
      (cat.name && cleanId === String(cat.name).toLowerCase()) ||
      (cat.nameVi && cleanId === String(cat.nameVi).toLowerCase()) ||
      (cat.nameJa && cleanId === String(cat.nameJa).toLowerCase())
    );
  });
};

export interface CreateProfileInterestsSectionProps {
  categories?: ContentCategoryItem[];
  selectedInterests: string[];
  onToggleInterest: (interestId: string) => void;
  dailyLearningMinutes?: number;
  sessionDurationMinutes?: number;
  onDailyLearningMinutesChange?: (minutes: number) => void;
  onSessionDurationMinutesChange?: (minutes: number) => void;
}

export function CreateProfileInterestsSection({
  categories,
  selectedInterests,
  onToggleInterest,
  dailyLearningMinutes = 20,
  sessionDurationMinutes = 10,
  onDailyLearningMinutesChange,
  onSessionDurationMinutesChange,
}: CreateProfileInterestsSectionProps) {
  // Đồng bộ danh mục hiển thị chuẩn hóa giống hệt trang Profile
  const displayCategories: ProfileCategoryItem[] = useMemo(() => {
    if (categories && categories.length > 0) {
      return categories.map((c) => {
        const curatedMock = CATEGORIES_WITH_CONTENT.find(
          (m) =>
            (c.code && m.code.toUpperCase() === c.code.toUpperCase()) ||
            (c.name && m.nameVi.toLowerCase() === c.name.toLowerCase())
        );
        const color = getCategoryColor(c);
        return {
          id: c.id,
          code: c.code,
          slug: c.slug || (c.code ? c.code.toLowerCase() : toSlug(c.name || "")),
          name: c.name,
          nameJa: c.japaneseName || curatedMock?.nameJa || c.name,
          nameVi: c.name || curatedMock?.nameVi || "Chưa đặt tên",
          description: c.description || curatedMock?.description || "Thể loại nội dung tuyển chọn bởi Curator",
          badgeColor: color,
          themeColor: color,
          icon: getCategoryIcon(c.code || c.name, c.icon || curatedMock?.icon),
        };
      });
    }
    return CATEGORIES_WITH_CONTENT.map((m) => ({
      id: m.id,
      code: m.code,
      slug: m.code.toLowerCase(),
      name: m.nameVi,
      nameJa: m.nameJa,
      nameVi: m.nameVi,
      description: m.description,
      badgeColor: m.badgeColor,
      themeColor: m.badgeColor,
      icon: m.icon,
    }));
  }, [categories]);

  const selectedCount = useMemo(() => {
    return displayCategories.filter((cat) => isCategorySelected(cat, selectedInterests)).length;
  }, [displayCategories, selectedInterests]);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-300 dark:border-slate-800 p-6 md:p-7 shadow-sm transition-all hover:shadow-md animate-in fade-in slide-in-from-bottom-3 duration-500 space-y-6">
      {/* 1. Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center font-bold shadow-sm">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base md:text-lg font-black tracking-tight text-slate-900 dark:text-white uppercase">
                2. Sở thích nội dung học tập
              </h3>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                Đã chọn {selectedCount} thể loại
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Nhấp vào các thể loại bên dưới để chọn hoặc bỏ chọn theo sở thích của bạn
            </p>
          </div>
        </div>
      </div>

      {/* 2. Responsive Category Grid (Giống hệt trang Profile) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
        {displayCategories.map((cat) => {
          const isSelected = isCategorySelected(cat, selectedInterests);

          return (
            <div
              key={cat.id}
              onClick={() => {
                if (isSelected) {
                  const matchedItem = selectedInterests.find((id) => {
                    const cleanId = String(id).trim().toLowerCase();
                    return (
                      (cat.code && cleanId === String(cat.code).toLowerCase()) ||
                      (cat.id && cleanId === String(cat.id).toLowerCase()) ||
                      (cat.slug && cleanId === String(cat.slug).toLowerCase()) ||
                      (cat.name && cleanId === String(cat.name).toLowerCase()) ||
                      (cat.nameVi && cleanId === String(cat.nameVi).toLowerCase())
                    );
                  });
                  onToggleInterest(matchedItem || cat.id || cat.code || cat.slug);
                } else {
                  onToggleInterest(cat.id || cat.code || cat.slug);
                }
              }}
              className={cn(
                "p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between gap-3 group select-none active:scale-98",
                isSelected
                  ? "border-[#5B8267] bg-[#5B8267]/10 dark:bg-[#5B8267]/20 ring-2 ring-[#5B8267]/30 shadow-xs"
                  : "border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-white dark:hover:bg-slate-800"
              )}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 border shadow-2xs group-hover:scale-105 transition-transform"
                  style={{
                    backgroundColor: `${cat.badgeColor}18`,
                    borderColor: `${cat.badgeColor}35`,
                  }}
                >
                  {cat.icon}
                </div>
                <div className="min-w-0">
                  <div className="font-japanese font-bold text-xs text-slate-900 dark:text-white truncate">
                    {cat.nameJa}
                  </div>
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                    {cat.nameVi}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className="inline-block px-2 py-0.5 rounded-md text-[10px] font-mono font-bold text-white shadow-xs whitespace-nowrap"
                  style={{ backgroundColor: cat.badgeColor }}
                >
                  #{cat.slug || cat.code}
                </span>
                <div
                  className={cn(
                    "w-5 h-5 rounded-full flex items-center justify-center transition-all",
                    isSelected
                      ? "bg-[#5B8267] text-white shadow-2xs"
                      : "border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                  )}
                >
                  {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Biểu đồ Line Chart Nhịp độ học tập (Chế độ thiết lập mục tiêu) */}
      <LearningTimeLineChart
        dailyLearningMinutes={dailyLearningMinutes}
        sessionDurationMinutes={sessionDurationMinutes}
        isEditing={true}
        onDailyLearningMinutesChange={onDailyLearningMinutesChange}
        onSessionDurationMinutesChange={onSessionDurationMinutesChange}
      />
    </div>
  );
}
