"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Search,
  RotateCw,
  FolderKanban,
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
} from "@/types/series";
import { cn } from "@/lib/utils";

export default function MySeriesPage() {
  const [seriesList, setSeriesList] = useState<SeriesResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "active" | "inactive">("all");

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
  const [formDisplayOrder, setFormDisplayOrder] = useState<number>(0);
  const [formIsActive, setFormIsActive] = useState<boolean>(true);
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState<string>("");
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState<boolean>(false);
  const thumbnailInputRef = useRef<HTMLInputElement | null>(null);

  // Form submit state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<SeriesFormErrors>({});

  // Delete modal state (DELETE /api/series/{id})
  const [seriesToDelete, setSeriesToDelete] = useState<SeriesResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Toast State
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // 1. Tải danh sách series của tôi
  const fetchMySeries = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      const data = await seriesApi.getMySeries();
      setSeriesList(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error("Lỗi khi tải danh sách series của tôi:", err);
      setError(
        err.response?.data?.message ||
        "Không thể tải danh sách series. Vui lòng thử lại sau."
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchMySeries();
  }, [fetchMySeries]);

  // Tự động gợi ý slug khi gõ name (nếu người dùng chưa chỉnh sửa slug thủ công)
  const handleNameChange = (val: string) => {
    setFormName(val);
    if (fieldErrors.name) {
      setFieldErrors((prev) => ({ ...prev, name: undefined }));
    }
    if (!isSlugManual) {
      const autoSlug = toSeriesSlug(val);
      setFormSlug(autoSlug);
      if (fieldErrors.slug) {
        setFieldErrors((prev) => ({ ...prev, slug: undefined }));
      }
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

  // Xử lý khi người dùng chọn ảnh bìa:
  // CHỈ lưu file vào state và hiển thị preview cục bộ,
  // TUYỆT ĐỐI CHƯA gọi presign-url hay upload S3 tại đây!
  // Chỉ khi người dùng bấm "Tạo Series" / "Lưu thay đổi", hệ thống mới chạy presign-url để upload!
  const handleThumbnailFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Vui lòng chọn tệp hình ảnh hợp lệ (PNG, JPG, WebP).");
      return;
    }

    setSelectedThumbnailFile(file);
    const localUrl = URL.createObjectURL(file);
    setThumbnailPreviewUrl(localUrl);
    if (fieldErrors.thumbnailKey) {
      setFieldErrors((prev) => ({ ...prev, thumbnailKey: undefined }));
    }
  };

  // Lưu tạo mới hoặc cập nhật series
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const effectiveSlug = (formSlug.trim() || toSeriesSlug(formName)).toLowerCase();

    // 1. Client-side Validation theo đúng schema Swagger & nghiệp vụ
    if (editingSeries) {
      const validation = validateUpdateSeries({
        name: formName.trim(),
        japaneseName: formJapaneseName.trim() || undefined,
        thumbnailKey: formThumbnailKey.trim() || undefined,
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
        japaneseName: formJapaneseName.trim() || undefined,
        thumbnailKey: formThumbnailKey.trim() || undefined,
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

      // BƯỚC 1: Nếu người dùng đã chọn tệp ảnh mới -> Chỉ lúc này mới chạy presign-url & upload lên S3!
      if (selectedThumbnailFile) {
        setIsUploadingThumbnail(true);
        try {
          const uploadRes = await storageApi.uploadFile(selectedThumbnailFile);
          if (uploadRes?.key) {
            activeThumbnailKey = uploadRes.key;
            setFormThumbnailKey(uploadRes.key);
          }
        } catch (uploadErr) {
          console.error("Lỗi khi xin presign-url hoặc upload ảnh bìa:", uploadErr);
          setFormError("Không thể tải ảnh bìa lên máy chủ lưu trữ (S3). Vui lòng thử lại!");
          setIsSubmitting(false);
          setIsUploadingThumbnail(false);
          return;
        } finally {
          setIsUploadingThumbnail(false);
        }
      }

      if (editingSeries) {
        // Cập nhật series (PUT /api/series/{id}) - Đúng schema Swagger (không có slug, sourceType không đổi)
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
        showToast("Cập nhật series thành công!");
      } else {
        // Tạo mới series (POST /api/series) - Đúng schema Swagger Learner & Curator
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

        // Đảm bảo series mới tạo luôn ở trạng thái "Đang hoạt động" (isActive = true)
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
            console.warn("Không thể tự động kích hoạt series qua PUT:", activateErr);
            created = { ...resolvedCreated, isActive: true };
          }
        } else if (formIsActive) {
          created = { ...resolvedCreated, isActive: true };
        } else {
          created = resolvedCreated;
        }

        // Tạo đối tượng hiển thị ngay lập tức với đầy đủ thông tin: tên, ảnh, slug, mô tả...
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
          sourceType: "learner",
          createdAt: created?.createdAt || new Date().toISOString(),
        };

        // Đưa ngay vào danh sách để hiển thị ngay và luôn cho người dùng
        setSeriesList((prev) => [completeNewSeries, ...prev.filter((s) => s.id !== completeNewSeries.id)]);
        showToast("Đã tạo series mới thành công và đang hoạt động!");
      }

      setIsModalOpen(false);
      setSelectedThumbnailFile(null);

      // Đồng bộ toàn bộ dữ liệu mới nhất từ máy chủ
      try {
        await fetchMySeries(true);
      } catch (syncErr) {
        console.warn("Đồng bộ danh sách series từ server:", syncErr);
      }
    } catch (err: any) {
      console.error("Lỗi khi lưu series:", err);
      // Xử lý ModelState validation errors từ backend nếu có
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
        "Không thể lưu series. Vui lòng kiểm tra lại thông tin."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Mở modal xác nhận xóa
  const handleOpenDeleteModal = (item: SeriesResponse) => {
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
      showToast(`Đã xóa thành công chuỗi bài học "${seriesToDelete.name}"!`);
      setSeriesToDelete(null);
    } catch (err: any) {
      console.error("Lỗi khi xóa series:", err);
      // Ràng buộc nghiệp vụ Swagger: Only empty series (with no videos) can be deleted.
      const status = err.response?.status;
      const serverMsg =
        err.response?.data?.message ||
        err.response?.data?.title ||
        err.response?.data?.detail;

      if (
        status === 400 ||
        status === 409 ||
        (serverMsg && serverMsg.toLowerCase().includes("video"))
      ) {
        setDeleteError(
          serverMsg ||
          "Không thể xóa: Chuỗi bài học này đang chứa video. Hệ thống chỉ cho phép xóa những chuỗi bài rỗng!"
        );
      } else {
        setDeleteError(
          serverMsg || "Không thể xóa chuỗi bài học. Vui lòng thử lại sau."
        );
      }
    } finally {
      setIsDeleting(false);
    }
  };

  // Lọc series theo tìm kiếm & trạng thái
  const filteredSeries = useMemo(() => {
    return seriesList.filter((item) => {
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
  }, [seriesList, activeTab, searchQuery]);

  const activeCount = seriesList.filter((s) => s.isActive).length;
  const inactiveCount = seriesList.filter((s) => !s.isActive).length;

  return (
    <div className="space-y-6 pb-20 pt-2 animate-in fade-in duration-300">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-slate-900 text-white text-xs font-semibold shadow-xl border border-slate-700 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. Header Navigation & Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/video_library"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#5B8267] transition-colors group"
          >
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
            <span>Quay lại Thư viện video</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Series bài học của tôi
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-[#5B8267]/10 text-[#5B8267] border border-[#5B8267]/20">
              Learner Series
            </span>
          </div>

          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
            Tập hợp các video học tiếng Nhật theo chủ đề (Anime, JLPT, Kaiwa, Podcast) thành một chuỗi bài liền mạch để theo dõi tiến độ dễ dàng.
          </p>
        </div>

        {/* Right CTA: Refresh and Create Series button */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => fetchMySeries(true)}
            disabled={isLoading || isRefreshing}
            title="Làm mới danh sách series"
            className="h-11 w-11 rounded-full border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 flex items-center justify-center transition-all cursor-pointer shadow-2xs active:scale-95 disabled:opacity-50"
          >
            <RotateCw
              className={`w-4 h-4 ${isRefreshing ? "animate-spin text-[#5B8267]" : ""}`}
            />
          </button>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs sm:text-sm font-bold shadow-md shadow-[#5B8267]/25 inline-flex items-center gap-2 active:scale-98 transition-all shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Tạo Series mới</span>
          </button>
        </div>
      </div>

      {/* 2. Thống kê nhanh */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center shrink-0">
            <FolderKanban className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Tổng số chuỗi bài</div>
            <div className="text-xl font-extrabold text-slate-900 mt-0.5">
              {isLoading ? "..." : seriesList.length}
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Đang hoạt động</div>
            <div className="text-xl font-extrabold text-emerald-700 mt-0.5">
              {isLoading ? "..." : activeCount}
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Tạm ẩn / Bản nháp</div>
            <div className="text-xl font-extrabold text-slate-700 mt-0.5">
              {isLoading ? "..." : inactiveCount}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Search & Tabs Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-2 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
        {/* Filter Tabs */}
        <div className="flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab("all")}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
              activeTab === "all"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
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
                ? "bg-white text-emerald-700 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            Đang hoạt động ({activeCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("inactive")}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
              activeTab === "inactive"
                ? "bg-white text-slate-700 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            Tạm ẩn ({inactiveCount})
          </button>
        </div>

        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên series, tiếng Nhật, slug..."
            className="w-full bg-slate-50 border border-slate-200/80 rounded-xl pl-9 pr-8 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:bg-white transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 4. Nội dung danh sách Series */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse p-4 space-y-3"
            >
              <div className="h-32 bg-slate-100 rounded-xl w-full" />
              <div className="h-4 bg-slate-100 rounded w-3/4" />
              <div className="h-3 bg-slate-100 rounded w-1/2" />
              <div className="h-3 bg-slate-100 rounded w-full" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="p-8 rounded-2xl bg-white border border-rose-200 text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <h3 className="text-base font-bold text-slate-900">Không thể tải dữ liệu series</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">{error}</p>
          <button
            type="button"
            onClick={() => fetchMySeries(true)}
            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
          >
            Thử lại ngay
          </button>
        </div>
      ) : filteredSeries.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white border border-dashed border-slate-200 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center mx-auto">
            <FolderKanban className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-slate-900">
              {searchQuery ? "Không tìm thấy series phù hợp" : "Bạn chưa tạo series nào"}
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {searchQuery
                ? "Hãy thử tìm kiếm với từ khóa khác hoặc xóa bộ lọc."
                : "Tạo series để liên kết các bài học cùng giáo trình hoặc chủ đề, giúp bạn theo dõi việc học tiếng Nhật có hệ thống hơn."}
            </p>
          </div>
          {!searchQuery && (
            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="px-5 py-2.5 rounded-full bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer shadow-md shadow-[#5B8267]/20"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo Series đầu tiên của bạn</span>
            </button>
          )}
        </div>
      ) : (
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

            return (
              <div
                key={series.id}
                className="group rounded-2xl bg-white border border-slate-200/90 hover:border-[#5B8267]/40 hover:shadow-lg transition-all duration-200 overflow-hidden flex flex-col"
              >
                {/* Thumbnail / Header của Series Card */}
                <Link
                  href={`/my-series/${series.id}`}
                  className="relative aspect-video w-full bg-slate-900 overflow-hidden flex items-center justify-center group/thumb cursor-pointer"
                  title="Nhấn để xem danh sách video trong chuỗi bài này"
                >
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
                    <Film className="w-10 h-10 text-[#5B8267] mb-2" />
                    <span className="text-xs font-bold text-white/90 line-clamp-1">
                      {series.japaneseName || series.name || "Chuỗi bài học"}
                    </span>
                    <span className="text-[10px] text-white/50 font-mono mt-0.5">
                      {series.slug || "series"}
                    </span>
                  </div>

                  {/* Hover Overlay Hint */}
                  <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover/thumb:opacity-100 transition-opacity duration-200 flex items-center justify-center backdrop-blur-[2px]">
                    <div className="px-3 py-1.5 rounded-full bg-white/90 text-slate-900 text-xs font-bold flex items-center gap-1.5 shadow-lg">
                      <Film className="w-3.5 h-3.5 text-[#5B8267]" />
                      <span>Xem video</span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                  </div>

                  {/* Badge trạng thái */}
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10">
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-full text-[10px] font-bold shadow-xs",
                        series.isActive
                          ? "bg-emerald-500 text-white"
                          : "bg-slate-700 text-slate-300"
                      )}
                    >
                      {series.isActive ? "Đang hoạt động" : "Tạm ẩn"}
                    </span>
                    {series.displayOrder !== undefined && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-900/80 text-white text-[10px] font-mono font-bold backdrop-blur-xs">
                        #{series.displayOrder}
                      </span>
                    )}
                  </div>
                </Link>

                {/* Body Series Card */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    {series.japaneseName && (
                      <span className="text-[11px] font-semibold text-[#5B8267] block line-clamp-1">
                        {series.japaneseName}
                      </span>
                    )}
                    <Link href={`/my-series/${series.id}`} className="block group/title">
                      <h3 className="text-sm font-bold text-slate-900 group-hover/title:text-[#5B8267] transition-colors line-clamp-2 cursor-pointer">
                        {series.name}
                      </h3>
                    </Link>
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {series.description || "Chưa có mô tả chi tiết cho series này."}
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                      <span>Slug:</span>
                      <span className="text-slate-600 truncate max-w-[180px]">
                        {series.slug}
                      </span>
                    </div>

                    {/* Actions bar */}
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <Link
                        href={`/my-series/${series.id}`}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs font-bold transition-all shadow-xs shadow-[#5B8267]/20 cursor-pointer"
                        title="Vào xem danh sách video của chuỗi bài này"
                      >
                        <Film className="w-3.5 h-3.5" />
                        <span>Xem video</span>
                      </Link>

                      <Link
                        href={`/upload?seriesId=${series.id}`}
                        className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-[#5B8267] hover:border-[#5B8267]/40 hover:bg-[#5B8267]/5 transition-colors cursor-pointer"
                        title="Tải video mới vào chuỗi bài này"
                      >
                        <Plus className="w-4 h-4" />
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(series)}
                        className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer"
                        title="Chỉnh sửa series"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenDeleteModal(series)}
                        className="p-2 rounded-xl border border-rose-200 text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Xóa chuỗi bài học này"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 5. Modal Tạo mới / Chỉnh sửa Series */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center">
                  <FolderKanban className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {editingSeries ? "Chỉnh sửa chuỗi bài học" : "Tạo chuỗi bài học mới"}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {editingSeries
                      ? "Cập nhật thông tin chi tiết của chuỗi bài học"
                      : "Tập hợp các video thành một chuỗi bài liền mạch"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmitForm} className="p-6 space-y-4 overflow-y-auto flex-1">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Tên chuỗi bài */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>Tên chuỗi bài (Việt hoặc Anh) *</span>
                  <span className="text-[10px] text-rose-500 font-normal">Bắt buộc</span>
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Ví dụ: Luyện nghe N3 qua Anime"
                  className={cn(
                    "w-full bg-slate-50 border rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:bg-white transition-all",
                    fieldErrors.name
                      ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20 bg-rose-50/30"
                      : "border-slate-200 focus:ring-[#5B8267]/20"
                  )}
                />
                {fieldErrors.name && (
                  <p className="text-[11px] text-rose-600 font-medium flex items-center gap-1 mt-1">
                    <span>⚠</span>
                    <span>{fieldErrors.name}</span>
                  </p>
                )}
              </div>

              {/* Tên tiếng Nhật */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Tên tiếng Nhật (Japanese Name)
                </label>
                <input
                  type="text"
                  value={formJapaneseName}
                  onChange={(e) => {
                    setFormJapaneseName(e.target.value);
                    if (fieldErrors.japaneseName) {
                      setFieldErrors((prev) => ({ ...prev, japaneseName: undefined }));
                    }
                  }}
                  placeholder="Ví dụ: アニメで学ぶ日本語N3"
                  className={cn(
                    "w-full bg-slate-50 border rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:bg-white transition-all",
                    fieldErrors.japaneseName
                      ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20 bg-rose-50/30"
                      : "border-slate-200 focus:ring-[#5B8267]/20"
                  )}
                />
                {fieldErrors.japaneseName && (
                  <p className="text-[11px] text-rose-600 font-medium flex items-center gap-1 mt-1">
                    <span>⚠</span>
                    <span>{fieldErrors.japaneseName}</span>
                  </p>
                )}
              </div>

              {/* Slug thân thiện */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>Đường dẫn định danh (Slug) *</span>
                  <span className="text-[10px] text-slate-400">
                    {editingSeries
                      ? "Cố định (không thay đổi khi cập nhật)"
                      : "Tự động sinh hoặc tùy chỉnh"}
                  </span>
                </label>
                <input
                  type="text"
                  value={formSlug}
                  disabled={Boolean(editingSeries)}
                  onChange={(e) => {
                    if (editingSeries) return;
                    setIsSlugManual(true);
                    setFormSlug(e.target.value);
                    if (fieldErrors.slug) {
                      setFieldErrors((prev) => ({ ...prev, slug: undefined }));
                    }
                  }}
                  placeholder="anime-hoc-tieng-nhat-n3"
                  className={cn(
                    "w-full rounded-xl px-3.5 py-2.5 text-xs font-mono transition-all",
                    editingSeries
                      ? "bg-slate-100 text-slate-500 border border-slate-200 cursor-not-allowed select-none"
                      : "bg-slate-50 border text-slate-900 focus:outline-none focus:ring-2 focus:bg-white",
                    fieldErrors.slug && !editingSeries
                      ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20 bg-rose-50/30"
                      : "border-slate-200 focus:ring-[#5B8267]/20"
                  )}
                />
                {fieldErrors.slug && !editingSeries && (
                  <p className="text-[11px] text-rose-600 font-medium flex items-center gap-1 mt-1">
                    <span>⚠</span>
                    <span>{fieldErrors.slug}</span>
                  </p>
                )}
              </div>

              {/* Mô tả */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Mô tả chuỗi bài học
                </label>
                <textarea
                  rows={3}
                  value={formDescription}
                  onChange={(e) => {
                    setFormDescription(e.target.value);
                    if (fieldErrors.description) {
                      setFieldErrors((prev) => ({ ...prev, description: undefined }));
                    }
                  }}
                  placeholder="Mô tả nội dung, mục tiêu kiến thức hoặc cấp độ JLPT phù hợp..."
                  className={cn(
                    "w-full bg-slate-50 border rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:bg-white resize-none transition-all",
                    fieldErrors.description
                      ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20 bg-rose-50/30"
                      : "border-slate-200 focus:ring-[#5B8267]/20"
                  )}
                />
                {fieldErrors.description && (
                  <p className="text-[11px] text-rose-600 font-medium flex items-center gap-1 mt-1">
                    <span>⚠</span>
                    <span>{fieldErrors.description}</span>
                  </p>
                )}
              </div>

              {/* Tải ảnh bìa (Thumbnail File Upload) & Thứ tự hiển thị */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">
                      Ảnh bìa chuỗi bài học
                    </label>
                    <span className="text-[10px] text-slate-400">Định dạng JPG, PNG, WebP</span>
                  </div>

                  <input
                    ref={thumbnailInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleThumbnailFileChange}
                  />

                  {thumbnailPreviewUrl || formThumbnailKey ? (
                    <div className="relative aspect-[21/9] sm:aspect-video w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 group/thumb">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={thumbnailPreviewUrl || formThumbnailKey}
                        alt="Ảnh bìa series"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <button
                          type="button"
                          disabled={isUploadingThumbnail}
                          onClick={() => thumbnailInputRef.current?.click()}
                          className="px-3.5 py-1.5 rounded-xl bg-white text-slate-900 text-xs font-bold hover:bg-slate-100 transition-colors shadow-md inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {isUploadingThumbnail ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          <span>Đổi ảnh khác</span>
                        </button>
                        <button
                          type="button"
                          disabled={isUploadingThumbnail || isSubmitting}
                          onClick={() => {
                            setSelectedThumbnailFile(null);
                            setFormThumbnailKey("");
                            setThumbnailPreviewUrl("");
                            if (thumbnailInputRef.current) thumbnailInputRef.current.value = "";
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 transition-colors shadow-md inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Xóa</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => !isUploadingThumbnail && thumbnailInputRef.current?.click()}
                      className="w-full aspect-[21/9] rounded-2xl border-2 border-dashed border-slate-200 hover:border-[#5B8267] bg-slate-50 hover:bg-[#5B8267]/5 transition-all flex flex-col items-center justify-center gap-2 cursor-pointer p-4 text-center group/drop"
                    >
                      {isUploadingThumbnail ? (
                        <>
                          <Loader2 className="w-6 h-6 animate-spin text-[#5B8267]" />
                          <span className="text-xs font-bold text-[#5B8267]">Đang tải ảnh lên máy chủ...</span>
                        </>
                      ) : (
                        <>
                          <div className="w-10 h-10 rounded-2xl bg-white group-hover/drop:bg-[#5B8267]/10 text-slate-500 group-hover/drop:text-[#5B8267] flex items-center justify-center shadow-xs transition-colors">
                            <ImageIcon className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-800 group-hover/drop:text-[#5B8267] transition-colors">
                              Nhấn để tải tệp ảnh bìa từ máy tính
                            </p>
                            <p className="text-[10px] text-slate-400 mt-0.5">Khuyến nghị tỉ lệ 16:9 (JPG, PNG, WebP)</p>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {fieldErrors.thumbnailKey && (
                    <p className="text-[11px] text-rose-600 font-medium flex items-center gap-1 mt-1">
                      <span>⚠</span>
                      <span>{fieldErrors.thumbnailKey}</span>
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">
                    Thứ tự sắp xếp (Display Order)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formDisplayOrder}
                    onChange={(e) => {
                      setFormDisplayOrder(parseInt(e.target.value, 10) || 0);
                      if (fieldErrors.displayOrder) {
                        setFieldErrors((prev) => ({ ...prev, displayOrder: undefined }));
                      }
                    }}
                    className={cn(
                      "w-full bg-slate-50 border rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:bg-white transition-all",
                      fieldErrors.displayOrder
                        ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20 bg-rose-50/30"
                        : "border-slate-200 focus:ring-[#5B8267]/20"
                    )}
                  />
                  {fieldErrors.displayOrder && (
                    <p className="text-[11px] text-rose-600 font-medium flex items-center gap-1 mt-1">
                      <span>⚠</span>
                      <span>{fieldErrors.displayOrder}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Trạng thái hoạt động */}
              <div className="pt-2">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={formIsActive}
                    onChange={(e) => setFormIsActive(e.target.checked)}
                    className="w-4 h-4 rounded text-[#5B8267] focus:ring-[#5B8267] border-slate-300 cursor-pointer"
                  />
                  <span className="text-xs font-bold text-slate-800">
                    Kích hoạt chuỗi bài (Hiển thị cho các video thành viên)
                  </span>
                </label>
              </div>

              {/* Modal Footer Actions */}
              <div className="pt-4 flex items-center justify-end gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs font-bold shadow-md shadow-[#5B8267]/20 inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <RotateCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang lưu...</span>
                    </>
                  ) : (
                    <span>{editingSeries ? "Lưu thay đổi" : "Tạo Series"}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Modal Xác nhận Xóa Series (DELETE /api/series/{id}) */}
      {seriesToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-6 pb-0 flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-bold text-slate-900">
                  Xác nhận xóa chuỗi bài học
                </h3>
                <p className="text-[11px] font-mono text-slate-400 mt-0.5 truncate">
                  DELETE /api/series/{seriesToDelete.id}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseDeleteModal}
                disabled={isDeleting}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5">
                <div className="text-xs font-bold text-slate-900 line-clamp-1">
                  {seriesToDelete.name}
                </div>
                {seriesToDelete.japaneseName && (
                  <div className="text-xs text-slate-500 line-clamp-1">
                    {seriesToDelete.japaneseName}
                  </div>
                )}
                <div className="text-[11px] font-mono text-slate-400">
                  slug: {seriesToDelete.slug}
                </div>
              </div>

              {/* Business Rule Warning Note */}
              <div className="p-3 rounded-xl bg-amber-50/90 border border-amber-200 text-amber-800 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <span className="font-bold">Quy định từ hệ thống:</span> Chỉ chuỗi bài học <span className="font-semibold text-amber-900 underline underline-offset-2">rỗng (chưa chứa video nào)</span> mới có thể xóa thành công.
                </div>
              </div>

              {/* Error feedback if deletion failed */}
              {deleteError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2 animate-in fade-in">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div className="leading-relaxed">{deleteError}</div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-slate-50/80 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={handleCloseDeleteModal}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/60 cursor-pointer transition-colors disabled:opacity-50"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-600/20 inline-flex items-center gap-2 cursor-pointer transition-all disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <RotateCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang xóa...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xác nhận xóa</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
