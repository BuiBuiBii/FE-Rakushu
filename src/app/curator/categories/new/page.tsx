"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Tag,
  Cpu,
  ArrowLeft,
  Check,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Home,
  Sparkles,
  AlertCircle,
  Sliders,
  CheckCircle2,
  Layers,
  BookOpen,
  Volume2,
  Wand2,
  Film,
  Info,
} from "lucide-react";
import type { AsrModelType, TokenizerEngine, SplitMode, ProcessingPolicy } from "@/types/curator";
import {
  loadCategoriesFromStorage,
  saveCategoriesToStorage,
  type CategoryWithPolicies,
} from "@/services/curator-categories-data";
import { contentCategoryApi } from "@/api";
import {
  validateCreateCategory,
  type CategoryFormErrors,
  type CreateContentCategoryRequest,
} from "@/types/content-category";
import { RichTextEditor } from "@/components/ui/rich-text-editor";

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

const ICON_PRESETS = [
  "🎬", "📺", "📹", "💼", "🏯", "🌸", "🎮", "📚", "🎙️", "🍜", "📻", "🍵", "🎌", "✈️"
];

// Prompt Presets for Whisper ASR
const PROMPT_PRESETS = [
  {
    label: "🎬 Anime & Seiyuu",
    prompt: "アニメ、セリフ、声優、若者言葉、感情表現、日常会話",
  },
  {
    label: "📺 Tin tức & Thời sự",
    prompt: "NHKニュース、時事問題、標準語、公的発表、経済論説",
  },
  {
    label: "📹 Vlog & Đời sống",
    prompt: "日常会話、東京散策、グルメ、カジュアル、街歩き、口語",
  },
  {
    label: "💼 Thương mại & Keigo",
    prompt: "ビジネス敬語、商談、御社、謙譲語、尊敬語、丁寧語",
  },
  {
    label: "🏯 Văn hóa truyền thống",
    prompt: "茶道、歴史、伝統文化、古典、歌舞伎、日本文化",
  },
];

// Linguistic Domains
const LINGUISTIC_DOMAINS = [
  { id: "casual", label: "Đời sống & Khẩu ngữ tự nhiên", desc: "Nói tắt, tiếng lóng, khẩu ngữ thân mật" },
  { id: "media", label: "Phim ảnh & Văn hóa đại chúng", desc: "Anime, điện ảnh, phỏng vấn nghệ sĩ" },
  { id: "formal", label: "Tin tức & Tiếng Nhật chuẩn mực", desc: "Hyojungo, đài truyền hình, chính luận" },
  { id: "business", label: "Công sở & Kính ngữ Keigo", desc: "Đàm phán, email, văn hóa doanh nghiệp" },
];

export default function NewCategoryPage() {
  const router = useRouter();

  // ── Category Core Fields ──
  const [code, setCode] = useState("");
  const [nameJa, setNameJa] = useState("");
  const [nameVi, setNameVi] = useState("");
  const [description, setDescription] = useState("");
  const [badgeColor, setBadgeColor] = useState("#5B8267");
  const [icon, setIcon] = useState("🎬");
  const [status, setStatus] = useState<"active" | "draft">("active");
  const [linguisticDomain, setLinguisticDomain] = useState("media");

  // ── Attached Initial AI Policy Fields ──
  const [policyName, setPolicyName] = useState("");
  const [modelType, setModelType] = useState<AsrModelType>("whisper-large-v3");
  const [temperature, setTemperature] = useState(0.2);
  const [initialPrompt, setInitialPrompt] = useState("");
  const [noSpeechThreshold, setNoSpeechThreshold] = useState(0.1);
  const [engine, setEngine] = useState<TokenizerEngine>("ginza-electra");
  const [splitMode, setSplitMode] = useState<SplitMode>("C");
  const [includeFurigana, setIncludeFurigana] = useState(true);
  const [enableRomaji, setEnableRomaji] = useState(false);
  const [slangSensitivity, setSlangSensitivity] = useState<"low" | "medium" | "high">("high");
  const [targetProficiency, setTargetProficiency] = useState<"all" | "N5" | "N4" | "N3" | "N2" | "N1">("all");
  const [knowledgeBases, setKnowledgeBases] = useState<string[]>(["standard", "slang"]);
  const [isAdvancedExpanded, setIsAdvancedExpanded] = useState(false);

  // Additional Core Fields for API
  const [displayOrder, setDisplayOrder] = useState<number>(0);

  // Validation & Submit State
  const [fieldErrors, setFieldErrors] = useState<CategoryFormErrors>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Auto-generate suggested policy name and slug when nameVi changes
  useEffect(() => {
    if (nameVi && !policyName) {
      setPolicyName(`${nameVi} Whisper Pipeline`);
    }
  }, [nameVi, policyName]);

  const handleAutoSlug = () => {
    if (!nameVi) return;
    const ascii = nameVi
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    setCode(ascii);
  };

  const applyPromptPreset = (promptText: string) => {
    setInitialPrompt(promptText);
  };

  const toggleKb = (kbKey: string) => {
    setKnowledgeBases((prev) =>
      prev.includes(kbKey) ? prev.filter((k) => k !== kbKey) : [...prev, kbKey]
    );
  };

  // Readiness checklist
  const isSlugValid = code.trim().length >= 2;
  const isNameJaValid = nameJa.trim().length >= 1;
  const isNameViValid = nameVi.trim().length >= 1;
  const isPolicyNameValid = (policyName.trim() || nameVi.trim()).length >= 1;
  const isReadyToSubmit = isSlugValid && isNameJaValid && isNameViValid;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const payload: CreateContentCategoryRequest = {
      slug: code.trim().toLowerCase(),
      code: code.trim().toLowerCase(),
      name: nameVi.trim(),
      japaneseName: nameJa.trim(),
      displayOrder: Number(displayOrder) || 0,
      themeColor: badgeColor,
      isActive: status === "active",
      description: description.trim(),
    };

    // Client-side validation
    const validation = validateCreateCategory(payload);
    if (!validation.isValid) {
      setFieldErrors(validation.errors);
      setErrorMsg("Vui lòng kiểm tra lại các trường dữ liệu bị lỗi bên dưới.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      // 1. Call POST /api/content-categories
      const createdCategory = await contentCategoryApi.create(payload);

      // 2. Prepare linked local policy configuration
      const existing = loadCategoriesFromStorage();
      const categoryId = createdCategory.id || `c_${Date.now()}`;
      const newPolicyId = `p_${Date.now()}`;

      const generatedPolicy: ProcessingPolicy = {
        id: newPolicyId,
        name: policyName.trim() || `${nameVi.trim()} Pipeline Mặc định`,
        categoryId: categoryId,
        asrConfig: {
          modelType,
          temperature,
          initialPrompt: initialPrompt.trim(),
          noSpeechThreshold,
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
        id: categoryId,
        code: createdCategory.code || payload.code,
        nameJa: createdCategory.japaneseName || payload.japaneseName,
        nameVi: createdCategory.name || payload.name,
        description: createdCategory.description ?? payload.description ?? "",
        badgeColor: createdCategory.themeColor || badgeColor,
        icon,
        activePoliciesCount: 1,
        totalVideosCount: 0,
        createdAt: createdCategory.createdAt || new Date().toISOString(),
        updatedAt: createdCategory.updatedAt || new Date().toISOString(),
        status: createdCategory.isActive ? "active" : "draft",
        policies: [generatedPolicy],
      };

      // 3. Cache in local storage
      saveCategoriesToStorage([newCategory, ...existing]);

      // 4. Redirect with success query parameter
      router.push("/curator/categories?created=1");
    } catch (err: unknown) {
      console.error("POST /api/content-categories failed:", err);
      const axiosError = err as {
        response?: {
          data?: {
            message?: string;
            title?: string;
            errors?: Record<string, string[] | string>;
          };
        };
      };

      const serverErrors = axiosError?.response?.data?.errors;
      if (serverErrors && typeof serverErrors === "object") {
        const mappedErrors: CategoryFormErrors = {};
        for (const [key, value] of Object.entries(serverErrors)) {
          const lowerKey = key.toLowerCase();
          const msg = Array.isArray(value) ? value.join(", ") : String(value);
          if (lowerKey.includes("code")) mappedErrors.code = msg;
          else if (lowerKey.includes("slug")) mappedErrors.slug = msg;
          else if (lowerKey.includes("japanese")) mappedErrors.japaneseName = msg;
          else if (lowerKey.includes("name")) mappedErrors.name = msg;
          else if (lowerKey.includes("display")) mappedErrors.displayOrder = msg;
          else if (lowerKey.includes("color") || lowerKey.includes("theme")) mappedErrors.themeColor = msg;
          else if (lowerKey.includes("desc")) mappedErrors.description = msg;
        }
        setFieldErrors(mappedErrors);
      }

      const serverMsg =
        axiosError?.response?.data?.message ||
        axiosError?.response?.data?.title ||
        "Đã xảy ra lỗi khi tạo thể loại trên máy chủ. Vui lòng kiểm tra lại thông tin.";
      setErrorMsg(serverMsg);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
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
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#151f28] transition-colors shrink-0"
            title="Quay lại danh mục thể loại"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
              Tạo Thể loại Mới &amp; Thiết lập Pipeline AI
              <span className="text-xs px-2.5 py-0.5 rounded-full font-mono font-medium bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
                Linguistic Setup
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Định danh danh mục nội dung và gắn kèm chính sách AI (Whisper &amp; GiNZA) để tự động hóa xử lý video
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

      {/* ── 2-Column Responsive Layout ── */}
      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* ════════════════════════════════════════════════════════════════════
              CỘT TRÁI (8 / 12): CÁC BƯỚC THIẾT LẬP CHI TIẾT
          ════════════════════════════════════════════════════════════════════ */}
          <div className="lg:col-span-8 space-y-6">
            {/* ── KHỐI 1: ĐỊNH DANH THỂ LOẠI NỘI DUNG ── */}
            <section className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center font-bold text-sm">
                    1
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Hồ sơ Thể loại Nội dung (Content Profile)
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Định danh chuẩn mực, tên tiếng Nhật Noto Sans JP và nhận diện màu sắc
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-mono text-slate-400">Bắt buộc</span>
              </div>

              {/* Tên & Slug Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Mã định danh (Slug / Code) <span className="text-red-500">*</span>
                    </label>
                    {nameVi && !code && (
                      <button
                        type="button"
                        onClick={handleAutoSlug}
                        className="text-[10px] text-[#5B8267] hover:underline flex items-center gap-0.5"
                      >
                        <Wand2 className="w-3 h-3" />
                        Gợi ý
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    placeholder="ví dụ: anime, news, vlog..."
                    value={code}
                    onChange={(e) => {
                      setCode(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""));
                      if (fieldErrors.code) {
                        setFieldErrors((prev) => ({ ...prev, code: undefined }));
                      }
                    }}
                    className={`w-full px-3 py-2 text-xs rounded-xl border ${
                      fieldErrors.code
                        ? "border-red-400 dark:border-red-500 focus:ring-red-400/20"
                        : "border-slate-200 dark:border-slate-700 focus:ring-[#5B8267]/20 focus:border-[#5B8267]"
                    } bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-2`}
                    required
                  />
                  {fieldErrors.code ? (
                    <span className="text-[10px] text-red-500 mt-1 block font-medium">
                      {fieldErrors.code}
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      Dùng làm tiền tố phân loại video: #{code || "slug"}
                    </span>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tên tiếng Nhật (JA) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="ví dụ: アニメ, ニュース..."
                    value={nameJa}
                    onChange={(e) => {
                      setNameJa(e.target.value);
                      if (fieldErrors.japaneseName) {
                        setFieldErrors((prev) => ({ ...prev, japaneseName: undefined }));
                      }
                    }}
                    className={`w-full px-3 py-2 text-xs font-japanese rounded-xl border ${
                      fieldErrors.japaneseName
                        ? "border-red-400 dark:border-red-500 focus:ring-red-400/20"
                        : "border-slate-200 dark:border-slate-700 focus:ring-[#5B8267]/20 focus:border-[#5B8267]"
                    } bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:ring-2`}
                    required
                  />
                  {fieldErrors.japaneseName ? (
                    <span className="text-[10px] text-red-500 mt-1 block font-medium">
                      {fieldErrors.japaneseName}
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      Font Noto Sans JP, hiển thị cho học viên
                    </span>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tên tiếng Việt (VI) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="ví dụ: Anime & Hoạt họa..."
                    value={nameVi}
                    onChange={(e) => {
                      setNameVi(e.target.value);
                      if (fieldErrors.name) {
                        setFieldErrors((prev) => ({ ...prev, name: undefined }));
                      }
                    }}
                    className={`w-full px-3 py-2 text-xs rounded-xl border ${
                      fieldErrors.name
                        ? "border-red-400 dark:border-red-500 focus:ring-red-400/20"
                        : "border-slate-200 dark:border-slate-700 focus:ring-[#5B8267]/20 focus:border-[#5B8267]"
                    } bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:ring-2`}
                    required
                  />
                  {fieldErrors.name ? (
                    <span className="text-[10px] text-red-500 mt-1 block font-medium">
                      {fieldErrors.name}
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      Tên hiển thị trên menu &amp; trang quản trị
                    </span>
                  )}
                </div>
              </div>

              {/* Nhóm bối cảnh ngôn ngữ học (Linguistic Domain) */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Đặc trưng bối cảnh giao tiếp (Linguistic Domain)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {LINGUISTIC_DOMAINS.map((domain) => {
                    const isSelected = linguisticDomain === domain.id;
                    return (
                      <div
                        key={domain.id}
                        onClick={() => setLinguisticDomain(domain.id)}
                        className={`p-3 rounded-xl border cursor-pointer transition-all ${
                          isSelected
                            ? "bg-[#5B8267]/10 border-[#5B8267]/50 ring-1 ring-[#5B8267]/30"
                            : "bg-slate-50 dark:bg-[#0e161e] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                            {domain.label}
                          </span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#5B8267]" />}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">{domain.desc}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Mô tả chi tiết thể loại */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Mô tả chi tiết thể loại &amp; hướng dẫn người học
                </label>
                <RichTextEditor
                  value={description}
                  onChange={setDescription}
                  placeholder="Mô tả phạm vi nội dung, phong cách ngôn ngữ, văn hóa bối cảnh và đối tượng người học..."
                  minHeight="100px"
                />
              </div>

              {/* Theme Color, Emoji & Status */}
              {/* Theme Color, Emoji, Display Order & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
                {/* Color Palette (Theme Color) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Màu sắc nhận diện (Theme Color)
                  </label>
                  <div className="flex items-center gap-2 flex-wrap">
                    {COLOR_PRESETS.map((p) => (
                      <button
                        key={p.hex}
                        type="button"
                        onClick={() => {
                          setBadgeColor(p.hex);
                          if (fieldErrors.themeColor) {
                            setFieldErrors((prev) => ({ ...prev, themeColor: undefined }));
                          }
                        }}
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
                      onChange={(e) => {
                        setBadgeColor(e.target.value);
                        if (fieldErrors.themeColor) {
                          setFieldErrors((prev) => ({ ...prev, themeColor: undefined }));
                        }
                      }}
                      className="w-7 h-7 rounded-full p-0 border-0 cursor-pointer overflow-hidden bg-transparent"
                      title="Tùy chọn mã màu khác"
                    />
                  </div>
                  {fieldErrors.themeColor && (
                    <span className="text-[10px] text-red-500 mt-1 block font-medium">
                      {fieldErrors.themeColor}
                    </span>
                  )}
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

                {/* Display Order */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Thứ tự hiển thị (Order)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={displayOrder}
                    onChange={(e) => {
                      setDisplayOrder(parseInt(e.target.value) || 0);
                      if (fieldErrors.displayOrder) {
                        setFieldErrors((prev) => ({ ...prev, displayOrder: undefined }));
                      }
                    }}
                    className={`w-full px-3 py-2 text-xs rounded-xl border ${
                      fieldErrors.displayOrder
                        ? "border-red-400 dark:border-red-500 focus:ring-red-400/20"
                        : "border-slate-200 dark:border-slate-700 focus:ring-[#5B8267]/20 focus:border-[#5B8267]"
                    } bg-slate-50 dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2`}
                  />
                  {fieldErrors.displayOrder ? (
                    <span className="text-[10px] text-red-500 mt-1 block font-medium">
                      {fieldErrors.displayOrder}
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      0 là ưu tiên cao nhất
                    </span>
                  )}
                </div>

                {/* Status */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Trạng thái ban đầu
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as "active" | "draft")}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
                  >
                    <option value="active">Hoạt động (Active - Cho phép nạp video)</option>
                    <option value="draft">Bản nháp (Draft - Chưa xuất bản)</option>
                  </select>
                </div>
              </div>
            </section>

            {/* ── KHỐI 2: CẤU HÌNH ĐƯỜNG ỐNG AI & NGÔN NGỮ (MỞ RỘNG / TÙY CHỌN) ── */}
            <section className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5 transition-all">
              {/* Header Khối 2 với nút Thu gọn / Mở rộng */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#2E90D9]/10 text-[#2E90D9] flex items-center justify-center font-bold text-sm shrink-0">
                    2
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                      Cấu hình Đường ống AI &amp; Ngôn ngữ
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 font-medium">
                        Phần mở rộng (Tùy chọn)
                      </span>
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Whisper ASR, GiNZA NLP, Furigana &amp; Bản đồ Kho tri thức từ điển
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsAdvancedExpanded(!isAdvancedExpanded)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors self-start sm:self-auto cursor-pointer"
                >
                  <Sliders className="w-3.5 h-3.5 text-[#5B8267]" />
                  <span>{isAdvancedExpanded ? "Thu gọn tùy chọn" : "Mở rộng tùy chọn AI"}</span>
                  {isAdvancedExpanded ? (
                    <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </button>
              </div>

              {/* Khi ĐANG THU GỌN: Hiển thị tóm tắt cấu hình mặc định tối ưu */}
              {!isAdvancedExpanded ? (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-dashed border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <Sparkles className="w-4 h-4 text-[#5B8267] shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        Hệ thống đã nạp sẵn cấu hình AI tối ưu tự động (Khuyên dùng)
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        Bạn không cần tinh chỉnh thêm trừ khi có yêu cầu đặc thù. Chỉ cần điền thông tin ở{" "}
                        <span className="font-semibold text-slate-700 dark:text-slate-300">Phần 1</span> là có thể lưu và khởi tạo thể loại ngay lập tức.
                      </p>
                    </div>
                  </div>

                  {/* Grid tóm tắt các thông số mặc định */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    <div className="p-2.5 rounded-lg bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] text-slate-400 block font-mono">1. Whisper ASR</span>
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate block mt-0.5" title={modelType}>
                        {modelType.replace("whisper-", "")}
                      </span>
                      <span className="text-[10px] text-[#5B8267] font-mono block">T: {temperature.toFixed(2)}</span>
                    </div>

                    <div className="p-2.5 rounded-lg bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] text-slate-400 block font-mono">2. GiNZA NLP</span>
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate block mt-0.5" title={engine}>
                        {engine}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono block">Mode {splitMode}</span>
                    </div>

                    <div className="p-2.5 rounded-lg bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] text-slate-400 block font-mono">3. Furigana &amp; Lóng</span>
                      <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 block mt-0.5">
                        {includeFurigana ? "Furigana Bật" : "Tắt"}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block">Lóng: {slangSensitivity}</span>
                    </div>

                    <div className="p-2.5 rounded-lg bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] text-slate-400 block font-mono">4. Kho Tri thức</span>
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block mt-0.5">
                        {knowledgeBases.length} bộ từ điển
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block">Chuẩn &amp; Lóng</span>
                    </div>
                  </div>

                  <div className="pt-1 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400 truncate max-w-[280px]">
                      Chính sách: <span className="font-mono text-slate-600 dark:text-slate-300">{policyName || `${nameVi || "Thể loại"} Whisper Pipeline`}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsAdvancedExpanded(true)}
                      className="text-xs font-medium text-[#5B8267] hover:underline flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <span>Tùy chỉnh thông số này</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                /* Khi MỞ RỘNG: Hiển thị 3 khối con (Whisper, GiNZA, Kho tri thức) */
                <div className="space-y-6 pt-2">
                  {/* ── Sub-khối 2.1: Whisper ASR ── */}
                  <div className="p-4 sm:p-5 rounded-xl bg-slate-50/60 dark:bg-[#0e161e]/60 border border-slate-200 dark:border-slate-800 space-y-4">
                    <div className="flex items-center gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                      <div className="w-6 h-6 rounded-md bg-[#2E90D9]/10 text-[#2E90D9] flex items-center justify-center font-bold text-xs">
                        2.1
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                          Đường ống Nhận diện Giọng nói (Whisper ASR Pipeline)
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Cấu hình Whisper trích xuất audio thành phụ đề tiếng Nhật chính xác theo bối cảnh
                        </p>
                      </div>
                    </div>

                    {/* Tên chính sách */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Tên chính sách xử lý AI
                      </label>
                      <input
                        type="text"
                        placeholder="Ví dụ: Anime Slang Whisper Pipeline"
                        value={policyName}
                        onChange={(e) => setPolicyName(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:border-[#5B8267]"
                      />
                    </div>

                    {/* Model & Temperature */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Mô hình nhận diện (Model Engine)
                        </label>
                        <select
                          value={modelType}
                          onChange={(e) => setModelType(e.target.value as AsrModelType)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] font-mono"
                        >
                          <option value="whisper-large-v3">whisper-large-v3 (Độ chính xác cao nhất - Khuyên dùng)</option>
                          <option value="whisper-medium">whisper-medium (Cân bằng tốc độ &amp; tài nguyên)</option>
                          <option value="faster-whisper-japanese">faster-whisper-japanese (Tối ưu độ trễ thấp cho Vlog)</option>
                        </select>
                        <span className="text-[10px] text-slate-400 mt-1 block">
                          Model Whisper Large v3 hỗ trợ bóc tách phụ đề đa ngữ điệu và phát âm nhanh
                        </span>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Nhiệt độ giải mã (Temperature)
                          </label>
                          <span className="text-xs font-mono font-bold text-[#5B8267]">
                            {temperature.toFixed(2)}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.0}
                          max={0.5}
                          step={0.05}
                          value={temperature}
                          onChange={(e) => setTemperature(parseFloat(e.target.value))}
                          className="w-full accent-[#5B8267] cursor-pointer"
                        />
                        <div className="flex justify-between text-[10px] text-slate-400 mt-0.5 font-mono">
                          <span>0.0 (Chuẩn mực NHK)</span>
                          <span className="text-[#5B8267] font-semibold">0.2 (Cân bằng)</span>
                          <span>0.5 (Khẩu ngữ biến âm)</span>
                        </div>
                      </div>
                    </div>

                    {/* Initial Prompt với Presets Bar */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Câu mồi ngữ cảnh cho Whisper (Initial Prompt)
                        </label>
                        <span className="text-[11px] text-slate-400">Chọn mẫu nhanh:</span>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        {PROMPT_PRESETS.map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => applyPromptPreset(preset.prompt)}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-white dark:bg-[#151f28] hover:bg-[#5B8267]/15 hover:text-[#5B8267] dark:hover:text-[#7ba989] text-slate-700 dark:text-slate-300 transition-colors border border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/30"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>

                      <input
                        type="text"
                        placeholder="ví dụ: アニメ、若者言葉、日常会話、感情表現..."
                        value={initialPrompt}
                        onChange={(e) => setInitialPrompt(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-japanese rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:border-[#5B8267]"
                      />
                      <span className="text-[10px] text-slate-400 block">
                        Prompt mồi giúp Whisper định hướng từ vựng chuyên ngành và giảm thiểu nhận diện sai Kanji
                      </span>
                    </div>
                  </div>

                  {/* ── Sub-khối 2.2: GiNZA NLP & Furigana ── */}
                  <div className="p-4 sm:p-5 rounded-xl bg-slate-50/60 dark:bg-[#0e161e]/60 border border-slate-200 dark:border-slate-800 space-y-4">
                    <div className="flex items-center gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                      <div className="w-6 h-6 rounded-md bg-[#E8A33D]/10 text-[#E8A33D] flex items-center justify-center font-bold text-xs">
                        2.2
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                          Phân tích Cú pháp GiNZA NLP &amp; Phiên âm Furigana
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Bóc tách từ tố Bunsetsu, tự động sinh Furigana và kiểm soát độ nhạy từ lóng
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Bộ phân tích từ tố NLP
                        </label>
                        <select
                          value={engine}
                          onChange={(e) => setEngine(e.target.value as TokenizerEngine)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] font-mono"
                        >
                          <option value="ginza-electra">ginza-electra (Khuyên dùng - SpaCy Universal Dependencies)</option>
                          <option value="sudachi-py">sudachi-py (Tách từ tốc độ cao với từ điển đa tầng)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Chế độ phân đoạn Bunsetsu (Split Mode)
                        </label>
                        <select
                          value={splitMode}
                          onChange={(e) => setSplitMode(e.target.value as SplitMode)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] font-mono"
                        >
                          <option value="C">Mode C (Cụm từ vựng ghép hoàn chỉnh - Khuyên dùng)</option>
                          <option value="B">Mode B (Đoản ngữ vừa phải)</option>
                          <option value="A">Mode A (Từ tố ngắn nhất, phân tách chi tiết từng Kanji)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Độ nhạy bắt từ lóng (Slang Sensitivity)
                        </label>
                        <select
                          value={slangSensitivity}
                          onChange={(e) => setSlangSensitivity(e.target.value as any)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
                        >
                          <option value="high">Cao (Bắt nhạy từ lóng Gen Z, nói tắt, tiếng lóng internet)</option>
                          <option value="medium">Trung bình (Hội thoại đời thường)</option>
                          <option value="low">Thấp (Ưu tiên từ vựng từ điển chuẩn Hyojungo)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Trình độ JLPT mục tiêu
                        </label>
                        <select
                          value={targetProficiency}
                          onChange={(e) => setTargetProficiency(e.target.value as any)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
                        >
                          <option value="all">Tất cả trình độ (Mọi đối tượng người học)</option>
                          <option value="N5">JLPT N5 (Sơ cấp)</option>
                          <option value="N4">JLPT N4 (Sơ trung cấp)</option>
                          <option value="N3">JLPT N3 (Trung cấp)</option>
                          <option value="N2">JLPT N2 (Trung cao cấp)</option>
                          <option value="N1">JLPT N1 (Cao cấp chuyên sâu)</option>
                        </select>
                      </div>
                    </div>

                    {/* Toggles Furigana & Romaji */}
                    <div className="p-3.5 rounded-xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 space-y-2.5">
                      <label className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-slate-800 dark:text-slate-200">
                        <input
                          type="checkbox"
                          checked={includeFurigana}
                          onChange={(e) => setIncludeFurigana(e.target.checked)}
                          className="w-4 h-4 accent-[#5B8267] rounded cursor-pointer"
                        />
                        <span>Tự động sinh Furigana trên Kanji</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                          line-height &ge; 2.0
                        </span>
                      </label>
                      <p className="text-[11px] text-slate-400 pl-6.5">
                        Tuân thủ quy chuẩn DESIGN.md: khoảng cách dòng tối thiểu 2.0 đảm bảo Furigana không đè lên chữ dòng trên.
                      </p>

                      <label className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-slate-800 dark:text-slate-200 pt-1">
                        <input
                          type="checkbox"
                          checked={enableRomaji}
                          onChange={(e) => setEnableRomaji(e.target.checked)}
                          className="w-4 h-4 accent-[#5B8267] rounded cursor-pointer"
                        />
                        <span>Kèm theo phiên âm Romaji (Chữ Latin)</span>
                      </label>
                    </div>
                  </div>

                  {/* ── Sub-khối 2.3: Kho Tri thức Từ điển ── */}
                  <div className="p-4 sm:p-5 rounded-xl bg-slate-50/60 dark:bg-[#0e161e]/60 border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                      <div className="w-6 h-6 rounded-md bg-[#7C3AED]/10 text-[#7C3AED] flex items-center justify-center font-bold text-xs">
                        2.3
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                          Bản đồ Kho Tri thức Ưu tiên (Knowledge Base Mapping)
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Chọn các nguồn từ điển được ưu tiên tra cứu tự động khi bóc tách từ vựng
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {[
                        { id: "standard", label: "Từ điển chuẩn & Giáo trình", desc: "15,200 từ vựng cốt lõi (Minna, Genki)" },
                        { id: "slang", label: "Từ lóng Gen Z & Giới trẻ", desc: "1,840 mục từ khẩu ngữ & văn hóa mạng" },
                        { id: "business", label: "Kính ngữ Keigo Doanh nghiệp", desc: "3,120 mẫu đàm phán & email công sở" },
                      ].map((kb) => {
                        const isChecked = knowledgeBases.includes(kb.id);
                        return (
                          <div
                            key={kb.id}
                            onClick={() => toggleKb(kb.id)}
                            className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-2.5 ${
                              isChecked
                                ? "bg-[#5B8267]/10 border-[#5B8267]/50 ring-1 ring-[#5B8267]/20"
                                : "bg-white dark:bg-[#151f28] border-slate-200 dark:border-slate-800"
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
                              <span className="text-[10px] text-slate-400 block mt-0.5 leading-relaxed">
                                {kb.desc}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Nút Thu gọn cuối phần mở rộng */}
                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setIsAdvancedExpanded(false)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                      <span>Thu gọn phần mở rộng AI</span>
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* ════════════════════════════════════════════════════════════════════
              CỘT PHẢI (4 / 12, STICKY): XEM TRƯỚC THỜI GIAN THỰC & HÀNH ĐỘNG
          ════════════════════════════════════════════════════════════════════ */}
          <div className="lg:col-span-4 sticky top-6 self-start space-y-4">
            {/* ── Thẻ Mô Phỏng Trực Quan ── */}
            <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              {/* Header Banner Color */}
              <div
                className="h-16 w-full relative transition-colors p-4 flex items-center justify-between"
                style={{ backgroundColor: `${badgeColor}22` }}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-xl border shadow-2xs"
                  style={{
                    backgroundColor: `${badgeColor}33`,
                    borderColor: `${badgeColor}66`,
                  }}
                >
                  {icon}
                </div>
                <span
                  className="px-2.5 py-1 rounded-md text-[11px] font-mono font-bold text-white shadow-xs"
                  style={{ backgroundColor: badgeColor }}
                >
                  #{code || "slug"}
                </span>
              </div>

              <div className="p-5 space-y-4">
                {/* Tên JA & VI */}
                <div>
                  <h3 className="font-japanese font-bold text-lg text-slate-900 dark:text-white">
                    {nameJa || "日本語カテゴリ名"}
                  </h3>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                    {nameVi || "Tên tiếng Việt thể loại"}
                  </p>
                </div>

                {/* Live Subtitle Simulation Box (DESIGN.md) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Volume2 className="w-3.5 h-3.5 text-[#5B8267]" />
                      Mô phỏng phụ đề học tập
                    </span>
                    <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                      DESIGN.md standard
                    </span>
                  </div>

                  <div className="rounded-xl p-3.5 bg-slate-900 text-white border border-slate-800 text-center space-y-1.5">
                    {/* Japanese text with Furigana line */}
                    <div className="font-japanese text-sm sm:text-base leading-[2.4] font-medium tracking-normal text-white">
                      {includeFurigana ? (
                        <>
                          <ruby className="ruby-base">
                            最近<rt className="text-[10px] text-slate-400 select-none">さいきん</rt>
                          </ruby>
                          の
                          <ruby className="ruby-base">
                            若者<rt className="text-[10px] text-slate-400 select-none">わかもの</rt>
                          </ruby>
                          は
                          <ruby className="ruby-base">
                            超<rt className="text-[10px] text-slate-400 select-none">ちょう</rt>
                          </ruby>
                          <ruby className="ruby-base">
                            面白<rt className="text-[10px] text-slate-400 select-none">おもしろ</rt>
                          </ruby>
                          い！
                        </>
                      ) : (
                        "最近の若者は超面白い！"
                      )}
                    </div>

                    {/* Romaji if enabled */}
                    {enableRomaji && (
                      <div className="text-[11px] text-[#E8A33D] font-mono">
                        saikin no wakamono wa chou omoshiroi!
                      </div>
                    )}

                    {/* Vietnamese Translation */}
                    <div className="text-[11px] text-slate-300 font-normal pt-1 border-t border-slate-800">
                      Giới trẻ dạo gần đây cực kỳ thú vị!
                    </div>
                  </div>
                </div>

                {/* Pipeline Summary Chips */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 space-y-2">
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block">
                    Đường ống AI gắn kèm:
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-mono">
                    <span className="px-2 py-0.5 rounded bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                      ASR: {modelType.replace("whisper-", "")} (T:{temperature})
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                      NLP: {engine} ({splitMode})
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                      Lóng: {slangSensitivity}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                      JLPT: {targetProficiency}
                    </span>
                  </div>
                </div>

                {/* Checklist sẵn sàng */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">
                    Điều kiện khởi tạo:
                  </span>
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center gap-2">
                      <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${
                        isSlugValid ? "bg-emerald-500 text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-500"
                      }`}>
                        ✓
                      </span>
                      <span className={isSlugValid ? "text-slate-700 dark:text-slate-300" : "text-slate-400"}>
                        Mã định danh slug (Phần 1)
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${
                        isNameJaValid ? "bg-emerald-500 text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-500"
                      }`}>
                        ✓
                      </span>
                      <span className={isNameJaValid ? "text-slate-700 dark:text-slate-300" : "text-slate-400"}>
                        Tên tiếng Nhật JA (Phần 1)
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${
                        isNameViValid ? "bg-emerald-500 text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-500"
                      }`}>
                        ✓
                      </span>
                      <span className={isNameViValid ? "text-slate-700 dark:text-slate-300" : "text-slate-400"}>
                        Tên tiếng Việt VI (Phần 1)
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full flex items-center justify-center text-[10px] bg-emerald-500 text-white">
                        ✓
                      </span>
                      <span className="text-slate-700 dark:text-slate-300">
                        Đường ống AI (Tự động kích hoạt)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Primary Action Button */}
                <div className="space-y-2 pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting || !isReadyToSubmit}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-md shadow-[#5B8267]/20 transition-all min-h-[44px] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isSubmitting ? "Đang xử lý..." : "Lưu & Khởi tạo Thể loại"}</span>
                  </button>

                  <Link
                    href="/curator/categories"
                    className="w-full inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors min-h-[44px]"
                  >
                    Hủy bỏ &amp; Quay lại
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
