"use client";

import React, { useState, useEffect, Suspense, useMemo, useCallback } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import Link from "next/link";
import {
  Tag,
  Film,
  Search,
  Plus,
  Edit3,
  Trash2,
  Eye,
  Check,
  X,
  ChevronRight,
  Home,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Sparkles,
  Info,
} from "lucide-react";
import type { ContentCategory } from "@/types/curator";

// ─── Extended Types ──────────────────────────────────────────────────────────

export type CategoryItem = ContentCategory & { status: "active" | "draft" };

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

// ─── Initial Mock Data ────────────────────────────────────────────────────────

const INITIAL_CATEGORIES: CategoryItem[] = [
  {
    id: "c1",
    code: "anime",
    nameJa: "アニメ",
    nameVi: "Anime & Hoạt họa",
    description: "Các tập phim Anime, phim hoạt hình Nhật Bản và phỏng vấn diễn viên lồng tiếng (Seiyuu). Ngôn ngữ giao tiếp tự nhiên, nhiều khẩu ngữ và từ lóng giới trẻ.",
    badgeColor: "#E8A33D",
    icon: "🎬",
    activePoliciesCount: 2,
    totalVideosCount: 38,
    createdAt: "2024-01-15T08:30:00.000Z",
    updatedAt: "2024-03-20T14:15:00.000Z",
    status: "active",
  },
  {
    id: "c2",
    code: "news",
    nameJa: "ニュース",
    nameVi: "Tin tức thời sự",
    description: "Bản tin NHK News, truyền hình Tokyo và phân tích kinh tế chính luận. Ngôn ngữ chuẩn mực (Hyojungo), phát âm rõ ràng, giàu từ vựng Hán tự và kính ngữ lịch sự.",
    badgeColor: "#2E90D9",
    icon: "📺",
    activePoliciesCount: 1,
    totalVideosCount: 26,
    createdAt: "2024-01-18T10:00:00.000Z",
    updatedAt: "2024-03-22T09:40:00.000Z",
    status: "active",
  },
  {
    id: "c3",
    code: "vlog",
    nameJa: "ビデオブログ",
    nameVi: "Vlog Đời sống & Du lịch",
    description: "Nhật ký video đời sống thường nhật, khám phá ẩm thực đường phố và phố xá Tokyo. Ngữ điệu tự nhiên, câu thoại ngắn gọn và tình huống giao tiếp thực tế.",
    badgeColor: "#5B8267",
    icon: "📹",
    activePoliciesCount: 1,
    totalVideosCount: 21,
    createdAt: "2024-02-01T11:20:00.000Z",
    updatedAt: "2024-03-25T16:00:00.000Z",
    status: "active",
  },
  {
    id: "c4",
    code: "business",
    nameJa: "ビジネス会話",
    nameVi: "Tiếng Nhật Thương mại",
    description: "Hội thoại đàm phán doanh nghiệp, quy tắc email Keigo và văn hóa công sở Nhật Bản. Chuyên sâu về kính ngữ Tôn kính ngữ (Sonkeigo) và Khiêm nhường ngữ (Kenjougo).",
    badgeColor: "#7C3AED",
    icon: "💼",
    activePoliciesCount: 2,
    totalVideosCount: 29,
    createdAt: "2024-02-10T14:00:00.000Z",
    updatedAt: "2024-03-26T11:30:00.000Z",
    status: "active",
  },
  {
    id: "c5",
    code: "culture",
    nameJa: "伝統文化",
    nameVi: "Văn hóa & Truyền thống",
    description: "Phim tài liệu trà đạo, lễ hội Matsuri, lịch sử thời Edo và các loại hình nghệ thuật truyền thống Nhật Bản.",
    badgeColor: "#E86A92",
    icon: "🏯",
    activePoliciesCount: 0,
    totalVideosCount: 8,
    createdAt: "2024-02-28T09:15:00.000Z",
    updatedAt: "2024-03-15T08:00:00.000Z",
    status: "draft",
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
    <div className="h-80 bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800" />
  </div>
);

// ─── Category Detail Modal (z-50) ─────────────────────────────────────────────

interface CategoryDetailModalProps {
  category: CategoryItem | null;
  onClose: () => void;
  onEdit: (cat: CategoryItem) => void;
}

const CategoryDetailModal: React.FC<CategoryDetailModalProps> = ({
  category,
  onClose,
  onEdit,
}) => {
  if (!category) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-xl rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#121920]">
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 border shadow-xs"
              style={{
                backgroundColor: `${category.badgeColor}18`,
                borderColor: `${category.badgeColor}40`,
              }}
            >
              {category.icon}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-bold font-japanese text-slate-900 dark:text-white">
                  {category.nameJa}
                </h3>
                <span
                  className="px-2 py-0.5 rounded text-[11px] font-mono font-bold text-white shadow-xs"
                  style={{ backgroundColor: category.badgeColor }}
                >
                  #{category.code}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide uppercase ${
                    category.status === "active"
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                      : "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30"
                  }`}
                >
                  {category.status === "active" ? "Hoạt động" : "Bản nháp"}
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                {category.nameVi}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
            title="Đóng modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          {/* Key Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
                Số video đã nạp
              </span>
              <span className="text-xl font-bold font-mono text-[#5B8267] dark:text-[#7ba989] flex items-center gap-1.5">
                <Film className="w-4 h-4 text-[#5B8267]" />
                {category.totalVideosCount}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">video trong hệ thống</span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
                Màu sắc nhận diện
              </span>
              <div className="flex items-center gap-2 mt-1">
                <span
                  className="w-5 h-5 rounded-full border border-black/10 shrink-0"
                  style={{ backgroundColor: category.badgeColor }}
                />
                <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-200 uppercase">
                  {category.badgeColor}
                </span>
              </div>
              <span className="text-[10px] text-slate-400 block mt-1">mã theme badge</span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 col-span-2 sm:col-span-1">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
                Ngày khởi tạo
              </span>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 block mt-1">
                {new Date(category.createdAt).toLocaleDateString("vi-VN")}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                Cập nhật: {new Date(category.updatedAt).toLocaleDateString("vi-VN")}
              </span>
            </div>
          </div>

          {/* Description Section */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-[#5B8267]" />
              Mô tả chi tiết thể loại
            </h4>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {category.description || "Chưa có mô tả chi tiết cho thể loại này."}
            </div>
          </div>

          {/* Linguistic Immersion Context */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#E8A33D]" />
              Đặc trưng ngôn ngữ bối cảnh (Linguistic Context)
            </h4>
            <div className="p-4 rounded-xl bg-[#5B8267]/5 dark:bg-[#5B8267]/10 border border-[#5B8267]/20 text-xs text-slate-700 dark:text-slate-300 space-y-1.5 leading-relaxed">
              <p>
                • <strong>Mục đích học tập:</strong> Phục vụ người học tiếng Nhật tiếp cận bối cảnh đối thoại thực tế, thẩm thấu ngữ điệu và phản xạ tự nhiên.
              </p>
              <p>
                • <strong>Chuẩn hóa Furigana &amp; Subtitle:</strong> Tất cả video thuộc thể loại này được kiểm định phiên âm Noto Sans JP với khoảng cách dòng tối thiểu <code>2.0</code> theo quy chuẩn DESIGN.md.
              </p>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#121920] flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors min-h-[44px]"
          >
            Đóng
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(category);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-sm transition-colors min-h-[44px]"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Chỉnh sửa thể loại này</span>
          </button>
        </div>
      </div>
    </div>
  );
};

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
              Thiết lập thông tin thể loại video học viên và định danh nội dung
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

// ─── Categories Table Component ───────────────────────────────────────────────

const CategoriesTable: React.FC<{
  categories: CategoryItem[];
  onViewDetail: (cat: CategoryItem) => void;
  onEdit: (cat: CategoryItem) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
}> = ({ categories, onViewDetail, onEdit, onDelete, onAdd }) => {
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
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-[#151f28] shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 dark:bg-[#121920] border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
            <tr>
              <th className="px-4 py-3.5 w-12 text-center">#</th>
              <th className="px-4 py-3.5">Thể loại &amp; Biểu tượng</th>
              <th className="px-4 py-3.5 w-32">Mã Slug</th>
              <th className="px-4 py-3.5">Mô tả đặc trưng</th>
              <th className="px-4 py-3.5 w-32 text-center">Video nạp</th>
              <th className="px-4 py-3.5 w-28 text-center">Trạng thái</th>
              <th className="px-4 py-3.5 w-40 text-center">Hành động</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {categories.map((cat, index) => (
              <tr
                key={cat.id}
                className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors group"
              >
                {/* Index */}
                <td className="px-4 py-3 text-center text-slate-400 font-mono text-[11px]">
                  {index + 1}
                </td>

                {/* Name & Icon */}
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 border shadow-2xs"
                      style={{
                        backgroundColor: `${cat.badgeColor}18`,
                        borderColor: `${cat.badgeColor}35`,
                      }}
                    >
                      {cat.icon}
                    </div>
                    <div>
                      <div className="font-japanese font-bold text-sm text-slate-900 dark:text-white">
                        {cat.nameJa}
                      </div>
                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {cat.nameVi}
                      </div>
                    </div>
                  </div>
                </td>

                {/* Slug */}
                <td className="px-4 py-3">
                  <span
                    className="inline-block px-2.5 py-1 rounded-md text-[11px] font-mono font-bold text-white shadow-xs"
                    style={{ backgroundColor: cat.badgeColor }}
                  >
                    #{cat.code}
                  </span>
                </td>

                {/* Description */}
                <td className="px-4 py-3">
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 max-w-md">
                    {cat.description || "—"}
                  </p>
                </td>

                {/* Video Count */}
                <td className="px-4 py-3 text-center">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono font-bold">
                    <Film className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span>{cat.totalVideosCount}</span>
                  </div>
                </td>

                {/* Status */}
                <td className="px-4 py-3 text-center">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold tracking-wide uppercase ${
                      cat.status === "active"
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                        : "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30"
                    }`}
                  >
                    {cat.status === "active" ? "Hoạt động" : "Bản nháp"}
                  </span>
                </td>

                {/* Actions: View Detail, Edit, Delete */}
                <td className="px-4 py-3 text-center">
                  <div className="inline-flex items-center gap-1">
                    {/* View Detail Button */}
                    <button
                      type="button"
                      onClick={() => onViewDetail(cat)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#5B8267] dark:text-[#7ba989] hover:bg-[#5B8267]/10 transition-colors min-h-[36px]"
                      title="Xem chi tiết thể loại"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Chi tiết</span>
                    </button>

                    {/* Edit Button */}
                    <button
                      type="button"
                      onClick={() => onEdit(cat)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      title="Chỉnh sửa thể loại"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    {/* Delete Button */}
                    <button
                      type="button"
                      onClick={() => onDelete(cat.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors"
                      title="Xóa thể loại này"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ─── Main Content Component ───────────────────────────────────────────────────

function CategoriesContent() {
  // Loading simulation
  const [loading, setLoading] = useState(true);

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  }, []);

  // Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "draft">("all");

  // State data
  const [categories, setCategories] = useState<CategoryItem[]>(INITIAL_CATEGORIES);

  // Detail Modal state
  const [detailCategory, setDetailCategory] = useState<CategoryItem | null>(null);

  // Add / Edit Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 350);
    return () => clearTimeout(timer);
  }, []);

  // Compute live KPI metrics
  const kpiData = useMemo(() => {
    const totalVideos = categories.reduce((acc, c) => acc + c.totalVideosCount, 0);
    const activeCount = categories.filter((c) => c.status === "active").length;
    const draftCount = categories.filter((c) => c.status === "draft").length;
    return {
      totalCategories: categories.length,
      activeCount,
      draftCount,
      totalVideos,
    };
  }, [categories]);

  // Handlers for Detail Modal
  const handleOpenDetail = (cat: CategoryItem) => {
    setDetailCategory(cat);
  };

  const handleCloseDetail = () => {
    setDetailCategory(null);
  };

  // Handlers for Add / Edit Modal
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
    if (!cat) return;
    if (confirm(`Bạn có chắc chắn muốn xóa thể loại 「${cat.nameVi}」?`)) {
      setCategories((prev) => prev.filter((c) => c.id !== id));
      showToast(`Đã gỡ bỏ thể loại 「${cat.nameVi}」`);
    }
  };

  // Filtered Categories
  const filteredCategories = useMemo(() => {
    return categories.filter((c) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesQuery =
        !q ||
        c.code.includes(q) ||
        c.nameJa.toLowerCase().includes(q) ||
        c.nameVi.toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q);
      const matchesStatus = statusFilter === "all" || c.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [categories, searchQuery, statusFilter]);

  const hasActiveFilters = searchQuery.trim() !== "" || statusFilter !== "all";

  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
  };

  return (
    <div className="w-full space-y-6 text-slate-800 dark:text-slate-100">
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
          Thể loại nội dung
        </span>
      </nav>

      {/* ── Master Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
            Quản lý Thể loại Nội dung
            <span className="text-xs px-2.5 py-0.5 rounded-full font-mono font-medium bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
              Content Taxonomy
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Định danh và chuẩn hóa danh mục các thể loại video học tiếng Nhật (Anime, Tin tức, Vlog, Thương mại, Văn hóa...)
          </p>
        </div>

        {/* Primary CTA */}
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-sm transition-colors min-h-[44px] self-start sm:self-auto shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm thể loại mới</span>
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
              title="Thể loại đang hoạt động"
              value={`${kpiData.activeCount} Hoạt động`}
              subtitle="Đang mở cho học viên & studio"
              accent={kpiData.activeCount > 0}
            />
            <KpiCard
              title="Thể loại bản nháp"
              value={`${kpiData.draftCount} Bản nháp`}
              subtitle="Chưa kích hoạt phát hành"
            />
            <KpiCard
              title="Tổng video đã phân loại"
              value={`${kpiData.totalVideos} Videos`}
              subtitle="Đã gắn danh mục trong hệ sinh thái"
            />
          </div>

          {/* ── Filter Bar ── */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-[#151f28] p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center gap-2.5 flex-1 flex-wrap">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Tìm theo mã slug, tên tiếng Nhật, tiếng Việt, mô tả..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#5B8267]"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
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
              Hiển thị <strong className="text-slate-700 dark:text-slate-200">{filteredCategories.length}</strong> / {categories.length} thể loại
            </div>
          </div>

          {/* ── Categories Table (Dạng bảng có nút xem chi tiết) ── */}
          <CategoriesTable
            categories={filteredCategories}
            onViewDetail={handleOpenDetail}
            onEdit={openEditModal}
            onDelete={handleDeleteCategory}
            onAdd={openAddModal}
          />
        </>
      )}

      {/* ── Category Detail Modal (z-50) ── */}
      <CategoryDetailModal
        category={detailCategory}
        onClose={handleCloseDetail}
        onEdit={openEditModal}
      />

      {/* ── Category Add / Edit Modal (z-50) ── */}
      {isModalOpen && (
        <CategoryModal
          isOpen={isModalOpen}
          onClose={closeModal}
          onSubmit={handleModalSubmit}
          initialData={editingCategory}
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
        <div className="w-full space-y-4 animate-pulse">
          <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-1/4" />
          <div className="h-20 bg-slate-200 dark:bg-slate-800 rounded" />
        </div>
      }
    >
      <CategoriesContent />
    </Suspense>
  );
}
