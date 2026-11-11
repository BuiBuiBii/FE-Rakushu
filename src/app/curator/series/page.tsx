"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  FolderKanban,
  Plus,
  Search,
  RotateCw,
  Sparkles,
  Layers,
  CheckCircle2,
  Clock,
  Trash2,
  Edit3,
  ExternalLink,
  Film,
  X,
  AlertCircle,
  AlertTriangle,
  Eye,
  Hash,
  Sliders,
  Check,
  ChevronRight,
  Tv,
  Image as ImageIcon,
  Upload,
  Loader2,
  LayoutGrid,
  Table as TableIcon,
  ToggleLeft,
  ToggleRight,
  ArrowRight,
  Home,
  ShieldCheck,
} from "lucide-react";
import { seriesApi, storageApi } from "@/api";
import {
  SeriesResponse,
  CreateSeriesRequest,
  UpdateSeriesRequest,
  SeriesFormErrors,
  validateCreateSeries,
  validateUpdateSeries,
  toSeriesSlug,
  JAPANESE_CHARACTERS_REGEX,
} from "@/types/series";
import { cn } from "@/lib/utils";

export default function CuratorSeriesPage() {
  const [isMounted, setIsMounted] = useState<boolean>(false);
  const [seriesList, setSeriesList] = useState<SeriesResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Search & Filter & View
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "active" | "inactive">("all");
  const [sortBy, setSortBy] = useState<"order_asc" | "order_desc" | "name_asc" | "newest">("order_asc");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSeries, setEditingSeries] = useState<SeriesResponse | null>(null);

  // Form State
  const [formName, setFormName] = useState("");
  const [formJapaneseName, setFormJapaneseName] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [isSlugManual, setIsSlugManual] = useState(false);
  const [formDescription, setFormDescription] = useState("");
  const [formThumbnailKey, setFormThumbnailKey] = useState("");
  const [selectedThumbnailFile, setSelectedThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState<string>("");
  const [formDisplayOrder, setFormDisplayOrder] = useState<number>(0);
  const [formIsActive, setFormIsActive] = useState<boolean>(true);
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState<boolean>(false);
  const thumbnailInputRef = useRef<HTMLInputElement | null>(null);

  // Form submit state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<SeriesFormErrors>({});

  // Delete modal state
  const [seriesToDelete, setSeriesToDelete] = useState<SeriesResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Quick toggle state
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Toast State
  const [toastMessage, setToastMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const showToast = (text: string, type: "success" | "error" = "success") => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Khóa cuộn trang nền khi mở modal
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (isModalOpen || seriesToDelete) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isModalOpen, seriesToDelete]);

  // 1. Tải danh sách series từ API chung (Curator xem toàn bộ series hệ thống)
  const fetchSeries = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      // Ưu tiên gọi seriesApi.getAll() cho phân hệ Curator
      const data = await seriesApi.getAll();
      setSeriesList(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.warn("Lỗi khi tải getAll series, thử fallback sang getMySeries:", err);
      try {
        const myData = await seriesApi.getMySeries();
        setSeriesList(Array.isArray(myData) ? myData : []);
      } catch (fallbackErr: any) {
        console.error("Lỗi khi tải series:", fallbackErr);
        setError(
          fallbackErr.response?.data?.message ||
          "Không thể tải danh sách chuỗi bài học. Vui lòng kiểm tra kết nối API."
        );
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchSeries();
  }, [fetchSeries]);

  // Tự động gợi ý slug khi gõ tên
  const handleNameChange = (val: string) => {
    setFormName(val);
    if (!val.trim()) {
      setFieldErrors((prev) => ({ ...prev, name: "Không thể thiếu tên chuỗi bài học." }));
    } else {
      setFieldErrors((prev) => ({ ...prev, name: undefined }));
    }
    if (!isSlugManual && !editingSeries) {
      const autoSlug = toSeriesSlug(val);
      setFormSlug(autoSlug);
      if (!autoSlug.trim()) {
        setFieldErrors((prev) => ({ ...prev, slug: "Không thể thiếu đường dẫn định danh." }));
      } else {
        setFieldErrors((prev) => ({ ...prev, slug: undefined }));
      }
    }
  };

  // Xử lý thay đổi tên tiếng Nhật kèm kiểm tra chỉ cho phép văn bản tiếng Nhật
  const handleJapaneseNameChange = (val: string) => {
    setFormJapaneseName(val);
    if (!val.trim()) {
      setFieldErrors((prev) => ({
        ...prev,
        japaneseName: "Không thể thiếu tên tiếng Nhật.",
      }));
    } else if (!JAPANESE_CHARACTERS_REGEX.test(val.trim())) {
      setFieldErrors((prev) => ({
        ...prev,
        japaneseName: "Tên tiếng Nhật chỉ chấp nhận ký tự tiếng Nhật (Kanji, Hiragana, Katakana).",
      }));
    } else {
      setFieldErrors((prev) => ({ ...prev, japaneseName: undefined }));
    }
  };

  // Xử lý thay đổi đường dẫn định danh
  const handleSlugChange = (val: string) => {
    setIsSlugManual(true);
    setFormSlug(val);
    const trimmed = val.trim();
    if (!trimmed) {
      setFieldErrors((prev) => ({
        ...prev,
        slug: "Không thể thiếu đường dẫn định danh.",
      }));
    } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(trimmed)) {
      setFieldErrors((prev) => ({
        ...prev,
        slug: "Đường dẫn định danh chỉ được chứa chữ thường không dấu (a-z), chữ số (0-9) và dấu gạch nối (-).",
      }));
    } else {
      setFieldErrors((prev) => ({ ...prev, slug: undefined }));
    }
  };

  // Mở modal tạo mới
  const handleOpenCreateModal = () => {
    setEditingSeries(null);
    setFormName("");
    setFormJapaneseName("");
    setFormSlug("");
    setIsSlugManual(false);
    setFormDescription("");
    setFormThumbnailKey("");
    setSelectedThumbnailFile(null);
    setThumbnailPreviewUrl("");
    setFormDisplayOrder(seriesList.length);
    setFormIsActive(true);
    setFormError(null);
    setFieldErrors({});
    setIsModalOpen(true);
  };

  // Mở modal chỉnh sửa
  const handleOpenEditModal = (item: SeriesResponse) => {
    setEditingSeries(item);
    setFormName(item.name || "");
    setFormJapaneseName(item.japaneseName || "");
    setFormSlug(item.slug || "");
    setIsSlugManual(true);
    setFormDescription(item.description || "");
    setFormThumbnailKey(item.thumbnailKey || "");
    setSelectedThumbnailFile(null);
    setThumbnailPreviewUrl(item.thumbnailKey || "");
    setFormDisplayOrder(item.displayOrder ?? 0);
    setFormIsActive(item.isActive !== false);
    setFormError(null);
    setFieldErrors({});
    setIsModalOpen(true);
  };

  // Xử lý chọn ảnh bìa (chỉ preview local, upload khi submit)
  const handleThumbnailFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setFieldErrors((prev) => ({
        ...prev,
        thumbnailKey: "Vui lòng chọn tệp hình ảnh hợp lệ (PNG, JPG, WebP).",
      }));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFieldErrors((prev) => ({
        ...prev,
        thumbnailKey: "Kích thước ảnh bìa không được vượt quá 5MB.",
      }));
      return;
    }

    setSelectedThumbnailFile(file);
    const localUrl = URL.createObjectURL(file);
    setThumbnailPreviewUrl(localUrl);
    setFieldErrors((prev) => {
      const copy = { ...prev };
      delete copy.thumbnailKey;
      return copy;
    });
  };

  // Lưu tạo mới hoặc cập nhật series
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const effectiveSlug = (formSlug.trim() || toSeriesSlug(formName)).toLowerCase();
    const effectiveThumbnail =
      formThumbnailKey.trim() || (selectedThumbnailFile ? "has-image-file" : "") || thumbnailPreviewUrl;

    if (!effectiveThumbnail) {
      const errMsg = "Không thể thiếu ảnh bìa chuỗi bài học.";
      setFieldErrors((prev) => ({ ...prev, thumbnailKey: errMsg }));
      setFormError(errMsg);
      return;
    }

    // Client-side validation
    if (editingSeries) {
      const validation = validateUpdateSeries({
        name: formName.trim(),
        japaneseName: formJapaneseName.trim(),
        thumbnailKey: effectiveThumbnail || undefined,
        description: formDescription.trim() || undefined,
        displayOrder: formDisplayOrder,
        isActive: formIsActive,
      });

      if (!validation.isValid) {
        setFieldErrors(validation.errors);
        const firstErr = Object.values(validation.errors)[0];
        setFormError(firstErr || "Dữ liệu chưa hợp lệ. Vui lòng kiểm tra lại.");
        return;
      }
    } else {
      const validation = validateCreateSeries({
        name: formName.trim(),
        slug: effectiveSlug,
        japaneseName: formJapaneseName.trim(),
        thumbnailKey: effectiveThumbnail || undefined,
        description: formDescription.trim() || undefined,
        displayOrder: formDisplayOrder,
        isActive: formIsActive,
      });

      if (!validation.isValid) {
        setFieldErrors(validation.errors);
        const firstErr = Object.values(validation.errors)[0];
        setFormError(firstErr || "Dữ liệu chưa hợp lệ. Vui lòng kiểm tra lại.");
        return;
      }
    }

    setIsSubmitting(true);

    try {
      let activeThumbnailKey = formThumbnailKey.trim();

      // Upload file lên bộ nhớ nếu có chọn file mới
      if (selectedThumbnailFile) {
        setIsUploadingThumbnail(true);
        try {
          const uploadRes = await storageApi.uploadFile(selectedThumbnailFile);
          if (uploadRes?.key) {
            activeThumbnailKey = uploadRes.key;
            setFormThumbnailKey(uploadRes.key);
          }
        } catch (uploadErr) {
          console.error("Lỗi khi tải ảnh bìa:", uploadErr);
          setFormError("Không thể tải ảnh bìa lên máy chủ lưu trữ. Vui lòng thử lại!");
          setIsSubmitting(false);
          setIsUploadingThumbnail(false);
          return;
        } finally {
          setIsUploadingThumbnail(false);
        }
      }

      if (!activeThumbnailKey && !thumbnailPreviewUrl) {
        setFormError("Không thể thiếu ảnh bìa chuỗi bài học.");
        setIsSubmitting(false);
        return;
      }

      if (editingSeries) {
        // Cập nhật series (PUT /api/series/{id})
        const updatePayload: UpdateSeriesRequest = {
          name: formName.trim(),
          japaneseName: formJapaneseName.trim() || undefined,
          thumbnailKey: activeThumbnailKey || undefined,
          description: formDescription.trim() || undefined,
          displayOrder: formDisplayOrder,
          isActive: formIsActive,
        };

        const updated = await seriesApi.update(editingSeries.id, updatePayload);
        const resolvedUpdated = (updated as any)?.data || updated || {};

        setSeriesList((prev) =>
          prev.map((s) =>
            s.id === editingSeries.id
              ? {
                  ...s,
                  name: formName.trim(),
                  japaneseName: formJapaneseName.trim() || undefined,
                  thumbnailKey: thumbnailPreviewUrl || activeThumbnailKey || s.thumbnailKey,
                  description: formDescription.trim() || undefined,
                  displayOrder: formDisplayOrder,
                  isActive: formIsActive,
                  ...resolvedUpdated,
                }
              : s
          )
        );
        showToast("Cập nhật chuỗi bài học thành công!");
      } else {
        // Tạo mới series (POST /api/series)
        const createPayload: CreateSeriesRequest = {
          slug: effectiveSlug,
          name: formName.trim(),
          japaneseName: formJapaneseName.trim() || undefined,
          thumbnailKey: activeThumbnailKey || undefined,
          description: formDescription.trim() || undefined,
          displayOrder: formDisplayOrder,
          isActive: formIsActive,
        };

        let created = await seriesApi.create(createPayload);
        const resolvedCreated = (created as any)?.data || created || {};

        // Đảm bảo trạng thái kích hoạt đồng bộ
        if (formIsActive && !resolvedCreated.isActive && (resolvedCreated.id || created?.id)) {
          const targetId = resolvedCreated.id || created.id;
          try {
            const updated = await seriesApi.update(targetId, {
              name: formName.trim(),
              japaneseName: formJapaneseName.trim() || undefined,
              thumbnailKey: activeThumbnailKey || undefined,
              description: formDescription.trim() || undefined,
              displayOrder: formDisplayOrder,
              isActive: true,
            });
            const resolvedUpdated = (updated as any)?.data || updated || {};
            created = { ...resolvedCreated, ...resolvedUpdated, isActive: true };
          } catch (activateErr) {
            console.warn("Không thể kích hoạt qua PUT phụ:", activateErr);
            created = { ...resolvedCreated, isActive: true };
          }
        } else if (formIsActive) {
          created = { ...resolvedCreated, isActive: true };
        } else {
          created = resolvedCreated;
        }

        const completeNewSeries: SeriesResponse = {
          ...(created || {}),
          id: created?.id || `series-${Date.now()}`,
          name: formName.trim(),
          japaneseName: formJapaneseName.trim() || undefined,
          slug: effectiveSlug,
          thumbnailKey: thumbnailPreviewUrl || activeThumbnailKey || undefined,
          description: formDescription.trim() || undefined,
          displayOrder: formDisplayOrder,
          isActive: formIsActive,
          sourceType: "Curated",
          createdAt: created?.createdAt || new Date().toISOString(),
        };

        setSeriesList((prev) => [completeNewSeries, ...prev.filter((s) => s.id !== completeNewSeries.id)]);
        showToast("Đã tạo chuỗi bài học mới thành công!");
      }

      setIsModalOpen(false);
      setSelectedThumbnailFile(null);

      // Đồng bộ từ server
      try {
        await fetchSeries(true);
      } catch {}
    } catch (err: any) {
      console.error("Lỗi khi lưu series:", err);
      const backendErrors = err.response?.data?.errors;
      if (backendErrors && typeof backendErrors === "object") {
        const mappedErrors: SeriesFormErrors = {};
        for (const [key, msgs] of Object.entries(backendErrors)) {
          const lowerKey = key.toLowerCase();
          const firstMsg = Array.isArray(msgs) ? msgs[0] : String(msgs);
          if (lowerKey.includes("name")) mappedErrors.name = firstMsg;
          else if (lowerKey.includes("slug")) mappedErrors.slug = firstMsg;
          else if (lowerKey.includes("japan")) mappedErrors.japaneseName = firstMsg;
          else if (lowerKey.includes("order")) mappedErrors.displayOrder = firstMsg;
          else if (lowerKey.includes("thumb")) mappedErrors.thumbnailKey = firstMsg;
          else if (lowerKey.includes("desc")) mappedErrors.description = firstMsg;
        }
        setFieldErrors(mappedErrors);
      }

      setFormError(
        err.response?.data?.message ||
        err.response?.data?.title ||
        "Không thể lưu chuỗi bài học. Vui lòng kiểm tra lại thông tin."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle nhanh trạng thái hoạt động (Active / Inactive)
  const handleQuickToggleActive = async (series: SeriesResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    if (togglingId === series.id) return;

    setTogglingId(series.id);
    const newStatus = !series.isActive;

    try {
      await seriesApi.update(series.id, {
        name: series.name,
        japaneseName: series.japaneseName,
        thumbnailKey: series.thumbnailKey,
        description: series.description,
        displayOrder: series.displayOrder,
        isActive: newStatus,
      });

      setSeriesList((prev) =>
        prev.map((s) => (s.id === series.id ? { ...s, isActive: newStatus } : s))
      );
      showToast(
        `Đã ${newStatus ? "kích hoạt" : "tạm ẩn"} chuỗi bài học "${series.name}"!`
      );
    } catch (err: any) {
      console.error("Lỗi khi chuyển trạng thái series:", err);
      showToast(
        err.response?.data?.message || "Không thể cập nhật trạng thái series.",
        "error"
      );
    } finally {
      setTogglingId(null);
    }
  };

  // Mở modal xác nhận xóa
  const handleOpenDeleteModal = (item: SeriesResponse, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSeriesToDelete(item);
    setDeleteError(null);
  };

  // Đóng modal xác nhận xóa
  const handleCloseDeleteModal = () => {
    if (isDeleting) return;
    setSeriesToDelete(null);
    setDeleteError(null);
  };

  // Xác nhận thực thi DELETE /api/series/{id}
  const handleConfirmDelete = async () => {
    if (!seriesToDelete) return;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      await seriesApi.delete(seriesToDelete.id);
      setSeriesList((prev) => prev.filter((s) => s.id !== seriesToDelete.id));
      setSeriesToDelete(null);
      showToast(`Đã xóa thành công chuỗi bài học "${seriesToDelete.name}"!`);
    } catch (err: any) {
      console.error("Lỗi khi xóa series:", err);
      // Đóng modal xác nhận để hiển thị thông báo góc dưới bên phải
      setSeriesToDelete(null);

      const status = err.response?.status;
      const rawData = err.response?.data;
      const rawMsg =
        typeof rawData === "string"
          ? rawData
          : rawData?.message || rawData?.detail || rawData?.title || "";
      const lowerMsg = String(rawMsg || "").toLowerCase();

      // Kiểm tra nếu lỗi do chuỗi bài học có chứa video bên trong (409 Conflict, 400 hoặc thông báo liên quan)
      if (
        status === 409 ||
        status === 400 ||
        lowerMsg.includes("conflict") ||
        lowerMsg.includes("video") ||
        lowerMsg.includes("contain") ||
        lowerMsg.includes("constraint") ||
        lowerMsg.includes("foreign") ||
        lowerMsg.includes("reference")
      ) {
        showToast("Không thể xóa do có video bên trong", "error");
      } else {
        showToast(
          rawMsg && !lowerMsg.includes("internal")
            ? rawMsg
            : "Không thể xóa chuỗi bài học. Vui lòng thử lại sau.",
          "error"
        );
      }
    } finally {
      setIsDeleting(false);
    }
  };

  // Lọc và sắp xếp danh sách series
  const filteredSeries = useMemo(() => {
    const list = seriesList.filter((item) => {
      // Filter status
      if (activeTab === "active" && !item.isActive) return false;
      if (activeTab === "inactive" && item.isActive) return false;

      // Filter search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = item.name?.toLowerCase().includes(q);
        const matchJa = item.japaneseName?.toLowerCase().includes(q);
        const matchDesc = item.description?.toLowerCase().includes(q);
        const matchSlug = item.slug?.toLowerCase().includes(q);
        if (!matchName && !matchJa && !matchDesc && !matchSlug) return false;
      }

      return true;
    });

    // Sort
    return list.sort((a, b) => {
      if (sortBy === "order_asc") {
        return (a.displayOrder ?? 0) - (b.displayOrder ?? 0);
      }
      if (sortBy === "order_desc") {
        return (b.displayOrder ?? 0) - (a.displayOrder ?? 0);
      }
      if (sortBy === "name_asc") {
        return (a.name || "").localeCompare(b.name || "");
      }
      if (sortBy === "newest") {
        return (
          new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
        );
      }
      return 0;
    });
  }, [seriesList, activeTab, searchQuery, sortBy]);

  const activeCount = seriesList.filter((s) => s.isActive).length;
  const inactiveCount = seriesList.filter((s) => !s.isActive).length;

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-200">
      {/* ── 1. Breadcrumbs & Header ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          {/* Breadcrumbs */}
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-1">
            <Link
              href="/curator"
              className="hover:text-[#5B8267] dark:hover:text-[#88be96] flex items-center gap-1 transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Curator</span>
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-semibold text-[#5B8267] dark:text-[#88be96]">
              Chuỗi bài học
            </span>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Quản lý Chuỗi bài học
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-[#5B8267]/15 text-[#3d654a] dark:text-[#88be96] border border-[#5B8267]/25 inline-flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              <span>Curated Series</span>
            </span>
          </div>

          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed">
            Biên tập, gom nhóm và sắp xếp các video bài học theo từng chủ đề hoặc giáo trình (Anime, JLPT, Kaiwa, Đời sống) cho người học.
          </p>
        </div>

        {/* Header Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => fetchSeries(true)}
            disabled={isLoading || isRefreshing}
            title="Làm mới danh sách series"
            className="h-10 w-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-all cursor-pointer shadow-2xs active:scale-95 disabled:opacity-50"
          >
            <RotateCw
              className={cn("w-4 h-4", isRefreshing && "animate-spin text-[#5B8267]")}
            />
          </button>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="h-10 px-4 rounded-xl bg-[#5B8267] hover:bg-[#496a53] text-white text-xs sm:text-sm font-bold shadow-md shadow-[#5B8267]/20 inline-flex items-center gap-2 active:scale-98 transition-all shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Tạo Series mới</span>
          </button>
        </div>
      </div>

      {/* ── 2. Thống kê KPI Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1: Tổng số Series */}
        <div className="rounded-2xl bg-white dark:bg-[#151f28] p-4 sm:p-5 border border-[#5B8267]/40 dark:border-[#5B8267]/40 shadow-xs flex flex-col justify-between space-y-3 transition-all hover:border-[#5B8267]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Tổng số chuỗi bài
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-[#88be96] flex items-center justify-center">
              <FolderKanban className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold font-mono text-[#5B8267] dark:text-[#7ba989]">
              {isLoading ? "..." : seriesList.length}
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Toàn bộ series trong hệ thống
            </p>
          </div>
        </div>

        {/* Card 2: Đang hoạt động */}
        <div className="rounded-2xl bg-white dark:bg-[#151f28] p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-3 transition-all hover:border-emerald-400">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Đang hoạt động
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
              {isLoading ? "..." : activeCount}
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Khả dụng cho học viên xem
            </p>
          </div>
        </div>

        {/* Card 3: Tạm ẩn / Bản nháp */}
        <div className="rounded-2xl bg-white dark:bg-[#151f28] p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-3 transition-all hover:border-amber-400">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Tạm ẩn / Bản nháp
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold font-mono text-amber-600 dark:text-amber-400">
              {isLoading ? "..." : inactiveCount}
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Đang chỉnh sửa hoặc tạm dừng
            </p>
          </div>
        </div>
      </div>

      {/* ── 3. Search & Tabs Filter & View Mode ── */}
      <div className="p-3.5 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800/80 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Left: Search input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên series, tiếng Nhật, slug, mô tả..."
            className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Right: Tabs & Sort & View toggle */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Status Tabs */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#0e161e] p-1 rounded-xl border border-slate-200/60 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                activeTab === "all"
                  ? "bg-white dark:bg-[#151f28] text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              Tất cả ({seriesList.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("active")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                activeTab === "active"
                  ? "bg-white dark:bg-[#151f28] text-emerald-600 dark:text-emerald-400 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              Hoạt động ({activeCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("inactive")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                activeTab === "inactive"
                  ? "bg-white dark:bg-[#151f28] text-amber-600 dark:text-amber-400 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              Tạm ẩn ({inactiveCount})
            </button>
          </div>

          {/* Sort Selector */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="h-9 px-3 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-none focus:border-[#5B8267] cursor-pointer"
          >
            <option value="order_asc">Thứ tự (#0 ➔ #N)</option>
            <option value="order_desc">Thứ tự ngược lại</option>
            <option value="name_asc">Tên (A-Z)</option>
            <option value="newest">Mới tạo gần đây</option>
          </select>

          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#0e161e] p-1 rounded-xl border border-slate-200/60 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={cn(
                "p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer",
                viewMode === "grid" && "bg-white dark:bg-[#151f28] text-[#5B8267] dark:text-[#88be96] shadow-2xs"
              )}
              title="Xem dạng Lưới"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={cn(
                "p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer",
                viewMode === "table" && "bg-white dark:bg-[#151f28] text-[#5B8267] dark:text-[#88be96] shadow-2xs"
              )}
              title="Xem dạng Bảng"
            >
              <TableIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ── 4. Main Content: Grid / Table / Loading / Empty ── */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-72 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 p-4 space-y-3"
            >
              <div className="h-36 bg-slate-200 dark:bg-slate-700/60 rounded-xl w-full" />
              <div className="h-4 bg-slate-200 dark:bg-slate-700/60 rounded w-3/4" />
              <div className="h-3 bg-slate-200 dark:bg-slate-700/60 rounded w-1/2" />
              <div className="h-3 bg-slate-200 dark:bg-slate-700/60 rounded w-full" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-[#151f28] border border-rose-200 dark:border-rose-900/60 text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Không thể tải dữ liệu chuỗi bài học
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">{error}</p>
          <button
            type="button"
            onClick={() => fetchSeries(true)}
            className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
          >
            Thử lại ngay
          </button>
        </div>
      ) : filteredSeries.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white dark:bg-[#151f28] border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-[#5B8267]/15 text-[#5B8267] dark:text-[#88be96] flex items-center justify-center mx-auto">
            <FolderKanban className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              {searchQuery ? "Không tìm thấy chuỗi bài học phù hợp" : "Chưa có chuỗi bài học nào trong hệ thống"}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {searchQuery
                ? `Không có kết quả nào khớp với "${searchQuery}". Hãy thử từ khóa khác hoặc xóa bộ lọc.`
                : "Tạo các series bài học để xâu chuỗi các video bài học có cùng nội dung hoặc giáo trình thành lộ trình hoàn chỉnh."}
            </p>
          </div>
          {searchQuery ? (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setActiveTab("all");
              }}
              className="text-xs font-bold text-[#5B8267] hover:underline"
            >
              Xóa tìm kiếm để xem tất cả
            </button>
          ) : (
            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="px-5 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#496a53] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer shadow-md shadow-[#5B8267]/20"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo Series đầu tiên</span>
            </button>
          )}
        </div>
      ) : viewMode === "grid" ? (
        /* ── Grid View ── */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredSeries.map((series) => {
            const thumbSrc =
              series.thumbnailKey &&
              (series.thumbnailKey.startsWith("http://") ||
                series.thumbnailKey.startsWith("https://") ||
                series.thumbnailKey.startsWith("blob:") ||
                series.thumbnailKey.startsWith("data:"))
                ? series.thumbnailKey
                : "";

            const isToggling = togglingId === series.id;

            return (
              <div
                key={series.id}
                className="group rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800/80 hover:border-[#5B8267]/50 hover:shadow-lg transition-all duration-200 overflow-hidden flex flex-col justify-between"
              >
                {/* Thumbnail / Header */}
                <div className="relative aspect-video w-full bg-slate-900 overflow-hidden flex items-center justify-center group/thumb">
                  {thumbSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={thumbSrc}
                      alt={series.name || "Series"}
                      className="w-full h-full object-cover group-hover/thumb:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        (e.currentTarget as HTMLElement).style.display = "none";
                        const parent = (e.currentTarget as HTMLElement).parentElement;
                        const fallback = parent?.querySelector(".thumb-fallback") as HTMLElement;
                        if (fallback) fallback.style.display = "flex";
                      }}
                    />
                  ) : null}

                  <div
                    className={cn(
                      "thumb-fallback w-full h-full bg-gradient-to-br from-slate-800 via-slate-900 to-[#2A4232] flex-col items-center justify-center text-white/80 p-4 text-center",
                      thumbSrc ? "hidden" : "flex"
                    )}
                  >
                    <FolderKanban className="w-10 h-10 text-[#5B8267] mb-2" />
                    <span className="text-xs font-bold text-white/90 line-clamp-1">
                      {series.japaneseName || series.name || "Chuỗi bài học"}
                    </span>
                    <span className="text-[10px] text-white/50 font-mono mt-0.5">
                      #{series.slug || "series"}
                    </span>
                  </div>

                  {/* Badges on top */}
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10">
                    <span
                      className={cn(
                        "px-2.5 py-0.5 rounded-md text-[10px] font-bold shadow-xs",
                        series.isActive
                          ? "bg-emerald-500 text-white"
                          : "bg-slate-700 text-slate-300"
                      )}
                    >
                      {series.isActive ? "● Hoạt động" : "Tạm ẩn"}
                    </span>
                    {series.displayOrder !== undefined && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-900/80 text-white text-[10px] font-mono font-bold backdrop-blur-xs">
                        #{series.displayOrder}
                      </span>
                    )}
                  </div>

                  {/* Hover link to view videos */}
                  <Link
                    href={`/curator/series/${series.id}`}
                    className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover/thumb:opacity-100 transition-opacity duration-200 flex items-center justify-center backdrop-blur-[2px] cursor-pointer"
                  >
                    <div className="px-3.5 py-1.5 rounded-xl bg-white dark:bg-[#151f28] text-slate-900 dark:text-white text-xs font-bold flex items-center gap-1.5 shadow-lg">
                      <Film className="w-3.5 h-3.5 text-[#5B8267]" />
                      <span>Xem danh sách video</span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                  </Link>
                </div>

                {/* Body Series Card */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    {series.japaneseName && (
                      <span className="font-japanese text-xs font-semibold text-[#5B8267] dark:text-[#88be96] block line-clamp-1">
                        {series.japaneseName}
                      </span>
                    )}
                    <Link
                      href={`/curator/series/${series.id}`}
                      className="block group/title"
                    >
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover/title:text-[#5B8267] dark:group-hover/title:text-[#88be96] transition-colors line-clamp-2">
                        {series.name}
                      </h3>
                    </Link>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {series.description || "Chưa có mô tả chi tiết cho chuỗi bài này."}
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                      <span>Slug:</span>
                      <span className="text-slate-600 dark:text-slate-300 truncate max-w-[180px]">
                        {series.slug}
                      </span>
                    </div>

                    {/* Actions bar */}
                    <div className="flex items-center justify-between gap-1.5 pt-1">
                      <Link
                        href={`/curator/series/${series.id}`}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 hover:bg-[#5B8267] hover:text-white text-[#5B8267] dark:text-[#88be96] dark:hover:text-white text-xs font-bold transition-all cursor-pointer"
                        title="Vào xem danh sách video của chuỗi bài này"
                      >
                        <Film className="w-3.5 h-3.5" />
                        <span>Xem video</span>
                      </Link>

                      {/* Quick toggle Active */}
                      <button
                        type="button"
                        onClick={(e) => handleQuickToggleActive(series, e)}
                        disabled={isToggling}
                        title={series.isActive ? "Tạm ẩn series" : "Kích hoạt series"}
                        className={cn(
                          "p-2 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer",
                          series.isActive
                            ? "hover:bg-amber-50 dark:hover:bg-amber-950/30 text-emerald-600 dark:text-emerald-400"
                            : "hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-slate-400"
                        )}
                      >
                        {isToggling ? (
                          <Loader2 className="w-4 h-4 animate-spin text-[#5B8267]" />
                        ) : series.isActive ? (
                          <ToggleRight className="w-4 h-4" />
                        ) : (
                          <ToggleLeft className="w-4 h-4" />
                        )}
                      </button>

                      {/* Edit button */}
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(series)}
                        title="Chỉnh sửa thông tin series"
                        className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      {/* Delete button */}
                      <button
                        type="button"
                        onClick={(e) => handleOpenDeleteModal(series, e)}
                        title="Xóa chuỗi bài (Chỉ xóa được chuỗi rỗng)"
                        className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-red-50 hover:border-red-200 text-slate-400 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ── Table View ── */
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#151f28] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4 w-12 text-center">Thứ tự</th>
                  <th className="py-3 px-4 w-20">Ảnh bìa</th>
                  <th className="py-3 px-4">Tên chuỗi bài / Tiếng Nhật</th>
                  <th className="py-3 px-4">Slug định danh</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4">Ngày tạo</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                {filteredSeries.map((series) => {
                  const thumbSrc =
                    series.thumbnailKey &&
                    (series.thumbnailKey.startsWith("http://") ||
                      series.thumbnailKey.startsWith("https://") ||
                      series.thumbnailKey.startsWith("blob:") ||
                      series.thumbnailKey.startsWith("data:"))
                      ? series.thumbnailKey
                      : "";

                  const isToggling = togglingId === series.id;

                  return (
                    <tr
                      key={series.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-900/30 transition-colors"
                    >
                      {/* Display order */}
                      <td className="py-3.5 px-4 text-center font-mono font-bold text-slate-500">
                        #{series.displayOrder ?? 0}
                      </td>

                      {/* Thumbnail */}
                      <td className="py-3.5 px-4">
                        <div className="w-16 h-10 rounded-lg bg-slate-900 overflow-hidden shrink-0 flex items-center justify-center">
                          {thumbSrc ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={thumbSrc}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Film className="w-4 h-4 text-[#5B8267]" />
                          )}
                        </div>
                      </td>

                      {/* Names */}
                      <td className="py-3.5 px-4 max-w-xs">
                        <Link
                          href={`/curator/series/${series.id}`}
                          className="font-bold text-slate-900 dark:text-white hover:text-[#5B8267] dark:hover:text-[#88be96] block truncate"
                        >
                          {series.name}
                        </Link>
                        {series.japaneseName && (
                          <span className="font-japanese text-[11px] text-[#5B8267] dark:text-[#88be96] block truncate">
                            {series.japaneseName}
                          </span>
                        )}
                        {series.description && (
                          <span className="text-[11px] text-slate-400 line-clamp-1">
                            {series.description}
                          </span>
                        )}
                      </td>

                      {/* Slug */}
                      <td className="py-3.5 px-4 font-mono text-slate-500 dark:text-slate-400">
                        {series.slug}
                      </td>

                      {/* Active Status */}
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={(e) => handleQuickToggleActive(series, e)}
                          disabled={isToggling}
                          className={cn(
                            "inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-bold cursor-pointer transition-colors",
                            series.isActive
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200"
                          )}
                        >
                          {isToggling ? (
                            <Loader2 className="w-3 h-3 animate-spin text-[#5B8267]" />
                          ) : (
                            <span>{series.isActive ? "● Hoạt động" : "Tạm ẩn"}</span>
                          )}
                        </button>
                      </td>

                      {/* Created At */}
                      <td className="py-3.5 px-4 font-mono text-slate-400 text-[11px]">
                        {series.createdAt
                          ? new Date(series.createdAt).toLocaleDateString("vi-VN")
                          : "—"}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/curator/series/${series.id}`}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#5B8267] hover:text-white text-slate-600 dark:text-slate-300 transition-colors"
                            title="Vào xem danh sách video"
                          >
                            <Film className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(series)}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                            title="Sửa series"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenDeleteModal(series)}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400 text-slate-400 transition-colors cursor-pointer"
                            title="Xóa series (chỉ xóa được chuỗi rỗng)"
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
      )}

      {/* ── 5. Modal Tạo mới / Chỉnh sửa Series ── */}
      {isMounted && isModalOpen && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
            onClick={() => {
              if (!isSubmitting) setIsModalOpen(false);
            }}
          />

          <div className="relative w-full max-w-2xl bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden z-10 animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-900/40 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-[#88be96] flex items-center justify-center shrink-0">
                  <FolderKanban className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    {editingSeries ? "Chỉnh sửa Chuỗi bài học" : "Tạo Chuỗi bài học mới"}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {editingSeries
                      ? "Cập nhật thông tin tiêu đề, ảnh bìa và thứ tự hiển thị"
                      : "Điền thông tin định danh để tạo mới chuỗi bài học theo giáo trình"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                disabled={isSubmitting}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form Content */}
            <form onSubmit={handleSubmitForm} className="flex-1 overflow-y-auto p-6 space-y-5">
              {formError && (
                <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Tên chuỗi bài học & Tên tiếng Nhật */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Tên chuỗi bài học *
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="VD: Luyện nghe N2 qua Anime..."
                    className={cn(
                      "w-full h-11 px-3.5 rounded-xl border bg-slate-50/70 dark:bg-slate-900/60 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]",
                      fieldErrors.name
                        ? "border-red-500 dark:border-red-500"
                        : "border-slate-200 dark:border-slate-700"
                    )}
                  />
                  {fieldErrors.name && (
                    <span className="text-[11px] text-red-500 mt-1 block">
                      {fieldErrors.name}
                    </span>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Tên tiếng Nhật *
                  </label>
                  <input
                    type="text"
                    required
                    value={formJapaneseName}
                    onChange={(e) => handleJapaneseNameChange(e.target.value)}
                    placeholder="VD: アニメで学ぶ日本語..."
                    className={cn(
                      "w-full h-11 px-3.5 rounded-xl border bg-slate-50/70 dark:bg-slate-900/60 font-japanese text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]",
                      fieldErrors.japaneseName
                        ? "border-red-500 dark:border-red-500"
                        : "border-slate-200 dark:border-slate-700"
                    )}
                  />
                  {fieldErrors.japaneseName && (
                    <span className="text-[11px] text-red-500 mt-1 block">
                      {fieldErrors.japaneseName}
                    </span>
                  )}
                </div>
              </div>

              {/* Slug định danh & Thứ tự sắp xếp */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Đường dẫn định danh *
                    </label>
                    {editingSeries && (
                      <span className="text-[10px] text-slate-400">
                        Không thể sửa khi cập nhật
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingSeries)}
                    value={formSlug}
                    onChange={(e) => handleSlugChange(e.target.value)}
                    placeholder="luyen-nghe-n2-anime"
                    className={cn(
                      "w-full h-11 px-3.5 rounded-xl border font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]",
                      editingSeries
                        ? "bg-slate-100 dark:bg-slate-800/60 cursor-not-allowed opacity-80"
                        : "bg-slate-50/70 dark:bg-slate-900/60",
                      fieldErrors.slug
                        ? "border-red-500 dark:border-red-500"
                        : "border-slate-200 dark:border-slate-700"
                    )}
                  />
                  {fieldErrors.slug && (
                    <span className="text-[11px] text-red-500 mt-1 block">
                      {fieldErrors.slug}
                    </span>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Thứ tự hiển thị
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formDisplayOrder}
                    onChange={(e) => setFormDisplayOrder(Number(e.target.value) || 0)}
                    placeholder="0"
                    className={cn(
                      "w-full h-11 px-3.5 rounded-xl border bg-slate-50/70 dark:bg-slate-900/60 font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]",
                      fieldErrors.displayOrder
                        ? "border-red-500 dark:border-red-500"
                        : "border-slate-200 dark:border-slate-700"
                    )}
                  />
                  {fieldErrors.displayOrder && (
                    <span className="text-[11px] text-red-500 mt-1 block">
                      {fieldErrors.displayOrder}
                    </span>
                  )}
                </div>
              </div>

              {/* Ảnh bìa chuỗi bài (Thumbnail Upload / URL) */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Ảnh bìa chuỗi bài học *
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
                  {/* Preview box */}
                  <div
                    className={cn(
                      "aspect-video w-full rounded-xl bg-slate-900 border overflow-hidden flex items-center justify-center shrink-0 relative group",
                      fieldErrors.thumbnailKey
                        ? "border-red-500 dark:border-red-500"
                        : "border-slate-200 dark:border-slate-700"
                    )}
                  >
                    {thumbnailPreviewUrl || formThumbnailKey ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={thumbnailPreviewUrl || formThumbnailKey}
                        alt="Preview"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.currentTarget as HTMLElement).style.display = "none";
                        }}
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-slate-500 p-3 text-center">
                        <ImageIcon className="w-8 h-8 mb-1 text-slate-600" />
                        <span className="text-[10px]">Chưa có ảnh</span>
                      </div>
                    )}
                  </div>

                  {/* Upload Controls */}
                  <div className="sm:col-span-2 space-y-2">
                    <input
                      ref={thumbnailInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleThumbnailFileChange}
                      className="hidden"
                    />

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => thumbnailInputRef.current?.click()}
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#5B8267]" />
                        <span>Tải tệp ảnh từ máy tính</span>
                      </button>

                      {(thumbnailPreviewUrl || formThumbnailKey) && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedThumbnailFile(null);
                            setThumbnailPreviewUrl("");
                            setFormThumbnailKey("");
                            if (thumbnailInputRef.current) thumbnailInputRef.current.value = "";
                            setFieldErrors((prev) => ({
                              ...prev,
                              thumbnailKey: "Không thể thiếu ảnh bìa chuỗi bài học.",
                            }));
                          }}
                          className="px-3 py-2 rounded-xl text-xs font-semibold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                        >
                          Xóa ảnh
                        </button>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-400">
                      Định dạng hỗ trợ: PNG, JPG, WebP. Tỷ lệ tối ưu 16:9.
                    </p>

                    {fieldErrors.thumbnailKey && (
                      <span className="text-[11px] text-red-500 font-medium block">
                        {fieldErrors.thumbnailKey}
                      </span>
                    )}

                    {selectedThumbnailFile && (
                      <p className="text-[11px] text-[#5B8267] dark:text-[#88be96] font-medium truncate">
                        Tệp đã chọn: {selectedThumbnailFile.name}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Mô tả chuỗi bài học */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Mô tả chuỗi bài học
                </label>
                <textarea
                  rows={3}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Mô tả mục tiêu, cấp độ và nội dung bài học trong series này..."
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267] resize-none"
                />
              </div>

              {/* Trạng thái hoạt động (Active Toggle) */}
              <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/40">
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-slate-900 dark:text-white block">
                    Kích hoạt chuỗi bài học
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                    Khi bật, học viên có thể tìm thấy và xem chuỗi bài học này trên cổng học viên.
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setFormIsActive((prev) => !prev)}
                  className={cn(
                    "relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer",
                    formIsActive ? "bg-[#5B8267]" : "bg-slate-300 dark:bg-slate-700"
                  )}
                >
                  <span
                    className={cn(
                      "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                      formIsActive ? "translate-x-6" : "translate-x-1"
                    )}
                  />
                </button>
              </div>

              {/* Footer buttons */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
                >
                  Hủy bỏ
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting || isUploadingThumbnail}
                  className="px-5 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#496a53] text-white text-xs font-bold shadow-md shadow-[#5B8267]/20 inline-flex items-center gap-2 transition-all cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting || isUploadingThumbnail ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{isUploadingThumbnail ? "Đang tải ảnh lên..." : "Đang lưu..."}</span>
                    </>
                  ) : (
                    <span>{editingSeries ? "Lưu thay đổi" : "Tạo Series mới"}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ── 6. Modal Xác nhận Xóa Series ── */}
      {isMounted && seriesToDelete && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-4 overflow-y-auto">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
            onClick={handleCloseDeleteModal}
          />

          <div className="relative w-full max-w-md bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 z-10 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Xác nhận xóa chuỗi bài học?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Bạn có chắc chắn muốn xóa chuỗi bài học{" "}
                <strong className="text-slate-900 dark:text-white font-semibold">
                  &ldquo;{seriesToDelete.name}&rdquo;
                </strong>{" "}
                (Mã: <span className="font-mono">{seriesToDelete.slug}</span>)?
              </p>
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 text-[11px] text-amber-800 dark:text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                <span>
                  <strong>Quy tắc hệ thống:</strong> Chỉ những chuỗi bài rỗng (chưa chứa video nào) mới có thể xóa.
                </span>
              </div>
            </div>

            {deleteError && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 text-xs flex items-center gap-2 animate-in fade-in">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
                <span className="font-semibold">{deleteError}</span>
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={handleCloseDeleteModal}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
              >
                Hủy bỏ
              </button>

              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 shadow-md shadow-red-600/20"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang xóa...</span>
                  </>
                ) : (
                  <span>Xác nhận xóa</span>
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── Thông báo Toast ở góc dưới cùng bên phải ── */}
      {toastMessage && (
        <div
          role="alert"
          className={cn(
            "fixed bottom-6 right-6 z-[99999] px-4 py-3.5 rounded-2xl text-xs font-semibold shadow-2xl border animate-in fade-in slide-in-from-bottom-3 duration-200 flex items-center gap-2.5 max-w-md",
            toastMessage.type === "error"
              ? "bg-slate-900 text-white border-red-500/60 shadow-red-950/40"
              : "bg-slate-900 text-white border-slate-700 shadow-slate-950/50"
          )}
        >
          {toastMessage.type === "error" ? (
            <div className="w-5 h-5 rounded-full bg-red-500/20 text-red-400 flex items-center justify-center shrink-0">
              <AlertCircle className="w-4 h-4" />
            </div>
          ) : (
            <span className="w-2.5 h-2.5 rounded-full bg-[#5B8267] animate-ping shrink-0" />
          )}

          <span className="leading-snug text-slate-100">{toastMessage.text}</span>

          <button
            type="button"
            onClick={() => setToastMessage(null)}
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
