"use client";

import React, { useState, useEffect, Suspense, useMemo, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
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
  Sparkles,
  Info,
  Cpu,
  Sliders,
  CheckCircle2,
  AlertCircle,
  Clock,
  Layers,
  Copy,
  FileText,
  BookOpen,
  Languages,
  Palette,
  Save,
} from "lucide-react";
import type {
  AsrModelType,
  TokenizerEngine,
  SplitMode,
  ProcessingPolicy,
} from "@/types/curator";
import {
  loadCategoriesFromStorage,
  saveCategoriesToStorage,
  mapBackendCategoriesList,
  type CategoryWithPolicies,
} from "@/services/curator-categories-data";
import { contentCategoryApi } from "@/api";
import { validateUpdateCategory } from "@/types/content-category";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { RichTextViewer } from "@/components/ui/rich-text-viewer";

// ─── Color & Icon Presets ────────────────────────────────────────────────────

const COLOR_PRESETS = [
  { name: "Matcha", hex: "#5B8267" },
  { name: "Aoi (Sky)", hex: "#2E90D9" },
  { name: "Yamabuki (Honey)", hex: "#E8A33D" },
  { name: "Sakura", hex: "#E86A92" },
  { name: "Kikyou (Violet)", hex: "#7C3AED" },
  { name: "Akane (Crimson)", hex: "#E11D48" },
  { name: "Moegi (Emerald)", hex: "#10B981" },
  { name: "Asagi (Teal)", hex: "#0D9488" },
  { name: "Sumiiro (Slate)", hex: "#475569" },
];

const ICON_PRESETS = [
  "🎬", "📺", "📹", "💼", "🏯", "🌸", "🎮", "📚", "🎙️", "🍜", "📻", "🍵", "⛩️", "🍱", "🎌", "✈️", "☕", "🔬"
];

// ─── Master KPI Card ─────────────────────────────────────────────────────────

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
        <div
          key={i}
          className="h-24 bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2"
        >
          <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-1/2" />
          <div className="h-7 bg-slate-200 dark:bg-slate-700 rounded w-3/4" />
        </div>
      ))}
    </div>
    <div className="h-14 bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800" />
    <div className="h-80 bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800" />
  </div>
);

// ─── Category Detail Modal With Embedded Policy Management ───────────────────

interface CategoryDetailModalProps {
  category: CategoryWithPolicies | null;
  onClose: () => void;
  onEdit: (cat: CategoryWithPolicies) => void;
  onDelete?: (cat: CategoryWithPolicies) => void;
  onAddPolicy: (categoryId: string, policy: Omit<ProcessingPolicy, "id" | "categoryId">) => void;
  onDeletePolicy: (categoryId: string, policyId: string) => void;
  onSetDefaultPolicy: (categoryId: string, policyId: string) => void;
}

const CategoryDetailModal: React.FC<CategoryDetailModalProps> = ({
  category,
  onClose,
  onEdit,
  onDelete,
  onAddPolicy,
  onDeletePolicy,
  onSetDefaultPolicy,
}) => {
  const [activeTab, setActiveTab] = useState<"overview" | "policies">("overview");
  const [copiedSlug, setCopiedSlug] = useState(false);
  const [isAddingPolicy, setIsAddingPolicy] = useState(false);
  const [newPolicyName, setNewPolicyName] = useState("");
  const [newModelType, setNewModelType] = useState<AsrModelType>("whisper-large-v3");
  const [newTemperature, setNewTemperature] = useState(0.2);
  const [newInitialPrompt, setNewInitialPrompt] = useState("");
  const [newEngine, setNewEngine] = useState<TokenizerEngine>("ginza-electra");
  const [newSplitMode, setNewSplitMode] = useState<SplitMode>("C");
  const [newIncludeFurigana, setNewIncludeFurigana] = useState(true);
  const [newEnableRomaji, setNewEnableRomaji] = useState(false);
  const [newSlangSensitivity, setNewSlangSensitivity] = useState<"low" | "medium" | "high">("high");
  const [newTargetProficiency, setNewTargetProficiency] = useState<"all" | "N5" | "N4" | "N3" | "N2" | "N1">("all");
  const [newIsDefault, setNewIsDefault] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (!category) return null;

  const handleCopySlug = () => {
    navigator.clipboard.writeText(category.code);
    setCopiedSlug(true);
    setTimeout(() => setCopiedSlug(false), 2000);
  };

  const handleResetPolicyForm = () => {
    setIsAddingPolicy(false);
    setNewPolicyName("");
    setNewModelType("whisper-large-v3");
    setNewTemperature(0.2);
    setNewInitialPrompt("");
    setNewEngine("ginza-electra");
    setNewSplitMode("C");
    setNewIncludeFurigana(true);
    setNewEnableRomaji(false);
    setNewSlangSensitivity("high");
    setNewTargetProficiency("all");
    setNewIsDefault(false);
    setFormError(null);
  };

  const handleCreatePolicySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPolicyName.trim()) {
      setFormError("Vui lòng nhập tên chính sách xử lý.");
      return;
    }

    onAddPolicy(category.id, {
      name: newPolicyName.trim(),
      asrConfig: {
        modelType: newModelType,
        temperature: newTemperature,
        initialPrompt: newInitialPrompt.trim(),
        noSpeechThreshold: 0.1,
        language: "ja",
      },
      nlpConfig: {
        engine: newEngine,
        splitMode: newSplitMode,
        includeFurigana: newIncludeFurigana,
        enableRomaji: newEnableRomaji,
      },
      slangSensitivity: newSlangSensitivity,
      targetProficiency: newTargetProficiency,
      isDefault: newIsDefault || (category.policies?.length || 0) === 0,
      status: "active",
    });

    handleResetPolicyForm();
  };

  const defaultPolicy = category.policies?.find((p) => p.isDefault) || category.policies?.[0];
  const activePoliciesCount = category.policies?.filter((p) => p.status === "active").length || 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 !m-0 z-[70] flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
    >
      {/* Click outside backdrop to close */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Modal Window: Spacious max-w-4xl / xl:max-w-5xl layout */}
      <div className="relative w-full max-w-4xl xl:max-w-5xl bg-white dark:bg-[#131c24] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden z-10 animate-in zoom-in-95 duration-200">
        {/* Top Header */}
        <div className="relative p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#10171e]/90 shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shrink-0 border shadow-sm transition-transform hover:scale-105"
                style={{
                  backgroundColor: `${category.badgeColor}18`,
                  borderColor: `${category.badgeColor}40`,
                }}
              >
                {category.icon}
              </div>
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="text-xl sm:text-2xl font-black font-japanese text-slate-900 dark:text-white tracking-tight">
                    {category.nameJa}
                  </h3>
                  <button
                    type="button"
                    onClick={handleCopySlug}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold text-white shadow-xs hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                    style={{ backgroundColor: category.badgeColor }}
                    title="Click để sao chép mã Slug"
                  >
                    <span>#{category.code}</span>
                    {copiedSlug ? (
                      <Check className="w-3.5 h-3.5 text-white" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-white/80" />
                    )}
                  </button>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase whitespace-nowrap ${
                      category.status === "active"
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                        : "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        category.status === "active" ? "bg-emerald-500" : "bg-amber-500"
                      }`}
                    />
                    <span>{category.status === "active" ? "Đang hoạt động" : "Bản nháp"}</span>
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1.5 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                  <span className="font-semibold text-slate-800 dark:text-slate-200 text-sm">
                    {category.nameVi}
                  </span>
                  <span>•</span>
                  <span>
                    Mã hệ thống:{" "}
                    <code className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-200/60 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {category.id}
                    </code>
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="Đóng cửa sổ (Esc)"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Sub Navigation Tabs */}
          <div className="flex items-center gap-2 mt-5 border-t border-slate-200/70 dark:border-slate-800/80 pt-3">
            <button
              type="button"
              onClick={() => setActiveTab("overview")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === "overview"
                  ? "bg-[#5B8267] text-white shadow-sm shadow-[#5B8267]/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800"
              }`}
            >
              <Info className="w-3.5 h-3.5" />
              <span>Tổng quan &amp; Đặc tính thể loại</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("policies")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === "policies"
                  ? "bg-[#5B8267] text-white shadow-sm shadow-[#5B8267]/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800"
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>Chính sách xử lý AI ({category.policies?.length || 0})</span>
              {activePoliciesCount > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                    activeTab === "policies"
                      ? "bg-white/20 text-white"
                      : "bg-purple-500/10 text-purple-700 dark:text-purple-300"
                  }`}
                >
                  {activePoliciesCount} active
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* TAB 1: OVERVIEW & RICH DESCRIPTION */}
          {activeTab === "overview" && (
            <div className="space-y-6 animate-in fade-in duration-150">
              {/* Executive Metrics Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 hover:border-[#5B8267]/40 transition-colors">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                    Video đã nạp
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-black font-mono text-[#5B8267] dark:text-[#7ba989]">
                      {category.totalVideosCount}
                    </span>
                    <span className="text-[11px] text-slate-400">bài học</span>
                  </div>
                  <span className="text-[10px] text-slate-400 block mt-1">Đang phân phối trên nền tảng</span>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 hover:border-purple-500/40 transition-colors">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                    Chính sách AI
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-black font-mono text-purple-600 dark:text-purple-400">
                      {category.policies?.length || 0}
                    </span>
                    <span className="text-[11px] text-slate-400">pipelines</span>
                  </div>
                  <span className="text-[10px] text-purple-600/80 dark:text-purple-400/80 block mt-1 truncate">
                    {defaultPolicy ? `Mặc định: ${defaultPolicy.name}` : "Chưa cấu hình"}
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                    Màu nhận diện
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <span
                      className="w-5 h-5 rounded-lg border border-black/10 shrink-0 shadow-xs"
                      style={{ backgroundColor: category.badgeColor }}
                    />
                    <span className="text-sm font-mono font-bold text-slate-800 dark:text-slate-100 uppercase">
                      {category.badgeColor}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 block mt-1">Mã màu hiển thị giao diện</span>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                    Cập nhật gần nhất
                  </span>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-1">
                    {new Date(category.updatedAt).toLocaleDateString("vi-VN", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                    })}
                  </div>
                  <span className="text-[10px] text-slate-400 block mt-1">
                    Tạo: {new Date(category.createdAt).toLocaleDateString("vi-VN")}
                  </span>
                </div>
              </div>

              {/* Rich Description Section */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#5B8267]" />
                    Mô tả đặc trưng &amp; Bối cảnh học tập
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onEdit(category);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5B8267] hover:underline cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Chỉnh sửa mô tả</span>
                  </button>
                </div>
                <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-[#0e161e] border border-slate-200/90 dark:border-slate-800 leading-relaxed shadow-2xs">
                  <RichTextViewer
                    content={category.description}
                    emptyText="Chưa có mô tả chi tiết cho thể loại này. Hãy bấm 'Chỉnh sửa mô tả' để bổ sung thông tin phong phú."
                  />
                </div>
              </div>

              {/* 2-Column Linguistic & Pedagogical Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Column 1: Linguistic Immersion Profile */}
                <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-[#0e161e] border border-slate-200/90 dark:border-slate-800 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                    <BookOpen className="w-4 h-4 text-[#5B8267]" />
                    <span>Đặc trưng hội thoại &amp; Từ vựng</span>
                  </div>
                  <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    <div className="p-3 rounded-xl bg-white dark:bg-[#141e27] border border-slate-200/70 dark:border-slate-800">
                      <span className="font-semibold text-slate-800 dark:text-slate-100 block mb-0.5">
                        Bối cảnh ngôn ngữ thực tế (Speech Context):
                      </span>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Chuyên đề 「{category.nameVi}」 tập trung vào các tình huống thực tế, phản xạ hội thoại và phát âm tự nhiên của người bản xứ.
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-white dark:bg-[#141e27] border border-slate-200/70 dark:border-slate-800">
                      <span className="font-semibold text-slate-800 dark:text-slate-100 block mb-0.5">
                        Xử lý từ lóng &amp; Khẩu ngữ:
                      </span>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {defaultPolicy?.slangSensitivity === "high"
                          ? "Độ nhạy Cao: Nắm bắt trọn vẹn tiếng lóng internet, từ nói tắt, và hội thoại phóng khoáng của giới trẻ."
                          : defaultPolicy?.slangSensitivity === "medium"
                          ? "Độ nhạy Vừa: Cân bằng hài hòa giữa từ điển chính thống và khẩu ngữ đời thường."
                          : "Độ nhạy Thấp: Ưu tiên tiếng Nhật chuẩn mực Hyojungo và kính ngữ trang trọng."}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Column 2: DESIGN.md Standards & Subtitle Specs */}
                <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-[#0e161e] border border-slate-200/90 dark:border-slate-800 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                    <Sparkles className="w-4 h-4 text-[#E8A33D]" />
                    <span>Quy chuẩn hiển thị phụ đề (DESIGN.md)</span>
                  </div>
                  <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    <li className="flex items-start gap-2 p-2.5 rounded-xl bg-white dark:bg-[#141e27] border border-slate-200/70 dark:border-slate-800">
                      <span className="text-[#5B8267] font-bold mt-0.5">•</span>
                      <span>
                        <strong>Khoảng cách dòng Furigana:</strong> Tự động áp dụng <code>line-height &ge; 2.0</code> (class <code>.furigana-line</code>) để chữ phiên âm trên đầu không đè lên nét Kanji.
                      </span>
                    </li>
                    <li className="flex items-start gap-2 p-2.5 rounded-xl bg-white dark:bg-[#141e27] border border-slate-200/70 dark:border-slate-800">
                      <span className="text-[#5B8267] font-bold mt-0.5">•</span>
                      <span>
                        <strong>Bộ phông chữ Nhật Bản:</strong> Hệ thống sử dụng <code>Noto Sans JP</code> cho Hán tự/Kana và <code>Hanken Grotesk</code> cho giao diện chữ Latin.
                      </span>
                    </li>
                    <li className="flex items-start gap-2 p-2.5 rounded-xl bg-white dark:bg-[#141e27] border border-slate-200/70 dark:border-slate-800">
                      <span className="text-[#5B8267] font-bold mt-0.5">•</span>
                      <span>
                        <strong>Cơ chế Replay ↺:</strong> Người học bấm 1 lần để nghe lại riêng câu thoại đó rồi thôi, không giữ trạng thái lặp vô tận.
                      </span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Technical Audit Bar */}
              <div className="p-4 rounded-xl bg-slate-100/70 dark:bg-[#111a22] border border-slate-200/70 dark:border-slate-800 flex items-center justify-between flex-wrap gap-3 text-xs text-slate-500">
                <div className="flex items-center gap-2 flex-wrap">
                  <Tag className="w-3.5 h-3.5 text-[#5B8267]" />
                  <span>Slug định tuyến:</span>
                  <strong className="text-slate-800 dark:text-slate-200 font-mono text-[11px] bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                    /video_library?category={category.code}
                  </strong>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Khởi tạo lúc: {new Date(category.createdAt).toLocaleString("vi-VN")}</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: AI PROCESSING POLICIES */}
          {activeTab === "policies" && (
            <div className="space-y-5 animate-in fade-in duration-150">
              <div className="flex items-center justify-between flex-wrap gap-2 pb-1 border-b border-slate-200/80 dark:border-slate-800">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-[#5B8267]" />
                    Chính sách xử lý AI gán riêng ({category.policies?.length || 0})
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Cấu hình Whisper ASR &amp; GiNZA NLP áp dụng tự động cho video thuộc thể loại này khi nạp vào hệ thống
                  </p>
                </div>

                {!isAddingPolicy && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingPolicy(true);
                      setNewPolicyName(`${category.nameVi} Pipeline ${category.policies?.length + 1 || 1}`);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-xs transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Thêm chính sách mới</span>
                  </button>
                )}
              </div>

              {/* Inline Add Policy Form (Spacious 2-column layout) */}
              {isAddingPolicy && (
                <form
                  onSubmit={handleCreatePolicySubmit}
                  className="p-5 rounded-2xl bg-[#5B8267]/5 dark:bg-[#5B8267]/10 border border-[#5B8267]/30 space-y-4 animate-in fade-in"
                >
                  <div className="flex items-center justify-between border-b border-[#5B8267]/20 pb-2.5">
                    <span className="text-xs font-bold text-[#5B8267] dark:text-[#7ba989] flex items-center gap-2">
                      <Sliders className="w-4 h-4" />
                      Thêm chính sách AI mới cho thể loại 「{category.nameJa}」
                    </span>
                    <button
                      type="button"
                      onClick={handleResetPolicyForm}
                      className="text-xs font-medium text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                    >
                      Hủy bỏ
                    </button>
                  </div>

                  {formError && (
                    <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{formError}</span>
                    </div>
                  )}

                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Tên chính sách <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="ví dụ: Anime Slang Whisper Pipeline"
                        value={newPolicyName}
                        onChange={(e) => setNewPolicyName(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121920] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#5B8267]"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Whisper ASR Section */}
                      <div className="p-4 rounded-xl bg-white dark:bg-[#10171e] border border-slate-200 dark:border-slate-800 space-y-3">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block border-b border-slate-100 dark:border-slate-800 pb-1.5">
                          🎙️ Cấu hình Whisper ASR (Nhận diện giọng nói)
                        </span>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                            Mô hình Whisper
                          </label>
                          <select
                            value={newModelType}
                            onChange={(e) => setNewModelType(e.target.value as AsrModelType)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#121920] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                          >
                            <option value="whisper-large-v3">Whisper Large v3 (Độ chính xác cao nhất)</option>
                            <option value="whisper-medium">Whisper Medium (Cân bằng tốc độ)</option>
                            <option value="faster-whisper-japanese">Faster-Whisper Japanese (Tối ưu hội thoại)</option>
                          </select>
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                              Nhiệt độ (Temperature)
                            </label>
                            <span className="text-xs font-mono font-bold text-[#5B8267]">
                              {newTemperature.toFixed(2)}
                            </span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.05"
                            value={newTemperature}
                            onChange={(e) => setNewTemperature(parseFloat(e.target.value))}
                            className="w-full accent-[#5B8267] cursor-pointer mt-1"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                            Prompt tiêm ngữ cảnh cho Whisper
                          </label>
                          <input
                            type="text"
                            placeholder="ví dụ: アニメ、日常会話、若者言葉"
                            value={newInitialPrompt}
                            onChange={(e) => setNewInitialPrompt(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#121920] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#5B8267]"
                          />
                        </div>
                      </div>

                      {/* GiNZA NLP Section */}
                      <div className="p-4 rounded-xl bg-white dark:bg-[#10171e] border border-slate-200 dark:border-slate-800 space-y-3">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block border-b border-slate-100 dark:border-slate-800 pb-1.5">
                          🧩 Cấu hình GiNZA NLP (Phân tích ngữ pháp)
                        </span>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                              Bộ Tokenizer
                            </label>
                            <select
                              value={newEngine}
                              onChange={(e) => setNewEngine(e.target.value as TokenizerEngine)}
                              className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#121920] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                            >
                              <option value="ginza-electra">GiNZA (Electra)</option>
                              <option value="sudachi-py">SudachiPy</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                              Split Mode
                            </label>
                            <select
                              value={newSplitMode}
                              onChange={(e) => setNewSplitMode(e.target.value as SplitMode)}
                              className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#121920] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                            >
                              <option value="C">Mode C (Cụm ngữ nghĩa)</option>
                              <option value="B">Mode B (Cụm trung bình)</option>
                              <option value="A">Mode A (Từ đơn nhỏ)</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                              Độ nhạy từ lóng
                            </label>
                            <select
                              value={newSlangSensitivity}
                              onChange={(e) => setNewSlangSensitivity(e.target.value as "low" | "medium" | "high")}
                              className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#121920] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                            >
                              <option value="high">Cao (Nhạy từ lóng)</option>
                              <option value="medium">Trung bình</option>
                              <option value="low">Thấp (Tiếng Nhật chuẩn)</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                              Trình độ JLPT
                            </label>
                            <select
                              value={newTargetProficiency}
                              onChange={(e) => setNewTargetProficiency(e.target.value as any)}
                              className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#121920] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                            >
                              <option value="all">Mọi trình độ (All)</option>
                              <option value="N5">N5 (Sơ cấp)</option>
                              <option value="N4">N4 (Sơ trung)</option>
                              <option value="N3">N3 (Trung cấp)</option>
                              <option value="N2">N2 (Trung cao)</option>
                              <option value="N1">N1 (Cao cấp)</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-6 pt-1 flex-wrap">
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newIncludeFurigana}
                          onChange={(e) => setNewIncludeFurigana(e.target.checked)}
                          className="rounded accent-[#5B8267] w-4 h-4 cursor-pointer"
                        />
                        <span>Tự động sinh Furigana cho Kanji</span>
                      </label>

                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newEnableRomaji}
                          onChange={(e) => setNewEnableRomaji(e.target.checked)}
                          className="rounded accent-[#5B8267] w-4 h-4 cursor-pointer"
                        />
                        <span>Bổ sung phiên âm Romaji</span>
                      </label>

                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newIsDefault}
                          onChange={(e) => setNewIsDefault(e.target.checked)}
                          className="rounded accent-[#5B8267] w-4 h-4 cursor-pointer"
                        />
                        <span>Đặt làm chính sách mặc định</span>
                      </label>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#5B8267]/20">
                    <button
                      type="button"
                      onClick={handleResetPolicyForm}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      Hủy bỏ
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl text-xs font-bold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-xs transition-colors cursor-pointer"
                    >
                      Lưu chính sách này
                    </button>
                  </div>
                </form>
              )}

              {/* List of Policies in this Category */}
              <div className="space-y-3.5">
                {(!category.policies || category.policies.length === 0) ? (
                  <div className="p-8 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3 bg-slate-50/50 dark:bg-[#0e161e]">
                    <div className="w-10 h-10 rounded-2xl bg-purple-500/10 text-purple-600 flex items-center justify-center mx-auto">
                      <Cpu className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                        Chưa có chính sách AI nào
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Thể loại này hiện chưa được cấu hình pipeline ASR &amp; NLP chuyên biệt.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingPolicy(true);
                        setNewPolicyName(`${category.nameVi} Pipeline Mặc định`);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#5B8267] text-white hover:bg-[#4a6b54] transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Thêm chính sách ngay</span>
                    </button>
                  </div>
                ) : (
                  category.policies.map((policy) => (
                    <div
                      key={policy.id}
                      className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                        policy.isDefault
                          ? "bg-[#5B8267]/5 dark:bg-[#5B8267]/10 border-[#5B8267]/40 ring-1 ring-[#5B8267]/20 shadow-2xs"
                          : "bg-slate-50/70 dark:bg-[#0e161e] border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-slate-900 dark:text-white">
                              {policy.name}
                            </span>
                            {policy.isDefault && (
                              <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-[#5B8267] text-white shadow-2xs whitespace-nowrap">
                                ★ Mặc định
                              </span>
                            )}
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20 whitespace-nowrap">
                              JLPT: {policy.targetProficiency}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase whitespace-nowrap ${
                                policy.status === "active"
                                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                                  : "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30"
                              }`}
                            >
                              {policy.status === "active" ? "Hoạt động" : "Bản nháp"}
                            </span>
                          </div>
                        </div>

                        {/* Policy Action Buttons */}
                        <div className="flex items-center gap-2 shrink-0">
                          {!policy.isDefault && (
                            <button
                              type="button"
                              onClick={() => onSetDefaultPolicy(category.id, policy.id)}
                              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-[#5B8267] dark:text-[#7ba989] hover:bg-[#5B8267]/10 transition-colors border border-[#5B8267]/30 whitespace-nowrap cursor-pointer"
                              title="Đặt làm chính sách mặc định"
                            >
                              Đặt mặc định
                            </button>
                          )}
                          {category.policies.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onDeletePolicy(category.id, policy.id)}
                              className="p-1.5 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                              title="Xóa chính sách này"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Technical Specs Breakdown 2-Column Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3.5 mt-3 border-t border-slate-200/60 dark:border-slate-800 text-xs">
                        {/* Whisper ASR Specs */}
                        <div className="p-3 rounded-xl bg-white dark:bg-[#141e27] border border-slate-200/70 dark:border-slate-800 space-y-1.5">
                          <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                            🎙️ Whisper ASR Specs
                          </span>
                          <div className="space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                            <div>• Model: <strong className="font-mono text-slate-800 dark:text-slate-200">{policy.asrConfig.modelType}</strong></div>
                            <div>• Temperature: <span className="font-mono">{policy.asrConfig.temperature}</span> (Ngôn ngữ: {policy.asrConfig.language})</div>
                            {policy.asrConfig.initialPrompt && (
                              <div className="italic text-slate-500 truncate">• Prompt: &ldquo;{policy.asrConfig.initialPrompt}&rdquo;</div>
                            )}
                          </div>
                        </div>

                        {/* GiNZA NLP Specs */}
                        <div className="p-3 rounded-xl bg-white dark:bg-[#141e27] border border-slate-200/70 dark:border-slate-800 space-y-1.5">
                          <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                            🧩 GiNZA NLP Specs
                          </span>
                          <div className="space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                            <div>• Engine: <strong className="font-mono text-slate-800 dark:text-slate-200">{policy.nlpConfig.engine}</strong> (Mode {policy.nlpConfig.splitMode})</div>
                            <div>• Furigana: <span className={policy.nlpConfig.includeFurigana ? "text-emerald-600 font-bold" : ""}>{policy.nlpConfig.includeFurigana ? "Đang bật" : "Tắt"}</span> | Romaji: {policy.nlpConfig.enableRomaji ? "Bật" : "Tắt"}</div>
                            <div>• Nhạy từ lóng: <span className="font-medium text-slate-800 dark:text-slate-200">{policy.slangSensitivity === "high" ? "Cao" : policy.slangSensitivity === "medium" ? "Vừa" : "Thấp"}</span></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:px-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#10171e]/90 flex items-center justify-between flex-wrap gap-3 shrink-0">
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span>Thể loại: <strong className="text-slate-800 dark:text-slate-200 font-semibold">{category.nameVi}</strong></span>
            <span>•</span>
            <span>{category.totalVideosCount} video</span>
          </div>

          <div className="flex items-center gap-2.5">
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(category)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/10 border border-red-500/20 transition-colors min-h-[40px] cursor-pointer"
                title="Xóa thể loại này"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa thể loại</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors min-h-[40px] cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(category);
              }}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-sm transition-all hover:scale-102 active:scale-98 min-h-[40px] cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Chỉnh sửa thông tin thể loại</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Category Edit Modal (Spacious Layout with Comprehensive Controls) ───────

interface CategoryEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Partial<CategoryWithPolicies>) => void;
  category: CategoryWithPolicies | null;
}

const CategoryEditModal: React.FC<CategoryEditModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  category,
}) => {
  const [code, setCode] = useState("");
  const [nameJa, setNameJa] = useState("");
  const [nameVi, setNameVi] = useState("");
  const [description, setDescription] = useState("");
  const [badgeColor, setBadgeColor] = useState("#5B8267");
  const [icon, setIcon] = useState("🎬");
  const [status, setStatus] = useState<"active" | "draft">("active");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Synchronize state when category changes
  useEffect(() => {
    if (category) {
      setCode(category.code);
      setNameJa(category.nameJa);
      setNameVi(category.nameVi);
      setDescription(category.description || "");
      setBadgeColor(category.badgeColor || "#5B8267");
      setIcon(category.icon || "🎬");
      setStatus(category.status || "active");
      setErrorMsg(null);
    }
  }, [category]);

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !category) return null;

  const handleCodeChange = (val: string) => {
    // Transform spaces to hyphens and lowercase
    const formatted = val.toLowerCase().replace(/\s+/g, "-");
    setCode(formatted);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9_-]/g, "");
    if (!cleanCode) {
      setErrorMsg("Mã định danh Slug không hợp lệ. Vui lòng chỉ sử dụng chữ cái, số và dấu gạch nối.");
      return;
    }

    const validation = validateUpdateCategory({
      name: nameVi.trim(),
      japaneseName: nameJa.trim(),
      themeColor: badgeColor,
      isActive: status === "active",
      description: description.trim(),
    });

    if (!validation.isValid) {
      const firstError = Object.values(validation.errors)[0];
      setErrorMsg(firstError || "Vui lòng kiểm tra lại thông tin chỉnh sửa.");
      return;
    }

    onSubmit({
      code: cleanCode,
      nameJa: nameJa.trim(),
      nameVi: nameVi.trim(),
      description: description.trim(),
      badgeColor,
      icon: icon.trim() || "🎬",
      status,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 !m-0 z-[70] flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
    >
      {/* Click outside backdrop to close */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Modal Window: Spacious max-w-4xl / xl:max-w-5xl layout matching Detail Modal */}
      <div className="relative w-full max-w-4xl xl:max-w-5xl bg-white dark:bg-[#131c24] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden z-10 animate-in zoom-in-95 duration-200">
        
        {/* Top Header */}
        <div className="relative p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#10171e]/90 shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center text-3xl shrink-0 border shadow-xs transition-transform hover:scale-105"
                style={{
                  backgroundColor: `${badgeColor}18`,
                  borderColor: `${badgeColor}40`,
                }}
              >
                {icon}
              </div>
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                    <Edit3 className="w-5 h-5 text-[#5B8267]" />
                    Chỉnh sửa thông tin thể loại
                  </h3>
                  <span
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold text-white shadow-2xs"
                    style={{ backgroundColor: badgeColor }}
                  >
                    #{code || category.code}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase whitespace-nowrap ${
                      status === "active"
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                        : "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        status === "active" ? "bg-emerald-500" : "bg-amber-500"
                      }`}
                    />
                    <span>{status === "active" ? "Đang hoạt động" : "Bản nháp"}</span>
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2 flex-wrap">
                  <span>
                    Chỉnh sửa thể loại: <strong className="font-japanese text-slate-800 dark:text-slate-200">{category.nameJa}</strong> ({category.nameVi})
                  </span>
                  <span>•</span>
                  <span>Mã hệ thống: <code className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-200/60 dark:bg-slate-800 text-slate-700 dark:text-slate-300">{category.id}</code></span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Đóng (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto flex flex-col">
          <div className="p-5 sm:p-6 space-y-6 flex-1">
            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex items-center gap-2.5 animate-in fade-in">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* 2-Column Responsive Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Left Column (lg:col-span-7): Identity, Status, Description */}
              <div className="lg:col-span-7 space-y-5">
                
                {/* 1. Identity & Localization Card */}
                <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-[#0e161e] border border-slate-200/90 dark:border-slate-800 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200/70 dark:border-slate-800/80 pb-2.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
                      <Languages className="w-4 h-4 text-[#5B8267]" />
                      Thông tin định danh &amp; Ngôn ngữ
                    </span>
                    <span className="text-[11px] text-slate-400">* Bắt buộc</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Tên tiếng Nhật (JA) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={nameJa}
                        onChange={(e) => setNameJa(e.target.value)}
                        placeholder="ví dụ: 日常系アニメ"
                        className="w-full px-3.5 py-2.5 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121920] text-slate-900 dark:text-white font-japanese focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267] transition-all"
                      />
                      <span className="text-[10px] text-slate-400 mt-1 block">
                        Hiển thị font tiếng Nhật (Kanji/Kana)
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Tên tiếng Việt (VI) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={nameVi}
                        onChange={(e) => setNameVi(e.target.value)}
                        placeholder="ví dụ: Anime Đời Thường &amp; Slice of Life"
                        className="w-full px-3.5 py-2.5 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121920] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267] transition-all"
                      />
                      <span className="text-[10px] text-slate-400 mt-1 block">
                        Tên bản địa hóa cho học viên Việt Nam
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Mã định danh Slug (URL) <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-mono text-xs">
                          #
                        </span>
                        <input
                          type="text"
                          value={code}
                          onChange={(e) => handleCodeChange(e.target.value)}
                          placeholder="anime, news, vlog..."
                          className="w-full pl-7 pr-3.5 py-2 text-xs font-mono font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121920] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267] transition-all"
                        />
                      </div>
                      <span className="text-[10px] text-slate-400 mt-1 block font-mono truncate">
                        Định tuyến: /video_library?category={code || "slug"}
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Trạng thái phát hành
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setStatus("active")}
                          className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                            status === "active"
                              ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300 shadow-2xs"
                              : "border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                          }`}
                        >
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          <span>Hoạt động</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setStatus("draft")}
                          className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                            status === "draft"
                              ? "bg-amber-500/10 border-amber-500/40 text-amber-700 dark:text-amber-300 shadow-2xs"
                              : "border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                          }`}
                        >
                          <span className="w-2 h-2 rounded-full bg-amber-500" />
                          <span>Bản nháp</span>
                        </button>
                      </div>
                      <span className="text-[10px] text-slate-400 mt-1 block">
                        {status === "active" ? "✓ Hiển thị công khai trong Thư viện Video" : "⚠️ Tạm ẩn khỏi bộ lọc học viên"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 2. Rich Text Description Card */}
                <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-[#0e161e] border border-slate-200/90 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200/70 dark:border-slate-800/80 pb-2.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[#5B8267]" />
                      Mô tả chi tiết &amp; Bối cảnh học tập
                    </span>
                    <span className="text-[11px] text-slate-400">Định dạng Rich Text đầy đủ</span>
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Mô tả này được hiển thị trong thẻ xem chi tiết thể loại và trợ giúp học viên hiểu rõ phong cách hội thoại, vốn từ vựng tiêu biểu và mục tiêu ngôn ngữ.
                  </p>

                  <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-2xs">
                    <RichTextEditor
                      value={description}
                      onChange={setDescription}
                      placeholder="Nhập mô tả chuyên sâu về thể loại, bối cảnh đàm thoại thực tế, trình độ JLPT phù hợp, đặc trưng từ lóng và hướng dẫn luyện nghe..."
                      minHeight="170px"
                    />
                  </div>
                </div>
              </div>

              {/* Right Column (lg:col-span-5): Live Preview, Visual Branding, System Specs */}
              <div className="lg:col-span-5 space-y-5">
                
                {/* 1. Live Visual Preview Card */}
                <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 space-y-3.5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#E8A33D]" />
                      Xem trước giao diện thực tế
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                      Trực quan
                    </span>
                  </div>

                  {/* Render Mockup Card */}
                  <div className="p-4 rounded-2xl border transition-all bg-slate-50/70 dark:bg-[#0e161e] border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-start gap-3">
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0 border shadow-2xs transition-all"
                        style={{
                          backgroundColor: `${badgeColor}18`,
                          borderColor: `${badgeColor}40`,
                        }}
                      >
                        {icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="text-sm font-black font-japanese text-slate-900 dark:text-white truncate">
                            {nameJa || "Tên tiếng Nhật"}
                          </h4>
                          <span
                            className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold text-white shadow-2xs"
                            style={{ backgroundColor: badgeColor }}
                          >
                            #{code || "slug"}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-0.5 truncate">
                          {nameVi || "Tên tiếng Việt"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-slate-800/80 text-[11px]">
                      <span className="text-slate-500">
                        {category.totalVideosCount} video bài học
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          status === "active"
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                        }`}
                      >
                        {status === "active" ? "Hoạt động" : "Bản nháp"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 2. Visual Branding (Color & Icon Pickers) */}
                <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-[#0e161e] border border-slate-200/90 dark:border-slate-800 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200/70 dark:border-slate-800/80 pb-2.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
                      <Palette className="w-4 h-4 text-[#5B8267]" />
                      Nhận diện thương hiệu
                    </span>
                    <span className="text-[11px] font-mono text-slate-500 uppercase">{badgeColor}</span>
                  </div>

                  {/* Color Palette Presets & Custom Picker */}
                  <div className="space-y-2">
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      Màu chủ đề (Theme Color)
                    </label>
                    <div className="flex items-center gap-2 flex-wrap">
                      {COLOR_PRESETS.map((p) => (
                        <button
                          key={p.hex}
                          type="button"
                          onClick={() => setBadgeColor(p.hex)}
                          className={`w-7 h-7 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                            badgeColor.toLowerCase() === p.hex.toLowerCase()
                              ? "scale-115 ring-2 ring-offset-2 ring-slate-400 dark:ring-slate-500 shadow-xs"
                              : "hover:scale-105"
                          }`}
                          style={{ backgroundColor: p.hex }}
                          title={`${p.name} (${p.hex})`}
                        >
                          {badgeColor.toLowerCase() === p.hex.toLowerCase() && (
                            <Check className="w-3.5 h-3.5 text-white stroke-[3]" />
                          )}
                        </button>
                      ))}
                    </div>

                    {/* Direct Hex Input & Native Color Picker */}
                    <div className="flex items-center gap-2 pt-1.5">
                      <div className="relative flex-1">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-mono">
                          HEX
                        </span>
                        <input
                          type="text"
                          value={badgeColor}
                          onChange={(e) => setBadgeColor(e.target.value)}
                          placeholder="#5B8267"
                          className="w-full pl-10 pr-3 py-1.5 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121920] text-slate-900 dark:text-white uppercase focus:outline-none focus:border-[#5B8267]"
                        />
                      </div>
                      <label
                        className="w-8 h-8 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer overflow-hidden relative shrink-0 shadow-2xs hover:scale-105 transition-transform"
                        style={{ backgroundColor: badgeColor }}
                        title="Chọn màu tự do"
                      >
                        <input
                          type="color"
                          value={badgeColor.startsWith("#") && badgeColor.length === 7 ? badgeColor : "#5B8267"}
                          onChange={(e) => setBadgeColor(e.target.value)}
                          className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Icon Presets & Custom Icon */}
                  <div className="space-y-2 pt-2 border-t border-slate-200/70 dark:border-slate-800/80">
                    <div className="flex items-center justify-between">
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                        Biểu tượng (Icon / Emoji)
                      </label>
                      <span className="text-base">{icon}</span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {ICON_PRESETS.map((ic) => (
                        <button
                          key={ic}
                          type="button"
                          onClick={() => setIcon(ic)}
                          className={`w-8 h-8 rounded-xl text-base flex items-center justify-center transition-all cursor-pointer ${
                            icon === ic
                              ? "bg-[#5B8267]/20 border border-[#5B8267] scale-110 shadow-2xs"
                              : "bg-white dark:bg-[#121920] border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 hover:scale-105"
                          }`}
                        >
                          {ic}
                        </button>
                      ))}
                    </div>

                    {/* Custom Emoji Input */}
                    <div className="pt-1">
                      <input
                        type="text"
                        value={icon}
                        onChange={(e) => setIcon(e.target.value)}
                        placeholder="Nhập hoặc dán emoji khác..."
                        className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121920] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                      />
                    </div>
                  </div>
                </div>

                {/* 3. System Metadata & Specs */}
                <div className="p-4 rounded-2xl bg-slate-50/70 dark:bg-[#0e161e] border border-slate-200/90 dark:border-slate-800 space-y-2 text-xs">
                  <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-semibold text-[11px] border-b border-slate-200/60 dark:border-slate-800 pb-1.5">
                    <Cpu className="w-3.5 h-3.5 text-purple-600" />
                    <span>Thông số hệ thống &amp; Pipeline</span>
                  </div>
                  <div className="space-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <div className="flex items-center justify-between">
                      <span>Mã ID hệ thống:</span>
                      <code className="font-mono text-slate-700 dark:text-slate-300 font-bold">{category.id}</code>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Video bài học liên kết:</span>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">{category.totalVideosCount} video</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Chính sách AI gán riêng:</span>
                      <span className="font-semibold text-purple-600 dark:text-purple-400">
                        {category.policies?.length || 0} pipeline (Quản lý tại Xem chi tiết)
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Ngày khởi tạo:</span>
                      <span>{new Date(category.createdAt).toLocaleDateString("vi-VN")}</span>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>

          {/* Modal Sticky Footer */}
          <div className="p-4 sm:px-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#10171e]/90 flex items-center justify-between flex-wrap gap-3 shrink-0">
            <div className="text-xs text-slate-400 flex items-center gap-1.5">
              <span>* Nhấn <strong>Lưu thay đổi</strong> để cập nhật thông tin thể loại trên toàn bộ nền tảng.</span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors min-h-[44px] cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-sm transition-all hover:scale-102 active:scale-98 min-h-[44px] cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Lưu thay đổi thể loại</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Category Delete Modal (Custom Japanese Minimalist Confirmation) ─────────

interface CategoryDeleteModalProps {
  isOpen: boolean;
  category: CategoryWithPolicies | null;
  onClose: () => void;
  onConfirm: () => void;
}

const CategoryDeleteModal: React.FC<CategoryDeleteModalProps> = ({
  isOpen,
  category,
  onClose,
  onConfirm,
}) => {
  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !category) return null;

  const videoCount = category.totalVideosCount ?? 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-category-modal-title"
      className="fixed inset-0 !m-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
    >
      {/* Click outside backdrop to close */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Modal Window */}
      <div className="relative w-full max-w-md bg-white dark:bg-[#131c24] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 overflow-hidden z-10 animate-in zoom-in-95 duration-200">
        {/* Top Header with Danger Icon */}
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-red-500/10 dark:bg-red-500/15 border border-red-500/20 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
            <Trash2 className="w-6 h-6" />
          </div>

          <div className="min-w-0 flex-1">
            <h3
              id="delete-category-modal-title"
              className="text-base sm:text-lg font-bold text-slate-900 dark:text-white"
            >
              Xác nhận xóa thể loại
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              Bạn có chắc chắn muốn gỡ bỏ thể loại này khỏi hệ thống? Hành động này không thể hoàn tác.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="Đóng (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Preview Card */}
        <div className="mt-5 p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800/80 flex items-center gap-3">
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl shrink-0 border shadow-2xs"
            style={{
              backgroundColor: `${category.badgeColor || "#5B8267"}15`,
              borderColor: `${category.badgeColor || "#5B8267"}30`,
            }}
          >
            {category.icon || "🎬"}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-japanese font-bold text-sm text-slate-900 dark:text-white">
                {category.nameJa}
              </span>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
                {category.nameVi}
              </span>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400 dark:text-slate-500 mt-0.5 flex-wrap">
              <span>#{category.code}</span>
              <span>•</span>
              <span>{videoCount} video</span>
              <span>•</span>
              <span>{category.policies?.length || 0} chính sách AI</span>
            </div>
          </div>
        </div>

        {/* Contextual Warning */}
        {videoCount > 0 && (
          <div className="mt-3.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <span className="leading-relaxed">
              Thể loại này hiện đang có <strong>{videoCount} video</strong> đã phân loại. Các video sẽ chuyển về trạng thái chưa phân loại danh mục.
            </span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors min-h-[44px] cursor-pointer"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white shadow-sm transition-all hover:scale-102 active:scale-98 min-h-[44px] cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Xác nhận xóa</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Categories Table Component ───────────────────────────────────────────────

const CategoriesTable: React.FC<{
  categories: CategoryWithPolicies[];
  onViewDetail: (cat: CategoryWithPolicies) => void;
  onEdit: (cat: CategoryWithPolicies) => void;
  onDelete: (id: string) => void;
}> = ({ categories, onViewDetail, onEdit, onDelete }) => {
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
        <Link
          href="/curator/categories/new"
          className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] transition-colors min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm thể loại mới</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-[#151f28] shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left min-w-[980px]">
          <thead className="bg-slate-50 dark:bg-[#121920] border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
            <tr>
              <th className="px-4 py-3.5 w-12 text-center whitespace-nowrap">#</th>
              <th className="px-4 py-3.5 whitespace-nowrap">Thể loại &amp; Biểu tượng</th>
              <th className="px-4 py-3.5 whitespace-nowrap">Mã Slug</th>
              <th className="px-4 py-3.5 min-w-[200px]">Mô tả đặc trưng</th>
              <th className="px-4 py-3.5 text-center whitespace-nowrap">Video nạp</th>
              <th className="px-4 py-3.5 text-center whitespace-nowrap">Chính sách AI</th>
              <th className="px-4 py-3.5 text-center whitespace-nowrap">Trạng thái</th>
              <th className="px-4 py-3.5 text-center whitespace-nowrap">Hành động</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {categories.map((cat, index) => (
              <tr
                key={cat.id}
                className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors group"
              >
                {/* Index */}
                <td className="px-4 py-3 text-center text-slate-400 font-mono text-[11px] whitespace-nowrap">
                  {index + 1}
                </td>

                {/* Name & Icon */}
                <td className="px-4 py-3 whitespace-nowrap">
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
                <td className="px-4 py-3 whitespace-nowrap">
                  <span
                    className="inline-block px-2.5 py-1 rounded-md text-[11px] font-mono font-bold text-white shadow-xs whitespace-nowrap"
                    style={{ backgroundColor: cat.badgeColor }}
                  >
                    #{cat.code}
                  </span>
                </td>

                {/* Description */}
                <td className="px-4 py-3">
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 max-w-md">
                    {(cat.description ? cat.description.replace(/<[^>]*>/g, " ").trim() : "") || "—"}
                  </p>
                </td>

                {/* Video Count */}
                <td className="px-4 py-3 text-center whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono font-bold whitespace-nowrap">
                    <Film className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
                    <span>{cat.totalVideosCount}</span>
                  </div>
                </td>

                {/* AI Policies Count */}
                <td className="px-4 py-3 text-center whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-500/10 text-purple-700 dark:text-purple-300 font-mono font-bold text-[11px] border border-purple-500/20 whitespace-nowrap">
                    <Cpu className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
                    <span>{cat.policies?.length || 0} chính sách</span>
                  </span>
                </td>

                {/* Status */}
                <td className="px-4 py-3 text-center whitespace-nowrap">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold tracking-wide uppercase whitespace-nowrap ${
                      cat.status === "active"
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                        : "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30"
                    }`}
                  >
                    {cat.status === "active" ? "Hoạt động" : "Bản nháp"}
                  </span>
                </td>

                {/* Actions: View Detail & Delete */}
                <td className="px-4 py-3 text-center whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1.5">
                    <Link
                      href={`/curator/categories/${cat.id || cat.code}`}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-xs transition-all active:scale-[0.98] cursor-pointer"
                      title="Xem chi tiết thể loại & quản lý chính sách"
                    >
                      <Eye className="w-3.5 h-3.5 shrink-0" />
                      <span>Xem chi tiết</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => onDelete(cat.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                      title="Xóa thể loại này"
                    >
                      <Trash2 className="w-4 h-4 shrink-0" />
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
  const router = useRouter();
  const searchParams = useSearchParams();

  // Loading & refresh state
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3800);
  }, []);

  // Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "draft">("all");

  // State data loaded from storage / API
  const [categories, setCategories] = useState<CategoryWithPolicies[]>([]);

  // Detail Modal state
  const [detailCategory, setDetailCategory] = useState<CategoryWithPolicies | null>(null);

  // Edit Modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryWithPolicies | null>(null);

  // Delete Confirmation Modal state
  const [deleteCategory, setDeleteCategory] = useState<CategoryWithPolicies | null>(null);

  // Fetch categories from GET /api/content-categories with local storage fallback
  const fetchCategories = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setIsRefreshing(true);
    } else {
      setLoading(true);
    }
    setErrorMsg(null);

    const localCache = loadCategoriesFromStorage();

    try {
      const apiCategories = await contentCategoryApi.getAll();
      if (apiCategories && apiCategories.length > 0) {
        const merged = mapBackendCategoriesList(apiCategories, localCache);
        setCategories(merged);
        saveCategoriesToStorage(merged);
      } else if (localCache && localCache.length > 0) {
        setCategories(localCache);
      } else {
        setCategories([]);
      }
    } catch (err: unknown) {
      console.warn("Failed to fetch content-categories from API, falling back to local storage:", err);
      setCategories(localCache);
      setErrorMsg("Không thể kết nối đến máy chủ (GET /api/content-categories). Đang hiển thị dữ liệu lưu trữ cục bộ.");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Fetch categories on mount & handle redirected "created=1"
  useEffect(() => {
    fetchCategories();

    if (searchParams.get("created") === "1") {
      showToast("✓ Đã khởi tạo thành công thể loại và cấu hình chính sách AI ban đầu!");
      router.replace("/curator/categories");
    }
  }, [fetchCategories, searchParams, router, showToast]);

  // Compute live KPI metrics (categories & videos only, no total policy card per user's instruction)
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

  // Handlers for Detail Navigation
  const handleOpenDetail = (cat: CategoryWithPolicies) => {
    router.push(`/curator/categories/${cat.id || cat.code}`);
  };

  const handleCloseDetail = () => {
    setDetailCategory(null);
  };

  // Handlers for Edit Modal
  const openEditModal = (cat: CategoryWithPolicies) => {
    setEditingCategory(cat);
    setIsEditModalOpen(true);
  };

  const closeEditModal = () => {
    setIsEditModalOpen(false);
    setEditingCategory(null);
  };

  const handleEditSubmit = async (data: Partial<CategoryWithPolicies>) => {
    if (!editingCategory) return;
    try {
      await contentCategoryApi.update(editingCategory.id, {
        name: data.nameVi || editingCategory.nameVi,
        japaneseName: data.nameJa || editingCategory.nameJa,
        displayOrder: 0,
        themeColor: data.badgeColor || editingCategory.badgeColor,
        isActive: data.status === "active",
        description: data.description ?? editingCategory.description ?? "",
      });

      const updated = categories.map((c) =>
        c.id === editingCategory.id
          ? { ...c, ...data, updatedAt: new Date().toISOString() }
          : c
      );
      setCategories(updated);
      saveCategoriesToStorage(updated);
      if (detailCategory && detailCategory.id === editingCategory.id) {
        setDetailCategory({ ...detailCategory, ...data, updatedAt: new Date().toISOString() });
      }
      showToast(`✓ Đã cập nhật thành công thể loại 「${data.nameVi || editingCategory.nameVi}」`);
    } catch (err) {
      console.warn("PUT /api/content-categories/{id} failed, saving locally:", err);
      const updated = categories.map((c) =>
        c.id === editingCategory.id
          ? { ...c, ...data, updatedAt: new Date().toISOString() }
          : c
      );
      setCategories(updated);
      saveCategoriesToStorage(updated);
      if (detailCategory && detailCategory.id === editingCategory.id) {
        setDetailCategory({ ...detailCategory, ...data, updatedAt: new Date().toISOString() });
      }
      showToast(`✓ Đã lưu thay đổi vào bộ nhớ cục bộ`);
    }
  };

  // Policy management inside category
  const handleAddPolicyToCategory = (
    categoryId: string,
    policyData: Omit<ProcessingPolicy, "id" | "categoryId">
  ) => {
    const newPolicy: ProcessingPolicy = {
      id: `p_${Date.now()}`,
      categoryId,
      ...policyData,
    };

    const updated = categories.map((cat) => {
      if (cat.id !== categoryId) return cat;
      const currentPolicies = cat.policies || [];
      const updatedPolicies = policyData.isDefault
        ? currentPolicies.map((p) => ({ ...p, isDefault: false })).concat(newPolicy)
        : [...currentPolicies, newPolicy];
      return {
        ...cat,
        policies: updatedPolicies,
        activePoliciesCount: updatedPolicies.filter((p) => p.status === "active").length,
        updatedAt: new Date().toISOString(),
      };
    });

    setCategories(updated);
    saveCategoriesToStorage(updated);

    const updatedCurrentCat = updated.find((c) => c.id === categoryId);
    if (updatedCurrentCat) {
      setDetailCategory(updatedCurrentCat);
    }

    showToast(`✓ Đã bổ sung chính sách 「${policyData.name}」 vào thể loại`);
  };

  const handleDeletePolicyFromCategory = (categoryId: string, policyId: string) => {
    const cat = categories.find((c) => c.id === categoryId);
    if (!cat) return;
    const targetPolicy = cat.policies.find((p) => p.id === policyId);
    if (!confirm(`Bạn có chắc muốn xóa chính sách 「${targetPolicy?.name || "này"}」?`)) return;

    const updated = categories.map((c) => {
      if (c.id !== categoryId) return c;
      const remainingPolicies = c.policies.filter((p) => p.id !== policyId);
      if (remainingPolicies.length > 0 && !remainingPolicies.some((p) => p.isDefault)) {
        remainingPolicies[0].isDefault = true;
      }
      return {
        ...c,
        policies: remainingPolicies,
        activePoliciesCount: remainingPolicies.filter((p) => p.status === "active").length,
        updatedAt: new Date().toISOString(),
      };
    });

    setCategories(updated);
    saveCategoriesToStorage(updated);

    const updatedCurrentCat = updated.find((c) => c.id === categoryId);
    if (updatedCurrentCat) {
      setDetailCategory(updatedCurrentCat);
    }

    showToast(`Đã xóa chính sách xử lý`);
  };

  const handleSetDefaultPolicy = (categoryId: string, policyId: string) => {
    const updated = categories.map((c) => {
      if (c.id !== categoryId) return c;
      return {
        ...c,
        policies: c.policies.map((p) => ({
          ...p,
          isDefault: p.id === policyId,
        })),
        updatedAt: new Date().toISOString(),
      };
    });

    setCategories(updated);
    saveCategoriesToStorage(updated);

    const updatedCurrentCat = updated.find((c) => c.id === categoryId);
    if (updatedCurrentCat) {
      setDetailCategory(updatedCurrentCat);
    }

    showToast(`✓ Đã đặt làm chính sách mặc định`);
  };

  const handleDeleteCategory = (id: string) => {
    const cat = categories.find((c) => c.id === id);
    if (!cat) return;
    setDeleteCategory(cat);
  };

  const handleConfirmDelete = async () => {
    if (!deleteCategory) return;
    const catId = deleteCategory.id;
    const catName = deleteCategory.nameVi;

    try {
      await contentCategoryApi.delete(catId);
      const updated = categories.filter((c) => c.id !== catId);
      setCategories(updated);
      saveCategoriesToStorage(updated);
      if (detailCategory && detailCategory.id === catId) {
        setDetailCategory(null);
      }
      setDeleteCategory(null);
      showToast(`✓ Đã xóa thể loại 「${catName}」 khỏi hệ thống`);
    } catch (err) {
      console.warn("DELETE /api/content-categories/{id} failed, deleting locally:", err);
      const updated = categories.filter((c) => c.id !== catId);
      setCategories(updated);
      saveCategoriesToStorage(updated);
      if (detailCategory && detailCategory.id === catId) {
        setDetailCategory(null);
      }
      setDeleteCategory(null);
      showToast(`✓ Đã xóa thể loại 「${catName}」 khỏi bộ nhớ cục bộ`);
    }
  };

  const handleCloseDelete = () => {
    setDeleteCategory(null);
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
        (c.description ? c.description.replace(/<[^>]*>/g, " ") : "").toLowerCase().includes(q);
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
    <>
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
            Định danh danh mục video học tiếng Nhật và quản lý các chính sách xử lý AI gắn liền với từng thể loại
          </p>
        </div>

        {/* Actions: Refresh and Primary CTA */}
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          <button
            onClick={() => fetchCategories(true)}
            disabled={isRefreshing || loading}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 shadow-sm transition-colors min-h-[44px] disabled:opacity-60"
            title="Làm mới danh sách từ GET /api/content-categories"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-[#5B8267]" : ""}`} />
            <span className="hidden sm:inline">{isRefreshing ? "Đang tải..." : "Làm mới"}</span>
          </button>
          <Link
            href="/curator/categories/new"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-sm transition-colors min-h-[44px]"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm thể loại mới</span>
          </Link>
        </div>
      </div>

      {/* ── Server Notification / Fallback Banner ── */}
      {errorMsg && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs text-amber-800 dark:text-amber-300 flex items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>{errorMsg}</span>
          </div>
          <button
            onClick={() => fetchCategories(true)}
            className="underline hover:no-underline font-semibold shrink-0 cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

      {loading ? (
        <CategoriesSkeleton />
      ) : (
        <>
          {/* ── Master KPI Cards (Category & Video metrics only) ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              title="Tổng thể loại nội dung"
              value={`${kpiData.totalCategories} Danh mục`}
              subtitle="Anime, News, Vlog, Business..."
            />
            <KpiCard
              title="Thể loại đang hoạt động"
              value={`${kpiData.activeCount} Hoạt động`}
              subtitle="Đang mở cho học viên & kiểm duyệt video"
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
              subtitle="Đã nạp trong hệ sinh thái"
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
          />
        </>
      )}
    </div>
 
       {/* ── Category Detail Modal With Policies (z-[70]) ── */}
       <CategoryDetailModal
         category={detailCategory}
         onClose={handleCloseDetail}
         onEdit={openEditModal}
         onDelete={(cat) => setDeleteCategory(cat)}
         onAddPolicy={handleAddPolicyToCategory}
         onDeletePolicy={handleDeletePolicyFromCategory}
         onSetDefaultPolicy={handleSetDefaultPolicy}
       />
 
       {/* ── Category Edit Modal (z-[70]) ── */}
       <CategoryEditModal
         isOpen={isEditModalOpen}
         onClose={closeEditModal}
         onSubmit={handleEditSubmit}
         category={editingCategory}
       />

       {/* ── Category Delete Confirmation Modal (z-[70]) ── */}
       <CategoryDeleteModal
         isOpen={!!deleteCategory}
         category={deleteCategory}
         onClose={handleCloseDelete}
         onConfirm={handleConfirmDelete}
       />
     </>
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
