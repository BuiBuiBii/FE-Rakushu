"use client";

import React, { useState, useEffect, Suspense, useMemo, useCallback } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import Link from "next/link";
import {
  Tag,
  Cpu,
  Film,
  Search,
  Plus,
  Edit3,
  Trash2,
  Copy,
  Sliders,
  Check,
  X,
  ChevronRight,
  Home,
  RotateCcw,
  Sparkles,
  Layers,
  AlertCircle,
  CheckCircle2,
  Radio,
  SlidersHorizontal,
} from "lucide-react";
import type { CategoryMetrics, CategoryFilterState, ContentCategory, ProcessingPolicy } from "@/types/curator";
import { PolicyConfigDrawer } from "@/components/curator/policy-config-drawer";

// ─── Extended Types ──────────────────────────────────────────────────────────

type CategoryItem = ContentCategory & { status: "active" | "draft" };

// Traditional & Modern Japanese Theme Palette Presets for Categories
const COLOR_PRESETS = [
  { name: "Matcha", hex: "#5B8267" },
  { name: "Aoi (Sky)", hex: "#2E90D9" },
  { name: "Yamabuki (Honey)", hex: "#E8A33D" },
  { name: "Sakura", hex: "#E86A92" },
  { name: "Kikyou (Violet)", hex: "#7C3AED" },
  { name: "Akane (Crimson)", hex: "#E11D48" },
  { name: "Sumiiro (Slate)", hex: "#475569" },
];

const ICON_PRESETS = ["🎬", "📺", "📹", "💼", "🏯", "🌸", "🎮", "📚", "🎙️", "🍜"];

// Color mapping for JLPT Badges
const JLPT_BADGES: Record<string, { bg: string; text: string; border: string }> = {
  N5: { bg: "bg-emerald-500/15", text: "text-emerald-700 dark:text-emerald-300", border: "border-emerald-500/30" },
  N4: { bg: "bg-teal-500/15",    text: "text-teal-700 dark:text-teal-300",       border: "border-teal-500/30" },
  N3: { bg: "bg-sky-500/15",     text: "text-sky-700 dark:text-sky-300",         border: "border-sky-500/30" },
  N2: { bg: "bg-indigo-500/15",  text: "text-indigo-700 dark:text-indigo-300",   border: "border-indigo-500/30" },
  N1: { bg: "bg-purple-500/15",  text: "text-purple-700 dark:text-purple-300",   border: "border-purple-500/30" },
  all: { bg: "bg-slate-500/15",  text: "text-slate-700 dark:text-slate-300",     border: "border-slate-500/30" },
};

// ─── Initial Mock Data ────────────────────────────────────────────────────────

const INITIAL_CATEGORIES: CategoryItem[] = [
  {
    id: "c1",
    code: "anime",
    nameJa: "アニメ",
    nameVi: "Anime & Hoạt họa",
    description: "Các tập phim Anime, phim hoạt hình Nhật Bản và phỏng vấn Seiyuu",
    badgeColor: "#E8A33D",
    icon: "🎬",
    activePoliciesCount: 2,
    totalVideosCount: 38,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    status: "active",
  },
  {
    id: "c2",
    code: "news",
    nameJa: "ニュース",
    nameVi: "Tin tức thời sự",
    description: "Bản tin NHK News, truyền hình Tokyo và phân tích kinh tế chính luận",
    badgeColor: "#2E90D9",
    icon: "📺",
    activePoliciesCount: 1,
    totalVideosCount: 26,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    status: "active",
  },
  {
    id: "c3",
    code: "vlog",
    nameJa: "ビデオブログ",
    nameVi: "Vlog Đời sống & Du lịch",
    description: "Nhật ký video đời sống thường nhật, khám phá ẩm thực và phố xá Tokyo",
    badgeColor: "#5B8267",
    icon: "📹",
    activePoliciesCount: 1,
    totalVideosCount: 21,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    status: "active",
  },
  {
    id: "c4",
    code: "business",
    nameJa: "ビジネス会話",
    nameVi: "Tiếng Nhật Thương mại",
    description: "Hội thoại đàm phán doanh nghiệp, quy tắc email Keigo và văn hóa công sở",
    badgeColor: "#7C3AED",
    icon: "💼",
    activePoliciesCount: 2,
    totalVideosCount: 29,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    status: "active",
  },
  {
    id: "c5",
    code: "culture",
    nameJa: "伝統文化",
    nameVi: "Văn hóa & Truyền thống",
    description: "Phim tài liệu trà đạo, lễ hội Matsuri, lịch sử và nghệ thuật truyền thống",
    badgeColor: "#E86A92",
    icon: "🏯",
    activePoliciesCount: 0,
    totalVideosCount: 8,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    status: "draft",
  },
];

const INITIAL_POLICIES: ProcessingPolicy[] = [
  {
    id: "p1",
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
    id: "p2",
    name: "NHK Formal Keigo Policy",
    categoryId: "c2",
    asrConfig: {
      modelType: "whisper-medium",
      temperature: 0.1,
      initialPrompt: "NHKニュース、標準語、敬語",
      noSpeechThreshold: 0.05,
      language: "ja",
    },
    nlpConfig: {
      engine: "sudachi-py",
      splitMode: "B",
      includeFurigana: true,
      enableRomaji: true,
    },
    slangSensitivity: "low",
    targetProficiency: "N2",
    isDefault: false,
    status: "active",
  },
  {
    id: "p3",
    name: "Casual Vlog Everyday Pipeline",
    categoryId: "c3",
    asrConfig: {
      modelType: "faster-whisper-japanese",
      temperature: 0.3,
      initialPrompt: "日常会話、街歩き、グルメ",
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
    isDefault: false,
    status: "active",
  },
  {
    id: "p4",
    name: "Business Negotiation Keigo Engine",
    categoryId: "c4",
    asrConfig: {
      modelType: "whisper-large-v3",
      temperature: 0.12,
      initialPrompt: "ビジネス敬語、商談、謙譲語、尊敬語",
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
    isDefault: false,
    status: "active",
  },
];

// ─── Master KPI Card Primitive ────────────────────────────────────────────────

const KpiCard: React.FC<{
  title: string;
  value: string | number;
  subtitle: string;
  accent?: boolean;
}> = ({ title, value, subtitle, accent }) => (
  <div
    className={`rounded-2xl bg-white dark:bg-[#151f28] p-4 sm:p-5 border shadow-sm flex flex-col items-start transition-all hover:border-[#5B8267]/50 ${
      accent
        ? "border-[#5B8267]/40 ring-1 ring-[#5B8267]/20"
        : "border-slate-200 dark:border-slate-800"
    }`}
  >
    <span className="text-xs text-slate-500 dark:text-slate-400 mb-1 font-medium">{title}</span>
    <span className="text-2xl sm:text-3xl font-bold font-mono text-[#5B8267] dark:text-[#7ba989] tracking-tight">
      {value}
    </span>
    <span className="text-[11px] text-slate-400 dark:text-slate-400 mt-1.5">{subtitle}</span>
  </div>
);

// ─── Skeleton Loading State ───────────────────────────────────────────────────

const CategoriesSkeleton: React.FC = () => (
  <div className="space-y-6 animate-pulse">
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-24 bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
          <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-1/2" />
          <div className="h-7 bg-slate-200 dark:bg-slate-700 rounded w-3/4" />
        </div>
      ))}
    </div>
    <div className="h-14 bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800" />
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-48 bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800" />
      ))}
    </div>
  </div>
);

// ─── Category Add / Edit Modal (z-50) ─────────────────────────────────────────

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Omit<CategoryItem, "id" | "createdAt" | "updatedAt">) => void;
  initialData: CategoryItem | null;
}

const CategoryModal: React.FC<CategoryModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
}) => {
  const [code, setCode] = useState("");
  const [nameJa, setNameJa] = useState("");
  const [nameVi, setNameVi] = useState("");
  const [description, setDescription] = useState("");
  const [badgeColor, setBadgeColor] = useState("#5B8267");
  const [icon, setIcon] = useState("🎬");
  const [status, setStatus] = useState<"active" | "draft">("active");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setCode(initialData.code);
      setNameJa(initialData.nameJa);
      setNameVi(initialData.nameVi);
      setDescription(initialData.description || "");
      setBadgeColor(initialData.badgeColor);
      setIcon(initialData.icon || "🎬");
      setStatus(initialData.status);
    } else {
      setCode("");
      setNameJa("");
      setNameVi("");
      setDescription("");
      setBadgeColor("#5B8267");
      setIcon("🎬");
      setStatus("active");
    }
    setErrorMsg(null);
  }, [initialData, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !nameJa.trim() || !nameVi.trim()) {
      setErrorMsg("Vui lòng điền đầy đủ Mã (slug), Tên tiếng Nhật (JA) và Tên tiếng Việt (VI).");
      return;
    }

    onSubmit({
      code: code.trim().toLowerCase(),
      nameJa: nameJa.trim(),
      nameVi: nameVi.trim(),
      description: description.trim(),
      badgeColor,
      icon,
      activePoliciesCount: initialData?.activePoliciesCount ?? 0,
      totalVideosCount: initialData?.totalVideosCount ?? 0,
      status,
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#121920]">
          <div className="space-y-0.5">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Tag className="w-4 h-4 text-[#5B8267]" />
              {initialData ? "Chỉnh sửa thể loại nội dung" : "Thêm thể loại nội dung mới"}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Thiết lập thông tin thể loại video học viên và pipeline xử lý ASR
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Mã định danh (Slug) *
              </label>
              <input
                type="text"
                placeholder="anime, news, vlog..."
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white font-mono focus:outline-none focus:border-[#5B8267]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Trạng thái hoạt động
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "active" | "draft")}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
              >
                <option value="active">Đang hoạt động (Active)</option>
                <option value="draft">Bản nháp (Draft)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Tên tiếng Nhật (JA) *
              </label>
              <input
                type="text"
                placeholder="アニメ, ニュース..."
                value={nameJa}
                onChange={(e) => setNameJa(e.target.value)}
                className="w-full px-3 py-2 text-xs font-japanese rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Tên tiếng Việt (VI) *
              </label>
              <input
                type="text"
                placeholder="Anime, Tin tức..."
                value={nameVi}
                onChange={(e) => setNameVi(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Mô tả ngắn
            </label>
            <textarea
              rows={2}
              placeholder="Mô tả phạm vi nội dung và đặc trưng thoại của thể loại..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
            />
          </div>

          {/* Color & Icon Pickers */}
          <div className="space-y-3 pt-1">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Màu sắc nhận diện (Brand Theme Color)
              </label>
              <div className="flex items-center gap-2 flex-wrap">
                {COLOR_PRESETS.map((p) => (
                  <button
                    key={p.hex}
                    type="button"
                    onClick={() => setBadgeColor(p.hex)}
                    className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform ${
                      badgeColor === p.hex ? "scale-110 ring-2 ring-offset-2 ring-slate-400" : "hover:scale-105"
                    }`}
                    style={{ backgroundColor: p.hex }}
                    title={p.name}
                  >
                    {badgeColor === p.hex && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                  </button>
                ))}
                <input
                  type="color"
                  value={badgeColor}
                  onChange={(e) => setBadgeColor(e.target.value)}
                  className="w-7 h-7 rounded-full p-0 border-0 cursor-pointer overflow-hidden bg-transparent"
                  title="Tùy chọn mã màu khác"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Biểu tượng thể loại (Emoji)
              </label>
              <div className="flex items-center gap-1.5 flex-wrap">
                {ICON_PRESETS.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setIcon(ic)}
                    className={`w-8 h-8 rounded-lg text-base flex items-center justify-center transition-all ${
                      icon === ic
                        ? "bg-[#5B8267]/20 border border-[#5B8267] scale-110"
                        : "bg-slate-100 dark:bg-slate-800 border border-transparent hover:bg-slate-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    {ic}
                  </button>
                ))}
                <input
                  type="text"
                  value={icon}
                  onChange={(e) => setIcon(e.target.value)}
                  className="w-14 px-2 py-1 text-center text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white"
                  title="Nhập emoji tùy chọn"
                />
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors min-h-[44px]"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-sm transition-colors min-h-[44px]"
            >
              {initialData ? "Lưu thay đổi" : "Tạo thể loại"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Categories Grid Component ────────────────────────────────────────────────

const CategoriesGrid: React.FC<{
  categories: CategoryItem[];
  onEdit: (cat: CategoryItem) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
}> = ({ categories, onEdit, onDelete, onAdd }) => {
  if (categories.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center bg-white dark:bg-[#151f28] flex flex-col items-center justify-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center">
          <Tag className="w-6 h-6" />
        </div>
        <h3 className="font-bold text-base text-slate-800 dark:text-white">
          Không tìm thấy thể loại nào
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
          Thử tìm kiếm với từ khóa khác hoặc bấm tạo thể loại nội dung mới để nạp vào hệ thống.
        </p>
        <button
          type="button"
          onClick={onAdd}
          className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] transition-colors min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm thể loại mới</span>
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {categories.map((cat) => (
        <div
          key={cat.id}
          className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 p-5 shadow-sm hover:shadow-md hover:border-[#5B8267]/40 transition-all flex flex-col justify-between group"
        >
          <div>
            {/* Header: Icon, Titles, Status */}
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0 border"
                  style={{
                    backgroundColor: `${cat.badgeColor}18`,
                    borderColor: `${cat.badgeColor}35`,
                  }}
                >
                  {cat.icon}
                </div>
                <div>
                  <h3 className="font-japanese font-bold text-base text-slate-900 dark:text-white flex items-center gap-1.5">
                    {cat.nameJa}
                  </h3>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {cat.nameVi}
                  </p>
                </div>
              </div>

              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide uppercase shrink-0 ${
                  cat.status === "active"
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                    : "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30"
                }`}
              >
                {cat.status === "active" ? "Hoạt động" : "Bản nháp"}
              </span>
            </div>

            {/* Slug & Description */}
            <div className="space-y-2 mb-4">
              <span
                className="inline-block px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold text-white"
                style={{ backgroundColor: cat.badgeColor }}
              >
                #{cat.code}
              </span>
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                {cat.description || "Chưa có mô tả chi tiết cho thể loại này."}
              </p>
            </div>
          </div>

          <div>
            {/* Stats Row */}
            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/80 mb-4 text-xs">
              <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <Film className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  <strong className="font-mono">{cat.totalVideosCount}</strong> videos
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <Cpu className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  <strong className="font-mono">{cat.activePoliciesCount}</strong> chính sách
                </span>
              </div>
            </div>

            {/* Actions Bar */}
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => onEdit(cat)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#5B8267] dark:text-[#7ba989] hover:bg-[#5B8267]/10 transition-colors min-h-[36px]"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Chỉnh sửa</span>
              </button>

              <button
                type="button"
                onClick={() => onDelete(cat.id)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors"
                title="Xóa thể loại này"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

// ─── Policies Table Component ─────────────────────────────────────────────────

const PoliciesTable: React.FC<{
  policies: ProcessingPolicy[];
  categories: ContentCategory[];
  onEdit: (policy: ProcessingPolicy) => void;
  onDuplicate: (policy: ProcessingPolicy) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
}> = ({ policies, categories, onEdit, onDuplicate, onDelete, onAdd }) => {
  if (policies.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center bg-white dark:bg-[#151f28] flex flex-col items-center justify-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center">
          <Cpu className="w-6 h-6" />
        </div>
        <h3 className="font-bold text-base text-slate-800 dark:text-white">
          Chưa có chính sách AI nào phù hợp
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
          Tạo cấu hình Pipeline mới để tối ưu mô hình Whisper và GiNZA cho thể loại video tương ứng.
        </p>
        <button
          type="button"
          onClick={onAdd}
          className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] transition-colors min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          <span>Tạo chính sách AI</span>
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-[#151f28] shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 dark:bg-[#121920] border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
            <tr>
              <th className="px-4 py-3.5">Tên chính sách</th>
              <th className="px-4 py-3.5">Thể loại</th>
              <th className="px-4 py-3.5">ASR Engine</th>
              <th className="px-4 py-3.5">NLP Tokenizer</th>
              <th className="px-4 py-3.5">Độ nhạy Slang</th>
              <th className="px-4 py-3.5">JLPT Đích</th>
              <th className="px-4 py-3.5">Trạng thái</th>
              <th className="px-4 py-3.5 text-center">Hành động</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {policies.map((p) => {
              const cat = categories.find((c) => c.id === p.categoryId);
              const jlptStyle = JLPT_BADGES[p.targetProficiency] || JLPT_BADGES.all;

              return (
                <tr
                  key={p.id}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  {/* Name & Default badge */}
                  <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                    <div className="flex items-center gap-2">
                      <span>{p.name}</span>
                      {p.isDefault && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[#5B8267]/15 text-[#5B8267] border border-[#5B8267]/30">
                          Mặc định
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Category */}
                  <td className="px-4 py-3">
                    {cat ? (
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium text-white shadow-xs"
                        style={{ backgroundColor: cat.badgeColor }}
                      >
                        <span>{cat.icon}</span>
                        <span>{cat.code}</span>
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>

                  {/* ASR Config */}
                  <td className="px-4 py-3">
                    <div className="font-mono font-medium text-slate-800 dark:text-slate-200">
                      {p.asrConfig.modelType}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                      Temp: {p.asrConfig.temperature}
                    </div>
                  </td>

                  {/* NLP Tokenizer */}
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-700 dark:text-slate-300">
                      {p.nlpConfig.engine}{" "}
                      <span className="font-mono text-slate-400">({p.nlpConfig.splitMode})</span>
                    </div>
                    <div className="flex items-center gap-1 mt-0.5">
                      {p.nlpConfig.includeFurigana && (
                        <span className="px-1 py-0.2 rounded text-[9px] bg-slate-100 dark:bg-slate-800 text-slate-500 border">
                          Furigana
                        </span>
                      )}
                      {p.nlpConfig.enableRomaji && (
                        <span className="px-1 py-0.2 rounded text-[9px] bg-slate-100 dark:bg-slate-800 text-slate-500 border">
                          Romaji
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Slang Sensitivity */}
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                        p.slangSensitivity === "high"
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30"
                          : p.slangSensitivity === "medium"
                          ? "bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30"
                          : "bg-slate-500/15 text-slate-700 dark:text-slate-300 border border-slate-500/30"
                      }`}
                    >
                      {p.slangSensitivity}
                    </span>
                  </td>

                  {/* JLPT Target */}
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] border ${jlptStyle.bg} ${jlptStyle.text} ${jlptStyle.border}`}
                    >
                      {p.targetProficiency}
                    </span>
                  </td>

                  {/* Status */}
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        p.status === "active"
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                          : "bg-slate-500/15 text-slate-600 dark:text-slate-400 border border-slate-500/30"
                      }`}
                    >
                      {p.status === "active" ? "Hoạt động" : "Bản nháp"}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-3 text-center">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#5B8267] dark:text-[#7ba989] hover:bg-[#5B8267]/10 transition-colors"
                        title="Cấu hình chính sách"
                      >
                        <Sliders className="w-3.5 h-3.5" />
                        <span>Cấu hình</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDuplicate(p)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        title="Nhân bản chính sách"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDelete(p.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors"
                        title="Xóa chính sách"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ─── Main Content Component ───────────────────────────────────────────────────

function CategoriesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const tabParam = searchParams?.get("tab");
  const [activeTab, setActiveTab] = useState<"categories" | "policies">(
    tabParam === "policies" ? "policies" : "categories"
  );

  // Sync tab to URL
  useEffect(() => {
    const params = new URLSearchParams(searchParams ? searchParams.toString() : "");
    params.set("tab", activeTab);
    router.replace(`${pathname}?${params.toString()}`);
  }, [activeTab, pathname, router, searchParams]);

  // Loading simulation
  const [loading, setLoading] = useState(true);

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  }, []);

  // Filter state
  const [filter, setFilter] = useState<CategoryFilterState>({
    searchQuery: "",
    status: "all",
  });

  // State data
  const [categories, setCategories] = useState<CategoryItem[]>(INITIAL_CATEGORIES);
  const [policies, setPolicies] = useState<ProcessingPolicy[]>(INITIAL_POLICIES);

  // Modal handling
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);

  // Policy drawer state
  const [editingPolicy, setEditingPolicy] = useState<ProcessingPolicy | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  // Compute live KPI metrics
  const kpiData = useMemo(() => {
    const totalVideos = categories.reduce((acc, c) => acc + c.totalVideosCount, 0);
    const activePoliciesCount = policies.filter((p) => p.status === "active").length;
    return {
      totalCategories: categories.length,
      activePolicies: activePoliciesCount,
      defaultModel: "whisper-large-v3",
      totalVideos,
    };
  }, [categories, policies]);

  // Handlers for Categories
  const openAddModal = () => {
    setEditingCategory(null);
    setIsModalOpen(true);
  };

  const openEditModal = (cat: CategoryItem) => {
    setEditingCategory(cat);
    setIsModalOpen(true);
  };

  const closeModal = () => setIsModalOpen(false);

  const handleModalSubmit = (data: Omit<CategoryItem, "id" | "createdAt" | "updatedAt">) => {
    if (editingCategory) {
      setCategories((prev) =>
        prev.map((c) =>
          c.id === editingCategory.id ? { ...c, ...data, updatedAt: new Date().toISOString() } : c
        )
      );
      showToast(`✓ Đã cập nhật thành công thể loại 「${data.nameVi}」`);
    } else {
      const newCat: CategoryItem = {
        id: `c_${Date.now()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...data,
      };
      setCategories((prev) => [...prev, newCat]);
      showToast(`✓ Đã tạo mới thể loại 「${data.nameVi}」`);
    }
    closeModal();
  };

  const handleDeleteCategory = (id: string) => {
    const cat = categories.find((c) => c.id === id);
    setCategories((prev) => prev.filter((c) => c.id !== id));
    if (cat) showToast(`Đã gỡ bỏ thể loại 「${cat.nameVi}」`);
  };

  // Handlers for Policies
  const handleEditPolicy = (policy: ProcessingPolicy) => {
    setEditingPolicy(policy);
    setIsDrawerOpen(true);
  };

  const handleDrawerSave = (
    updated: ProcessingPolicy,
    _mappings: import("@/types/curator").PolicyKnowledgeMapping[]
  ) => {
    setPolicies((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    setIsDrawerOpen(false);
    setEditingPolicy(null);
    showToast(`✓ Đã lưu cấu hình chính sách 「${updated.name}」`);
  };

  const handleDrawerClose = () => {
    setIsDrawerOpen(false);
    setEditingPolicy(null);
  };

  const handleDuplicatePolicy = (policy: ProcessingPolicy) => {
    const cloned: ProcessingPolicy = {
      ...policy,
      id: `p_${Date.now()}`,
      name: `${policy.name} (Bản sao)`,
      isDefault: false,
      status: "draft",
    };
    setPolicies((prev) => [...prev, cloned]);
    showToast(`✓ Đã nhân bản chính sách 「${policy.name}」 thành công`);
  };

  const handleDeletePolicy = (id: string) => {
    const pol = policies.find((p) => p.id === id);
    setPolicies((prev) => prev.filter((p) => p.id !== id));
    if (pol) showToast(`Đã xóa chính sách 「${pol.name}」`);
  };

  const handleCreatePolicy = () => {
    const newPolicy: ProcessingPolicy = {
      id: `p_${Date.now()}`,
      name: `Chính sách AI #${policies.length + 1}`,
      categoryId: categories[0]?.id || "c1",
      asrConfig: {
        modelType: "whisper-large-v3",
        temperature: 0.2,
        initialPrompt: "",
        noSpeechThreshold: 0.1,
        language: "ja",
      },
      nlpConfig: {
        engine: "ginza-electra",
        splitMode: "C",
        includeFurigana: true,
        enableRomaji: false,
      },
      slangSensitivity: "medium",
      targetProficiency: "all",
      isDefault: false,
      status: "draft",
    };
    setPolicies((prev) => [...prev, newPolicy]);
    setEditingPolicy(newPolicy);
    setIsDrawerOpen(true);
    showToast("Đã khởi tạo chính sách mới. Hãy hoàn tất thiết lập tham số.");
  };

  // Filtered Categories
  const filteredCategories = useMemo(() => {
    return categories.filter((c) => {
      const q = filter.searchQuery.toLowerCase();
      const matchesQuery =
        c.code.includes(q) ||
        c.nameJa.toLowerCase().includes(q) ||
        c.nameVi.toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q);
      const matchesStatus = filter.status === "all" || c.status === filter.status;
      return matchesQuery && matchesStatus;
    });
  }, [categories, filter]);

  // Filtered Policies
  const filteredPolicies = useMemo(() => {
    return policies.filter((p) => {
      const q = filter.searchQuery.toLowerCase();
      const matchesQuery =
        p.name.toLowerCase().includes(q) ||
        p.asrConfig.modelType.toLowerCase().includes(q) ||
        p.nlpConfig.engine.toLowerCase().includes(q);
      const matchesStatus = filter.status === "all" || p.status === filter.status;
      return matchesQuery && matchesStatus;
    });
  }, [policies, filter]);

  const hasActiveFilters = filter.searchQuery.trim() !== "" || filter.status !== "all";

  const resetFilters = () => {
    setFilter({ searchQuery: "", status: "all" });
  };

  return (
    <div className="space-y-6 p-4 sm:p-6 bg-slate-50 dark:bg-[#0e161e] min-h-screen text-slate-800 dark:text-slate-100">
      {/* ── Toast Feedback (z-60) ── */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-60 flex items-center gap-2 px-4 py-3 rounded-xl shadow-2xl bg-[#5B8267] text-white text-xs font-semibold animate-in fade-in slide-in-from-bottom-2">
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
          Thể loại &amp; Chính sách AI
        </span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989]">
          {activeTab === "categories" ? "Thể loại nội dung" : "Chính sách AI"}
        </span>
      </nav>

      {/* ── Master Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
            Quản lý Thể loại &amp; Chính sách AI
            <span className="text-xs px-2.5 py-0.5 rounded-full font-mono font-medium bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
              Pipeline Hub
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Định hình danh mục nội dung và thiết lập thông số mô hình Whisper ASR &amp; GiNZA NLP cho từng thể loại
          </p>
        </div>

        {/* Primary CTA */}
        <button
          type="button"
          onClick={activeTab === "categories" ? openAddModal : handleCreatePolicy}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-sm transition-colors min-h-[44px] self-start sm:self-auto shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>
            {activeTab === "categories" ? "Thêm thể loại mới" : "Tạo chính sách AI"}
          </span>
        </button>
      </div>

      {loading ? (
        <CategoriesSkeleton />
      ) : (
        <>
          {/* ── Master KPI Cards ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              title="Tổng thể loại nội dung"
              value={`${kpiData.totalCategories} Danh mục`}
              subtitle="Anime, News, Vlog, Business..."
            />
            <KpiCard
              title="Chính sách AI đang chạy"
              value={`${kpiData.activePolicies} Active`}
              subtitle="Áp dụng Whisper & GiNZA"
              accent={kpiData.activePolicies > 0}
            />
            <KpiCard
              title="Model ASR chủ lực"
              value={kpiData.defaultModel}
              subtitle="Độ trễ thấp, tiếng Nhật sâu"
            />
            <KpiCard
              title="Video đã liên kết"
              value={`${kpiData.totalVideos} Videos`}
              subtitle="Đã gắn pipeline xử lý chuẩn"
            />
          </div>

          {/* ── Polished Tab Switcher ── */}
          <div className="flex border-b border-slate-200 dark:border-slate-800 gap-8">
            <button
              type="button"
              onClick={() => setActiveTab("categories")}
              className={`pb-3.5 text-sm font-semibold transition-colors relative flex items-center gap-2 ${
                activeTab === "categories"
                  ? "text-[#5B8267] dark:text-[#7ba989]"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <Tag className="w-4 h-4" />
              <span>Thể loại nội dung</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {categories.length}
              </span>
              {activeTab === "categories" && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#5B8267] rounded-full" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("policies")}
              className={`pb-3.5 text-sm font-semibold transition-colors relative flex items-center gap-2 ${
                activeTab === "policies"
                  ? "text-[#5B8267] dark:text-[#7ba989]"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <Cpu className="w-4 h-4" />
              <span>Chính sách xử lý AI</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {policies.length}
              </span>
              {activeTab === "policies" && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#5B8267] rounded-full" />
              )}
            </button>
          </div>

          {/* ── Filter Bar ── */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-[#151f28] p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center gap-2.5 flex-1 flex-wrap">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder={
                    activeTab === "categories"
                      ? "Tìm theo mã, tên tiếng Nhật, tiếng Việt..."
                      : "Tìm theo tên chính sách, engine tokenizer..."
                  }
                  value={filter.searchQuery}
                  onChange={(e) => setFilter({ ...filter, searchQuery: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#5B8267]"
                />
              </div>

              <select
                value={filter.status}
                onChange={(e) => setFilter({ ...filter, status: e.target.value as any })}
                className="text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="active">Đang hoạt động (Active)</option>
                <option value="draft">Bản nháp (Draft)</option>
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

            <div className="text-xs text-slate-400 font-medium">
              {activeTab === "categories"
                ? `Hiển thị ${filteredCategories.length} / ${categories.length} thể loại`
                : `Hiển thị ${filteredPolicies.length} / ${policies.length} chính sách`}
            </div>
          </div>

          {/* ── Content View ── */}
          {activeTab === "categories" ? (
            <CategoriesGrid
              categories={filteredCategories}
              onEdit={openEditModal}
              onDelete={handleDeleteCategory}
              onAdd={openAddModal}
            />
          ) : (
            <PoliciesTable
              policies={filteredPolicies}
              categories={categories}
              onEdit={handleEditPolicy}
              onDuplicate={handleDuplicatePolicy}
              onDelete={handleDeletePolicy}
              onAdd={handleCreatePolicy}
            />
          )}
        </>
      )}

      {/* ── Category Add / Edit Modal (z-50) ── */}
      {isModalOpen && (
        <CategoryModal
          isOpen={isModalOpen}
          onClose={closeModal}
          onSubmit={handleModalSubmit}
          initialData={editingCategory}
        />
      )}

      {/* ── Policy Config Drawer (z-50) ── */}
      {isDrawerOpen && (
        <PolicyConfigDrawer
          policy={editingPolicy}
          categories={categories}
          onClose={handleDrawerClose}
          onSave={handleDrawerSave}
        />
      )}
    </div>
  );
}

// ─── Export Default Page with Suspense ────────────────────────────────────────

export default function CategoriesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 space-y-4 animate-pulse">
          <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-1/4" />
          <div className="h-20 bg-slate-200 dark:bg-slate-800 rounded" />
        </div>
      }
    >
      <CategoriesContent />
    </Suspense>
  );
}
