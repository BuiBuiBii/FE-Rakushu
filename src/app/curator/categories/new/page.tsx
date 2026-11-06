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
          Tạo thể loại mới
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
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Tạo thể loại mới
            </h1>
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
                  <div className="w-8 h-8 rounded-lg bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center shrink-0">
                    <Tag className="w-4 h-4" />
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
                    className={`w-full px-3 py-2 text-xs rounded-xl border ${fieldErrors.code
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
                    className={`w-full px-3 py-2 text-xs font-japanese rounded-xl border ${fieldErrors.japaneseName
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
                    className={`w-full px-3 py-2 text-xs rounded-xl border ${fieldErrors.name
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
                        className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform ${badgeColor === p.hex ? "scale-110 ring-2 ring-offset-2 ring-slate-400" : "hover:scale-105"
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
                        className={`w-7 h-7 rounded-lg text-sm flex items-center justify-center transition-all ${icon === ic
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
                    className={`w-full px-3 py-2 text-xs rounded-xl border ${fieldErrors.displayOrder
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
                  className="hidden"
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
