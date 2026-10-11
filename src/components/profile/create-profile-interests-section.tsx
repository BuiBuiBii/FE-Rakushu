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
} from "lucide-react";
import { cn } from "@/lib/utils";
import { JLPTLevel } from "@/types/profile";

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
  }[];
}

export const CATEGORIES_WITH_CONTENT: CategoryItem[] = [
  {
    id: "c1",
    code: "anime",
    nameJa: "アニメ",
    nameVi: "Anime & Hoạt họa",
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
    code: "news",
    nameJa: "ニュース",
    nameVi: "Tin tức thời sự NHK",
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
    code: "vlog",
    nameJa: "ビデオブログ",
    nameVi: "Vlog Đời sống & Du lịch",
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
    code: "business",
    nameJa: "ビジネス会話",
    nameVi: "Tiếng Nhật Thương mại",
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
    code: "culture",
    nameJa: "伝統文化",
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
    code: "gaming",
    nameJa: "ゲーム・ネット俗語",
    nameVi: "Gaming & Internet Slang",
    description:
      "Hội thoại vui nhộn khi chơi game online Apex, Zelda, Pokemon. Khám phá từ lóng trên mạng xã hội X (Twitter) Nhật Bản.",
    badgeColor: "#0D9488",
    icon: "🎮",
    totalVideosCount: 18,
    series: [
      {
        id: "s-game-1",
        title: "Gaming tiếng Nhật & Thuật ngữ Streamer",
        description:
          "Hội thoại tự nhiên, phản xạ chớp nhoáng và từ vựng phối hợp đồng đội khi chơi game online cùng người Nhật.",
        coverThumbnail:
          "https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=800&auto=format&fit=crop&q=80",
        episodeCount: 10,
        tags: ["#Gaming", "#Streamer", "#OnlineJP"],
        jlptLevel: "N3",
      },
      {
        id: "s-game-2",
        title: "Từ lóng Internet & Mạng xã hội X Nhật Bản",
        description:
          "Giải mã các meme thịnh hành, cách viết tắt biểu cảm và thuật ngữ diễn đàn 5channel / Twitter.",
        coverThumbnail:
          "https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800&auto=format&fit=crop&q=80",
        episodeCount: 7,
        tags: ["#InternetSlang", "#NetTrends", "#Meme"],
        jlptLevel: "N2",
      },
    ],
    videos: [
      {
        id: "v-game-1",
        title: "Cùng chơi Genshin Impact bằng tiếng Nhật: Từ vựng chiến đấu",
        japaneseTitle: "原神を日本語ボイスでプレイ：戦闘用語とセリフ解説",
        thumbnail:
          "https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=600&auto=format&fit=crop&q=80",
        duration: "15:30",
        channelName: "Game & Nihongo",
        jlptLevel: "N3",
      },
      {
        id: "v-game-2",
        title: "Streamer Nhật Bản giao lưu: Từ lóng và cách nói thân mật",
        japaneseTitle: "配信者のリアルな日常雑談から学ぶタメ口表現",
        thumbnail:
          "https://images.unsplash.com/photo-1511512578047-dfb367046420?w=600&auto=format&fit=crop&q=80",
        duration: "11:10",
        channelName: "Tokyo Stream VODs",
        jlptLevel: "N3",
      },
      {
        id: "v-game-3",
        title: "Phỏng vấn game thủ eSports Tokyo: Hội thoại tốc độ cao",
        japaneseTitle: "プロeスポーツ選手に直撃：大会でのコミュニケーション",
        thumbnail:
          "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600&auto=format&fit=crop&q=80",
        duration: "09:15",
        channelName: "eSports Tokyo Hub",
        jlptLevel: "N2",
      },
    ],
  },
];

interface CreateProfileInterestsSectionProps {
  selectedInterests: string[];
  onToggleInterest: (interestId: string) => void;
}

export function CreateProfileInterestsSection({
  selectedInterests,
  onToggleInterest,
}: CreateProfileInterestsSectionProps) {
  // Thể loại được chọn xem ở cột trái: null nghĩa là đang hiện TẤT CẢ các thể loại.
  // Khi ấn vào 1 thể loại bất kỳ -> ẩn các thể loại còn lại, chỉ khi tắt đi mới hiện lại!
  const [activeCategoryCode, setActiveCategoryCode] = useState<string | null>(null);

  // Tab cột phải: "series" hoặc "videos"
  const [activeTab, setActiveTab] = useState<"series" | "videos">("series");

  // Dữ liệu của thể loại đang được chọn
  const activeCategory = CATEGORIES_WITH_CONTENT.find(
    (c) => c.code === activeCategoryCode
  );

  const handleSelectCategory = (code: string) => {
    setActiveCategoryCode(code);
    // Tự động thêm vào danh sách sở thích nếu chưa có
    if (!selectedInterests.includes(code)) {
      onToggleInterest(code);
    }
  };

  const handleCloseCategory = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setActiveCategoryCode(null);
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
            {activeCategory
              ? `Đang xem nội dung của thể loại: "${activeCategory.nameVi}". Bấm "✕ Tắt đi" để xem lại tất cả thể loại.`
              : "Bấm chọn một thể loại ở bên trái: hệ thống sẽ ẩn các thể loại còn lại và hiển thị toàn bộ Video & Series tương ứng ở bên phải."}
          </p>
        </div>

        {/* Nút reset / xem tất cả nếu đang xem 1 thể loại */}
        {activeCategory && (
          <button
            type="button"
            onClick={() => handleCloseCategory()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition-all cursor-pointer active:scale-95 shadow-2xs"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span>Hiện lại tất cả thể loại</span>
          </button>
        )}
      </div>

      {/* 2. Main Two-Column Layout (BÊN TRÁI: Thể loại | BÊN PHẢI: Tên Video hoặc Series) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* CỘT TRÁI (5 Cột): Danh sách Thể loại (hoặc chỉ THỂ LOẠI DUY NHẤT khi đã chọn) */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between pb-1">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <span>Thể loại nội dung</span>
              {activeCategory && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                  Chỉ hiện 1 mục
                </span>
              )}
            </h4>
            <span className="text-[11px] font-semibold text-slate-400">
              {activeCategory ? "Tắt đi để mở lại" : "Bấm chọn 1 thể loại"}
            </span>
          </div>

          {/* TRƯỜNG HỢP 1: ĐÃ CHỌN 1 THỂ LOẠI -> ẨN HẾT CÁC THỂ LOẠI KHÁC, CHỈ HIỆN DUY NHẤT THỂ LOẠI NÀY */}
          {activeCategory ? (
            <div className="space-y-3 animate-in zoom-in-95 duration-200">
              <div
                className="p-4 rounded-2xl border-2 border-[#5B8267] bg-gradient-to-br from-[#5B8267]/10 via-[#5B8267]/5 to-transparent dark:from-[#5B8267]/20 dark:via-slate-800 shadow-md ring-4 ring-[#5B8267]/20 relative group"
              >
                {/* Nút X Tắt đi ở góc trên bên phải */}
                <button
                  type="button"
                  onClick={handleCloseCategory}
                  className="absolute top-3 right-3 p-1.5 rounded-xl bg-white dark:bg-slate-800 text-slate-500 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-slate-200 dark:border-slate-700 shadow-xs transition-all cursor-pointer active:scale-95 group/btn"
                  title="Tắt đi để hiện lại các thể loại khác"
                >
                  <X className="w-4 h-4 transition-transform group-hover/btn:rotate-90" />
                </button>

                <div className="flex items-start gap-3.5 pr-8">
                  {/* Icon */}
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 border shadow-xs"
                    style={{
                      backgroundColor: `${activeCategory.badgeColor}20`,
                      borderColor: `${activeCategory.badgeColor}40`,
                    }}
                  >
                    {activeCategory.icon}
                  </div>

                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-japanese font-black text-sm text-slate-900 dark:text-white">
                        {activeCategory.nameJa}
                      </span>
                      <span
                        className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold text-white shadow-xs"
                        style={{ backgroundColor: activeCategory.badgeColor }}
                      >
                        #{activeCategory.code}
                      </span>
                    </div>

                    <h5 className="font-extrabold text-sm text-[#5B8267] dark:text-emerald-400">
                      {activeCategory.nameVi}
                    </h5>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                      {activeCategory.description}
                    </p>
                  </div>
                </div>

                {/* Footer của Card thể loại đang chọn: Trạng thái & Nút tắt */}
                <div className="mt-4 pt-3.5 border-t border-[#5B8267]/20 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#5B8267] dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Đang xem Video &amp; Series của mục này</span>
                  </div>

                  <button
                    type="button"
                    onClick={handleCloseCategory}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 hover:bg-rose-600 dark:hover:bg-rose-600 dark:hover:text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1 cursor-pointer active:scale-95"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Tắt đi</span>
                  </button>
                </div>
              </div>

              {/* Hộp gợi ý cách mở lại các thể loại khác */}
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
                <span className="text-base shrink-0">💡</span>
                <div className="space-y-1">
                  <p className="font-bold">Các thể loại khác đang được tạm ẩn</p>
                  <p className="text-[11px] opacity-90 leading-relaxed">
                    Bạn đang tập trung xem nội dung của <strong>{activeCategory.nameVi}</strong>. Bấm nút <strong>"Tắt đi"</strong> ở trên để các thể loại khác hiện ra lại!
                  </p>
                </div>
              </div>
            </div>
          ) : (
            /* TRƯỜNG HỢP 2: CHƯA CHỌN -> HIỂN THỊ ĐẦY ĐỦ TẤT CẢ CÁC THỂ LOẠI ĐỂ NGƯỜI DÙNG BẤM CHỌN */
            <div className="space-y-2.5 animate-in fade-in duration-200">
              {CATEGORIES_WITH_CONTENT.map((cat, index) => {
                const isSelectedInterest = selectedInterests.includes(cat.code);

                return (
                  <div
                    key={cat.id}
                    onClick={() => handleSelectCategory(cat.code)}
                    className={cn(
                      "p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between gap-3 group select-none active:scale-[0.99] shadow-2xs hover:shadow-md",
                      "border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/50 hover:border-[#5B8267] dark:hover:border-[#5B8267] hover:bg-white dark:hover:bg-slate-800"
                    )}
                  >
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

                      {/* Tên thể loại */}
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5">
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
                        <div className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate group-hover:text-[#5B8267] transition-colors">
                          {cat.nameVi}
                        </div>
                      </div>
                    </div>

                    {/* Nút bấm chọn */}
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] font-bold text-slate-400 group-hover:text-[#5B8267] flex items-center gap-0.5 transition-colors">
                        <span>Chọn</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* CỘT PHẢI (7 Cột): TÊN VIDEO HOẶC SERIES CỦA THỂ LOẠI */}
        <div className="lg:col-span-7 space-y-4">
          {activeCategory ? (
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* Header Cột Phải: Thể loại đang chọn + Tabs (Series vs Videos) */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-lg border shadow-2xs"
                    style={{
                      backgroundColor: `${activeCategory.badgeColor}20`,
                      borderColor: `${activeCategory.badgeColor}40`,
                    }}
                  >
                    {activeCategory.icon}
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-900 dark:text-white">
                      {activeCategory.nameVi}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-japanese">
                      {activeCategory.nameJa} • {activeCategory.totalVideosCount} video có sẵn
                    </p>
                  </div>
                </div>

                {/* Tabs Switcher: Series vs Video */}
                <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold self-start sm:self-auto border border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setActiveTab("series")}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer",
                      activeTab === "series"
                        ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs font-extrabold"
                        : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                    )}
                  >
                    <Layers className="w-3.5 h-3.5 text-[#E8A33D]" />
                    <span>Tên Series ({activeCategory.series.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("videos")}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer",
                      activeTab === "videos"
                        ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs font-extrabold"
                        : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                    )}
                  >
                    <Film className="w-3.5 h-3.5 text-[#2E90D9]" />
                    <span>Tên Video ({activeCategory.videos.length})</span>
                  </button>
                </div>
              </div>

              {/* TAB 1: DANH SÁCH TÊN SERIES */}
              {activeTab === "series" && (
                <div className="space-y-3">
                  {activeCategory.series.map((s) => (
                    <div
                      key={s.id}
                      className="p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 hover:border-[#5B8267] dark:hover:border-[#5B8267] transition-all flex flex-col sm:flex-row gap-4 group"
                    >
                      {/* Thumbnail Cover */}
                      <div className="relative aspect-video sm:aspect-square sm:w-28 shrink-0 rounded-xl overflow-hidden bg-slate-900 border border-slate-200/80 dark:border-slate-700">
                        <img
                          src={s.coverThumbnail}
                          alt={s.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-xs text-[10px] font-black text-white">
                          JLPT {s.jlptLevel}
                        </div>
                        <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-[#E8A33D] text-[10px] font-black text-white shadow-xs">
                          {s.episodeCount} tập
                        </div>
                      </div>

                      {/* Thông tin Series */}
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <h5 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white group-hover:text-[#5B8267] transition-colors leading-snug">
                            {s.title}
                          </h5>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E8A33D]/15 text-[#E8A33D] shrink-0 border border-[#E8A33D]/30">
                            Tuyển tập
                          </span>
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                          {s.description}
                        </p>

                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {s.tags.map((tag) => (
                            <span
                              key={tag}
                              className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-700/80 border border-slate-200 dark:border-slate-600 text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* TAB 2: DANH SÁCH TÊN VIDEO */}
              {activeTab === "videos" && (
                <div className="space-y-3">
                  {activeCategory.videos.map((v) => (
                    <div
                      key={v.id}
                      className="p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 hover:border-[#2E90D9] dark:hover:border-[#2E90D9] transition-all flex flex-col sm:flex-row items-start sm:items-center gap-3.5 group"
                    >
                      {/* Video Thumbnail */}
                      <div className="relative aspect-video w-full sm:w-36 shrink-0 rounded-xl overflow-hidden bg-slate-900 border border-slate-200/80 dark:border-slate-700">
                        <img
                          src={v.thumbnail}
                          alt={v.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-black/20 group-hover:bg-black/35 transition-colors flex items-center justify-center">
                          <div className="w-8 h-8 rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                            <Play className="w-4 h-4 fill-current ml-0.5 text-[#2E90D9]" />
                          </div>
                        </div>
                        <div className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 font-mono text-[10px] font-bold text-white">
                          {v.duration}
                        </div>
                      </div>

                      {/* Video Info */}
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-[#2E90D9]/15 text-[#2E90D9] text-[10px] font-bold border border-[#2E90D9]/30">
                            JLPT {v.jlptLevel}
                          </span>
                          <span className="text-[11px] text-slate-400 font-medium truncate">
                            {v.channelName}
                          </span>
                        </div>

                        <h5 className="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white group-hover:text-[#2E90D9] transition-colors line-clamp-1">
                          {v.title}
                        </h5>

                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-japanese line-clamp-1">
                          {v.japaneseTitle}
                        </p>
                      </div>
                    </div>
                  ))}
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
