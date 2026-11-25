"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Tag,
  ArrowLeft,
  Check,
  ChevronRight,
  Home,
  AlertCircle,
  CheckCircle2,
  Wand2,
  Plus,
  Play,
  Layers,
  Sparkles,
  Eye,
  Sliders,
  X,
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

export default function NewCategoryPage() {
  const router = useRouter();

  // ── Category Core Fields ──
  const [code, setCode] = useState("");
  const [nameJa, setNameJa] = useState("");
  const [nameVi, setNameVi] = useState("");
  const [description, setDescription] = useState("");
  const [badgeColor, setBadgeColor] = useState("#5B8267");
  const [status, setStatus] = useState<"active" | "draft">("active");
  const [displayOrder, setDisplayOrder] = useState<number>(0);

  // ── Attached Initial AI Policy Fields ──
  const [policyName, setPolicyName] = useState("");
  const [modelType] = useState<AsrModelType>("whisper-large-v3");
  const [temperature] = useState(0.2);
  const [initialPrompt] = useState("");
  const [noSpeechThreshold] = useState(0.1);
  const [engine] = useState<TokenizerEngine>("ginza-electra");
  const [splitMode] = useState<SplitMode>("C");
  const [includeFurigana] = useState(true);
  const [enableRomaji] = useState(false);
  const [slangSensitivity] = useState<"low" | "medium" | "high">("high");
  const [targetProficiency] = useState<"all" | "N5" | "N4" | "N3" | "N2" | "N1">("all");

  // Validation & Submit State
  const [fieldErrors, setFieldErrors] = useState<CategoryFormErrors>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Auto-generate suggested policy name when nameVi changes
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

  // Readiness checklist
  const isSlugValid = code.trim().length >= 2;
  const isNameJaValid = nameJa.trim().length >= 1;
  const isNameViValid = nameVi.trim().length >= 1;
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
        icon: "",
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
    <div className="w-full space-y-6 text-slate-800 dark:text-slate-100 pb-8">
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

      {/* ── Master Header với nút hành động cạnh tiêu đề ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <Link
            href="/curator/categories"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#151f28] transition-colors shrink-0"
            title="Quay lại danh mục thể loại"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              Tạo thể loại mới
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Thiết lập danh mục nội dung, nhận diện trực quan và cấu hình phát hành
            </p>
          </div>
        </div>

        {/* Nút hành động trên Header */}
        <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
          <Link
            href="/curator/categories"
            className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
          >
            Hủy bỏ
          </Link>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting || !isReadyToSubmit}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isSubmitting ? "Đang lưu..." : "Lưu thể loại"}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ── BỐ CỤC CHÍNH: FORM RỘNG (1FR) + PREVIEW CỐ ĐỊNH (360-380PX, STICKY TOP-6) ── */}
      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_400px] 2xl:grid-cols-[1fr_420px] gap-6 items-start">
          {/* ════════════════════════════════════════════════════════════════════
              CỘT TRÁI: FORM NHẬP LIỆU RỘNG RÃI
          ════════════════════════════════════════════════════════════════════ */}
          <div className="space-y-6">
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

              {/* HÀNG 1: Tên & Slug Inputs (3 cột) */}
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
                        className="text-[10px] text-[#5B8267] hover:underline flex items-center gap-0.5 cursor-pointer font-medium"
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
                      Tiền tố video: #{code || "slug"}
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
                      Font Noto Sans JP hiển thị cho học viên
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
                      Tên hiển thị trên menu &amp; danh mục
                    </span>
                  )}
                </div>
              </div>

              {/* HÀNG 2: Editor mô tả (min-height 120px và tự giãn theo nội dung) */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Mô tả chi tiết thể loại &amp; hướng dẫn người học
                </label>
                <RichTextEditor
                  value={description}
                  onChange={setDescription}
                  placeholder="Mô tả phạm vi nội dung, phong cách ngôn ngữ, văn hóa bối cảnh và đối tượng người học..."
                  minHeight="120px"
                  maxHeight="none"
                />
              </div>

              {/* HÀNG 3: Màu sắc nhận diện + Cấu hình hiển thị (2 cột) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-slate-100 dark:border-slate-800">
                {/* Cột 1: Màu sắc nhận diện (Theme Color) - Grid cố định 8 ô, ô '+' cùng hàng */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Màu sắc nhận diện (Theme Color)
                    </label>
                    <span className="text-[10px] font-mono font-bold uppercase text-slate-500">
                      {badgeColor}
                    </span>
                  </div>

                  <div className="grid grid-cols-8 gap-2 items-center">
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
                        className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                          badgeColor === p.hex
                            ? "scale-110 ring-2 ring-offset-2 ring-[#5B8267]"
                            : "hover:scale-105"
                        }`}
                        style={{ backgroundColor: p.hex }}
                        title={p.name}
                      >
                        {badgeColor === p.hex && (
                          <Check className="w-3.5 h-3.5 text-white stroke-[3]" />
                        )}
                      </button>
                    ))}

                    {/* Ô custom color dạng nút '+' nằm cùng hàng */}
                    <div
                      className="relative w-7 h-7 rounded-full border-2 border-dashed border-slate-300 dark:border-slate-600 hover:border-[#5B8267] flex items-center justify-center transition-colors overflow-hidden group cursor-pointer"
                      title="Chọn mã màu tùy chỉnh"
                    >
                      <Plus className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#5B8267]" />
                      <input
                        type="color"
                        value={badgeColor}
                        onChange={(e) => {
                          setBadgeColor(e.target.value);
                          if (fieldErrors.themeColor) {
                            setFieldErrors((prev) => ({ ...prev, themeColor: undefined }));
                          }
                        }}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                      />
                    </div>
                  </div>

                  {fieldErrors.themeColor && (
                    <span className="text-[10px] text-red-500 mt-1 block font-medium">
                      {fieldErrors.themeColor}
                    </span>
                  )}
                </div>

                {/* Cột 2: Thứ tự hiển thị & Trạng thái phát hành */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Thứ tự hiển thị */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Thứ tự hiển thị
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
                      } bg-slate-50 dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 font-mono font-bold focus:outline-none focus:ring-2`}
                    />
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      0 là ưu tiên cao nhất
                    </span>
                    {fieldErrors.displayOrder && (
                      <span className="text-[10px] text-red-500 mt-1 block font-medium">
                        {fieldErrors.displayOrder}
                      </span>
                    )}
                  </div>

                  {/* Trạng thái phát hành */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Trạng thái phát hành
                    </label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as "active" | "draft")}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
                    >
                      <option value="active">Hoạt động (Active)</option>
                      <option value="draft">Bản nháp (Draft)</option>
                    </select>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* ════════════════════════════════════════════════════════════════════
              CỘT PHẢI (CỐ ĐỊNH 360-380PX, STICKY TOP-6): XEM TRƯỚC HỮU ÍCH
          ════════════════════════════════════════════════════════════════════ */}
          <div className="sticky top-6 self-start space-y-4">
            <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              {/* Header card preview */}
              <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-[#5B8267]" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    Xem trước hiển thị thực tế
                  </span>
                </div>
                <span
                  className="px-2 py-0.5 rounded text-[10px] font-mono font-bold text-white shadow-2xs"
                  style={{ backgroundColor: badgeColor }}
                >
                  #{code || "slug"}
                </span>
              </div>

              <div className="p-4 space-y-4">
                {/* ── Khối 1: Hiển thị Thẻ định danh chính ── */}
                <div
                  className="p-3.5 rounded-xl border transition-all"
                  style={{
                    backgroundColor: `${badgeColor}12`,
                    borderColor: `${badgeColor}40`,
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-japanese font-bold text-base text-slate-900 dark:text-white truncate">
                        {nameJa || "日本語カテゴリ名"}
                      </div>
                      <div className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate mt-0.5">
                        {nameVi || "Tên tiếng Việt thể loại"}
                      </div>
                    </div>
                    <span
                      className="px-2 py-0.5 rounded text-[10px] font-mono font-bold text-white shadow-2xs shrink-0"
                      style={{ backgroundColor: badgeColor }}
                    >
                      #{code || "slug"}
                    </span>
                  </div>
                </div>

                {/* ── Khối 2: Xem trước Item trong Menu Navigation của người học ── */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    1. Giao diện Item trong Menu:
                  </span>
                  <div className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] hover:border-slate-300 transition-colors">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shadow-2xs shrink-0"
                        style={{ backgroundColor: badgeColor }}
                      />
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {nameVi || "Tên tiếng Việt"}
                      </span>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                </div>

                {/* ── Khối 3: Xem trước Badge trên Thẻ Video bài học ── */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    2. Badge gắn trên Thẻ Video:
                  </span>
                  <div className="relative aspect-[16/9] rounded-xl overflow-hidden bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center group shadow-xs">
                    {/* Simulated thumbnail background */}
                    <img
                      src="https://images.unsplash.com/photo-1578632767115-351597cf2477?w=640&q=80"
                      alt="Demo thumbnail"
                      className="w-full h-full object-cover opacity-60"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/40" />

                    {/* Badge thể loại góc trên bên trái */}
                    <div className="absolute top-2 left-2 flex items-center gap-1">
                      <span
                        className="px-2 py-0.5 rounded-md text-[10px] font-bold text-white shadow-xs backdrop-blur-xs flex items-center gap-1"
                        style={{ backgroundColor: badgeColor }}
                      >
                        <span>#{code || "slug"}</span>
                      </span>
                    </div>

                    {/* Duration badge góc dưới bên phải */}
                    <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-black/80 text-white">
                      14:20
                    </span>

                    {/* Play icon ở giữa */}
                    <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-xs flex items-center justify-center text-white">
                      <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                    </div>

                    {/* Simulated Video Title ở dưới */}
                    <div className="absolute bottom-2 left-2 text-[11px] font-bold text-white truncate max-w-[65%]">
                      Video mẫu tiếng Nhật
                    </div>
                  </div>
                </div>

                {/* ── Khối 4: Trạng thái & Thứ tự hiển thị ── */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-100 dark:border-slate-800 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Trạng thái:</span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        status === "active"
                          ? "bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/30 dark:border-[#7da78c]/45"
                          : "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          status === "active" ? "bg-[#5B8267] dark:bg-[#7da78c]" : "bg-amber-500"
                        }`}
                      />
                      <span>{status === "active" ? "Hoạt động" : "Bản nháp"}</span>
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Thứ tự ưu tiên:</span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                      #{displayOrder}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Màu chủ đạo:</span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-3 h-3 rounded-full border border-black/10"
                        style={{ backgroundColor: badgeColor }}
                      />
                      <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
                        {badgeColor}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
