"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Users,
  Search,
  Plus,
  Edit3,
  Trash2,
  Check,
  X,
  ChevronRight,
  ChevronLeft,
  Home,
  RotateCw,
  Sparkles,
  Info,
  CheckCircle2,
  AlertCircle,
  Palette,
  ExternalLink,
  ShieldCheck,
  User,
  Mic,
  Upload,
  Loader2,
} from "lucide-react";
import { speakerApi, storageApi } from "@/api";
import {
  SpeakerDto,
  CreateSpeakerRequestDto,
  UpdateSpeakerRequestDto,
} from "@/types/speaker";
import { cn } from "@/lib/utils";

// ─── Color Presets cho Người nói / Nhân vật ──────────────────────────────────
const THEME_COLOR_PRESETS = [
  { name: "Matcha", hex: "#5B8267" },
  { name: "Aoi (Sky)", hex: "#2E90D9" },
  { name: "Yamabuki (Honey)", hex: "#E8A33D" },
  { name: "Sakura", hex: "#E86A92" },
  { name: "Kikyou (Violet)", hex: "#7C3AED" },
  { name: "Akane (Crimson)", hex: "#E11D48" },
  { name: "Moegi (Emerald)", hex: "#10B981" },
  { name: "Asagi (Teal)", hex: "#0D9488" },
  { name: "Sumiiro (Slate)", hex: "#475569" },
  { name: "Yoru (Navy)", hex: "#1E293B" },
];

// Regex kiểm tra chỉ chứa ký tự tiếng Nhật (Hiragana, Katakana, Kanji, ký tự kéo dài ー, dấu phân cách ・, 、 và khoảng trắng)
const JAPANESE_CHARACTERS_REGEX = /^[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF\u3400-\u4DBF\u3000-\u303F\u30FC\s]+$/;

// Helper lấy chữ cái đầu làm avatar fallback
function getInitials(name?: string | null): string {
  if (!name || !name.trim()) return "SP";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

// ─── KPI Card Primitive ───────────────────────────────────────────────────────
const KpiCard: React.FC<{
  title: string;
  value: string | number;
  subtitle: string;
  accent?: boolean;
}> = ({ title, value, subtitle, accent }) => (
  <div
    className={`rounded-2xl bg-white dark:bg-[#151f28] p-4 sm:p-5 border shadow-xs flex flex-col items-start transition-all hover:border-[#5B8267]/50 ${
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

// ─── Skeleton Loading ─────────────────────────────────────────────────────────
const SpeakersSkeleton: React.FC = () => (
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
    <div className="space-y-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className="h-16 bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800"
        />
      ))}
    </div>
  </div>
);

export default function CuratorSpeakersPage() {
  const [speakers, setSpeakers] = useState<SpeakerDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Pagination & Filter States
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [pageSize] = useState<number>(10);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [hasNextPage, setHasNextPage] = useState<boolean>(false);
  const [hasPreviousPage, setHasPreviousPage] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");

  const [isMounted, setIsMounted] = useState<boolean>(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Modal States
  const [isUpsertModalOpen, setIsUpsertModalOpen] = useState<boolean>(false);
  const [editingSpeaker, setEditingSpeaker] = useState<SpeakerDto | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Form Fields
  const [formName, setFormName] = useState<string>("");
  const [formJapaneseName, setFormJapaneseName] = useState<string>("");
  const [formCode, setFormCode] = useState<string>("");
  const [formThemeColor, setFormThemeColor] = useState<string>("#5B8267");
  const [formAvatarKey, setFormAvatarKey] = useState<string>("");
  const [selectedAvatarFile, setSelectedAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string>("");
  const [isUploadingAvatar, setIsUploadingAvatar] = useState<boolean>(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [formDescription, setFormDescription] = useState<string>("");

  // Delete Confirm Modal
  const [deleteTarget, setDeleteTarget] = useState<SpeakerDto | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Khóa cuộn trang nền khi mở modal
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (isUpsertModalOpen || deleteTarget) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isUpsertModalOpen, deleteTarget]);

  // Toast Notification
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error" | "warning";
  } | null>(null);
  const showToast = (msg: string, type: "success" | "error" | "warning" = "success") => {
    setToast({ message: msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setPageNumber(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch speakers from GET /api/speakers
  const fetchSpeakers = useCallback(
    async (page: number = pageNumber, showSpinner: boolean = false) => {
      if (showSpinner) setIsRefreshing(true);
      else setIsLoading(true);
      setApiError(null);

      try {
        const res = await speakerApi.getSpeakers({
          pageNumber: page,
          pageSize,
          searchTerm: debouncedSearch || undefined,
        });

        if (res && Array.isArray(res.items)) {
          setSpeakers(res.items);
          setPageNumber(res.pageNumber || page);
          setTotalPages(res.totalPages || 1);
          setTotalCount(res.totalCount || 0);
          setHasNextPage(Boolean(res.hasNextPage));
          setHasPreviousPage(Boolean(res.hasPreviousPage));
        } else {
          setSpeakers([]);
          setTotalCount(0);
        }
      } catch (err: any) {
        console.warn("Lỗi khi tải danh sách người nói từ /api/speakers:", err);
        setApiError(
          err?.response?.data?.message ||
            err?.message ||
            "Không thể kết nối máy chủ để lấy danh sách người nói."
        );
        setSpeakers([]);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [pageNumber, pageSize, debouncedSearch]
  );

  useEffect(() => {
    fetchSpeakers(pageNumber);
  }, [fetchSpeakers, pageNumber]);

  // KPIs statistics
  const stats = useMemo(() => {
    const withAvatar = speakers.filter((s) => Boolean(s.avatarUrl || s.avatarKey)).length;
    const withColor = speakers.filter((s) => Boolean(s.themeColor)).length;
    return {
      total: totalCount,
      withAvatar,
      withColor,
      currentPage: pageNumber,
      totalPages,
    };
  }, [speakers, totalCount, pageNumber, totalPages]);

  // Open Upsert Modal for Create
  const handleOpenCreateModal = () => {
    setEditingSpeaker(null);
    setFormName("");
    setFormJapaneseName("");
    setFormCode(`spk_${Date.now().toString(36).slice(-4)}`);
    setFormThemeColor("#5B8267");
    setFormAvatarKey("");
    setSelectedAvatarFile(null);
    setAvatarPreviewUrl("");
    if (avatarInputRef.current) avatarInputRef.current.value = "";
    setFormDescription("");
    setFormErrors({});
    setIsUpsertModalOpen(true);
  };

  // Open Upsert Modal for Edit
  const handleOpenEditModal = (speaker: SpeakerDto) => {
    setEditingSpeaker(speaker);
    setFormName(speaker.name || "");
    setFormJapaneseName(speaker.japaneseName || "");
    setFormCode(speaker.code || "");
    setFormThemeColor(speaker.themeColor || "#5B8267");
    setFormAvatarKey(speaker.avatarKey || "");
    setSelectedAvatarFile(null);
    setAvatarPreviewUrl(speaker.avatarUrl || speaker.avatarKey || "");
    if (avatarInputRef.current) avatarInputRef.current.value = "";
    setFormDescription(speaker.description || "");
    setFormErrors({});
    setIsUpsertModalOpen(true);
  };

  // Xử lý chọn tệp ảnh đại diện từ máy tính
  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setFormErrors((prev) => ({
        ...prev,
        avatar: "Vui lòng chọn đúng tệp hình ảnh (PNG, JPG, WebP...).",
      }));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFormErrors((prev) => ({
        ...prev,
        avatar: "Kích thước ảnh đại diện không được vượt quá 5MB.",
      }));
      return;
    }

    setFormErrors((prev) => {
      const copy = { ...prev };
      delete copy.avatar;
      return copy;
    });

    setSelectedAvatarFile(file);
    const objectUrl = URL.createObjectURL(file);
    setAvatarPreviewUrl(objectUrl);
  };

  // Xử lý gỡ ảnh đại diện
  const handleRemoveAvatar = () => {
    setSelectedAvatarFile(null);
    setAvatarPreviewUrl("");
    setFormAvatarKey("");
    if (avatarInputRef.current) {
      avatarInputRef.current.value = "";
    }
  };

  // Xử lý thay đổi tên tiếng Nhật kèm kiểm tra chỉ cho phép văn bản tiếng Nhật
  const handleJapaneseNameChange = (val: string) => {
    setFormJapaneseName(val);
    if (!val.trim()) {
      setFormErrors((prev) => ({
        ...prev,
        japaneseName: "Không thể thiếu tên tiếng Nhật.",
      }));
    } else if (!JAPANESE_CHARACTERS_REGEX.test(val.trim())) {
      setFormErrors((prev) => ({
        ...prev,
        japaneseName: "Tên tiếng Nhật chỉ chấp nhận ký tự tiếng Nhật (Kanji, Hiragana, Katakana).",
      }));
    } else {
      setFormErrors((prev) => {
        const copy = { ...prev };
        delete copy.japaneseName;
        return copy;
      });
    }
  };

  // Xử lý thay đổi mã định danh
  const handleCodeChange = (val: string) => {
    setFormCode(val);
    if (!val.trim()) {
      setFormErrors((prev) => ({
        ...prev,
        code: "Không thể thiếu mã định danh.",
      }));
    } else {
      setFormErrors((prev) => {
        const copy = { ...prev };
        delete copy.code;
        return copy;
      });
    }
  };

  // Validate form
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formName.trim()) {
      errors.name = "Tên người nói / nhân vật không được để trống.";
    }

    if (!formJapaneseName.trim()) {
      errors.japaneseName = "Không thể thiếu tên tiếng Nhật.";
    } else if (!JAPANESE_CHARACTERS_REGEX.test(formJapaneseName.trim())) {
      errors.japaneseName = "Tên tiếng Nhật chỉ chấp nhận ký tự tiếng Nhật (Kanji, Hiragana, Katakana).";
    }

    if (!formCode.trim()) {
      errors.code = "Không thể thiếu mã định danh.";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle Upsert Submit
  const handleUpsertSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      let finalAvatarKey = formAvatarKey.trim() || null;

      // Nếu người dùng chọn tệp ảnh mới, tải lên S3 qua storageApi
      if (selectedAvatarFile) {
        setIsUploadingAvatar(true);
        try {
          const { key } = await storageApi.uploadFile(selectedAvatarFile);
          finalAvatarKey = key;
        } finally {
          setIsUploadingAvatar(false);
        }
      } else if (!avatarPreviewUrl) {
        // Người dùng đã bấm xóa ảnh
        finalAvatarKey = null;
      }

      if (editingSpeaker) {
        // PUT /api/speakers/{speakerId}
        const updatePayload: UpdateSpeakerRequestDto = {
          name: formName.trim(),
          japaneseName: formJapaneseName.trim() || null,
          code: formCode.trim() || null,
          themeColor: formThemeColor.trim() || null,
          avatarKey: finalAvatarKey,
          description: formDescription.trim() || null,
        };

        await speakerApi.updateSpeaker(editingSpeaker.id, updatePayload);
        showToast(`Đã cập nhật thành công thông tin người nói "${formName.trim()}".`, "success");
      } else {
        // POST /api/speakers
        const createPayload: CreateSpeakerRequestDto = {
          name: formName.trim(),
          japaneseName: formJapaneseName.trim() || null,
          code: formCode.trim() || null,
          themeColor: formThemeColor.trim() || null,
          avatarKey: finalAvatarKey,
          description: formDescription.trim() || null,
        };

        await speakerApi.createSpeaker(createPayload);
        showToast(`Đã tạo mới thành công người nói "${formName.trim()}".`, "success");
      }

      setIsUpsertModalOpen(false);
      fetchSpeakers(pageNumber, true);
    } catch (err: any) {
      console.warn("Lỗi khi lưu thông tin người nói:", err);
      let msg = "Có lỗi xảy ra khi lưu người nói. Vui lòng kiểm tra lại.";
      if (err?.response?.data?.message) {
        msg = err.response.data.message;
      } else if (err?.response?.data?.errors) {
        const errorList = Object.values(err.response.data.errors).flat();
        if (errorList.length > 0) msg = String(errorList[0]);
      } else if (err?.response?.status === 400) {
        msg = "Dữ liệu không hợp lệ. Vui lòng kiểm tra lại tên tiếng Nhật và mã định danh.";
      } else if (err?.message && !err.message.includes("status code")) {
        msg = err.message;
      }
      setFormErrors((prev) => ({ ...prev, submit: msg }));
    } finally {
      setIsSubmitting(false);
      setIsUploadingAvatar(false);
    }
  };

  // Handle Delete
  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;

    setIsDeleting(true);
    try {
      await speakerApi.deleteSpeaker(deleteTarget.id);
      showToast(`Đã xóa người nói "${deleteTarget.name || deleteTarget.code}".`, "success");
      setDeleteTarget(null);
      fetchSpeakers(pageNumber, true);
    } catch (err: any) {
      console.warn("Lỗi khi xóa người nói:", err);
      setDeleteTarget(null);

      const status = err?.response?.status || err?.status;
      const isConflict =
        status === 409 ||
        String(err?.message || "").includes("409") ||
        String(err?.response?.data?.message || "").includes("409");

      if (isConflict) {
        showToast("Nhân vật này đang ở trong transcript nên không thể xóa", "error");
      } else {
        const errorMsg =
          err?.response?.data?.message ||
          err?.message ||
          "Không thể xóa người nói này do đang được liên kết trong các câu phụ đề.";
        showToast(errorMsg, "error");
      }
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* ── Breadcrumb & Top Bar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <nav className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Link
              href="/curator"
              className="hover:text-slate-800 dark:hover:text-white transition-colors flex items-center gap-1"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Curator</span>
            </Link>
            <ChevronRight className="w-3 h-3 text-slate-400" />
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              Người nói &amp; Nhân vật
            </span>
          </nav>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <Users className="w-6 h-6 text-[#5B8267]" />
              <span>Quản lý Người nói &amp; Nhân vật</span>
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Định danh, avatar, màu sắc đại diện và quản lý danh sách người nói phục vụ chia vai luyện nói (Imitation &amp; Shadowing).
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 self-start sm:self-center shrink-0">
          <button
            type="button"
            onClick={() => fetchSpeakers(pageNumber, true)}
            disabled={isLoading || isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors shadow-2xs cursor-pointer"
            title="Tải lại danh sách"
          >
            <RotateCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-[#5B8267]" : ""}`} />
            <span className="hidden sm:inline">Làm mới</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm người nói</span>
          </button>
        </div>
      </div>

      {/* ── KPIs Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Tổng số người nói"
          value={stats.total}
          subtitle="Đã lưu trong cơ sở dữ liệu hệ thống"
          accent
        />
        <KpiCard
          title="Trang hiện tại"
          value={`${stats.currentPage} / ${stats.totalPages}`}
          subtitle={`Hiển thị tối đa ${pageSize} người nói / trang`}
        />
        <KpiCard
          title="Đã có ảnh đại diện"
          value={stats.withAvatar}
          subtitle="Có presigned URL hoặc storage key"
        />
        <KpiCard
          title="Đã định danh màu"
          value={stats.withColor}
          subtitle="Giúp phân biệt trực quan khi chia vai"
        />
      </div>

      {/* ── Search & Filter Bar ── */}
      <div className="bg-white dark:bg-[#151f28] rounded-2xl p-3 sm:p-4 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên, tiếng Nhật, mã code..."
            className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#101720] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267]/20 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Tìm thấy <strong className="text-slate-800 dark:text-white font-mono">{totalCount}</strong> người nói
          </span>
        </div>
      </div>

      {/* ── Error Banner ── */}
      {apiError && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 text-amber-800 dark:text-amber-300 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
            <span>{apiError}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchSpeakers(pageNumber, true)}
            className="text-xs font-bold underline hover:no-underline shrink-0"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* ── Content: Speakers Table / Empty State ── */}
      {isLoading ? (
        <SpeakersSkeleton />
      ) : speakers.length === 0 ? (
        <div className="py-16 text-center bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-white">
              Chưa có người nói nào phù hợp
            </h3>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              {debouncedSearch
                ? `Không có người nói nào khớp với từ khóa "${debouncedSearch}".`
                : "Hệ thống chưa có người nói nào. Hãy bấm nút bên dưới để tạo người nói đầu tiên."}
            </p>
          </div>
          {!debouncedSearch && (
            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#5B8267] text-white hover:bg-[#4a6b54] transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm người nói đầu tiên</span>
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/75 dark:bg-[#111923] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[11px] border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4 w-12">#</th>
                  <th className="py-3 px-4">Người nói &amp; Nhân vật</th>
                  <th className="py-3 px-4">Tên tiếng Nhật</th>
                  <th className="py-3 px-4">Mã định danh</th>
                  <th className="py-3 px-4">Màu nhận diện</th>
                  <th className="py-3 px-4">Mô tả</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {speakers.map((spk, idx) => {
                  const initial = getInitials(spk.name || spk.code);
                  const themeColor = spk.themeColor || "#5B8267";

                  return (
                    <tr
                      key={spk.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      {/* Số thứ tự */}
                      <td className="py-3.5 px-4 font-mono text-slate-400">
                        {(pageNumber - 1) * pageSize + idx + 1}
                      </td>

                      {/* Tên & Avatar */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3 min-w-[180px]">
                          {spk.avatarUrl ? (
                            <img
                              src={spk.avatarUrl}
                              alt={spk.name || "Speaker"}
                              className="w-9 h-9 rounded-full object-cover border-2 shadow-2xs shrink-0"
                              style={{ borderColor: themeColor }}
                            />
                          ) : (
                            <div
                              className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-white text-xs shadow-2xs shrink-0"
                              style={{ backgroundColor: themeColor }}
                            >
                              {initial}
                            </div>
                          )}

                          <div className="min-w-0">
                            <span className="font-bold text-slate-900 dark:text-white block truncate">
                              {spk.name || "Chưa đặt tên"}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Tên tiếng Nhật */}
                      <td className="py-3.5 px-4">
                        {spk.japaneseName ? (
                          <span className="font-japanese font-semibold text-slate-800 dark:text-slate-200">
                            {spk.japaneseName}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">--</span>
                        )}
                      </td>

                      {/* Mã nhận diện Code */}
                      <td className="py-3.5 px-4">
                        {spk.code ? (
                          <span className="px-2 py-0.5 rounded-md font-mono text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                            {spk.code}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">--</span>
                        )}
                      </td>

                      {/* Màu nhận diện */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0 shadow-2xs"
                            style={{ backgroundColor: themeColor }}
                          />
                          <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                            {themeColor}
                          </span>
                        </div>
                      </td>

                      {/* Mô tả */}
                      <td className="py-3.5 px-4 max-w-xs truncate text-slate-600 dark:text-slate-300">
                        {spk.description || (
                          <span className="text-slate-400 italic">Không có mô tả</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(spk)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#5B8267] hover:bg-[#5B8267]/10 transition-colors"
                            title="Chỉnh sửa người nói"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(spk)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                            title="Xóa người nói"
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

          {/* ── Pagination Bar ── */}
          <div className="p-3 sm:p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#111923] flex items-center justify-between gap-3 flex-wrap text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              Trang <strong className="text-slate-800 dark:text-white font-mono">{pageNumber}</strong> /{" "}
              <strong className="text-slate-800 dark:text-white font-mono">{totalPages}</strong>
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                disabled={!hasPreviousPage || isLoading}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] text-slate-700 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Trước</span>
              </button>

              <button
                type="button"
                onClick={() => setPageNumber((p) => Math.min(totalPages, p + 1))}
                disabled={!hasNextPage || isLoading}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] text-slate-700 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span>Sau</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal Thêm mới / Chỉnh sửa Người nói ── */}
      {isMounted && isUpsertModalOpen && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
            onClick={() => !isSubmitting && setIsUpsertModalOpen(false)}
          />

          <div className="relative w-full max-w-lg bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] z-10 animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-900/40 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center">
                  {editingSpeaker ? <Edit3 className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {editingSpeaker ? "Chỉnh sửa người nói" : "Thêm người nói mới"}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {editingSpeaker ? "Cập nhật thông tin nhân vật người nói" : "Tạo mới định danh nhân vật người nói"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsUpsertModalOpen(false)}
                disabled={isSubmitting}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleUpsertSubmit} className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
              {formErrors.submit && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 text-red-700 dark:text-red-300 text-xs">
                  {formErrors.submit}
                </div>
              )}

              {/* Tên người nói */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Tên người nói / Nhân vật *
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Ví dụ: Uzumaki Naruto, Tanaka Ken..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101720] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267]/20"
                />
                {formErrors.name && (
                  <p className="text-[11px] text-red-500 mt-1">{formErrors.name}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Tên tiếng Nhật */}
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Tên tiếng Nhật *
                  </label>
                  <input
                    type="text"
                    value={formJapaneseName}
                    onChange={(e) => handleJapaneseNameChange(e.target.value)}
                    placeholder="Ví dụ: うずまきナルト"
                    className={cn(
                      "w-full px-3 py-2 text-xs rounded-xl border bg-white dark:bg-[#101720] text-slate-900 dark:text-white font-japanese focus:outline-none transition-all",
                      formErrors.japaneseName
                        ? "border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500/20"
                        : "border-slate-300 dark:border-slate-700 focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267]/20"
                    )}
                  />
                  {formErrors.japaneseName && (
                    <p className="text-[11px] text-red-500 font-medium mt-1">
                      {formErrors.japaneseName}
                    </p>
                  )}
                </div>

                {/* Mã định danh */}
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Mã định danh *
                  </label>
                  <input
                    type="text"
                    value={formCode}
                    onChange={(e) => handleCodeChange(e.target.value)}
                    placeholder="Ví dụ: spk_0, naruto..."
                    className={cn(
                      "w-full px-3 py-2 text-xs rounded-xl border bg-white dark:bg-[#101720] text-slate-900 dark:text-white font-mono focus:outline-none transition-all",
                      formErrors.code
                        ? "border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500/20"
                        : "border-slate-300 dark:border-slate-700 focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267]/20"
                    )}
                  />
                  {formErrors.code && (
                    <p className="text-[11px] text-red-500 font-medium mt-1">
                      {formErrors.code}
                    </p>
                  )}
                </div>
              </div>

              {/* Màu đại diện */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Màu đại diện
                </label>
                <div className="flex items-center gap-3 mb-2">
                  <input
                    type="color"
                    value={formThemeColor}
                    onChange={(e) => setFormThemeColor(e.target.value)}
                    className="w-8 h-8 rounded-lg cursor-pointer border border-slate-300 dark:border-slate-700 p-0.5 bg-transparent"
                  />
                  <input
                    type="text"
                    value={formThemeColor}
                    onChange={(e) => setFormThemeColor(e.target.value)}
                    placeholder="#5B8267"
                    className="w-32 px-2.5 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101720] text-slate-900 dark:text-white font-mono"
                  />
                  <div
                    className="flex-1 h-7 rounded-xl flex items-center justify-center text-[11px] font-bold text-white shadow-2xs"
                    style={{ backgroundColor: formThemeColor }}
                  >
                    Xem trước màu
                  </div>
                </div>

                {/* Color presets chips */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {THEME_COLOR_PRESETS.map((col) => (
                    <button
                      key={col.hex}
                      type="button"
                      onClick={() => setFormThemeColor(col.hex)}
                      className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                        formThemeColor.toLowerCase() === col.hex.toLowerCase()
                           ? "scale-125 border-black dark:border-white shadow-xs"
                          : "border-transparent hover:scale-110"
                      }`}
                      style={{ backgroundColor: col.hex }}
                      title={col.name}
                    />
                  ))}
                </div>
              </div>

              {/* Ảnh đại diện */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                  Ảnh đại diện
                </label>

                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/jpg,image/webp"
                  onChange={handleAvatarFileChange}
                  className="hidden"
                />

                <div className="flex items-center gap-4 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
                  {/* Avatar Preview */}
                  <div
                    onClick={() => avatarInputRef.current?.click()}
                    className="relative w-16 h-16 rounded-full overflow-hidden shrink-0 border-2 shadow-xs cursor-pointer group flex items-center justify-center transition-all hover:scale-105"
                    style={{ borderColor: formThemeColor }}
                    title="Bấm để chọn ảnh đại diện"
                  >
                    {avatarPreviewUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={avatarPreviewUrl}
                        alt="Avatar Preview"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.currentTarget as HTMLElement).style.display = "none";
                        }}
                      />
                    ) : (
                      <div
                        className="w-full h-full flex items-center justify-center text-white font-bold text-base"
                        style={{ backgroundColor: formThemeColor }}
                      >
                        {getInitials(formName || formCode || "SP")}
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white">
                      <Upload className="w-5 h-5 drop-shadow-md" />
                    </div>
                  </div>

                  {/* Upload Controls */}
                  <div className="flex-1 space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => avatarInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer shadow-2xs"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#5B8267]" />
                        <span>{avatarPreviewUrl ? "Đổi ảnh khác" : "Tải ảnh từ máy tính"}</span>
                      </button>

                      {avatarPreviewUrl && (
                        <button
                          type="button"
                          onClick={handleRemoveAvatar}
                          className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                        >
                          Xóa ảnh
                        </button>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Định dạng hỗ trợ: PNG, JPG, WebP (tối đa 5MB). Tệp ảnh sẽ được tự động tải lên lưu trữ S3 khi lưu.
                    </p>

                    {formErrors.avatar && (
                      <p className="text-[11px] text-red-500 font-medium">{formErrors.avatar}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Mô tả */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Mô tả nhân vật / Giọng điệu
                </label>
                <textarea
                  rows={3}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Ghi chú về tính cách, bối cảnh xuất hiện, chất giọng (nam, nữ, trẻ con, người lớn...)"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101720] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267]/20"
                />
              </div>

              {/* Modal Footer Actions */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsUpsertModalOpen(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-[#5B8267] text-white hover:bg-[#4a6b54] shadow-sm disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {isSubmitting ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{isUploadingAvatar ? "Đang tải ảnh lên..." : "Đang lưu..."}</span>
                    </span>
                  ) : (
                    <span>{editingSpeaker ? "✓ Cập nhật" : "✓ Tạo người nói"}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ── Modal Xác nhận Xóa ── */}
      {isMounted && deleteTarget && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-4 overflow-y-auto">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
            onClick={() => !isDeleting && setDeleteTarget(null)}
          />

          <div className="relative w-full max-w-sm bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4 z-10 animate-in zoom-in-95 duration-200">
            <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-950/40 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-5 h-5" />
            </div>

            <div className="text-center space-y-1">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Xác nhận xóa người nói
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bạn có chắc chắn muốn xóa người nói{" "}
                <strong className="text-slate-800 dark:text-white">
                  &ldquo;{deleteTarget.name || deleteTarget.code}&rdquo;
                </strong>
                ? Hành động này không thể hoàn tác.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
                className="px-3 py-1.5 text-xs font-semibold rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-xl bg-red-600 text-white hover:bg-red-700 shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang xóa...</span>
                  </>
                ) : (
                  <span>Xóa vĩnh viễn</span>
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── Toast Notification ở góc dưới cùng bên phải ── */}
      {toast && (
        <div
          role="alert"
          className={cn(
            "fixed bottom-6 right-6 z-[99999] px-4 py-3.5 rounded-2xl text-xs font-semibold shadow-2xl border animate-in fade-in slide-in-from-bottom-3 duration-200 flex items-center gap-2.5 max-w-md",
            toast.type === "error"
              ? "bg-slate-900 text-white border-red-500/60 shadow-red-950/40"
              : toast.type === "warning"
              ? "bg-slate-900 text-white border-amber-500/60 shadow-amber-950/40"
              : "bg-slate-900 text-white border-slate-700 shadow-slate-950/50"
          )}
        >
          {toast.type === "error" ? (
            <div className="w-5 h-5 rounded-full bg-red-500/20 text-red-400 flex items-center justify-center shrink-0">
              <AlertCircle className="w-4 h-4" />
            </div>
          ) : toast.type === "warning" ? (
            <div className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
              <AlertCircle className="w-4 h-4" />
            </div>
          ) : (
            <span className="w-2.5 h-2.5 rounded-full bg-[#5B8267] animate-ping shrink-0" />
          )}

          <span className="leading-snug text-slate-100">{toast.message}</span>

          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-auto text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            title="Đóng"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
