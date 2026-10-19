"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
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
  Layers,
  BookOpen,
  Volume2,
  Film,
  Info,
  Save,
  Copy,
  Trash2,
  Plus,
  Edit2,
  ExternalLink,
  RotateCcw,
  Star,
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
  getCategoryByIdOrCode,
  updateCategoryInStorage,
  mapBackendCategoryToWithPolicies,
  type CategoryWithPolicies,
} from "@/services/curator-categories-data";
import { contentCategoryApi } from "@/api";
import {
  validateUpdateCategory,
  type UpdateContentCategoryRequest,
} from "@/types/content-category";
import { RichTextEditor } from "@/components/ui/rich-text-editor";

// ─── Color & Icon Presets (Synchronized with new/page.tsx) ───────────────────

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
  "🎬", "📺", "📹", "💼", "🏯", "🌸", "🎮", "📚", "🎙️", "🍜", "📻", "🍵", "🎌", "✈️",
];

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

const LINGUISTIC_DOMAINS = [
  { id: "casual", label: "Đời sống & Khẩu ngữ tự nhiên", desc: "Nói tắt, tiếng lóng, khẩu ngữ thân mật" },
  { id: "media", label: "Phim ảnh & Văn hóa đại chúng", desc: "Anime, điện ảnh, phỏng vấn nghệ sĩ" },
  { id: "formal", label: "Tin tức & Tiếng Nhật chuẩn mực", desc: "Hyojungo, đài truyền hình, chính luận" },
  { id: "business", label: "Công sở & Kính ngữ Keigo", desc: "Đàm phán, email, văn hóa doanh nghiệp" },
];

export default function CategoryDetailPage() {
  const router = useRouter();
  const params = useParams();
  const categoryIdentifier = params.id as string;

  const [isLoading, setIsLoading] = useState(true);
  const [category, setCategory] = useState<CategoryWithPolicies | null>(null);

  // ── Category Core Fields ──
  const [code, setCode] = useState("");
  const [nameJa, setNameJa] = useState("");
  const [nameVi, setNameVi] = useState("");
  const [description, setDescription] = useState("");
  const [badgeColor, setBadgeColor] = useState("#5B8267");
  const [icon, setIcon] = useState("🎬");
  const [status, setStatus] = useState<"active" | "draft">("active");
  const [linguisticDomain, setLinguisticDomain] = useState("media");
  const [policies, setPolicies] = useState<ProcessingPolicy[]>([]);

  // ── Policy Management Inline State ──
  const [isPolicyFormOpen, setIsPolicyFormOpen] = useState(false);
  const [editingPolicyId, setEditingPolicyId] = useState<string | null>(null);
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
  const [isDefaultPolicy, setIsDefaultPolicy] = useState(false);

  // Feedback Toast & Copy Status
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // ── Load Category by Identifier (GET /api/content-categories/{id}) ──
  useEffect(() => {
    if (!categoryIdentifier) return;
    let isCancelled = false;

    async function loadData() {
      setIsLoading(true);
      const localCache = loadCategoriesFromStorage();
      const localFound = getCategoryByIdOrCode(categoryIdentifier);

      try {
        // 1. Try GET /api/content-categories/{id}
        const apiData = await contentCategoryApi.getById(categoryIdentifier);
        if (!isCancelled && apiData && apiData.id) {
          const merged = mapBackendCategoryToWithPolicies(apiData, localCache);
          setCategory(merged);
          setCode(merged.code);
          setNameJa(merged.nameJa);
          setNameVi(merged.nameVi);
          setDescription(merged.description || "");
          setBadgeColor(merged.badgeColor || "#5B8267");
          setIcon(merged.icon || "🎬");
          setStatus(merged.status || "active");
          setPolicies(merged.policies || []);
          if (merged.code === "news") setLinguisticDomain("formal");
          else if (merged.code === "business") setLinguisticDomain("business");
          else if (merged.code === "vlog") setLinguisticDomain("casual");
          else setLinguisticDomain("media");
          setIsLoading(false);
          return;
        }
      } catch (err) {
        console.warn(`GET /api/content-categories/${categoryIdentifier} failed, checking slug/storage fallback:`, err);
        // 2. If ID lookup failed (e.g. identifier was a slug), try getBySlug
        try {
          const slugData = await contentCategoryApi.getBySlug(categoryIdentifier);
          if (!isCancelled && slugData && slugData.id) {
            const merged = mapBackendCategoryToWithPolicies(slugData, localCache);
            setCategory(merged);
            setCode(merged.code);
            setNameJa(merged.nameJa);
            setNameVi(merged.nameVi);
            setDescription(merged.description || "");
            setBadgeColor(merged.badgeColor || "#5B8267");
            setIcon(merged.icon || "🎬");
            setStatus(merged.status || "active");
            setPolicies(merged.policies || []);
            if (merged.code === "news") setLinguisticDomain("formal");
            else if (merged.code === "business") setLinguisticDomain("business");
            else if (merged.code === "vlog") setLinguisticDomain("casual");
            else setLinguisticDomain("media");
            setIsLoading(false);
            return;
          }
        } catch {
          // Ignore slug error, fallback to local storage
        }
      }

      // 3. Fallback to local storage
      if (!isCancelled) {
        if (localFound) {
          setCategory(localFound);
          setCode(localFound.code);
          setNameJa(localFound.nameJa);
          setNameVi(localFound.nameVi);
          setDescription(localFound.description || "");
          setBadgeColor(localFound.badgeColor || "#5B8267");
          setIcon(localFound.icon || "🎬");
          setStatus(localFound.status || "active");
          setPolicies(localFound.policies || []);
          if (localFound.code === "news") setLinguisticDomain("formal");
          else if (localFound.code === "business") setLinguisticDomain("business");
          else if (localFound.code === "vlog") setLinguisticDomain("casual");
          else setLinguisticDomain("media");
        } else {
          setCategory(null);
        }
        setIsLoading(false);
      }
    }

    loadData();

    return () => {
      isCancelled = true;
    };
  }, [categoryIdentifier]);

  const handleCopySlug = () => {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCopiedSlug(true);
    showToast(`Đã sao chép mã slug #${code} vào bộ nhớ tạm!`);
    setTimeout(() => setCopiedSlug(false), 2000);
  };

  // ── Policy CRUD ──
  const handleOpenAddPolicy = () => {
    setEditingPolicyId(null);
    setPolicyName(`${nameVi} Pipeline Mới`);
    setModelType("whisper-large-v3");
    setTemperature(0.2);
    setInitialPrompt("");
    setNoSpeechThreshold(0.1);
    setEngine("ginza-electra");
    setSplitMode("C");
    setIncludeFurigana(true);
    setEnableRomaji(false);
    setSlangSensitivity("high");
    setTargetProficiency("all");
    setIsDefaultPolicy(policies.length === 0);
    setIsPolicyFormOpen(true);
  };

  const handleOpenEditPolicy = (p: ProcessingPolicy) => {
    setEditingPolicyId(p.id);
    setPolicyName(p.name);
    setModelType(p.asrConfig.modelType);
    setTemperature(p.asrConfig.temperature);
    setInitialPrompt(p.asrConfig.initialPrompt || "");
    setNoSpeechThreshold(p.asrConfig.noSpeechThreshold || 0.1);
    setEngine(p.nlpConfig.engine);
    setSplitMode(p.nlpConfig.splitMode);
    setIncludeFurigana(p.nlpConfig.includeFurigana ?? true);
    setEnableRomaji(p.nlpConfig.enableRomaji ?? false);
    setSlangSensitivity(p.slangSensitivity || "high");
    setTargetProficiency(p.targetProficiency || "all");
    setIsDefaultPolicy(!!p.isDefault);
    setIsPolicyFormOpen(true);
  };

  const handleSavePolicyItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!policyName.trim()) {
      showToast("Vui lòng nhập tên đường ống chính sách.");
      return;
    }

    if (editingPolicyId) {
      // Update existing
      setPolicies((prev) =>
        prev.map((p) => {
          if (p.id === editingPolicyId) {
            return {
              ...p,
              name: policyName.trim(),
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
              isDefault: isDefaultPolicy,
            };
          }
          if (isDefaultPolicy) {
            return { ...p, isDefault: false };
          }
          return p;
        })
      );
      showToast(`✓ Đã cập nhật chính sách「${policyName.trim()}」!`);
    } else {
      // Create new policy
      const newPolicy: ProcessingPolicy = {
        id: `p_${Date.now()}`,
        name: policyName.trim(),
        categoryId: category?.id || code,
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
        isDefault: isDefaultPolicy || policies.length === 0,
        status: "active",
      };

      setPolicies((prev) => {
        if (newPolicy.isDefault) {
          return [newPolicy, ...prev.map((p) => ({ ...p, isDefault: false }))];
        }
        return [...prev, newPolicy];
      });
      showToast(`✨ Đã thêm chính sách mới「${policyName.trim()}」!`);
    }

    setIsPolicyFormOpen(false);
    setEditingPolicyId(null);
    setHasUnsavedChanges(true);
  };

  const handleDeletePolicyItem = (policyId: string) => {
    if (policies.length <= 1) {
      showToast("Thể loại phải có ít nhất 1 chính sách AI đang hoạt động.");
      return;
    }
    const target = policies.find((p) => p.id === policyId);
    setPolicies((prev) => {
      const remaining = prev.filter((p) => p.id !== policyId);
      if (target?.isDefault && remaining.length > 0) {
        remaining[0].isDefault = true;
      }
      return remaining;
    });
    setHasUnsavedChanges(true);
    showToast(`Đã xóa chính sách「${target?.name || policyId}」.`);
  };

  const handleSetDefaultPolicyItem = (policyId: string) => {
    setPolicies((prev) =>
      prev.map((p) => ({
        ...p,
        isDefault: p.id === policyId,
      }))
    );
    setHasUnsavedChanges(true);
    showToast("Đã đặt làm chính sách mặc định cho thể loại này!");
  };

  // ── Save Master Category Changes (PUT /api/content-categories/{id}) ──
  const handleSaveCategory = async () => {
    if (!category) return;

    const payload: UpdateContentCategoryRequest = {
      name: nameVi.trim(),
      japaneseName: nameJa.trim(),
      displayOrder: 0,
      themeColor: badgeColor,
      isActive: status === "active",
      description: description.trim(),
    };

    // Client-side validation
    const validation = validateUpdateCategory(payload);
    if (!validation.isValid) {
      const firstError = Object.values(validation.errors)[0];
      showToast(firstError || "Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.");
      return;
    }

    setIsSaving(true);
    try {
      // 1. Call PUT /api/content-categories/{id}
      await contentCategoryApi.update(category.id, payload);

      // 2. Update local state & storage
      const updatedCategory: CategoryWithPolicies = {
        ...category,
        code: code.trim().toLowerCase(),
        nameJa: nameJa.trim(),
        nameVi: nameVi.trim(),
        description: description.trim(),
        badgeColor,
        icon,
        status,
        policies,
        activePoliciesCount: policies.filter((p) => p.status === "active").length,
        updatedAt: new Date().toISOString(),
      };

      updateCategoryInStorage(updatedCategory);
      setCategory(updatedCategory);
      setHasUnsavedChanges(false);
      showToast(`✓ Đã lưu thành công thể loại「${updatedCategory.nameVi}」lên máy chủ!`);
    } catch (err: unknown) {
      console.warn("PUT /api/content-categories/{id} failed, saving locally:", err);
      const updatedCategory: CategoryWithPolicies = {
        ...category,
        code: code.trim().toLowerCase(),
        nameJa: nameJa.trim(),
        nameVi: nameVi.trim(),
        description: description.trim(),
        badgeColor,
        icon,
        status,
        policies,
        activePoliciesCount: policies.filter((p) => p.status === "active").length,
        updatedAt: new Date().toISOString(),
      };

      updateCategoryInStorage(updatedCategory);
      setCategory(updatedCategory);
      setHasUnsavedChanges(false);
      showToast("Đã lưu vào bộ nhớ cục bộ (Không thể đồng bộ với máy chủ).");
    } finally {
      setIsSaving(false);
    }
  };

  // ── Delete Category (DELETE /api/content-categories/{id}) ──
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleDeleteCategory = async () => {
    if (!category) return;
    setIsDeleting(true);
    try {
      await contentCategoryApi.delete(category.id);
      const existing = loadCategoriesFromStorage();
      saveCategoriesToStorage(existing.filter((c) => c.id !== category.id));
      router.push("/curator/categories");
    } catch (err: unknown) {
      console.warn("DELETE /api/content-categories/{id} failed, removing locally:", err);
      const existing = loadCategoriesFromStorage();
      saveCategoriesToStorage(existing.filter((c) => c.id !== category.id));
      router.push("/curator/categories");
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  // ── Loading & Not Found States ──
  if (isLoading) {
    return (
      <div className="w-full space-y-6 animate-pulse">
        <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/4" />
        <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-96 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          <div className="lg:col-span-4 h-96 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!category) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Không tìm thấy thể loại 「{categoryIdentifier}」
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
          Thể loại này không tồn tại hoặc đã bị xóa khỏi hệ thống tri thức.
        </p>
        <Link
          href="/curator/categories"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#5B8267] text-white text-xs font-semibold hover:bg-[#4a6b54] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Quay lại danh mục thể loại
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6 text-slate-800 dark:text-slate-100">
      {/* ── Toast Feedback Notification ── */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-[9999] flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-2xl bg-[#5B8267] text-white text-xs font-semibold animate-in fade-in slide-in-from-bottom-2 border border-white/20">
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
        <Link
          href="/curator/categories"
          className="hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors"
        >
          Thể loại nội dung
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          Chi tiết: {category.nameVi}
        </span>
      </nav>

      {/* ── Master Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <Link
            href="/curator/categories"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#151f28] transition-colors shrink-0 cursor-pointer"
            title="Quay lại danh mục thể loại"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0 border shadow-xs"
            style={{
              backgroundColor: `${badgeColor}18`,
              borderColor: `${badgeColor}40`,
            }}
          >
            {icon}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold font-japanese text-slate-900 dark:text-white">
                {nameJa} <span className="font-sans font-normal text-slate-500 text-base sm:text-lg">– {nameVi}</span>
              </h1>
              <button
                type="button"
                onClick={handleCopySlug}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono font-bold text-white shadow-xs hover:opacity-90 transition-all cursor-pointer"
                style={{ backgroundColor: badgeColor }}
                title="Bấm để copy mã slug"
              >
                <span>#{code}</span>
                {copiedSlug ? <Check className="w-3 h-3 text-white" /> : <Copy className="w-3 h-3 text-white/80" />}
              </button>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  status === "active"
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                    : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                }`}
              >
                {status === "active" ? "Hoạt động" : "Bản nháp"}
              </span>
              {hasUnsavedChanges && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                  Có thay đổi chưa lưu
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Quản lý định nghĩa tri thức và các đường ống AI Whisper / NLP phục vụ kiểm định video
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => setShowDeleteConfirm(true)}
            disabled={isDeleting}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-red-200 dark:border-red-900/40 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 text-xs font-semibold transition-colors min-h-[44px] cursor-pointer disabled:opacity-50"
            title="Xóa thể loại này"
          >
            <Trash2 className="w-4 h-4" />
            <span className="hidden sm:inline">Xóa thể loại</span>
          </button>
          <Link
            href="/curator/categories"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors min-h-[44px]"
          >
            Quay lại danh mục
          </Link>
          <button
            type="button"
            onClick={handleSaveCategory}
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition-all min-h-[44px] cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? "Đang lưu..." : "Lưu thay đổi"}</span>
          </button>
        </div>
      </div>

      {/* ── Main Two-Column Layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (8 Cols): Category Fields & AI Policies */}
        <div className="lg:col-span-8 space-y-6">
          {/* Card 1: Core Information */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="w-7 h-7 rounded-lg bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center">
                <Tag className="w-4 h-4" />
              </div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                1. Thông tin cốt lõi &amp; Nhận diện thể loại
              </h2>
            </div>

            {/* Names & Slug */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Tên tiếng Nhật (Kanji/Kana) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={nameJa}
                  onChange={(e) => {
                    setNameJa(e.target.value);
                    setHasUnsavedChanges(true);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] font-japanese font-bold text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                  placeholder="Ví dụ: アニメ, ニュース..."
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Tên tiếng Việt hiển thị <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={nameVi}
                  onChange={(e) => {
                    setNameVi(e.target.value);
                    setHasUnsavedChanges(true);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                  placeholder="Ví dụ: Anime & Hoạt họa..."
                />
              </div>
            </div>

            {/* Slug & Status */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Mã định danh Slug (Code) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value.toLowerCase().trim());
                    setHasUnsavedChanges(true);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                  placeholder="anime, vlog, business..."
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Trạng thái triển khai
                </label>
                <select
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value as any);
                    setHasUnsavedChanges(true);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
                >
                  <option value="active">Đang hoạt động (Khả dụng cho học viên &amp; Curator)</option>
                  <option value="draft">Bản nháp (Nội bộ kiểm định)</option>
                </select>
              </div>
            </div>

            {/* Colors & Icons Presets */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Màu sắc nhận diện (Brand Accent)
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  {COLOR_PRESETS.map((color) => (
                    <button
                      key={color.hex}
                      type="button"
                      onClick={() => {
                        setBadgeColor(color.hex);
                        setHasUnsavedChanges(true);
                      }}
                      style={{ backgroundColor: color.hex }}
                      className={`w-7 h-7 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                        badgeColor === color.hex ? "ring-2 ring-offset-2 ring-slate-900 dark:ring-white scale-110" : "opacity-80 hover:opacity-100"
                      }`}
                      title={color.name}
                    >
                      {badgeColor === color.hex && <Check className="w-3.5 h-3.5 text-white" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Biểu tượng Icon
                </label>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {ICON_PRESETS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => {
                        setIcon(emoji);
                        setHasUnsavedChanges(true);
                      }}
                      className={`w-7 h-7 rounded-xl flex items-center justify-center text-sm transition-all border cursor-pointer ${
                        icon === emoji
                          ? "bg-[#5B8267]/20 border-[#5B8267] scale-110 shadow-xs"
                          : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] hover:bg-slate-100"
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Linguistic Domain */}
            <div className="space-y-2 pt-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Miền ngôn ngữ &amp; Phong cách hội thoại
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {LINGUISTIC_DOMAINS.map((domain) => (
                  <button
                    key={domain.id}
                    type="button"
                    onClick={() => {
                      setLinguisticDomain(domain.id);
                      setHasUnsavedChanges(true);
                    }}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      linguisticDomain === domain.id
                        ? "border-[#5B8267] bg-[#5B8267]/10 text-slate-900 dark:text-white font-semibold"
                        : "border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#0e161e] text-slate-600 dark:text-slate-400 hover:bg-slate-100"
                    }`}
                  >
                    <div className="text-xs font-bold">{domain.label}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{domain.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Rich Text Description */}
            <div className="space-y-1.5 pt-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Mô tả chi tiết &amp; Bối cảnh học tập
              </label>
              <RichTextEditor
                value={description}
                onChange={(html) => {
                  setDescription(html);
                  setHasUnsavedChanges(true);
                }}
                placeholder="Nhập mô tả bối cảnh ngôn ngữ, đối tượng học viên và đặc điểm từ vựng..."
              />
            </div>
          </div>

          {/* Card 2: AI Processing Policies */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3 flex-wrap">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Cpu className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                    2. Đường ống xử lý AI (Processing Policies)
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Cấu hình mô hình ASR Whisper và Tokenizer GiNZA NLP dành riêng cho thể loại này
                  </p>
                </div>
              </div>

              {!isPolicyFormOpen && (
                <button
                  type="button"
                  onClick={handleOpenAddPolicy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold transition-colors cursor-pointer shadow-xs min-h-[36px]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm chính sách AI</span>
                </button>
              )}
            </div>

            {/* List of Current Policies */}
            <div className="space-y-3">
              {policies.map((p, idx) => (
                <div
                  key={p.id}
                  className={`p-4 rounded-xl border transition-all ${
                    p.isDefault
                      ? "border-[#5B8267]/50 bg-[#5B8267]/5 dark:bg-[#5B8267]/10"
                      : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#111822]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          #{idx + 1}. {p.name}
                        </span>
                        {p.isDefault && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267] text-white">
                            <Star className="w-3 h-3 fill-current" />
                            Mặc định
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                          {p.asrConfig.modelType}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                          {p.nlpConfig.engine} (Mode {p.nlpConfig.splitMode})
                        </span>
                      </div>

                      {p.asrConfig.initialPrompt && (
                        <p className="text-[11px] font-japanese text-slate-600 dark:text-slate-400 bg-white/60 dark:bg-black/20 p-2 rounded-lg border border-slate-200/50 dark:border-slate-800">
                          <strong>Prompt ASR:</strong> {p.asrConfig.initialPrompt}
                        </p>
                      )}

                      <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 flex-wrap pt-1">
                        <span>Độ nhạy từ lóng: <strong className="text-slate-700 dark:text-slate-300 uppercase">{p.slangSensitivity || "high"}</strong></span>
                        <span>•</span>
                        <span>Furigana: <strong>{p.nlpConfig.includeFurigana ? "Bật" : "Tắt"}</strong></span>
                        <span>•</span>
                        <span>Temperature: <strong>{p.asrConfig.temperature}</strong></span>
                      </div>
                    </div>

                    {/* Policy Actions */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!p.isDefault && (
                        <button
                          type="button"
                          onClick={() => handleSetDefaultPolicyItem(p.id)}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:text-[#5B8267] hover:border-[#5B8267] transition-colors cursor-pointer"
                          title="Đặt làm chính sách mặc định"
                        >
                          Đặt mặc định
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleOpenEditPolicy(p)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        title="Chỉnh sửa chính sách này"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      {policies.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeletePolicyItem(p.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                          title="Xóa chính sách"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Inline Add / Edit Policy Form */}
            {isPolicyFormOpen && (
              <form
                onSubmit={handleSavePolicyItem}
                className="p-4 sm:p-5 rounded-2xl border border-indigo-500/30 bg-indigo-50/20 dark:bg-indigo-950/20 space-y-4 animate-in fade-in"
              >
                <div className="flex items-center justify-between border-b border-indigo-500/20 pb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5" />
                    <span>{editingPolicyId ? "Chỉnh sửa chính sách AI" : "Thiết lập chính sách AI mới"}</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsPolicyFormOpen(false)}
                    className="text-xs text-slate-400 hover:text-slate-700 dark:hover:text-white"
                  >
                    Đóng
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      Tên chính sách đường ống <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={policyName}
                      onChange={(e) => setPolicyName(e.target.value)}
                      placeholder="Ví dụ: High-Accuracy Whisper Large Pipeline"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      Mô hình ASR Speech-to-Text
                    </label>
                    <select
                      value={modelType}
                      onChange={(e) => setModelType(e.target.value as AsrModelType)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                    >
                      <option value="whisper-large-v3">Whisper Large v3 (Độ chính xác cao nhất, 1550M)</option>
                      <option value="whisper-medium">Whisper Medium (Cân bằng tốc độ &amp; hội thoại, 769M)</option>
                      <option value="whisper-small">Whisper Small (Độ trễ thấp, 244M)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      Công cụ NLP Tokenizer
                    </label>
                    <select
                      value={engine}
                      onChange={(e) => setEngine(e.target.value as TokenizerEngine)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                    >
                      <option value="ginza-electra">GiNZA NLP (spaCy + Transformers Electra)</option>
                      <option value="sudachipy-c">SudachiPy (Multi-granularity Split Mode)</option>
                      <option value="fugashi-unidic">Fugashi + UniDic (Nhanh, chuẩn phát âm)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      Chế độ tách từ Sudachi (Split Mode)
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(["A", "B", "C"] as SplitMode[]).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setSplitMode(mode)}
                          className={`py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                            splitMode === mode
                              ? "bg-[#5B8267] text-white border-[#5B8267]"
                              : "bg-white dark:bg-[#0e161e] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          Mode {mode}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Prompt & Presets */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      Initial Prompt mồi ASR Whisper (Hướng dẫn ngữ cảnh)
                    </label>
                    <span className="text-[10px] text-slate-400">Tùy chọn</span>
                  </div>
                  <input
                    type="text"
                    value={initialPrompt}
                    onChange={(e) => setInitialPrompt(e.target.value)}
                    placeholder="Nhập từ vựng, bối cảnh tiếng Nhật..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] font-japanese text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                  />
                  <div className="flex items-center gap-1.5 flex-wrap pt-1">
                    <span className="text-[10px] text-slate-400">Gợi ý nhanh:</span>
                    {PROMPT_PRESETS.map((pr) => (
                      <button
                        key={pr.label}
                        type="button"
                        onClick={() => setInitialPrompt(pr.prompt)}
                        className="px-2 py-0.5 rounded text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 transition-colors cursor-pointer"
                      >
                        {pr.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Toggles */}
                <div className="flex items-center gap-4 flex-wrap pt-1 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeFurigana}
                      onChange={(e) => setIncludeFurigana(e.target.checked)}
                      className="rounded text-[#5B8267] focus:ring-[#5B8267]"
                    />
                    <span>Tự động sinh Furigana (HTML Ruby)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isDefaultPolicy}
                      onChange={(e) => setIsDefaultPolicy(e.target.checked)}
                      className="rounded text-[#5B8267] focus:ring-[#5B8267]"
                    />
                    <span>Đặt làm chính sách mặc định</span>
                  </label>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-indigo-500/20">
                  <button
                    type="button"
                    onClick={() => setIsPolicyFormOpen(false)}
                    className="px-3.5 py-2 rounded-xl text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#5B8267] text-white text-xs font-bold hover:bg-[#4a6b54] shadow-xs"
                  >
                    Lưu chính sách này
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Right Column (4 Cols): Live Preview & Metadata Audit */}
        <div className="lg:col-span-4 space-y-6">
          {/* Live Preview Card */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] p-5 shadow-sm space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Xem trước hiển thị (Live Preview)</span>
            </h3>

            {/* Preview Banner */}
            <div className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-[#10171e] space-y-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl border shadow-xs"
                  style={{
                    backgroundColor: `${badgeColor}18`,
                    borderColor: `${badgeColor}40`,
                  }}
                >
                  {icon}
                </div>
                <div>
                  <div className="font-japanese font-black text-lg text-slate-900 dark:text-white leading-tight">
                    {nameJa || "アニメ"}
                  </div>
                  <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    {nameVi || "Anime & Hoạt họa"}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <span
                  className="px-2 py-0.5 rounded text-[10px] font-mono font-bold text-white shadow-2xs"
                  style={{ backgroundColor: badgeColor }}
                >
                  #{code || "slug"}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                  {policies.length} pipeline
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                  {policies.find((p) => p.isDefault)?.asrConfig.modelType || "Whisper"}
                </span>
              </div>

              {description && (
                <div
                  className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 prose dark:prose-invert text-[11px]"
                  dangerouslySetInnerHTML={{ __html: description }}
                />
              )}
            </div>
          </div>

          {/* Metadata & Audit Stats */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] p-5 shadow-sm space-y-3 text-xs">
            <h3 className="font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-[11px]">
              Thông số tri thức &amp; Kiểm định
            </h3>

            <div className="space-y-2 divide-y divide-slate-100 dark:divide-slate-800">
              <div className="flex items-center justify-between pt-1">
                <span className="text-slate-500">Mã ID hệ thống:</span>
                <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{category.id}</span>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-slate-500">Tổng số video liên kết:</span>
                <span className="font-bold text-[#5B8267]">{category.totalVideosCount || 0} video</span>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-slate-500">Số chính sách AI đang chạy:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{policies.length} chính sách</span>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-slate-500">Khởi tạo:</span>
                <span className="text-slate-600 dark:text-slate-400">
                  {new Date(category.createdAt).toLocaleDateString("vi-VN")}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-slate-500">Cập nhật lần cuối:</span>
                <span className="text-slate-600 dark:text-slate-400">
                  {new Date(category.updatedAt).toLocaleDateString("vi-VN")}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <Link
                href={`/curator/videos?category=${code}`}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[#5B8267]/30 text-[#5B8267] dark:text-[#7ba989] hover:bg-[#5B8267]/10 transition-colors"
              >
                <Film className="w-3.5 h-3.5" />
                <span>Xem các video thuộc thể loại này</span>
                <ExternalLink className="w-3 h-3 ml-0.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 !m-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
        >
          <div className="absolute inset-0" onClick={() => !isDeleting && setShowDeleteConfirm(false)} />
          <div className="relative w-full max-w-md bg-white dark:bg-[#131c24] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 overflow-hidden z-10 animate-in zoom-in-95 duration-200">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-red-500/10 dark:bg-red-500/15 border border-red-500/20 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                <Trash2 className="w-6 h-6" />
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  Xác nhận xóa thể loại
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  Bạn có chắc chắn muốn xóa vĩnh viễn thể loại <strong>{nameVi}</strong> ({nameJa}) khỏi hệ thống? Hành động này không thể hoàn tác.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={isDeleting}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleDeleteCategory}
                disabled={isDeleting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-sm transition-all disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isDeleting ? "Đang xóa..." : "Xác nhận xóa"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
