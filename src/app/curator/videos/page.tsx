"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Film,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Clock,
  Check,
  X,
  LayoutGrid,
  List,
  Sparkles,
  ChevronRight,
  Home,
  Play,
  ArrowRight,
  ShieldCheck,
  RotateCcw,
} from "lucide-react";

// ─── Video Data Contract ──────────────────────────────────────────────────────

export interface LearnerVideo {
  id: string;
  title: string;
  japaneseSnippet: string;
  category: "Anime" | "News" | "Vlog" | "Drama" | "Lecture";
  proficiency: "N5" | "N4" | "N3" | "N2" | "N1";
  status: "pending" | "approved" | "rejected";
  thumbnailUrl: string;
  duration: string;
  asrConfidence: number; // Percentage (e.g. 98.4)
  syncLatencyMs: number;
  uploaderName: string;
  submittedAt: string;
}

const MOCK_LEARNER_VIDEOS: LearnerVideo[] = [
  {
    id: "v1",
    title: "Anime Episode 1 – Lời chào mở đầu câu chuyện",
    japaneseSnippet: "こんにちは、皆さん。新しい冒険を始めましょう！",
    category: "Anime",
    proficiency: "N5",
    status: "pending",
    thumbnailUrl: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=400&auto=format&fit=crop&q=80",
    duration: "12:34",
    asrConfidence: 98.6,
    syncLatencyMs: 14,
    uploaderName: "Nguyễn Văn Tuấn",
    submittedAt: "10 phút trước",
  },
  {
    id: "v2",
    title: "NHK News – Tình hình kinh tế Nhật Bản quý 3",
    japaneseSnippet: "東京株式市場の平均株価は、前日比で上昇して取引を終えました。",
    category: "News",
    proficiency: "N2",
    status: "approved",
    thumbnailUrl: "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=400&auto=format&fit=crop&q=80",
    duration: "05:20",
    asrConfidence: 99.2,
    syncLatencyMs: 8,
    uploaderName: "Trần Bảo Long",
    submittedAt: "1 giờ trước",
  },
  {
    id: "v3",
    title: "Vlog: Tokyo Street – Khám phá ẩm thực đường phố Shinjuku",
    japaneseSnippet: "今日は東京の新宿に来ています。美味しいラーメンを食べに行きましょう。",
    category: "Vlog",
    proficiency: "N4",
    status: "pending",
    thumbnailUrl: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=400&auto=format&fit=crop&q=80",
    duration: "08:45",
    asrConfidence: 94.5,
    syncLatencyMs: 32,
    uploaderName: "Lê Minh Thư",
    submittedAt: "3 giờ trước",
  },
  {
    id: "v4",
    title: "Drama Clip – Đối thoại thường nhật trong phim tình cảm",
    japaneseSnippet: "ずっと前から君のことが好きだったんだ。本当の気持ちを伝えたい。",
    category: "Drama",
    proficiency: "N3",
    status: "pending",
    thumbnailUrl: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=400&auto=format&fit=crop&q=80",
    duration: "10:15",
    asrConfidence: 96.8,
    syncLatencyMs: 19,
    uploaderName: "Hoàng Anh Đức",
    submittedAt: "Hôm qua",
  },
  {
    id: "v5",
    title: "Lecture: Business Japanese – Kính ngữ Keigo trong đàm phán",
    japaneseSnippet: "本日は貴重なお時間をいただき、誠にありがとうございます。",
    category: "Lecture",
    proficiency: "N1",
    status: "pending",
    thumbnailUrl: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=400&auto=format&fit=crop&q=80",
    duration: "45:00",
    asrConfidence: 97.4,
    syncLatencyMs: 25,
    uploaderName: "Phạm Hải Đăng",
    submittedAt: "2 ngày trước",
  },
  {
    id: "v6",
    title: "Anime Episode 2 – Cảm ơn và lời tạm biệt đồng đội",
    japaneseSnippet: "今まで本当にありがとう。またいつか必ず会えるって信じているよ。",
    category: "Anime",
    proficiency: "N5",
    status: "approved",
    thumbnailUrl: "https://images.unsplash.com/photo-1563089145-599997674d42?w=400&auto=format&fit=crop&q=80",
    duration: "13:00",
    asrConfidence: 99.0,
    syncLatencyMs: 11,
    uploaderName: "Vũ Phương Linh",
    submittedAt: "3 ngày trước",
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
    className={`rounded-xl bg-white dark:bg-[#151f28] p-4 border shadow-sm flex flex-col items-start transition-all hover:border-[#5B8267]/50 ${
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
    <div className="space-y-2">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="h-20 bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800" />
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
          v.category.toLowerCase().includes(q) ||
          v.uploaderName.toLowerCase().includes(q);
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

  // Single action
  const handleQuickApprove = (id: string, title: string) => {
    setVideos((prev) =>
      prev.map((v) => (v.id === id ? { ...v, status: "approved" } : v))
    );
    showToast(`Đã duyệt thành công video: 「${title}」`);
  };

  const handleQuickReject = (id: string, title: string) => {
    setVideos((prev) =>
      prev.map((v) => (v.id === id ? { ...v, status: "rejected" } : v))
    );
    showToast(`Đã từ chối video: 「${title}」`);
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

  return (
    <div className="p-4 sm:p-6 space-y-6 bg-slate-50 dark:bg-[#0e161e] min-h-screen text-slate-800 dark:text-slate-100">
      {/* Toast Feedback */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-lg shadow-xl bg-[#5B8267] text-white text-xs font-semibold animate-in fade-in slide-in-from-bottom-2">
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
          Video Học viên &amp; Subtitle Studio
        </span>
      </nav>

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
            Quản lý Video Học viên &amp; Subtitle Studio
            <span className="text-xs px-2.5 py-0.5 rounded-full font-mono font-medium bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
              Subtitle Studio Hub
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Kiểm định chất lượng nhận diện Whisper ASR, căn chỉnh mốc thời gian phụ đề và phân tích đoản ngữ Bunsetsu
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
              title="Tổng video nạp"
              value={`${kpiData.total} Videos`}
              subtitle="Video từ người học & studio"
            />
            <KpiCard
              title="Chờ phê duyệt AI"
              value={`${kpiData.pending} Cần duyệt`}
              subtitle="Cần chuyên viên thẩm định"
              accent={kpiData.pending > 0}
            />
            <KpiCard
              title="Lệch Timestamp âm thanh"
              value={`${kpiData.offsetIssues} Cần chỉnh`}
              subtitle="Chênh lệch ASR > 0.3s"
              accent={kpiData.offsetIssues > 0}
            />
            <KpiCard
              title="Đã xuất bản chuẩn"
              value={`${kpiData.approved} Hoàn tất`}
              subtitle="Sẵn sàng phục vụ học tập"
            />
          </div>

          {/* ── Filter Bar ── */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-white dark:bg-[#151f28] p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex flex-1 items-center gap-2 flex-wrap">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Tìm theo tiêu đề, câu thoại tiếng Nhật..."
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
                    ? "bg-[#5B8267] text-white shadow-sm"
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
                    ? "bg-[#5B8267] text-white shadow-sm"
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
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-sm transition-colors"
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
            /* ── Table View ── */
            <div className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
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
                      <th className="py-3 px-4">Video &amp; Trích đoạn Nhật</th>
                      <th className="py-3 px-3">Thể loại</th>
                      <th className="py-3 px-3">Trình độ</th>
                      <th className="py-3 px-3 font-mono">Độ tự tin ASR</th>
                      <th className="py-3 px-3 font-mono">Thời lượng</th>
                      <th className="py-3 px-3">Trạng thái</th>
                      <th className="py-3 px-4 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {filteredVideos.map((video) => {
                      const isSelected = selectedIds.includes(video.id);
                      const jlptStyle = JLPT_BADGES[video.proficiency];

                      return (
                        <tr
                          key={video.id}
                          className={`transition-colors ${
                            isSelected
                              ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/15"
                              : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                          }`}
                        >
                          <td className="py-3 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelect(video.id)}
                              className="rounded border-slate-300 dark:border-slate-600 text-[#5B8267] focus:ring-[#5B8267]"
                            />
                          </td>

                          {/* Video info + Japanese snippet */}
                          <td className="py-3 px-4 max-w-md">
                            <div className="flex items-start gap-3">
                              {/* Thumbnail preview */}
                              <div className="relative w-20 h-12 rounded-lg overflow-hidden bg-slate-900 shrink-0 group border border-slate-200 dark:border-slate-700">
                                <img
                                  src={video.thumbnailUrl}
                                  alt={video.title}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                                <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Play className="w-4 h-4 text-white fill-white" />
                                </div>
                                <span className="absolute bottom-0.5 right-1 px-1 rounded text-[9px] font-mono font-bold bg-black/75 text-white">
                                  {video.duration}
                                </span>
                              </div>

                              <div className="min-w-0 space-y-0.5">
                                <Link
                                  href={`/curator/videos/${video.id}`}
                                  className="font-bold text-slate-900 dark:text-white hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors line-clamp-1"
                                >
                                  {video.title}
                                </Link>
                                <p
                                  className="text-[11px] font-japanese text-slate-600 dark:text-slate-300 line-clamp-1"
                                  style={{ lineHeight: 2.0 }}
                                >
                                  {video.japaneseSnippet}
                                </p>
                                <span className="text-[10px] text-slate-400 block font-mono">
                                  Bởi {video.uploaderName} • {video.submittedAt}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Category */}
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                              {video.category}
                            </span>
                          </td>

                          {/* JLPT */}
                          <td className="py-3 px-3">
                            <span
                              className={`px-2 py-0.5 rounded font-mono font-bold text-[11px] border ${jlptStyle.bg} ${jlptStyle.text} ${jlptStyle.border}`}
                            >
                              {video.proficiency}
                            </span>
                          </td>

                          {/* ASR Confidence & Sync */}
                          <td className="py-3 px-3 font-mono">
                            <div className="space-y-0.5">
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                                <CheckCircle2 className="w-3 h-3" />
                                {video.asrConfidence}%
                              </span>
                              <span className="text-[10px] text-slate-400 block">
                                Lệch: {video.syncLatencyMs}ms
                              </span>
                            </div>
                          </td>

                          {/* Duration */}
                          <td className="py-3 px-3 font-mono font-semibold text-slate-600 dark:text-slate-300">
                            {video.duration}
                          </td>

                          {/* Status */}
                          <td className="py-3 px-3">
                            {video.status === "pending" && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                                Chờ duyệt
                              </span>
                            )}
                            {video.status === "approved" && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                                <Check className="w-3 h-3" />
                                Đã xuất bản
                              </span>
                            )}
                            {video.status === "rejected" && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30">
                                <X className="w-3 h-3" />
                                Từ chối
                              </span>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Link
                                href={`/curator/videos/${video.id}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#5B8267]/15 hover:bg-[#5B8267] text-[#5B8267] hover:text-white dark:text-[#7ba989] dark:hover:text-white border border-[#5B8267]/30 transition-all shadow-sm"
                                title="Mở phòng dựng Subtitle Studio"
                              >
                                <Film className="w-3.5 h-3.5" />
                                <span>Mở Studio</span>
                              </Link>

                              {video.status === "pending" && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleQuickApprove(video.id, video.title)}
                                    className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-500/15 dark:hover:bg-emerald-500/20 transition-colors"
                                    title="Duyệt nhanh video"
                                  >
                                    <Check className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleQuickReject(video.id, video.title)}
                                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/15 dark:hover:bg-rose-500/20 transition-colors"
                                    title="Từ chối video"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* ── Grid View ── */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredVideos.map((video) => {
                const isSelected = selectedIds.includes(video.id);
                const jlptStyle = JLPT_BADGES[video.proficiency];

                return (
                  <div
                    key={video.id}
                    className={`bg-white dark:bg-[#151f28] rounded-xl border p-4 shadow-sm hover:border-[#5B8267]/50 transition-all flex flex-col justify-between space-y-3 ${
                      isSelected
                        ? "border-[#5B8267] ring-1 ring-[#5B8267]/30"
                        : "border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    <div className="space-y-2.5">
                      {/* Thumbnail Box */}
                      <div className="relative w-full h-36 rounded-lg overflow-hidden bg-slate-900 group border border-slate-200 dark:border-slate-700">
                        <img
                          src={video.thumbnailUrl}
                          alt={video.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <Play className="w-8 h-8 text-white fill-white" />
                        </div>
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-semibold bg-black/70 text-white backdrop-blur-xs">
                          {video.category}
                        </span>
                        <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-black/75 text-white">
                          {video.duration}
                        </span>
                      </div>

                      {/* Title & Japanese snippet */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] border ${jlptStyle.bg} ${jlptStyle.text} ${jlptStyle.border}`}
                          >
                            {video.proficiency}
                          </span>
                          <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                            ASR: {video.asrConfidence}%
                          </span>
                        </div>

                        <Link
                          href={`/curator/videos/${video.id}`}
                          className="font-bold text-sm text-slate-900 dark:text-white hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors line-clamp-1 block"
                        >
                          {video.title}
                        </Link>

                        <p
                          className="text-xs font-japanese text-slate-600 dark:text-slate-300 line-clamp-2"
                          style={{ lineHeight: 2.0 }}
                        >
                          {video.japaneseSnippet}
                        </p>
                      </div>
                    </div>

                    {/* Card Footer */}
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                      <span className="text-[11px] text-slate-400">
                        {video.uploaderName}
                      </span>

                      <Link
                        href={`/curator/videos/${video.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-sm transition-colors"
                      >
                        <Film className="w-3.5 h-3.5" />
                        <span>Mở Studio</span>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
