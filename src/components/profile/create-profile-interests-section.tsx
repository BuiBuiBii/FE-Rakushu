"use client";

import React, { useState } from "react";
import {
  Sparkles,
  Film,
  Layers,
  X,
  Check,
  Play,
  Tv,
  Eye,
  CheckCircle2,
  Clock,
  ArrowRight,
  ExternalLink,
  RotateCcw,
  Plus,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { JLPTLevel, ContentCategoryItem } from "@/types/profile";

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

interface CreateProfileInterestsSectionProps {
  categories?: ContentCategoryItem[];
  selectedInterests: string[];
  onToggleInterest: (interestId: string) => void;
}

export function CreateProfileInterestsSection({
  categories,
  selectedInterests,
  onToggleInterest,
}: CreateProfileInterestsSectionProps) {
  // Merge categories từ API backend với nội dung preview series & videos
  const mergedCategories = React.useMemo(() => {
    if (!categories || categories.length === 0) return CATEGORIES_WITH_CONTENT;

    return categories.map((cat, idx) => {
      const curated = CATEGORIES_WITH_CONTENT.find(
        (c) => c.code.toUpperCase() === (cat.code || "").toUpperCase()
      );

      const fallbackColors = ["#E8A33D", "#2E90D9", "#5B8267", "#7C3AED", "#BE123C", "#0D9488", "#0284C7"];
      const fallbackIcons = ["🎬", "📺", "📹", "💼", "⛩️", "🌿", "🔬"];

      return {
        id: cat.id, // ID thật (UUID) từ backend
        code: cat.code,
        nameJa: cat.japaneseName || curated?.nameJa || "",
        nameVi: cat.name || curated?.nameVi || "",
        description: cat.description || curated?.description || "",
        badgeColor: curated?.badgeColor || fallbackColors[idx % fallbackColors.length],
        icon: curated?.icon || fallbackIcons[idx % fallbackIcons.length],
        totalVideosCount: curated?.totalVideosCount || 20,
        series: curated?.series || [],
        videos: curated?.videos || [],
      };
    });
  }, [categories]);

  // Thể loại đang được xem nội dung chi tiết ở cột phải (mặc định lấy cái đầu tiên)
  const [activeCategoryId, setActiveCategoryId] = useState<string>(() => {
    if (selectedInterests.length > 0) return selectedInterests[0];
    return mergedCategories[0]?.id || "c1";
  });

  // Tự động đồng bộ active category nếu danh sách mergedCategories thay đổi
  React.useEffect(() => {
    if (mergedCategories.length > 0 && !mergedCategories.some((c) => c.id === activeCategoryId)) {
      setActiveCategoryId(mergedCategories[0].id);
    }
  }, [mergedCategories, activeCategoryId]);

  // Tab cột phải: "videos" hoặc "series"
  const [activeTab, setActiveTab] = useState<"videos" | "series">("videos");

  // Dữ liệu của thể loại đang được xem ở cột phải
  const activeCategory =
    mergedCategories.find((c) => c.id === activeCategoryId) ||
    mergedCategories[0] ||
    CATEGORIES_WITH_CONTENT[0];

  // Khi click vào thẻ ở cột trái: CHỈ XEM TRƯỚC NỘI DUNG, KHÔNG TỰ ĐỘNG THÊM
  const handlePreviewCategory = (id: string) => {
    setActiveCategoryId(id);
  };

  // Chỉ khi bấm nút "+ Thêm vào" thì mới thêm vào sở thích
  const handleAddInterest = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!selectedInterests.includes(id)) {
      onToggleInterest(id);
    }
  };

  // Bỏ chọn thể loại
  const handleRemoveInterest = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (selectedInterests.includes(id)) {
      onToggleInterest(id);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-300 dark:border-slate-800 p-6 md:p-7 shadow-sm transition-all hover:shadow-md space-y-6">
      {/* 1. Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="w-8 h-8 rounded-xl bg-[#2E90D9]/15 text-[#2E90D9] flex items-center justify-center font-bold shadow-sm">
              <Sparkles className="w-4 h-4" />
            </div>
            <h3 className="text-base md:text-lg font-black tracking-tight text-slate-900 dark:text-white uppercase">
              2. Khám phá &amp; Chọn sở thích nội dung
            </h3>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/30">
              <Check className="w-3 h-3 stroke-[3]" /> Đã chọn {selectedInterests.length} thể loại
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 pl-10.5">
            Bấm vào bất kỳ thể loại nào ở bên trái để xem trước các Series &amp; Video. Nhấn nút <strong>&quot;+ Thêm vào&quot;</strong> để chọn thể loại bạn yêu thích.
          </p>
        </div>
      </div>

      {/* 2. Main Two-Column Layout (BÊN TRÁI: Danh sách thể loại | BÊN PHẢI: Tên Video hoặc Series) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* CỘT TRÁI (5 Cột): Liệt kê danh sách tất cả các thể loại nội dung */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between pb-1">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
              <span>Danh sách thể loại nội dung</span>
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/30">
                {selectedInterests.length} / {mergedCategories.length} đã chọn
              </span>
            </h4>
            <span className="text-[10px] font-medium text-slate-400 italic">
              Bấm để xem trước
            </span>
          </div>

          {/* Liệt kê tất cả các thể loại */}
          <div className="space-y-2.5">
            {mergedCategories.map((cat) => {
              const isSelected =
                selectedInterests.includes(cat.id) ||
                selectedInterests.includes(cat.code);
              const isActive = cat.id === activeCategoryId;

              return (
                <div
                  key={cat.id}
                  onClick={() => handlePreviewCategory(cat.id)}
                  className={cn(
                    "p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between gap-3 group relative select-none",
                    isActive
                      ? "border-[#5B8267] bg-gradient-to-r from-[#5B8267]/10 via-[#5B8267]/5 to-transparent dark:from-[#5B8267]/20 dark:via-slate-800 shadow-md ring-2 ring-[#5B8267]/20"
                      : "border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/50 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-white dark:hover:bg-slate-800 shadow-2xs hover:shadow-sm"
                  )}
                >
                  {/* Trạng thái xem trước */}
                  {isActive && (
                    <div className="absolute -top-2 left-4 px-2 py-0.2 rounded-full bg-[#5B8267] text-white text-[9px] font-black tracking-wide shadow-2xs flex items-center gap-0.5 pointer-events-none">
                      <Eye className="w-2.5 h-2.5" />
                      <span>Đang xem</span>
                    </div>
                  )}

                  <div className="flex items-center gap-3 min-w-0">
                    {/* Icon */}
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 border shadow-2xs group-hover:scale-105 transition-transform"
                      style={{
                        backgroundColor: `${cat.badgeColor}18`,
                        borderColor: `${cat.badgeColor}35`,
                      }}
                    >
                      {cat.icon}
                    </div>

                    {/* Tiêu đề & Thông tin */}
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-japanese font-black text-xs text-slate-900 dark:text-white truncate">
                          {cat.nameJa}
                        </span>
                        <span
                          className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold text-white shadow-2xs"
                          style={{ backgroundColor: cat.badgeColor }}
                        >
                          #{cat.code}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                        {cat.nameVi}
                      </div>
                      {isActive && (
                        <p className="text-[10.5px] text-slate-600 dark:text-slate-300 line-clamp-2 pt-0.5 leading-snug">
                          {cat.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* NÚT HÀNH ĐỘNG: Chỉ khi ấn nút này mới thêm hoặc bỏ chọn */}
                  <div className="flex items-center gap-2 shrink-0">
                    {isSelected ? (
                      <button
                        type="button"
                        onClick={(e) => handleRemoveInterest(cat.id, e)}
                        title="Bấm để bỏ chọn thể loại này"
                        className="px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1 shadow-2xs group/btn cursor-pointer bg-[#5B8267]/15 hover:bg-rose-500/15 text-[#5B8267] hover:text-rose-600 dark:text-emerald-400 dark:hover:text-rose-400 border-[#5B8267]/30 hover:border-rose-400"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3] group-hover/btn:hidden" />
                        <X className="w-3.5 h-3.5 hidden group-hover/btn:inline" />
                        <span className="group-hover/btn:hidden">Đã thêm</span>
                        <span className="hidden group-hover/btn:inline">Bỏ chọn</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => handleAddInterest(cat.id, e)}
                        className="px-3 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1 cursor-pointer active:scale-95"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Thêm vào</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* CỘT PHẢI (7 Cột): TÊN VIDEO HOẶC SERIES CỦA THỂ LOẠI */}
        <div className="lg:col-span-7 space-y-4">
          {activeCategory ? (
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* Header Cột Phải: Thể loại đang chọn + Nút Thêm vào sở thích + Tabs */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-xl border shadow-2xs shrink-0"
                    style={{
                      backgroundColor: `${activeCategory.badgeColor}20`,
                      borderColor: `${activeCategory.badgeColor}40`,
                    }}
                  >
                    {activeCategory.icon}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-black text-slate-900 dark:text-white">
                        {activeCategory.nameVi}
                      </h4>
                      <span
                        className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold text-white shadow-2xs"
                        style={{ backgroundColor: activeCategory.badgeColor }}
                      >
                        #{activeCategory.code}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-japanese">
                      {activeCategory.nameJa}
                    </p>
                  </div>
                </div>

                {/* Tabs Switcher: Video vs Series (Chuyển lên góc phải của Header) */}
                <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold self-start sm:self-auto border border-slate-200 dark:border-slate-700/80">
                  <button
                    type="button"
                    onClick={() => setActiveTab("videos")}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all cursor-pointer",
                      activeTab === "videos"
                        ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs font-black"
                        : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                    )}
                  >
                    <Film className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span>Video</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("series")}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all cursor-pointer",
                      activeTab === "series"
                        ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs font-black"
                        : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                    )}
                  >
                    <Layers className="w-3.5 h-3.5 text-[#2E90D9]" />
                    <span>Series</span>
                  </button>
                </div>
              </div>

              {/* KHỐI THÔNG TIN MÔ TẢ CHI TIẾT CỦA THỂ LOẠI */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-[#5B8267]/5 via-slate-50 to-white dark:from-slate-850 dark:via-slate-850 dark:to-slate-800 border border-slate-200/90 dark:border-slate-700/80 shadow-2xs space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span>Mô tả chi tiết nội dung</span>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                  {activeCategory.description}
                </p>


              </div>

              {/* TAB 1: DANH SÁCH TÊN VIDEO */}
              {activeTab === "videos" && (
                <div className="space-y-3 animate-in fade-in duration-200">
                  {activeCategory.videos.length === 0 ? (
                    <div className="p-8 text-center bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 text-slate-400 space-y-2">
                      <Tv className="w-8 h-8 mx-auto opacity-50" />
                      <p className="text-xs">Chưa có video nào trong thể loại này.</p>
                    </div>
                  ) : (
                    activeCategory.videos.map((video) => (
                      <div
                        key={video.id}
                        className="group p-3 rounded-2xl bg-white dark:bg-slate-800/70 border border-slate-200/90 dark:border-slate-700/80 hover:border-[#5B8267] dark:hover:border-[#5B8267] shadow-2xs hover:shadow-md transition-all flex flex-col sm:flex-row items-start sm:items-center gap-3.5 cursor-pointer"
                      >
                        {/* Video Thumbnail */}
                        <div className="relative aspect-video w-full sm:w-36 shrink-0 rounded-xl overflow-hidden bg-slate-900 border border-slate-200/60 dark:border-slate-700">
                          <img
                            src={video.thumbnail}
                            alt={video.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <div className="w-8 h-8 rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow-md">
                              <Play className="w-3.5 h-3.5 fill-slate-900 ml-0.5" />
                            </div>
                          </div>
                          {/* Duration */}
                          <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 text-white font-mono text-[9px] font-bold">
                            {video.duration}
                          </span>
                          {/* JLPT Badge */}
                          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#5B8267] text-white text-[9.5px] font-black shadow-xs">
                            JLPT {video.jlptLevel}
                          </span>
                        </div>

                        {/* Video Info */}
                        <div className="min-w-0 flex-1 space-y-1">
                          <h5 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug group-hover:text-[#5B8267] dark:group-hover:text-[#7ba989] transition-colors">
                            {video.title}
                          </h5>

                          {video.japaneseTitle && (
                            <p className="text-[10px] text-slate-400 font-japanese line-clamp-1">
                              {video.japaneseTitle}
                            </p>
                          )}

                          <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-500 dark:text-slate-400">
                            <span className="font-semibold text-slate-700 dark:text-slate-300">
                              {video.channelName}
                            </span>
                            <span>•</span>
                            <span>{video.viewsText || "14.2k lượt xem"}</span>
                          </div>
                        </div>

                        <div className="self-end sm:self-center shrink-0">
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5B8267] dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform">
                            <span>Học ngay</span>
                            <ExternalLink className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 2: DANH SÁCH TÊN SERIES */}
              {activeTab === "series" && (
                <div className="space-y-3 animate-in fade-in duration-200">
                  {activeCategory.series.length === 0 ? (
                    <div className="p-8 text-center bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 text-slate-400 space-y-2">
                      <Layers className="w-8 h-8 mx-auto opacity-50" />
                      <p className="text-xs">Chưa có series chuyên đề nào cho thể loại này.</p>
                    </div>
                  ) : (
                    activeCategory.series.map((s) => (
                      <div
                        key={s.id}
                        className="group p-4 rounded-2xl bg-white dark:bg-slate-800/70 border border-slate-200/90 dark:border-slate-700/80 hover:border-[#2E90D9] dark:hover:border-[#2E90D9] shadow-2xs hover:shadow-md transition-all flex flex-col sm:flex-row items-start sm:items-center gap-4 cursor-pointer"
                      >
                        {/* Series Cover Thumbnail */}
                        <div className="relative aspect-video w-full sm:w-40 shrink-0 rounded-xl overflow-hidden bg-slate-900 border border-slate-200/60 dark:border-slate-700">
                          <img
                            src={s.coverThumbnail}
                            alt={s.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <div className="w-8 h-8 rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow-md">
                              <Layers className="w-3.5 h-3.5 text-[#2E90D9]" />
                            </div>
                          </div>
                          <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded bg-[#2E90D9] text-white text-[9.5px] font-black shadow-xs">
                            SERIES
                          </span>
                          <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 text-white text-[9px] font-bold">
                            {s.episodeCount} tập
                          </span>
                        </div>

                        {/* Series Details */}
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-center gap-2">
                            <h5 className="text-sm font-bold text-slate-900 dark:text-white leading-snug group-hover:text-[#2E90D9] dark:group-hover:text-[#5ab1ed] transition-colors">
                              {s.title}
                            </h5>
                          </div>

                          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                            {s.description}
                          </p>

                          <div className="pt-1 flex items-center gap-2 flex-wrap">
                            {s.tags.map((tag: string, tIdx: number) => (
                              <span
                                key={tIdx}
                                className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-300 text-[10px] font-semibold"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="self-end sm:self-center shrink-0">
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2E90D9] dark:text-[#5ab1ed] group-hover:translate-x-0.5 transition-transform">
                            <span>Xem series</span>
                            <ExternalLink className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          ) : (
            /* KHI CHƯA CHỌN THỂ LOẠI NÀO: HIỂN THỊ HƯỚNG DẪN THÂN THIỆN */
            <div className="h-full min-h-[320px] rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col items-center justify-center text-center p-8 space-y-3.5">
              <div className="w-16 h-16 rounded-3xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/30 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center shadow-sm">
                <Tv className="w-8 h-8" />
              </div>
              <div className="space-y-1 max-w-sm">
                <h4 className="text-sm sm:text-base font-black text-slate-800 dark:text-slate-200">
                  Chưa chọn thể loại nào
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Nhấp chọn bất kỳ thể loại nào ở cột bên trái. Khi chọn, hệ thống sẽ ẩn các thể loại khác và liệt kê đầy đủ <strong>Tên Series &amp; Video</strong> hấp dẫn tại đây!
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-200/80 dark:bg-slate-700/80 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                <span>👈 Bấm chọn 1 thể loại bên trái để bắt đầu</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
