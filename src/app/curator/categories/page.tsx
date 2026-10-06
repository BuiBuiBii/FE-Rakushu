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
  type CategoryWithPolicies,
} from "@/services/curator-categories-data";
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
  { name: "Sumiiro (Slate)", hex: "#475569" },
];

const ICON_PRESETS = ["🎬", "📺", "📹", "💼", "🏯", "🌸", "🎮", "📚", "🎙️", "🍜", "📻", "🍵"];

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
  onAddPolicy: (categoryId: string, policy: Omit<ProcessingPolicy, "id" | "categoryId">) => void;
  onDeletePolicy: (categoryId: string, policyId: string) => void;
  onSetDefaultPolicy: (categoryId: string, policyId: string) => void;
}

const CategoryDetailModal: React.FC<CategoryDetailModalProps> = ({
  category,
  onClose,
  onEdit,
  onAddPolicy,
  onDeletePolicy,
  onSetDefaultPolicy,
}) => {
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-2xl rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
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

        {/* Modal Scrollable Body */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* Section 1: Key Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
                Video đã nạp
              </span>
              <span className="text-xl font-bold font-mono text-[#5B8267] dark:text-[#7ba989] flex items-center gap-1.5">
                <Film className="w-4 h-4 text-[#5B8267]" />
                {category.totalVideosCount}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">video hệ thống</span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
                Chính sách AI
              </span>
              <span className="text-xl font-bold font-mono text-purple-600 dark:text-purple-400 flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-purple-600" />
                {category.policies?.length || 0}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">pipeline gán riêng</span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
                Màu nhận diện
              </span>
              <div className="flex items-center gap-2 mt-1">
                <span
                  className="w-4 h-4 rounded-full border border-black/10 shrink-0"
                  style={{ backgroundColor: category.badgeColor }}
                />
                <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-200 uppercase">
                  {category.badgeColor}
                </span>
              </div>
              <span className="text-[10px] text-slate-400 block mt-0.5">theme badge</span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
                Cập nhật lần cuối
              </span>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 block mt-1">
                {new Date(category.updatedAt).toLocaleDateString("vi-VN")}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                Tạo: {new Date(category.createdAt).toLocaleDateString("vi-VN")}
              </span>
            </div>
          </div>

          {/* Description Section */}
          <div className="space-y-1.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-[#5B8267]" />
              Mô tả chi tiết thể loại
            </h4>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              <RichTextViewer
                content={category.description}
                emptyText="Chưa có mô tả chi tiết cho thể loại này."
              />
            </div>
          </div>

          {/* Section 2: AI Processing Policies for this Category */}
          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-[#5B8267]" />
                  Chính sách xử lý AI của thể loại này ({category.policies?.length || 0})
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Cấu hình Whisper ASR &amp; GiNZA NLP áp dụng tự động cho video thuộc thể loại này
                </p>
              </div>

              {!isAddingPolicy && (
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingPolicy(true);
                    setNewPolicyName(`${category.nameVi} Pipeline ${category.policies?.length + 1 || 1}`);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-xs transition-colors min-h-[38px]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm chính sách</span>
                </button>
              )}
            </div>

            {/* Inline Add Policy Form */}
            {isAddingPolicy && (
              <form
                onSubmit={handleCreatePolicySubmit}
                className="p-4 rounded-2xl bg-[#5B8267]/5 dark:bg-[#5B8267]/10 border border-[#5B8267]/30 space-y-4 animate-in fade-in"
              >
                <div className="flex items-center justify-between border-b border-[#5B8267]/20 pb-2">
                  <span className="text-xs font-bold text-[#5B8267] dark:text-[#7ba989] flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5" />
                    Thêm chính sách AI mới cho 「{category.nameJa}」
                  </span>
                  <button
                    type="button"
                    onClick={handleResetPolicyForm}
                    className="text-xs text-slate-400 hover:text-slate-700 dark:hover:text-white"
                  >
                    Hủy
                  </button>
                </div>

                {formError && (
                  <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Tên chính sách <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="ví dụ: Anime Slang Whisper Pipeline"
                      value={newPolicyName}
                      onChange={(e) => setNewPolicyName(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121920] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#5B8267]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Mô hình ASR (Whisper)
                      </label>
                      <select
                        value={newModelType}
                        onChange={(e) => setNewModelType(e.target.value as AsrModelType)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121920] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                      >
                        <option value="whisper-large-v3">Whisper Large v3 (Độ chính xác cao nhất)</option>
                        <option value="whisper-medium">Whisper Medium (Cân bằng tốc độ & tài nguyên)</option>
                        <option value="faster-whisper-japanese">Faster-Whisper Japanese (Tối ưu hội thoại)</option>
                      </select>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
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
                        className="w-full accent-[#5B8267] cursor-pointer mt-1.5"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Prompt khởi tạo gợi ý cho Whisper (Initial Prompt)
                    </label>
                    <input
                      type="text"
                      placeholder="ví dụ: アニメ、日常会話、若者言葉、略語"
                      value={newInitialPrompt}
                      onChange={(e) => setNewInitialPrompt(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121920] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#5B8267]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Bộ phân tích từ tố NLP
                      </label>
                      <select
                        value={newEngine}
                        onChange={(e) => setNewEngine(e.target.value as TokenizerEngine)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121920] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                      >
                        <option value="ginza-electra">GiNZA (Electra) - Phân tích cú pháp phụ thuộc</option>
                        <option value="sudachi-py">SudachiPy - Từ điển đa dạng</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Chế độ phân tách từ tố (Split Mode)
                      </label>
                      <select
                        value={newSplitMode}
                        onChange={(e) => setNewSplitMode(e.target.value as SplitMode)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121920] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                      >
                        <option value="C">Chế độ C (Ngữ nghĩa ghép hoàn chỉnh - Khuyên dùng)</option>
                        <option value="B">Chế độ B (Cụm trung bình)</option>
                        <option value="A">Chế độ A (Đơn vị nhỏ nhất)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Độ nhạy nhận diện từ lóng (Slang Sensitivity)
                      </label>
                      <select
                        value={newSlangSensitivity}
                        onChange={(e) => setNewSlangSensitivity(e.target.value as "low" | "medium" | "high")}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121920] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                      >
                        <option value="high">Cao (Bắt nhạy tiếng lóng Gen Z, Anime, Vlog)</option>
                        <option value="medium">Trung bình (Hội thoại thông thường)</option>
                        <option value="low">Thấp (Ưu tiên tiếng Nhật chuẩn Hyojungo)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Trình độ JLPT mục tiêu
                      </label>
                      <select
                        value={newTargetProficiency}
                        onChange={(e) => setNewTargetProficiency(e.target.value as any)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121920] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                      >
                        <option value="all">Tất cả trình độ (All levels)</option>
                        <option value="N5">JLPT N5 (Sơ cấp)</option>
                        <option value="N4">JLPT N4 (Sơ trung cấp)</option>
                        <option value="N3">JLPT N3 (Trung cấp)</option>
                        <option value="N2">JLPT N2 (Trung cao cấp)</option>
                        <option value="N1">JLPT N1 (Cao cấp & Kính ngữ)</option>
                      </select>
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

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#5B8267]/20">
                  <button
                    type="button"
                    onClick={handleResetPolicyForm}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-xs transition-colors"
                  >
                    Lưu chính sách này
                  </button>
                </div>
              </form>
            )}

            {/* List of Policies in this Category */}
            <div className="space-y-2.5">
              {(!category.policies || category.policies.length === 0) ? (
                <div className="p-5 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2 bg-slate-50/50 dark:bg-[#0e161e]">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Chưa có chính sách xử lý AI nào được gắn vào thể loại này.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingPolicy(true);
                      setNewPolicyName(`${category.nameVi} Pipeline Mặc định`);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm chính sách ngay</span>
                  </button>
                </div>
              ) : (
                category.policies.map((policy) => (
                  <div
                    key={policy.id}
                    className={`p-3.5 rounded-xl border transition-all ${
                      policy.isDefault
                        ? "bg-[#5B8267]/5 dark:bg-[#5B8267]/10 border-[#5B8267]/40 ring-1 ring-[#5B8267]/20"
                        : "bg-slate-50 dark:bg-[#0e161e] border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {policy.name}
                          </span>
                          {policy.isDefault && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#5B8267] text-white shadow-2xs whitespace-nowrap">
                              Mặc định
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20 whitespace-nowrap">
                            JLPT: {policy.targetProficiency}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase whitespace-nowrap ${
                              policy.status === "active"
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                            }`}
                          >
                            {policy.status === "active" ? "Hoạt động" : "Bản nháp"}
                          </span>
                        </div>

                        {/* Specs Chips */}
                        <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-600 dark:text-slate-300 pt-1">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 font-mono text-[10px]">
                            🎙️ ASR: {policy.asrConfig.modelType} (T: {policy.asrConfig.temperature})
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 font-mono text-[10px]">
                            🧩 NLP: {policy.nlpConfig.engine} (Mode {policy.nlpConfig.splitMode})
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 text-[10px]">
                            Furigana: {policy.nlpConfig.includeFurigana ? "Bật" : "Tắt"}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 text-[10px]">
                            Độ nhạy từ lóng:{" "}
                            {policy.slangSensitivity === "high"
                              ? "Cao"
                              : policy.slangSensitivity === "medium"
                              ? "Vừa"
                              : "Thấp"}
                          </span>
                        </div>

                        {policy.asrConfig.initialPrompt && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 italic pt-0.5">
                            Prompt: &ldquo;{policy.asrConfig.initialPrompt}&rdquo;
                          </p>
                        )}
                      </div>

                      {/* Policy Actions */}
                      <div className="flex items-center gap-1.5 shrink-0 self-start sm:self-center">
                        {!policy.isDefault && (
                          <button
                            type="button"
                            onClick={() => onSetDefaultPolicy(category.id, policy.id)}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[#5B8267] dark:text-[#7ba989] hover:bg-[#5B8267]/10 transition-colors border border-[#5B8267]/30 whitespace-nowrap"
                            title="Đặt làm chính sách mặc định"
                          >
                            Đặt mặc định
                          </button>
                        )}
                        {category.policies.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeletePolicy(category.id, policy.id)}
                            className="p-1 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors"
                            title="Xóa chính sách này"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Linguistic Immersion Context */}
          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#E8A33D]" />
              Chuẩn hóa phiên âm &amp; hiển thị (DESIGN.md)
            </h4>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 space-y-1.5 leading-relaxed">
              <p>
                • <strong>Khoảng cách dòng Furigana:</strong> Tất cả phụ đề của thể loại này tự động áp dụng khoảng cách dòng tối thiểu <code>line-height &ge; 2.0</code> để tránh đè chữ Furigana lên Kanji.
              </p>
              <p>
                • <strong>Bộ phông chuẩn Nhật Bản:</strong> Hệ thống ưu tiên tải phông chữ <code>Noto Sans JP</code> với hệ phân cấp tỷ lệ vàng (Golden Ratio).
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
            <span>Chỉnh sửa thông tin thể loại</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Category Edit Modal (Only for editing existing category info) ────────────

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

  if (!isOpen || !category) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !nameJa.trim() || !nameVi.trim()) {
      setErrorMsg("Vui lòng điền đầy đủ Mã slug, Tên tiếng Nhật và Tên tiếng Việt.");
      return;
    }
    onSubmit({
      code: code.trim().toLowerCase(),
      nameJa: nameJa.trim(),
      nameVi: nameVi.trim(),
      description: description.trim(),
      badgeColor,
      icon,
      status,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#121920]">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Chỉnh sửa thể loại nội dung
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Cập nhật thông tin định danh và hiển thị cho 「{category.nameJa}」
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Mã định danh (Slug) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white font-mono focus:outline-none focus:border-[#5B8267]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Trạng thái
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "active" | "draft")}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
              >
                <option value="active">Hoạt động (Active)</option>
                <option value="draft">Bản nháp (Draft)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Tên tiếng Nhật (JA) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={nameJa}
                onChange={(e) => setNameJa(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white font-japanese focus:outline-none focus:border-[#5B8267]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Tên tiếng Việt (VI) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={nameVi}
                onChange={(e) => setNameVi(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Mô tả chi tiết thể loại
            </label>
            <RichTextEditor
              value={description}
              onChange={setDescription}
              placeholder="Nhập mô tả chi tiết cho thể loại..."
              minHeight="110px"
              compact
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Màu sắc nhận diện
              </label>
              <div className="flex items-center gap-1.5 flex-wrap">
                {COLOR_PRESETS.map((p) => (
                  <button
                    key={p.hex}
                    type="button"
                    onClick={() => setBadgeColor(p.hex)}
                    className={`w-6 h-6 rounded-full flex items-center justify-center transition-transform ${
                      badgeColor === p.hex ? "scale-110 ring-2 ring-offset-2 ring-slate-400" : "hover:scale-105"
                    }`}
                    style={{ backgroundColor: p.hex }}
                    title={p.name}
                  >
                    {badgeColor === p.hex && <Check className="w-3 h-3 text-white stroke-[3]" />}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Biểu tượng (Emoji)
              </label>
              <div className="flex items-center gap-1.5 flex-wrap">
                {ICON_PRESETS.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setIcon(ic)}
                    className={`w-7 h-7 rounded-lg text-sm flex items-center justify-center transition-all ${
                      icon === ic
                        ? "bg-[#5B8267]/20 border border-[#5B8267] scale-110"
                        : "bg-slate-100 dark:bg-slate-800 border border-transparent hover:bg-slate-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    {ic}
                  </button>
                ))}
              </div>
            </div>
          </div>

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
              Lưu thay đổi
            </button>
          </div>
        </form>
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

                {/* Actions: View Detail, Edit, Delete */}
                <td className="px-4 py-3 text-center whitespace-nowrap">
                  <div className="inline-flex items-center gap-1 whitespace-nowrap">
                    {/* View Detail Button */}
                    <button
                      type="button"
                      onClick={() => onViewDetail(cat)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#5B8267] dark:text-[#7ba989] hover:bg-[#5B8267]/10 transition-colors min-h-[36px] whitespace-nowrap"
                      title="Xem chi tiết & quản lý chính sách"
                    >
                      <Eye className="w-3.5 h-3.5 shrink-0" />
                      <span>Chi tiết</span>
                    </button>

                    {/* Edit Button */}
                    <button
                      type="button"
                      onClick={() => onEdit(cat)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                      title="Chỉnh sửa thể loại"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    {/* Delete Button */}
                    <button
                      type="button"
                      onClick={() => onDelete(cat.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors shrink-0"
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
  const router = useRouter();
  const searchParams = useSearchParams();

  // Loading state
  const [loading, setLoading] = useState(true);

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3800);
  }, []);

  // Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "draft">("all");

  // State data loaded from storage
  const [categories, setCategories] = useState<CategoryWithPolicies[]>([]);

  // Detail Modal state
  const [detailCategory, setDetailCategory] = useState<CategoryWithPolicies | null>(null);

  // Edit Modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryWithPolicies | null>(null);

  // Load categories from storage on mount & handle redirected "created=1"
  useEffect(() => {
    const loaded = loadCategoriesFromStorage();
    setCategories(loaded);
    setLoading(false);

    if (searchParams.get("created") === "1") {
      showToast("✓ Đã khởi tạo thành công thể loại và cấu hình chính sách AI ban đầu!");
      router.replace("/curator/categories");
    }
  }, [searchParams, router, showToast]);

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

  // Handlers for Detail Modal
  const handleOpenDetail = (cat: CategoryWithPolicies) => {
    setDetailCategory(cat);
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

  const handleEditSubmit = (data: Partial<CategoryWithPolicies>) => {
    if (!editingCategory) return;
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
    if (confirm(`Bạn có chắc chắn muốn xóa thể loại 「${cat.nameVi}」?`)) {
      const updated = categories.filter((c) => c.id !== id);
      setCategories(updated);
      saveCategoriesToStorage(updated);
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

        {/* Primary CTA: Navigates to dedicated creation page */}
        <Link
          href="/curator/categories/new"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-sm transition-colors min-h-[44px] self-start sm:self-auto shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm thể loại mới</span>
        </Link>
      </div>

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

      {/* ── Category Detail Modal With Policies (z-50) ── */}
      <CategoryDetailModal
        category={detailCategory}
        onClose={handleCloseDetail}
        onEdit={openEditModal}
        onAddPolicy={handleAddPolicyToCategory}
        onDeletePolicy={handleDeletePolicyFromCategory}
        onSetDefaultPolicy={handleSetDefaultPolicy}
      />

      {/* ── Category Edit Modal (z-50) ── */}
      <CategoryEditModal
        isOpen={isEditModalOpen}
        onClose={closeEditModal}
        onSubmit={handleEditSubmit}
        category={editingCategory}
      />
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
