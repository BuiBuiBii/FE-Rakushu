"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Tag,
  Cpu,
  ArrowLeft,
  Check,
  ChevronRight,
  Home,
  Sparkles,
  AlertCircle,
  Sliders,
  CheckCircle2,
  HelpCircle,
  Layers,
  BookOpen,
} from "lucide-react";
import type { AsrModelType, TokenizerEngine, SplitMode, ProcessingPolicy } from "@/types/curator";
import {
  loadCategoriesFromStorage,
  saveCategoriesToStorage,
  type CategoryWithPolicies,
} from "@/services/curator-categories-data";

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

export default function NewCategoryPage() {
  const router = useRouter();

  // ── Category Fields ──
  const [code, setCode] = useState("");
  const [nameJa, setNameJa] = useState("");
  const [nameVi, setNameVi] = useState("");
  const [description, setDescription] = useState("");
  const [badgeColor, setBadgeColor] = useState("#5B8267");
  const [icon, setIcon] = useState("🎬");
  const [status, setStatus] = useState<"active" | "draft">("active");

  // ── Attached Initial AI Policy Fields ──
  const [policyName, setPolicyName] = useState("");
  const [modelType, setModelType] = useState<AsrModelType>("whisper-large-v3");
  const [temperature, setTemperature] = useState(0.2);
  const [initialPrompt, setInitialPrompt] = useState("");
  const [engine, setEngine] = useState<TokenizerEngine>("ginza-electra");
  const [splitMode, setSplitMode] = useState<SplitMode>("C");
  const [includeFurigana, setIncludeFurigana] = useState(true);
  const [enableRomaji, setEnableRomaji] = useState(false);
  const [slangSensitivity, setSlangSensitivity] = useState<"low" | "medium" | "high">("high");
  const [targetProficiency, setTargetProficiency] = useState<"all" | "N5" | "N4" | "N3" | "N2" | "N1">("all");
  const [knowledgeBases, setKnowledgeBases] = useState<string[]>(["standard", "slang"]);

  // Validation & Submit State
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Auto-generate suggested policy name when category nameVi changes
  useEffect(() => {
    if (nameVi && !policyName) {
      setPolicyName(`${nameVi} Whisper Pipeline`);
    }
  }, [nameVi, policyName]);

  const toggleKb = (kbKey: string) => {
    setKnowledgeBases((prev) =>
      prev.includes(kbKey) ? prev.filter((k) => k !== kbKey) : [...prev, kbKey]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !nameJa.trim() || !nameVi.trim()) {
      setErrorMsg("Vui lòng điền đầy đủ Mã định danh (slug), Tên tiếng Nhật (JA) và Tên tiếng Việt (VI).");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setIsSubmitting(true);

    try {
      const existing = loadCategoriesFromStorage();
      const newCategoryId = `c_${Date.now()}`;
      const newPolicyId = `p_${Date.now()}`;

      const generatedPolicy: ProcessingPolicy = {
        id: newPolicyId,
        name: policyName.trim() || `${nameVi.trim()} Pipeline Mặc định`,
        categoryId: newCategoryId,
        asrConfig: {
          modelType,
          temperature,
          initialPrompt: initialPrompt.trim(),
          noSpeechThreshold: 0.1,
          language: "ja",
        },
        nlpConfig: {
          engine,
          splitMode,
          includeFurigana,
          enableRomaji,
        },
        slangSensitivity,
        targetProficiency,
        isDefault: true,
        status: "active",
      };

      const newCategory: CategoryWithPolicies = {
        id: newCategoryId,
        code: code.trim().toLowerCase(),
        nameJa: nameJa.trim(),
        nameVi: nameVi.trim(),
        description: description.trim(),
        badgeColor,
        icon,
        activePoliciesCount: 1,
        totalVideosCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        status,
        policies: [generatedPolicy],
      };

      saveCategoriesToStorage([newCategory, ...existing]);

      // Navigate back with success indicator
      router.push("/curator/categories?created=1");
    } catch (err) {
      console.error(err);
      setErrorMsg("Đã xảy ra lỗi khi tạo thể loại. Vui lòng thử lại.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full space-y-6 text-slate-800 dark:text-slate-100">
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
        <Link
          href="/curator/categories"
          className="hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors"
        >
          Thể loại nội dung
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          Tạo thể loại mới &amp; Thiết lập đường ống AI
        </span>
      </nav>

      {/* ── Master Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <Link
            href="/curator/categories"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#151f28] transition-colors shrink-0"
            title="Quay lại danh sách"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
              Tạo Thể loại Mới &amp; Cấu hình Pipeline AI
              <span className="text-xs px-2.5 py-0.5 rounded-full font-mono font-medium bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
                All-in-One Creation
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Khai báo thông tin danh mục và thiết lập sẵn sàng chính sách xử lý Whisper &amp; GiNZA để nạp dữ liệu video
            </p>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ── Master Form ── */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* ══════════════════════════════════════════════════════════════════════
            KHỐI 1: THÔNG TIN THỂ LOẠI NỘI DUNG (CATEGORY INFO)
        ══════════════════════════════════════════════════════════════════════ */}
        <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="w-8 h-8 rounded-lg bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center">
              <Tag className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Khối 1: Định danh Thể loại Nội dung (Content Profile)
              </h2>
              <p className="text-xs text-slate-400">
                Tên tiếng Nhật, tiếng Việt, mã định danh và nhận diện thương hiệu
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Mã định danh (Slug) *
              </label>
              <input
                type="text"
                placeholder="anime, drama, vlog, news..."
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white font-mono focus:outline-none focus:border-[#5B8267]"
                required
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                Dùng làm slug URL và tiền tố phân loại video
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Tên tiếng Nhật (JA) *
              </label>
              <input
                type="text"
                placeholder="アニメ, ドラマ, ポッドキャスト..."
                value={nameJa}
                onChange={(e) => setNameJa(e.target.value)}
                className="w-full px-3 py-2 text-xs font-japanese rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Tên tiếng Việt (VI) *
              </label>
              <input
                type="text"
                placeholder="Anime, Phim truyền hình, Vlog..."
                value={nameVi}
                onChange={(e) => setNameVi(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Mô tả chi tiết thể loại
            </label>
            <textarea
              rows={2}
              placeholder="Mô tả phạm vi nội dung, đặc trưng thoại và nhóm đối tượng người học tiếp cận..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
            {/* Color Palette */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Màu sắc nhận diện (Theme Color)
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
                  title="Chọn màu khác"
                />
              </div>
            </div>

            {/* Emoji Icon */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Biểu tượng thể loại (Emoji)
              </label>
              <div className="flex items-center gap-1.5 flex-wrap">
                {ICON_PRESETS.slice(0, 7).map((ic) => (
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
                <input
                  type="text"
                  value={icon}
                  onChange={(e) => setIcon(e.target.value)}
                  className="w-12 px-2 py-1 text-center text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white"
                  title="Nhập emoji tùy chọn"
                />
              </div>
            </div>

            {/* Status */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Trạng thái hoạt động
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "active" | "draft")}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
              >
                <option value="active">Đang hoạt động (Active - Cho phép nạp video)</option>
                <option value="draft">Bản nháp (Draft - Chưa xuất bản)</option>
              </select>
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════════
            KHỐI 2: THIẾT LẬP CHÍNH SÁCH XỬ LÝ AI (AI PIPELINE POLICY)
        ══════════════════════════════════════════════════════════════════════ */}
        <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="w-8 h-8 rounded-lg bg-[#2E90D9]/10 text-[#2E90D9] flex items-center justify-center">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                Khối 2: Đường ống Xử lý AI Mặc định (Attached AI Pipeline)
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#5B8267]/15 text-[#5B8267] font-bold">
                  Sẵn sàng nạp dữ liệu
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Cấu hình mô hình nhận diện giọng nói Whisper và bộ phân tách cú pháp GiNZA cho thể loại này
              </p>
            </div>
          </div>

          {/* Policy Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Tên chính sách xử lý AI *
            </label>
            <input
              type="text"
              placeholder="Ví dụ: Anime Slang Whisper Pipeline"
              value={policyName}
              onChange={(e) => setPolicyName(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
              required
            />
          </div>

          {/* Sub-grid: Whisper ASR vs GiNZA NLP */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-1">
            {/* ASR Config */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 space-y-3">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#5B8267]" />
                Nhận diện giọng nói (Whisper ASR)
              </span>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Mô hình nhận diện (Model Engine)
                </label>
                <select
                  value={modelType}
                  onChange={(e) => setModelType(e.target.value as AsrModelType)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] font-mono"
                >
                  <option value="whisper-large-v3">whisper-large-v3 (Chính xác cao nhất, hỗ trợ tốt tiếng Nhật)</option>
                  <option value="whisper-medium">whisper-medium (Cân bằng tốc độ & độ chuẩn xác)</option>
                  <option value="faster-whisper-japanese">faster-whisper-japanese (Tối ưu tốc độ cao cho Vlog)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Độ sáng tạo (Temperature: {temperature})
                  </label>
                  <input
                    type="range"
                    min={0.0}
                    max={0.5}
                    step={0.05}
                    value={temperature}
                    onChange={(e) => setTemperature(parseFloat(e.target.value))}
                    className="w-full accent-[#5B8267]"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 mt-0.5 font-mono">
                    <span>0.0 (Chính xác)</span>
                    <span>0.5 (Linh hoạt)</span>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Độ nhạy từ lóng (Slang Sensitivity)
                  </label>
                  <select
                    value={slangSensitivity}
                    onChange={(e) => setSlangSensitivity(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
                  >
                    <option value="high">Cao (Bắt cả từ lóng internet, nói tắt)</option>
                    <option value="medium">Trung bình (Khẩu ngữ thông thường)</option>
                    <option value="low">Thấp (Ưu tiên từ vựng từ điển chuẩn)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Câu mồi ngữ cảnh (Initial Prompt cho Whisper)
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: アニメ、若者言葉、口語表現..."
                  value={initialPrompt}
                  onChange={(e) => setInitialPrompt(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-japanese rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
                />
              </div>
            </div>

            {/* NLP Config */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 space-y-3">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#2E90D9]" />
                Phân tích cú pháp &amp; Từ tố (GiNZA NLP)
              </span>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Engine bóc tách cú pháp
                  </label>
                  <select
                    value={engine}
                    onChange={(e) => setEngine(e.target.value as TokenizerEngine)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] font-mono"
                  >
                    <option value="ginza-electra">ginza-electra (Khuyên dùng)</option>
                    <option value="sudachi-py">sudachi-py (Tách từ nhanh)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Chế độ phân đoạn (Split Mode)
                  </label>
                  <select
                    value={splitMode}
                    onChange={(e) => setSplitMode(e.target.value as SplitMode)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] font-mono"
                  >
                    <option value="C">Mode C (Cụm từ ghép dài, dễ học)</option>
                    <option value="B">Mode B (Đoản ngữ vừa phải)</option>
                    <option value="A">Mode A (Từ tố ngắn nhất, chi tiết)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Cấp độ JLPT mục tiêu
                </label>
                <select
                  value={targetProficiency}
                  onChange={(e) => setTargetProficiency(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
                >
                  <option value="all">Tất cả cấp độ (N5 → N1)</option>
                  <option value="N5">JLPT N5 (Sơ cấp)</option>
                  <option value="N4">JLPT N4 (Sơ cấp nâng cao)</option>
                  <option value="N3">JLPT N3 (Trung cấp)</option>
                  <option value="N2">JLPT N2 (Trung cao cấp)</option>
                  <option value="N1">JLPT N1 (Cao cấp thương mại)</option>
                </select>
              </div>

              {/* Toggles */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700/80 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={includeFurigana}
                    onChange={(e) => setIncludeFurigana(e.target.checked)}
                    className="w-4 h-4 accent-[#5B8267] rounded cursor-pointer"
                  />
                  <span>Tự động sinh Furigana trên chữ Hán Kanji (Khuyên dùng)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={enableRomaji}
                    onChange={(e) => setEnableRomaji(e.target.checked)}
                    className="w-4 h-4 accent-[#5B8267] rounded cursor-pointer"
                  />
                  <span>Kèm theo phiên âm chữ Latin (Romaji)</span>
                </label>
              </div>
            </div>
          </div>

          {/* Knowledge Bases Preference */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Kho tri thức từ vựng ưu tiên tra cứu (Knowledge Bases Mapping)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: "standard", label: "Từ vựng chuẩn & Giáo trình", desc: "15,200 từ vựng cốt lõi" },
                { id: "slang", label: "Tiếng lóng Gen Z & Giới trẻ", desc: "1,840 mục từ khẩu ngữ" },
                { id: "business", label: "Kính ngữ Keigo Doanh nghiệp", desc: "3,120 mẫu đàm phán" },
              ].map((kb) => {
                const isChecked = knowledgeBases.includes(kb.id);
                return (
                  <div
                    key={kb.id}
                    onClick={() => toggleKb(kb.id)}
                    className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-2.5 ${
                      isChecked
                        ? "bg-[#5B8267]/10 border-[#5B8267]/40 ring-1 ring-[#5B8267]/20"
                        : "bg-slate-50 dark:bg-[#0e161e] border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {}}
                      className="w-4 h-4 accent-[#5B8267] rounded mt-0.5 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                        {kb.label}
                      </span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        {kb.desc}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── Form Actions Footer ── */}
        <div className="flex items-center justify-between p-5 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800">
          <Link
            href="/curator/categories"
            className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors min-h-[44px] inline-flex items-center"
          >
            Hủy bỏ
          </Link>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-md shadow-[#5B8267]/20 transition-all min-h-[44px] disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isSubmitting ? "Đang khởi tạo..." : "Lưu & Khởi tạo Thể loại Mới"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
