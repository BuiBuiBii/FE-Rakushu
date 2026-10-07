"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  CheckCircle2,
  Clock,
  Check,
  X,
  LayoutGrid,
  List,
  ChevronRight,
  Home,
  Play,
  ArrowRight,
  RotateCcw,
  BookOpen,
  Eye,
  Subtitles,
  MoreVertical,
  Copy,
  Film,
} from "lucide-react";

// ─── Video Data Contract ──────────────────────────────────────────────────────

export interface LearnerVideo {
  id: string;
  title: string;
  japaneseSnippet: string;
  vietnameseSnippet: string;
  furiganaHtml?: string;
  category: "Anime" | "News" | "Vlog" | "Drama" | "Lecture";
  proficiency: "N5" | "N4" | "N3" | "N2" | "N1";
  status: "pending" | "approved" | "rejected";
  thumbnailUrl: string;
  videoUrl: string;
  duration: string;
  asrConfidence: number; // Percentage (e.g. 98.4)
  asrModel: string; // e.g. "Whisper Large-v3"
  syncLatencyMs: number;
  uploaderName: string;
  uploaderRole: string;
  uploaderAvatar?: string;
  submittedAt: string;
  subtitleCount: number; // Số câu phụ đề
  vocabularyCount: number; // Số từ vựng bóc tách
  grammarCount: number; // Số cấu trúc ngữ pháp
  oovCount: number; // Số từ OOV cần duyệt
  learnerViews: number; // Lượt học viên tiếp cận / xem
  tags: string[];
}

const MOCK_LEARNER_VIDEOS: LearnerVideo[] = [
  {
    id: "v1",
    title: "Anime Episode 1 – Lời chào mở đầu câu chuyện",
    japaneseSnippet: "こんにちは、皆さん。新しい冒険を始めましょう！",
    vietnameseSnippet: "Xin chào tất cả mọi người. Hãy cùng bắt đầu chuyến phiêu lưu mới nào!",
    furiganaHtml: "こんにちは、<ruby>皆<rt>みな</rt></ruby>さん。<ruby>新<rt>あたら</rt></ruby>しい<ruby>冒険<rt>ぼうけん</rt></ruby>を<ruby>始<rt>はじ</rt></ruby>めましょう！",
    category: "Anime",
    proficiency: "N5",
    status: "pending",
    thumbnailUrl: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600&auto=format&fit=crop&q=80",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    duration: "12:34",
    asrConfidence: 98.6,
    asrModel: "Whisper Large-v3",
    syncLatencyMs: 14,
    uploaderName: "Nguyễn Văn Tuấn",
    uploaderRole: "Học viên N5",
    uploaderAvatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80",
    submittedAt: "10 phút trước",
    subtitleCount: 28,
    vocabularyCount: 46,
    grammarCount: 5,
    oovCount: 1,
    learnerViews: 1420,
    tags: ["Anime", "Hội thoại", "Kính ngữ cơ bản"],
  },
  {
    id: "v2",
    title: "NHK News – Tình hình kinh tế Nhật Bản quý 3",
    japaneseSnippet: "東京株式市場の平均株価は、前日比で上昇して取引を終えました。",
    vietnameseSnippet: "Chỉ số cổ phiếu bình quân trên thị trường chứng khoán Tokyo đã tăng điểm so với phiên trước.",
    furiganaHtml: "<ruby>東京<rt>とうきょう</rt></ruby><ruby>株式<rt>かぶしき</rt></ruby><ruby>市場<rt>しじょう</rt></ruby>の<ruby>平均<rt>へいきん</rt></ruby><ruby>株価<rt>かぶか</rt></ruby>は<ruby>上昇<rt>じょうしょう</rt></ruby>しました。",
    category: "News",
    proficiency: "N2",
    status: "approved",
    thumbnailUrl: "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=600&auto=format&fit=crop&q=80",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    duration: "05:20",
    asrConfidence: 99.2,
    asrModel: "Whisper Large-v3",
    syncLatencyMs: 8,
    uploaderName: "Trần Bảo Long",
    uploaderRole: "Giáo viên tiếng Nhật",
    uploaderAvatar: "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=120&auto=format&fit=crop&q=80",
    submittedAt: "1 giờ trước",
    subtitleCount: 36,
    vocabularyCount: 78,
    grammarCount: 8,
    oovCount: 0,
    learnerViews: 3890,
    tags: ["Tin tức NHK", "Kinh tế", "Từ vựng N2"],
  },
  {
    id: "v3",
    title: "Vlog: Tokyo Street – Khám phá ẩm thực đường phố Shinjuku",
    japaneseSnippet: "今日は東京の新宿に来ています。美味しいラーメンを食べに行きましょう。",
    vietnameseSnippet: "Hôm nay mình đến Shinjuku ở Tokyo. Hãy cùng đi ăn mì ramen thơm ngon nào.",
    furiganaHtml: "<ruby>今日<rt>きょう</rt></ruby>は<ruby>東京<rt>とうきょう</rt></ruby>の<ruby>新宿<rt>しんじゅく</rt></ruby>に<ruby>来<rt>き</rt></ruby>ています。<ruby>美味<rt>おい</rt></ruby>しいラーメンを...",
    category: "Vlog",
    proficiency: "N4",
    status: "pending",
    thumbnailUrl: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=600&auto=format&fit=crop&q=80",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    duration: "08:45",
    asrConfidence: 94.5,
    asrModel: "Whisper Medium",
    syncLatencyMs: 32,
    uploaderName: "Lê Minh Thư",
    uploaderRole: "Học viên Premium",
    uploaderAvatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80",
    submittedAt: "3 giờ trước",
    subtitleCount: 44,
    vocabularyCount: 62,
    grammarCount: 6,
    oovCount: 3,
    learnerViews: 2150,
    tags: ["Vlog đời sống", "Ẩm thực Shinjuku", "Khẩu ngữ"],
  },
  {
    id: "v4",
    title: "Drama Clip – Đối thoại thường nhật trong phim tình cảm",
    japaneseSnippet: "ずっと前から君のことが好きだったんだ。本当の気持ちを伝えたい。",
    vietnameseSnippet: "Từ rất lâu rồi anh đã thích em. Anh muốn thổ lộ cảm xúc thật của mình.",
    furiganaHtml: "ずっと<ruby>前<rt>まえ</rt></ruby>から<ruby>君<rt>きみ</rt></ruby>のことが<ruby>好<rt>す</rt></ruby>きだったんだ。<ruby>本当<rt>ほんとう</rt></ruby>の<ruby>気持<rt>きも</rt></ruby>ちを...",
    category: "Drama",
    proficiency: "N3",
    status: "pending",
    thumbnailUrl: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=600&auto=format&fit=crop&q=80",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    duration: "10:15",
    asrConfidence: 96.8,
    asrModel: "Whisper Large-v3",
    syncLatencyMs: 19,
    uploaderName: "Hoàng Anh Đức",
    uploaderRole: "Cộng tác viên",
    uploaderAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80",
    submittedAt: "Hôm qua",
    subtitleCount: 52,
    vocabularyCount: 85,
    grammarCount: 7,
    oovCount: 0,
    learnerViews: 4320,
    tags: ["Phim Drama", "Biểu cảm lãng mạn", "Trợ từ nhấn mạnh"],
  },
  {
    id: "v5",
    title: "Lecture: Business Japanese – Kính ngữ Keigo trong đàm phán",
    japaneseSnippet: "本日は貴重なお時間をいただき、誠にありがとうございます。",
    vietnameseSnippet: "Xin chân thành cảm ơn quý vị đã dành thời gian quý báu cho chúng tôi ngày hôm nay.",
    furiganaHtml: "<ruby>本日<rt>ほんじつ</rt></ruby>は<ruby>貴重<rt>きちょう</rt></ruby>なお<ruby>時間<rt>じかん</rt></ruby>をいただき、<ruby>誠<rt>まこと</rt></ruby>にありがとうございます。",
    category: "Lecture",
    proficiency: "N1",
    status: "pending",
    thumbnailUrl: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=600&auto=format&fit=crop&q=80",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    duration: "45:00",
    asrConfidence: 97.4,
    asrModel: "Whisper Large-v3",
    syncLatencyMs: 25,
    uploaderName: "Phạm Hải Đăng",
    uploaderRole: "Giáo viên Doanh nghiệp",
    uploaderAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop&q=80",
    submittedAt: "2 ngày trước",
    subtitleCount: 88,
    vocabularyCount: 142,
    grammarCount: 14,
    oovCount: 2,
    learnerViews: 5120,
    tags: ["Kính ngữ Keigo", "Thương mại đàm phán", "JLPT N1"],
  },
  {
    id: "v6",
    title: "Anime Episode 2 – Cảm ơn và lời tạm biệt đồng đội",
    japaneseSnippet: "今まで本当にありがとう。またいつか必ず会えるって信じているよ。",
    vietnameseSnippet: "Cảm ơn cậu vì tất cả từ trước đến nay. Tớ tin rằng một ngày nào đó nhất định chúng ta sẽ gặp lại.",
    furiganaHtml: "<ruby>今<rt>いま</rt></ruby>まで<ruby>本当<rt>ほんとう</rt></ruby>にありがとう。またいつか<ruby>必<rt>かなら</rt></ruby>ず<ruby>会<rt>あ</rt></ruby>えるって...",
    category: "Anime",
    proficiency: "N5",
    status: "approved",
    thumbnailUrl: "https://images.unsplash.com/photo-1563089145-599997674d42?w=600&auto=format&fit=crop&q=80",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    duration: "13:00",
    asrConfidence: 99.0,
    asrModel: "Whisper Large-v3",
    syncLatencyMs: 11,
    uploaderName: "Vũ Phương Linh",
    uploaderRole: "Học viên N5",
    uploaderAvatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&auto=format&fit=crop&q=80",
    submittedAt: "3 ngày trước",
    subtitleCount: 31,
    vocabularyCount: 54,
    grammarCount: 4,
    oovCount: 0,
    learnerViews: 1980,
    tags: ["Anime", "Hội thoại chia tay", "Từ vựng N5"],
  },
];

// Color mapping for JLPT badges
const JLPT_BADGES: Record<string, { bg: string; text: string; border: string }> = {
  N5: { bg: "bg-emerald-500/15", text: "text-emerald-700 dark:text-emerald-300", border: "border-emerald-500/30" },
  N4: { bg: "bg-teal-500/15",    text: "text-teal-700 dark:text-teal-300",       border: "border-teal-500/30" },
  N3: { bg: "bg-sky-500/15",     text: "text-sky-700 dark:text-sky-300",         border: "border-sky-500/30" },
  N2: { bg: "bg-indigo-500/15",  text: "text-indigo-700 dark:text-indigo-300",   border: "border-indigo-500/30" },
  N1: { bg: "bg-purple-500/15",  text: "text-purple-700 dark:text-purple-300",   border: "border-purple-500/30" },
};

// ─── KPI Card Primitive ───────────────────────────────────────────────────────

const KpiCard: React.FC<{
  title: string;
  value: string | number;
  subtitle: string;
  accent?: boolean;
}> = ({ title, value, subtitle, accent }) => (
  <div
    className={`rounded-xl bg-white dark:bg-[#151f28] p-4 border shadow-xs flex flex-col items-start transition-all hover:border-[#5B8267]/50 ${
      accent
        ? "border-[#5B8267]/40 ring-1 ring-[#5B8267]/20"
        : "border-slate-200 dark:border-slate-800"
    }`}
  >
    <span className="text-xs text-slate-500 dark:text-slate-400 mb-1">{title}</span>
    <span className="text-2xl font-bold font-mono text-[#5B8267] dark:text-[#7ba989]">{value}</span>
    <span className="text-[11px] text-slate-400 mt-1">{subtitle}</span>
  </div>
);

// ─── Skeleton Loading ─────────────────────────────────────────────────────────

const SkeletonLoader: React.FC = () => (
  <div className="space-y-4 animate-pulse">
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-24 bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
          <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-1/2" />
          <div className="h-7 bg-slate-200 dark:bg-slate-700 rounded w-3/4" />
        </div>
      ))}
    </div>
    <div className="h-14 bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800" />
    <div className="space-y-3">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-24 bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800" />
      ))}
    </div>
  </div>
);

// ─── Main Component ───────────────────────────────────────────────────────────

export default function CuratorVideosPage() {
  const [videos, setVideos] = useState<LearnerVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Quick Video Preview Modal State
  const [previewVideo, setPreviewVideo] = useState<LearnerVideo | null>(null);

  // Dropdown action state for neat action menus
  const [activeDropdownId, setActiveDropdownId] = useState<string | null>(null);

  // Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [proficiencyFilter, setProficiencyFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");

  useEffect(() => {
    const timer = setTimeout(() => {
      setVideos(MOCK_LEARNER_VIDEOS);
      setLoading(false);
    }, 450);
    return () => clearTimeout(timer);
  }, []);

  // Click outside listener for dropdowns
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (activeDropdownId && !(e.target as HTMLElement).closest(".video-action-dropdown")) {
        setActiveDropdownId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveDropdownId(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeDropdownId]);

  const showToast = (message: string) => {
    setToastMsg(message);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Filtered list
  const filteredVideos = useMemo(() => {
    return videos.filter((v) => {
      if (categoryFilter !== "all" && v.category !== categoryFilter) return false;
      if (proficiencyFilter !== "all" && v.proficiency !== proficiencyFilter) return false;
      if (statusFilter !== "all" && v.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hit =
          v.title.toLowerCase().includes(q) ||
          v.japaneseSnippet.toLowerCase().includes(q) ||
          v.vietnameseSnippet.toLowerCase().includes(q) ||
          v.category.toLowerCase().includes(q) ||
          v.uploaderName.toLowerCase().includes(q) ||
          v.tags.some((t) => t.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [videos, categoryFilter, proficiencyFilter, statusFilter, searchQuery]);

  // KPIs
  const kpiData = useMemo(() => {
    return {
      total: videos.length,
      pending: videos.filter((v) => v.status === "pending").length,
      offsetIssues: videos.filter((v) => v.syncLatencyMs > 20).length,
      approved: videos.filter((v) => v.status === "approved").length,
    };
  }, [videos]);

  // Selection
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredVideos.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredVideos.map((v) => v.id));
    }
  };

  // Bulk actions
  const handleBatchApprove = () => {
    const count = selectedIds.length;
    setVideos((prev) =>
      prev.map((v) => (selectedIds.includes(v.id) ? { ...v, status: "approved" } : v))
    );
    setSelectedIds([]);
    showToast(`Đã phê duyệt hàng loạt ${count} video học viên sang trạng thái xuất bản!`);
  };

  const handleBatchReject = () => {
    const count = selectedIds.length;
    setVideos((prev) =>
      prev.map((v) => (selectedIds.includes(v.id) ? { ...v, status: "rejected" } : v))
    );
    setSelectedIds([]);
    showToast(`Đã đánh dấu từ chối ${count} video do chất lượng phụ đề ASR chưa đạt.`);
  };

  // Single action handlers
  const handleQuickApprove = (id: string, title: string) => {
    setVideos((prev) =>
      prev.map((v) => (v.id === id ? { ...v, status: "approved" } : v))
    );
    showToast(`Đã duyệt xuất bản video: 「${title}」`);
    if (previewVideo?.id === id) {
      setPreviewVideo((prev) => (prev ? { ...prev, status: "approved" } : null));
    }
  };

  const handleQuickReject = (id: string, title: string) => {
    setVideos((prev) =>
      prev.map((v) => (v.id === id ? { ...v, status: "rejected" } : v))
    );
    showToast(`Đã từ chối video: 「${title}」`);
    if (previewVideo?.id === id) {
      setPreviewVideo((prev) => (prev ? { ...prev, status: "rejected" } : null));
    }
  };

  const handleSetPending = (id: string, title: string) => {
    setVideos((prev) =>
      prev.map((v) => (v.id === id ? { ...v, status: "pending" } : v))
    );
    showToast(`Đã chuyển video 「${title}」 về trạng thái chờ duyệt.`);
    if (previewVideo?.id === id) {
      setPreviewVideo((prev) => (prev ? { ...prev, status: "pending" } : null));
    }
  };

  const hasActiveFilters =
    categoryFilter !== "all" ||
    proficiencyFilter !== "all" ||
    statusFilter !== "all" ||
    searchQuery.trim() !== "";

  const resetFilters = () => {
    setSearchQuery("");
    setCategoryFilter("all");
    setProficiencyFilter("all");
    setStatusFilter("all");
  };

  // Helper for initials
  const getInitials = (name: string) => {
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <div className="w-full space-y-6 text-slate-800 dark:text-slate-100 pb-12">
      {/* Toast Feedback */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-60 flex items-center gap-2 px-4 py-3 rounded-xl shadow-xl bg-[#5B8267] text-white text-xs font-semibold animate-in fade-in slide-in-from-bottom-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ── Breadcrumb Navigation ── */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap pb-1"
      >
        <Link
          href="/curator/videos"
          className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors"
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>Curator</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          Quản lý Video Học viên
        </span>
      </nav>

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
            Quản lý Video Học viên &amp; Kiểm định Phụ đề
            <span className="text-xs px-2.5 py-0.5 rounded-full font-mono font-medium bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
              Linguistic Curator Hub
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Kiểm định chất lượng nhận diện Whisper ASR, thẩm định phụ đề song ngữ và điều phối xuất bản video học tập
          </p>
        </div>
      </div>

      {loading ? (
        <SkeletonLoader />
      ) : (
        <>
          {/* ── Master KPI Cards ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              title="Tổng video đã tải lên"
              value={`${kpiData.total} Videos`}
              subtitle="Video từ học viên & cộng tác viên"
            />
            <KpiCard
              title="Chờ thẩm định"
              value={`${kpiData.pending} Cần duyệt`}
              subtitle="Cần chuyên viên ngôn ngữ thẩm định"
              accent={kpiData.pending > 0}
            />
            <KpiCard
              title="Lệch âm thanh ASR"
              value={`${kpiData.offsetIssues} Cần chỉnh`}
              subtitle="Độ lệch nhịp đồng bộ > 20ms"
              accent={kpiData.offsetIssues > 0}
            />
            <KpiCard
              title="Đã xuất bản chuẩn"
              value={`${kpiData.approved} Hoàn tất`}
              subtitle="Sẵn sàng phục vụ học viên"
            />
          </div>

          {/* ── Filter Bar ── */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-white dark:bg-[#151f28] p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex flex-1 items-center gap-2 flex-wrap">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Tìm tiêu đề, câu tiếng Nhật, nghĩa tiếng Việt, người đăng..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#5B8267]"
                />
              </div>

              {/* Category Filter */}
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
              >
                <option value="all">Tất cả thể loại</option>
                <option value="Anime">Anime</option>
                <option value="News">Tin tức (News)</option>
                <option value="Vlog">Vlog đời sống</option>
                <option value="Drama">Phim Drama</option>
                <option value="Lecture">Bài giảng (Lecture)</option>
              </select>

              {/* JLPT Filter */}
              <select
                value={proficiencyFilter}
                onChange={(e) => setProficiencyFilter(e.target.value)}
                className="text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 font-mono focus:outline-none focus:border-[#5B8267]"
              >
                <option value="all">Tất cả JLPT</option>
                <option value="N5">JLPT N5</option>
                <option value="N4">JLPT N4</option>
                <option value="N3">JLPT N3</option>
                <option value="N2">JLPT N2</option>
                <option value="N1">JLPT N1</option>
              </select>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="pending">Chờ duyệt (Pending)</option>
                <option value="approved">Đã duyệt (Approved)</option>
                <option value="rejected">Từ chối (Rejected)</option>
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Đặt lại</span>
                </button>
              )}
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center gap-1 border border-slate-200 dark:border-slate-700 rounded-lg p-0.5 self-end md:self-auto shrink-0">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === "table"
                    ? "bg-[#5B8267] text-white shadow-xs"
                    : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                }`}
                title="Dạng bảng chi tiết"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === "grid"
                    ? "bg-[#5B8267] text-white shadow-xs"
                    : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                }`}
                title="Dạng lưới thẻ"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* ── Batch Action Floating Bar ── */}
          {selectedIds.length > 0 && (
            <div className="flex items-center justify-between gap-3 p-3 bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/30 rounded-xl animate-in fade-in duration-200">
              <span className="text-xs font-semibold text-[#5B8267] dark:text-[#7ba989] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                Đã chọn <strong>{selectedIds.length}</strong> video để xử lý:
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleBatchApprove}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-xs transition-colors"
                >
                  Phê duyệt hàng loạt
                </button>
                <button
                  type="button"
                  onClick={handleBatchReject}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-500/30 transition-colors"
                >
                  Từ chối
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="px-2.5 py-1.5 text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
                >
                  Bỏ chọn
                </button>
              </div>
            </div>
          )}

          {/* ── Video Content Display ── */}
          {filteredVideos.length === 0 ? (
            /* Empty State */
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center bg-white dark:bg-[#151f28]/60 space-y-3">
              <Film className="w-10 h-10 text-slate-400 mx-auto" />
              <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
                Không tìm thấy video nào phù hợp
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                Không có video khớp với từ khóa &quot;{searchQuery}&quot; hoặc tiêu chí bộ lọc hiện tại.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] transition-colors"
              >
                Đặt lại toàn bộ bộ lọc
              </button>
            </div>
          ) : viewMode === "table" ? (
            /* ── Redesigned Table View (Balanced & Aligned) ── */
            <div className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto shadow-xs">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0e161e] text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <th className="py-3 px-3 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={
                          filteredVideos.length > 0 &&
                          selectedIds.length === filteredVideos.length
                        }
                        onChange={toggleSelectAll}
                        className="rounded border-slate-300 dark:border-slate-600 text-[#5B8267] focus:ring-[#5B8267]"
                      />
                    </th>
                    <th className="py-3 px-4 min-w-[260px]">Video &amp; Nội dung chính</th>
                    <th className="py-3 px-3 min-w-[120px]">Thể loại &amp; JLPT</th>
                    <th className="py-3 px-3 min-w-[160px]">Thông tin cơ bản</th>
                    <th className="py-3 px-3 min-w-[140px]">Người đăng</th>
                    <th className="py-3 px-3 min-w-[110px]">Trạng thái</th>
                    <th className="py-3 px-4 text-right min-w-[200px]">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredVideos.map((video) => {
                    const isSelected = selectedIds.includes(video.id);
                    const jlptStyle = JLPT_BADGES[video.proficiency];
                    const isDropdownOpen = activeDropdownId === video.id;

                    return (
                      <tr
                        key={video.id}
                        className={`transition-colors ${
                          isSelected
                            ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/15"
                            : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                        }`}
                      >
                        <td className="py-3.5 px-3 text-center align-middle">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelect(video.id)}
                            className="rounded border-slate-300 dark:border-slate-600 text-[#5B8267] focus:ring-[#5B8267]"
                          />
                        </td>

                        {/* Video Info: Compact Thumbnail + Title + Japanese/Vietnamese */}
                        <td className="py-3.5 px-4 align-middle">
                          <div className="flex items-center gap-3">
                            {/* Compact video thumbnail preview */}
                            <div
                              onClick={() => setPreviewVideo(video)}
                              className="relative w-16 h-10 rounded-md overflow-hidden bg-slate-900 shrink-0 group border border-slate-200 dark:border-slate-700 cursor-pointer shadow-2xs"
                              title="Bấm để phát video xem nhanh"
                            >
                              <img
                                src={video.thumbnailUrl}
                                alt={video.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                              <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <Play className="w-3.5 h-3.5 text-white fill-white ml-0.5" />
                              </div>
                              <span className="absolute bottom-0.5 right-0.5 px-1 py-0.2 rounded text-[8px] font-mono font-bold bg-black/80 text-white backdrop-blur-2xs">
                                {video.duration}
                              </span>
                            </div>

                            <div className="min-w-0 space-y-0.5">
                              <Link
                                href={`/curator/videos/${video.id}`}
                                className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors line-clamp-1 block"
                                title={video.title}
                              >
                                {video.title}
                              </Link>

                              {/* Japanese snippet */}
                              <p
                                className="text-[11px] font-japanese text-slate-700 dark:text-slate-300 line-clamp-1 select-text"
                                style={{ lineHeight: 2.0 }}
                                dangerouslySetInnerHTML={{
                                  __html: video.furiganaHtml || video.japaneseSnippet,
                                }}
                              />

                              {/* Vietnamese translation */}
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 italic line-clamp-1">
                                {video.vietnameseSnippet}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Category & JLPT */}
                        <td className="py-3.5 px-3 align-middle">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] border ${jlptStyle.bg} ${jlptStyle.text} ${jlptStyle.border}`}
                              >
                                {video.proficiency}
                              </span>
                              <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                                {video.category}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-400 block font-mono">
                              {video.learnerViews.toLocaleString()} lượt xem
                            </span>
                          </div>
                        </td>

                        {/* Basic Video Stats: Subtitles, Vocab, ASR, Duration */}
                        <td className="py-3.5 px-3 align-middle">
                          <div className="space-y-1 text-[11px]">
                            <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                              <span className="inline-flex items-center gap-1 font-medium">
                                <Subtitles className="w-3.5 h-3.5 text-[#5B8267]" />
                                <strong>{video.subtitleCount}</strong> câu
                              </span>
                              <span className="text-slate-300 dark:text-slate-600">•</span>
                              <span className="inline-flex items-center gap-1 font-medium">
                                <BookOpen className="w-3.5 h-3.5 text-[#2E90D9]" />
                                <strong>{video.vocabularyCount}</strong> từ
                              </span>
                            </div>

                            <div className="flex items-center gap-2 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                              <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                                ASR: {video.asrConfidence}%
                              </span>
                              <span>•</span>
                              <span>Lệch: {video.syncLatencyMs}ms</span>
                            </div>
                          </div>
                        </td>

                        {/* Uploader & Time */}
                        <td className="py-3.5 px-3 align-middle">
                          <div className="flex items-center gap-2.5">
                            <div className="relative w-7 h-7 rounded-full overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700 bg-[#5B8267]/15 shadow-2xs">
                              {video.uploaderAvatar ? (
                                <img
                                  src={video.uploaderAvatar}
                                  alt={video.uploaderName}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    (e.target as HTMLElement).style.display = "none";
                                  }}
                                />
                              ) : null}
                              <span className="absolute inset-0 flex items-center justify-center font-bold text-[10px] text-[#5B8267] dark:text-[#7ba989] font-mono">
                                {getInitials(video.uploaderName)}
                              </span>
                            </div>
                            <div className="min-w-0">
                              <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs truncate max-w-[120px] block leading-tight">
                                {video.uploaderName}
                              </span>
                              <span className="text-[10px] text-slate-400 block font-mono mt-0.5">
                                {video.submittedAt}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-3 align-middle">
                          {video.status === "pending" && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                              Chờ duyệt
                            </span>
                          )}
                          {video.status === "approved" && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                              <Check className="w-3 h-3" />
                              Đã xuất bản
                            </span>
                          )}
                          {video.status === "rejected" && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30">
                              <X className="w-3 h-3" />
                              Từ chối
                            </span>
                          )}
                        </td>

                        {/* Standardized Actions: Fuller Buttons with Dropdown */}
                        <td className="py-3.5 px-4 text-right align-middle">
                          <div className="relative inline-flex items-center justify-end gap-2 video-action-dropdown">
                            {/* Primary Button: Mở Video (Đầy đặn, h-9, px-4) */}
                            <Link
                              href={`/curator/videos/${video.id}`}
                              className="h-9 px-4 inline-flex items-center gap-2 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-xs transition-all active:scale-98 shrink-0"
                              title="Mở video để kiểm định & phát thử"
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />
                              <span>Mở Video</span>
                            </Link>

                            {/* Dropdown Menu Trigger (Đầy đặn w-9 h-9) */}
                            <button
                              type="button"
                              onClick={() => setActiveDropdownId(isDropdownOpen ? null : video.id)}
                              className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors shadow-2xs shrink-0 ${
                                isDropdownOpen
                                  ? "border-[#5B8267] bg-[#5B8267]/10 text-[#5B8267]"
                                  : "border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 bg-white dark:bg-slate-850"
                              }`}
                              title="Tùy chọn thao tác"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>

                            {/* Dropdown Menu Content */}
                            {isDropdownOpen && (
                              <div className="absolute right-0 top-full mt-1.5 w-50 rounded-xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 shadow-xl py-1.5 z-40 text-xs text-left animate-in fade-in duration-150 divide-y divide-slate-100 dark:divide-slate-800">
                                <div className="py-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPreviewVideo(video);
                                      setActiveDropdownId(null);
                                    }}
                                    className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                                  >
                                    <Eye className="w-4 h-4 text-[#2E90D9]" />
                                    <span>Xem trước video</span>
                                  </button>
                                </div>

                                <div className="py-1">
                                  {video.status === "pending" && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          handleQuickApprove(video.id, video.title);
                                          setActiveDropdownId(null);
                                        }}
                                        className="w-full px-3 py-2 text-left flex items-center gap-2 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20 transition-colors font-medium"
                                      >
                                        <Check className="w-4 h-4" />
                                        <span>Phê duyệt xuất bản</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          handleQuickReject(video.id, video.title);
                                          setActiveDropdownId(null);
                                        }}
                                        className="w-full px-3 py-2 text-left flex items-center gap-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50/50 dark:hover:bg-rose-950/20 transition-colors"
                                      >
                                        <X className="w-4 h-4" />
                                        <span>Từ chối video</span>
                                      </button>
                                    </>
                                  )}

                                  {video.status === "approved" && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        handleSetPending(video.id, video.title);
                                        setActiveDropdownId(null);
                                      }}
                                      className="w-full px-3 py-2 text-left flex items-center gap-2 text-amber-600 dark:text-amber-400 hover:bg-amber-50/50 dark:hover:bg-amber-950/20 transition-colors"
                                    >
                                      <RotateCcw className="w-4 h-4" />
                                      <span>Chuyển về chờ duyệt</span>
                                    </button>
                                  )}

                                  {video.status === "rejected" && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        handleQuickApprove(video.id, video.title);
                                        setActiveDropdownId(null);
                                      }}
                                      className="w-full px-3 py-2 text-left flex items-center gap-2 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20 transition-colors font-medium"
                                    >
                                      <Check className="w-4 h-4" />
                                      <span>Xét duyệt lại</span>
                                    </button>
                                  )}
                                </div>

                                <div className="py-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      navigator.clipboard?.writeText(video.id);
                                      showToast(`Đã sao chép mã video: ${video.id}`);
                                      setActiveDropdownId(null);
                                    }}
                                    className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                                  >
                                    <Copy className="w-4 h-4" />
                                    <span>Sao chép ID: {video.id}</span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            /* ── Redesigned Card (Grid) View (Strictly Equal Height & Aligned) ── */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 gap-5 items-stretch">
              {filteredVideos.map((video) => {
                const isSelected = selectedIds.includes(video.id);
                const jlptStyle = JLPT_BADGES[video.proficiency];
                const isDropdownOpen = activeDropdownId === video.id;

                return (
                  <div
                    key={video.id}
                    className={`h-full flex flex-col justify-between bg-white dark:bg-[#151f28] rounded-2xl border p-4 shadow-xs hover:border-[#5B8267]/50 hover:shadow-md transition-all ${
                      isSelected
                        ? "border-[#5B8267] ring-1 ring-[#5B8267]/30"
                        : "border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    {/* Top Body Section */}
                    <div className="space-y-3">
                      {/* Fixed 16:9 Thumbnail with Overlay Badges */}
                      <div
                        onClick={() => setPreviewVideo(video)}
                        className="relative w-full aspect-video rounded-xl overflow-hidden bg-slate-900 group border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
                        title="Bấm để phát xem nhanh"
                      >
                        <img
                          src={video.thumbnailUrl}
                          alt={video.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-black/35 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <div className="w-10 h-10 rounded-full bg-[#5B8267] text-white flex items-center justify-center shadow-lg transform group-hover:scale-110 transition-transform">
                            <Play className="w-4 h-4 fill-white ml-0.5" />
                          </div>
                        </div>

                        {/* Top Badges */}
                        <div className="absolute top-2.5 left-2.5">
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-black/70 text-white backdrop-blur-2xs">
                            {video.category}
                          </span>
                        </div>

                        <div className="absolute top-2.5 right-2.5">
                          <span
                            className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] border backdrop-blur-2xs ${jlptStyle.bg} ${jlptStyle.text} ${jlptStyle.border}`}
                          >
                            {video.proficiency}
                          </span>
                        </div>

                        {/* Duration Badge */}
                        <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-black/80 text-white backdrop-blur-2xs">
                          {video.duration}
                        </span>
                      </div>

                      {/* Title: Fixed 2 lines (h-10) to keep cards equal height */}
                      <div className="h-10">
                        <Link
                          href={`/curator/videos/${video.id}`}
                          className="font-bold text-sm text-slate-900 dark:text-white hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors line-clamp-2 leading-snug block"
                          title={video.title}
                        >
                          {video.title}
                        </Link>
                      </div>

                      {/* Japanese Snippet: Fixed height (h-7) */}
                      <div className="h-7 overflow-hidden">
                        <div
                          className="text-xs font-japanese text-slate-800 dark:text-slate-200 line-clamp-1 select-text"
                          style={{ lineHeight: 2.0 }}
                          dangerouslySetInnerHTML={{
                            __html: video.furiganaHtml || video.japaneseSnippet,
                          }}
                        />
                      </div>

                      {/* Vietnamese Translation: Fixed height (h-5) */}
                      <div className="h-5 overflow-hidden">
                        <p className="text-xs text-slate-500 dark:text-slate-400 italic line-clamp-1 border-l-2 border-[#5B8267]/40 pl-2">
                          {video.vietnameseSnippet}
                        </p>
                      </div>

                      {/* Basic Video Stats Bar (Fixed height h-15) */}
                      <div className="h-15 grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-100 dark:border-slate-800 text-[11px] font-medium items-center">
                        <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 truncate">
                          <Subtitles className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
                          <span><strong>{video.subtitleCount}</strong> câu thoại</span>
                        </span>
                        <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 truncate">
                          <BookOpen className="w-3.5 h-3.5 text-[#2E90D9] shrink-0" />
                          <span><strong>{video.vocabularyCount}</strong> từ vựng</span>
                        </span>
                        <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-mono text-[10px] truncate">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <span>{video.duration}</span>
                        </span>
                        <span className="flex items-center gap-1.5 font-mono text-[10px] text-emerald-600 dark:text-emerald-400 font-bold truncate">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>ASR {video.asrConfidence}%</span>
                        </span>
                      </div>

                      {/* Uploader & Status row (Fixed height h-6) */}
                      <div className="h-6 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <div className="relative w-5 h-5 rounded-full overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700 bg-[#5B8267]/15 shadow-2xs">
                            {video.uploaderAvatar ? (
                              <img
                                src={video.uploaderAvatar}
                                alt={video.uploaderName}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  (e.target as HTMLElement).style.display = "none";
                                }}
                              />
                            ) : null}
                            <span className="absolute inset-0 flex items-center justify-center font-bold text-[9px] text-[#5B8267] dark:text-[#7ba989] font-mono">
                              {getInitials(video.uploaderName)}
                            </span>
                          </div>
                          <span className="text-slate-600 dark:text-slate-300 font-medium text-[11px] truncate max-w-[120px]">
                            {video.uploaderName}
                          </span>
                        </div>

                        {video.status === "pending" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30">
                            Chờ duyệt
                          </span>
                        )}
                        {video.status === "approved" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                            Đã xuất bản
                          </span>
                        )}
                        {video.status === "rejected" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30">
                            Từ chối
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Card Footer: Aligned Action Buttons & Dropdown */}
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 relative mt-3">
                      <span className="text-[10px] text-slate-400 font-mono">
                        {video.submittedAt}
                      </span>

                      {/* Action Button Pair with Dropdown */}
                      <div className="relative inline-flex items-center gap-2 video-action-dropdown">
                        {/* Primary Button: Mở Video */}
                        <Link
                          href={`/curator/videos/${video.id}`}
                          className="h-9 px-4 inline-flex items-center gap-2 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-xs transition-all active:scale-98 shrink-0"
                          title="Mở video để kiểm định & phát thử"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Mở Video</span>
                        </Link>

                        {/* Dropdown Button */}
                        <button
                          type="button"
                          onClick={() => setActiveDropdownId(isDropdownOpen ? null : video.id)}
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors shadow-2xs shrink-0 ${
                            isDropdownOpen
                              ? "border-[#5B8267] bg-[#5B8267]/10 text-[#5B8267]"
                              : "border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 bg-white dark:bg-slate-850"
                          }`}
                          title="Tùy chọn thao tác"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        {/* Dropdown Menu Content */}
                        {isDropdownOpen && (
                          <div className="absolute right-0 bottom-full mb-1.5 w-50 rounded-xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 shadow-xl py-1.5 z-40 text-xs text-left animate-in fade-in duration-150 divide-y divide-slate-100 dark:divide-slate-800">
                            <div className="py-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setPreviewVideo(video);
                                  setActiveDropdownId(null);
                                }}
                                className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                              >
                                <Eye className="w-4 h-4 text-[#2E90D9]" />
                                <span>Xem trước video</span>
                              </button>
                            </div>

                            <div className="py-1">
                              {video.status === "pending" && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      handleQuickApprove(video.id, video.title);
                                      setActiveDropdownId(null);
                                    }}
                                    className="w-full px-3 py-2 text-left flex items-center gap-2 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20 transition-colors font-medium"
                                  >
                                    <Check className="w-4 h-4" />
                                    <span>Phê duyệt xuất bản</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      handleQuickReject(video.id, video.title);
                                      setActiveDropdownId(null);
                                    }}
                                    className="w-full px-3 py-2 text-left flex items-center gap-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50/50 dark:hover:bg-rose-950/20 transition-colors"
                                  >
                                    <X className="w-4 h-4" />
                                    <span>Từ chối video</span>
                                  </button>
                                </>
                              )}

                              {video.status === "approved" && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleSetPending(video.id, video.title);
                                    setActiveDropdownId(null);
                                  }}
                                  className="w-full px-3 py-2 text-left flex items-center gap-2 text-amber-600 dark:text-amber-400 hover:bg-amber-50/50 dark:hover:bg-amber-950/20 transition-colors"
                                >
                                  <RotateCcw className="w-4 h-4" />
                                  <span>Chuyển về chờ duyệt</span>
                                </button>
                              )}

                              {video.status === "rejected" && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleQuickApprove(video.id, video.title);
                                    setActiveDropdownId(null);
                                  }}
                                  className="w-full px-3 py-2 text-left flex items-center gap-2 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20 transition-colors font-medium"
                                >
                                  <Check className="w-4 h-4" />
                                  <span>Xét duyệt lại</span>
                                </button>
                              )}
                            </div>

                            <div className="py-1">
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard?.writeText(video.id);
                                  showToast(`Đã sao chép mã video: ${video.id}`);
                                  setActiveDropdownId(null);
                                }}
                                className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                              >
                                <Copy className="w-4 h-4" />
                                <span>Sao chép ID: {video.id}</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ── Quick Video Preview Modal ── */}
      {previewVideo && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200"
          onClick={() => setPreviewVideo(null)}
        >
          <div
            className="w-full max-w-4xl bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0e161e]/70">
              <div className="flex items-center gap-2.5 min-w-0 pr-4">
                <span
                  className={`px-2 py-0.5 rounded font-mono font-bold text-xs border shrink-0 ${
                    JLPT_BADGES[previewVideo.proficiency].bg
                  } ${JLPT_BADGES[previewVideo.proficiency].text} ${
                    JLPT_BADGES[previewVideo.proficiency].border
                  }`}
                >
                  {previewVideo.proficiency}
                </span>
                <span className="px-2 py-0.5 rounded text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shrink-0">
                  {previewVideo.category}
                </span>
                <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                  {previewVideo.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewVideo(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body with Video & Bilingual Subtitle */}
            <div className="p-5 overflow-y-auto space-y-4">
              {/* HTML5 Video Player */}
              <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-black border border-slate-200 dark:border-slate-750 shadow-inner">
                <video
                  src={previewVideo.videoUrl}
                  controls
                  autoPlay
                  className="w-full h-full object-contain"
                />
              </div>

              {/* Subtitle Banner Display */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-800 space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B8267] dark:text-[#7ba989] flex items-center gap-1.5">
                  <Subtitles className="w-3.5 h-3.5" />
                  Trích đoạn phụ đề AI Whisper
                </span>
                <div
                  className="text-sm sm:text-base font-japanese text-slate-900 dark:text-white"
                  style={{ lineHeight: 2.0 }}
                  dangerouslySetInnerHTML={{
                    __html: previewVideo.furiganaHtml || previewVideo.japaneseSnippet,
                  }}
                />
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 italic border-l-2 border-[#5B8267] pl-2.5">
                  {previewVideo.vietnameseSnippet}
                </p>
              </div>

              {/* Basic Metrics Panel */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-white dark:bg-[#121c24] border border-slate-200 dark:border-slate-800">
                  <span className="text-[11px] text-slate-400 block">Số câu phụ đề</span>
                  <span className="text-base font-bold text-slate-900 dark:text-white font-mono">
                    {previewVideo.subtitleCount} câu
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-[#121c24] border border-slate-200 dark:border-slate-800">
                  <span className="text-[11px] text-slate-400 block">Từ vựng bóc tách</span>
                  <span className="text-base font-bold text-[#2E90D9] font-mono">
                    {previewVideo.vocabularyCount} từ
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-[#121c24] border border-slate-200 dark:border-slate-800">
                  <span className="text-[11px] text-slate-400 block">Độ tự tin ASR</span>
                  <span className="text-base font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                    {previewVideo.asrConfidence}%
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-[#121c24] border border-slate-200 dark:border-slate-800">
                  <span className="text-[11px] text-slate-400 block">Thời lượng</span>
                  <span className="text-base font-bold font-mono text-slate-800 dark:text-slate-200">
                    {previewVideo.duration}
                  </span>
                </div>
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="flex items-center justify-between px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0e161e]/70 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                {previewVideo.status === "pending" && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleQuickApprove(previewVideo.id, previewVideo.title)}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors inline-flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Phê duyệt xuất bản</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickReject(previewVideo.id, previewVideo.title)}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-500/30 transition-colors inline-flex items-center gap-1.5"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Từ chối</span>
                    </button>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href={`/curator/videos/${previewVideo.id}`}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-xs transition-all inline-flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Mở Video chi tiết</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => setPreviewVideo(null)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
