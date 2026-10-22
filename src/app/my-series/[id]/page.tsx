"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Search,
  Filter,
  Layers,
  Video,
  Play,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  RotateCw,
  Edit3,
  Trash2,
  ExternalLink,
  Film,
  FolderKanban,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  Loader2,
  Calendar,
  Hash,
  Share2,
  Check,
  X,
  AlertCircle,
  ImageIcon,
  Upload,
} from "lucide-react";
import { seriesApi, videoApi, storageApi } from "@/api";
import {
  SeriesResponse,
  UpdateSeriesRequest,
  SeriesFormErrors,
  validateUpdateSeries,
} from "@/types/series";
import { LearnerVideoItem } from "@/types/video-api";
import {
  ImportedVideo,
  VideoProcessingStatus,
} from "@/types/video-management";
import {
  mapLearnerVideoToImportedVideo,
  calculateVideoManagementStats,
} from "@/services/video-management-data";
import { VideoStatusCard } from "@/components/video-management/video-status-card";
import { EditVideoModal } from "@/components/video-management/edit-video-modal";
import { cn } from "@/lib/utils";

export default function SeriesDetailPage() {
  const params = useParams();
  const router = useRouter();
  const rawId = (params?.id as string) || "";

  // 1. State chính
  const [series, setSeries] = useState<SeriesResponse | null>(null);
  const [videos, setVideos] = useState<ImportedVideo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 2. State tìm kiếm video & phân trang (mỗi 5 video / trang)
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 5;

  // 3. State modal sửa video
  const [editingVideo, setEditingVideo] = useState<ImportedVideo | null>(null);
  const [isEditVideoModalOpen, setIsEditVideoModalOpen] = useState(false);

  // 4. State xóa video
  const [deletingVideoId, setDeletingVideoId] = useState<string | null>(null);
  const [isDeletingVideo, setIsDeletingVideo] = useState(false);

  // 5. State modal sửa Series
  const [isEditSeriesModalOpen, setIsEditSeriesModalOpen] = useState(false);
  const [isUpdatingSeries, setIsUpdatingSeries] = useState(false);
  const [seriesFormName, setSeriesFormName] = useState("");
  const [seriesFormJapaneseName, setSeriesFormJapaneseName] = useState("");
  const [seriesFormThumbnailKey, setSeriesFormThumbnailKey] = useState("");
  const [selectedThumbnailFile, setSelectedThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState<string>("");
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);
  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  const [seriesFormDescription, setSeriesFormDescription] = useState("");
  const [seriesFormDisplayOrder, setSeriesFormDisplayOrder] = useState<number>(0);
  const [seriesFormIsActive, setSeriesFormIsActive] = useState(true);
  const [seriesFieldErrors, setSeriesFieldErrors] = useState<SeriesFormErrors>({});
  const [seriesSubmitError, setSeriesSubmitError] = useState<string | null>(null);

  // 6. Toast thông báo
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // 7. Tải dữ liệu Series & Video
  const loadData = useCallback(
    async (isManualRefresh = false) => {
      if (!rawId) return;
      if (isManualRefresh) setIsRefreshing(true);
      else setIsLoading(true);
      setError(null);

      try {
        let seriesResult: SeriesResponse | null = null;
        const isUuid =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            rawId
          );

        // BƯỚC 1: Ưu tiên tra cứu từ danh sách series của tôi (/api/series/me)
        // Endpoint này trả về toàn bộ series của Learner hiện tại (cả Active lẫn Tạm ẩn) mà KHÔNG BAO GIỜ bị lỗi 400
        try {
          const mySeriesList = await seriesApi.getMySeries();
          seriesResult =
            mySeriesList.find(
              (s) =>
                (s.id && s.id.toLowerCase() === rawId.toLowerCase()) ||
                (s.slug && s.slug.toLowerCase() === rawId.toLowerCase())
            ) || null;
        } catch (mySeriesErr) {
          console.warn("Không thể tải từ /api/series/me:", mySeriesErr);
        }

        // BƯỚC 2: Nếu chưa tìm thấy (ví dụ series tuyển chọn), gọi endpoint chi tiết /api/series/{id}
        if (!seriesResult) {
          try {
            if (isUuid) {
              seriesResult = await seriesApi.getById(rawId);
            } else {
              seriesResult = await seriesApi.getBySlug(rawId);
            }
          } catch (firstErr) {
            console.warn("Endpoint chi tiết ban đầu không thành công, thử fallback:", firstErr);
            try {
              if (isUuid) {
                seriesResult = await seriesApi.getBySlug(rawId);
              } else {
                seriesResult = await seriesApi.getById(rawId);
              }
            } catch (secondErr) {
              console.warn("Cả hai endpoint chi tiết đều không thành công:", secondErr);
            }
          }
        }

        // BƯỚC 3: Nếu vẫn chưa có thông tin series (trường hợp tạm ẩn trên server), dựng object an toàn
        if (!seriesResult) {
          seriesResult = {
            id: isUuid ? rawId : "",
            slug: !isUuid ? rawId : "series-detail",
            name: "Chuỗi bài học",
            isActive: true,
          };
        }

        setSeries(seriesResult);

        // BƯỚC 4: Lấy danh sách video của learner cho series này
        // Tránh lỗi 400 bằng cách chỉ gửi seriesId khi là GUID chuẩn, và có fallback an toàn
        const targetSeriesId = seriesResult?.id || (isUuid ? rawId : "");
        const isTargetUuid =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            targetSeriesId
          );

        let items: LearnerVideoItem[] = [];
        try {
          const queryParams: any = { pageSize: 100 };
          if (isTargetUuid) {
            queryParams.seriesId = targetSeriesId;
          }
          const res = await videoApi.getMyVideos(queryParams);
          items = res?.items || [];
        } catch (videoQueryErr) {
          console.warn("Gọi getMyVideos với seriesId gặp lỗi, chuyển sang tải toàn bộ video của learner:", videoQueryErr);
          try {
            const fallbackRes = await videoApi.getMyVideos({ pageSize: 100 });
            items = fallbackRes?.items || [];
          } catch (fallbackErr) {
            console.error("Không thể tải danh sách video:", fallbackErr);
            items = [];
          }
        }

        // BƯỚC 5: Lọc các video thực sự thuộc series này
        const targetSlugLower = (seriesResult?.slug || (!isUuid ? rawId : "")).toLowerCase();
        const targetIdLower = (seriesResult?.id || (isUuid ? rawId : "")).toLowerCase();

        const filteredBySeries = items.filter((v: LearnerVideoItem) => {
          if (!v.series) return false;
          const vId = (v.series.id || "").toLowerCase();
          const vSlug = (v.series.slug || "").toLowerCase();
          return (
            (targetIdLower && vId === targetIdLower) ||
            (targetSlugLower && vSlug === targetSlugLower)
          );
        });

        let sourceList: LearnerVideoItem[] = [];
        if (filteredBySeries.length > 0) {
          sourceList = filteredBySeries;
        } else if (
          items.length > 0 &&
          items.every((v: LearnerVideoItem) => !v.series || (v.series.id && v.series.id.toLowerCase() === targetIdLower))
        ) {
          sourceList = items;
        } else {
          sourceList = [];
        }

        const mappedVideos: ImportedVideo[] = sourceList.map(mapLearnerVideoToImportedVideo);

        // Sắp xếp video theo sortOrder tăng dần (hoặc thứ tự bài học)
        mappedVideos.sort(
          (a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)
        );

        setVideos(mappedVideos);
      } catch (err: any) {
        console.error("Lỗi khi tải dữ liệu chuỗi bài học:", err);
        setError(
          err?.response?.data?.message ||
            err?.message ||
            "Không thể tải thông tin chuỗi bài học hoặc danh sách video."
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [rawId]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Reset trang về 1 khi từ khóa tìm kiếm thay đổi
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  // Thống kê nhanh video trong series (giữ nguyên tổng số video)
  const stats = useMemo(() => {
    const total = videos.length;
    const approved = videos.filter(
      (v) => v.status === "approved" || v.status === "completed"
    ).length;

    return { total, approved };
  }, [videos]);

  // Danh sách video đã được phê duyệt và khớp từ khóa tìm kiếm
  const approvedVideos = useMemo(() => {
    return videos.filter((v) => {
      // 1. Chỉ hiển thị video khi đã được phê duyệt
      const isApproved = v.status === "approved" || v.status === "completed";
      if (!isApproved) return false;

      // 2. Lọc theo từ khóa tìm kiếm
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = v.title.toLowerCase().includes(q);
        const matchJa = v.japaneseTitle?.toLowerCase().includes(q);
        const matchCat = v.category?.toLowerCase().includes(q);
        const matchReq = v.requestId?.toLowerCase().includes(q);
        if (!matchTitle && !matchJa && !matchCat && !matchReq) return false;
      }

      return true;
    });
  }, [videos, searchQuery]);

  // Tính toán phân trang (5 video / trang)
  const totalPages = Math.max(1, Math.ceil(approvedVideos.length / ITEMS_PER_PAGE));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  const paginatedVideos = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
    return approvedVideos.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [approvedVideos, safeCurrentPage]);

  // Xóa video
  const handleDeleteVideo = async () => {
    if (!deletingVideoId) return;
    setIsDeletingVideo(true);
    try {
      await videoApi.deleteVideo(deletingVideoId);
      setVideos((prev) => prev.filter((v) => v.id !== deletingVideoId));
      showToast("Đã xóa video khỏi chuỗi bài học thành công.");
      setDeletingVideoId(null);
    } catch (err: any) {
      alert(
        err?.response?.data?.message ||
          err?.message ||
          "Không thể xóa video này."
      );
    } finally {
      setIsDeletingVideo(false);
    }
  };

  // Xử lý khi chọn ảnh bìa:
  // CHỈ lưu file vào state và hiển thị preview cục bộ,
  // TUYỆT ĐỐI CHƯA gọi presign-url hay upload S3 tại đây!
  // Chỉ khi người dùng bấm "Lưu thay đổi", hệ thống mới chạy presign-url để upload!
  const handleThumbnailFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("Vui lòng chọn tệp hình ảnh hợp lệ (JPG, PNG, WebP)");
      return;
    }

    setSelectedThumbnailFile(file);
    const localPreview = URL.createObjectURL(file);
    setThumbnailPreviewUrl(localPreview);
  };

  // Mở modal sửa Series
  const handleOpenEditSeries = () => {
    if (!series) return;
    setSeriesFormName(series.name || "");
    setSeriesFormJapaneseName(series.japaneseName || "");
    setSeriesFormThumbnailKey(series.thumbnailKey || "");
    setSelectedThumbnailFile(null);
    setThumbnailPreviewUrl(series.thumbnailKey || "");
    setSeriesFormDescription(series.description || "");
    setSeriesFormDisplayOrder(series.displayOrder ?? 0);
    setSeriesFormIsActive(series.isActive ?? true);
    setSeriesFieldErrors({});
    setSeriesSubmitError(null);
    setIsEditSeriesModalOpen(true);
  };

  // Submit cập nhật Series (PUT /api/series/{id})
  const handleUpdateSeries = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!series) return;

    const payload: UpdateSeriesRequest = {
      name: seriesFormName.trim(),
      japaneseName: seriesFormJapaneseName.trim() || undefined,
      thumbnailKey: seriesFormThumbnailKey.trim() || undefined,
      description: seriesFormDescription.trim() || undefined,
      displayOrder: seriesFormDisplayOrder,
      isActive: seriesFormIsActive,
    };

    const validation = validateUpdateSeries(payload);
    if (!validation.isValid) {
      setSeriesFieldErrors(validation.errors);
      return;
    }

    setIsUpdatingSeries(true);
    setSeriesSubmitError(null);

    try {
      let activeThumbnailKey = seriesFormThumbnailKey.trim();

      // BƯỚC 1: Nếu người dùng đã chọn tệp ảnh mới -> Chỉ lúc này mới chạy presign-url & upload lên S3!
      if (selectedThumbnailFile) {
        setIsUploadingThumbnail(true);
        try {
          const uploadRes = await storageApi.uploadFile(selectedThumbnailFile);
          if (uploadRes?.key) {
            activeThumbnailKey = uploadRes.key;
            setSeriesFormThumbnailKey(uploadRes.key);
          }
        } catch (uploadErr) {
          console.error("Lỗi khi xin presign-url hoặc upload ảnh bìa:", uploadErr);
          setSeriesSubmitError("Không thể tải ảnh bìa lên máy chủ lưu trữ (S3). Vui lòng thử lại!");
          setIsUpdatingSeries(false);
          setIsUploadingThumbnail(false);
          return;
        } finally {
          setIsUploadingThumbnail(false);
        }
      }

      const payload: UpdateSeriesRequest = {
        name: seriesFormName.trim(),
        japaneseName: seriesFormJapaneseName.trim() || undefined,
        thumbnailKey: activeThumbnailKey || undefined,
        description: seriesFormDescription.trim() || undefined,
        displayOrder: seriesFormDisplayOrder,
        isActive: seriesFormIsActive,
      };

      const updated = await seriesApi.update(series.id, payload);
      const resolvedUpdated = (updated as any)?.data || updated || {};
      setSeries((prev) => (prev ? { ...prev, ...resolvedUpdated, thumbnailKey: thumbnailPreviewUrl || activeThumbnailKey || prev.thumbnailKey } : null));
      setIsEditSeriesModalOpen(false);
      setSelectedThumbnailFile(null);
      showToast("Cập nhật chuỗi bài học thành công!");

      // Đồng bộ từ máy chủ
      try {
        await loadData(true);
      } catch (syncErr) {
        console.warn("Lỗi đồng bộ chi tiết series:", syncErr);
      }
    } catch (err: any) {
      setSeriesSubmitError(
        err?.response?.data?.message ||
          err?.message ||
          "Không thể cập nhật series. Vui lòng kiểm tra lại thông tin."
      );
    } finally {
      setIsUpdatingSeries(false);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Toast thông báo */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 bg-slate-900 text-white rounded-2xl shadow-xl text-xs font-medium animate-in fade-in slide-in-from-bottom-3 duration-200">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. Header Navigation & Actions */}
      <div className="flex items-center justify-between gap-4 py-1">
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Link
            href="/my-series"
            className="inline-flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300 hover:text-[#5B8267] dark:hover:text-[#5B8267] transition-colors group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            <span>Chuỗi bài học của tôi</span>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
          <span className="text-slate-900 dark:text-white font-black truncate max-w-[200px] sm:max-w-md">
            {series?.name || "Chi tiết Series"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={isRefreshing || isLoading}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors disabled:opacity-50 cursor-pointer shadow-2xs"
            title="Làm mới dữ liệu"
          >
            <RotateCw
              className={cn("w-4 h-4", isRefreshing && "animate-spin text-[#5B8267]")}
            />
          </button>

          {series && (
            <button
              type="button"
              onClick={handleOpenEditSeries}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-[#5B8267] dark:hover:text-[#5B8267] hover:border-[#5B8267]/40 text-xs font-bold transition-colors cursor-pointer shadow-2xs"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Chỉnh sửa</span>
            </button>
          )}
        </div>
      </div>
        {/* 2. Loading State */}
        {isLoading ? (
          <div className="p-12 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
            <Loader2 className="w-8 h-8 text-[#5B8267] animate-spin mx-auto" />
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Đang tải thông tin chuỗi bài và danh sách video...
            </p>
          </div>
        ) : error ? (
          /* Error State */
          <div className="p-8 rounded-3xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/40 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Không thể tải chuỗi bài học
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">{error}</p>
            </div>
            <div className="flex items-center justify-center gap-3">
              <Link
                href="/my-series"
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold"
              >
                Về danh sách Series
              </Link>
              <button
                type="button"
                onClick={() => loadData(true)}
                className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 text-xs font-bold"
              >
                Thử lại
              </button>
            </div>
          </div>
        ) : series ? (
          <>
            {/* 3. Hero Card thông tin Series */}
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="p-6 sm:p-8 flex flex-col md:flex-row gap-6 items-start">
                {/* Thumbnail Series */}
                <div className="w-full md:w-64 lg:w-72 aspect-video rounded-2xl bg-slate-900 overflow-hidden relative shrink-0 border border-slate-100 dark:border-slate-800 flex items-center justify-center">
                  {series.thumbnailKey &&
                  (series.thumbnailKey.startsWith("http://") ||
                    series.thumbnailKey.startsWith("https://")) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={series.thumbnailKey}
                      alt={series.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-slate-800 via-slate-900 to-[#2A4232] flex flex-col items-center justify-center text-white/80 p-4 text-center">
                      <Film className="w-10 h-10 text-[#5B8267] mb-2" />
                      <span className="text-xs font-bold text-white/90 line-clamp-1">
                        {series.japaneseName || series.name}
                      </span>
                      <span className="text-[10px] text-white/50 font-mono mt-0.5">
                        {series.slug}
                      </span>
                    </div>
                  )}

                  {/* Badge trạng thái */}
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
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
                </div>

                {/* Chi tiết Series */}
                <div className="flex-1 space-y-3">
                  <div className="space-y-1">
                    {series.japaneseName && (
                      <p className="text-xs font-semibold text-[#5B8267] tracking-wide">
                        {series.japaneseName}
                      </p>
                    )}
                    <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-snug">
                      {series.name}
                    </h1>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                    {series.description || "Chưa có mô tả chi tiết cho chuỗi bài học này."}
                  </p>

                  <div className="pt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-mono">
                    <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                      <span className="text-slate-400 dark:text-slate-500">Slug:</span>
                      <span className="text-slate-800 dark:text-slate-200 font-semibold">{series.slug}</span>
                    </div>
                    {series.sourceType && (
                      <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                        <span className="text-slate-400 dark:text-slate-500">Nguồn:</span>
                        <span className="text-slate-800 dark:text-slate-200 font-semibold">{series.sourceType}</span>
                      </div>
                    )}
                    {series.createdAt && (
                      <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                        <span>
                          {new Date(series.createdAt).toLocaleDateString("vi-VN")}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Thống kê Tổng số video trong Series */}
              <div className="border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center shrink-0">
                    <Video className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium block">Tổng số video</span>
                    <span className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                      {stats.total} video
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 4. Tiêu đề Danh sách Video & Ô tìm kiếm */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  Danh sách bài học
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#5B8267]/10 text-[#5B8267] font-mono">
                  {approvedVideos.length} video đã duyệt
                </span>
              </div>

              {/* Ô tìm kiếm video */}
              <div className="relative min-w-[240px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm video trong series..."
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl pl-9 pr-8 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:border-[#5B8267] transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* 5. Danh sách Video trong Series */}
            {approvedVideos.length === 0 ? (
              <div className="p-12 rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center mx-auto">
                  <Video className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {searchQuery
                      ? "Không tìm thấy video phù hợp"
                      : "Chưa có video nào được phê duyệt"}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    {searchQuery
                      ? "Hãy thử tìm kiếm với từ khóa khác."
                      : "Khi các video trong series hoàn tất kiểm duyệt và được phê duyệt, bài học sẽ tự động hiển thị tại đây."}
                  </p>
                </div>
                {!searchQuery && (
                  <Link
                    href={`/upload?seriesId=${series.id}`}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs font-bold shadow-md shadow-[#5B8267]/20 transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tải video vào chuỗi này</span>
                  </Link>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-3.5">
                  {paginatedVideos.map((video, index) => {
                    const globalIndex =
                      (safeCurrentPage - 1) * ITEMS_PER_PAGE + index + 1;
                    return (
                      <div key={video.id} className="relative group">
                        {/* Huy hiệu số thứ tự bài học trong series */}
                        <div className="absolute -left-2 sm:-left-3 top-4 z-10 hidden sm:flex items-center justify-center w-6 h-6 rounded-full bg-slate-900 text-white text-[10px] font-mono font-bold shadow-sm">
                          {video.sortOrder !== undefined && video.sortOrder > 0
                            ? video.sortOrder
                            : globalIndex}
                        </div>

                        <VideoStatusCard
                          video={video}
                          onEdit={(v) => {
                            router.push(`/my-videos/${v.id}/edit`);
                          }}
                          onDelete={(id) => setDeletingVideoId(id)}
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Phân trang (5 video / trang) */}
                {totalPages > 1 && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      Hiển thị{" "}
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {(safeCurrentPage - 1) * ITEMS_PER_PAGE + 1}
                      </span>{" "}
                      -{" "}
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {Math.min(
                          safeCurrentPage * ITEMS_PER_PAGE,
                          approvedVideos.length
                        )}
                      </span>{" "}
                      trên tổng số{" "}
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {approvedVideos.length}
                      </span>{" "}
                      video
                    </p>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setCurrentPage((p) => Math.max(1, p - 1))
                        }
                        disabled={safeCurrentPage === 1}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed transition-all inline-flex items-center gap-1 cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>Trước</span>
                      </button>

                      {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                        (pageNum) => (
                          <button
                            key={pageNum}
                            type="button"
                            onClick={() => setCurrentPage(pageNum)}
                            className={cn(
                              "w-8 h-8 rounded-xl text-xs font-bold transition-all cursor-pointer",
                              safeCurrentPage === pageNum
                                ? "bg-[#5B8267] text-white shadow-xs"
                                : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700"
                            )}
                          >
                            {pageNum}
                          </button>
                        )
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          setCurrentPage((p) => Math.min(totalPages, p + 1))
                        }
                        disabled={safeCurrentPage === totalPages}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed transition-all inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>Sau</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        ) : null}

      {/* 6. Modal Chỉnh sửa Video */}
      <EditVideoModal
        isOpen={isEditVideoModalOpen}
        video={editingVideo}
        onClose={() => {
          setIsEditVideoModalOpen(false);
          setEditingVideo(null);
        }}
        onSuccess={(updated) => {
          setVideos((prev) =>
            prev.map((v) =>
              v.id === updated.id
                ? {
                    ...v,
                    title: updated.title,
                    description: updated.description,
                    category: updated.category,
                    contentCategoryId: updated.contentCategoryId,
                    seriesId: updated.seriesId,
                    sortOrder: updated.sortOrder ?? v.sortOrder,
                  }
                : v
            )
          );
          setIsEditVideoModalOpen(false);
          setEditingVideo(null);
          showToast("Cập nhật thông tin video thành công!");
        }}
      />

      {/* 7. Modal Xác nhận xóa Video */}
      {deletingVideoId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Xác nhận xóa video này?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hành động này sẽ gỡ video khỏi chuỗi bài học và xóa yêu cầu này.
                Bạn sẽ không thể khôi phục sau khi xóa.
              </p>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                disabled={isDeletingVideo}
                onClick={() => setDeletingVideoId(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={isDeletingVideo}
                onClick={handleDeleteVideo}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
              >
                {isDeletingVideo && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Xác nhận xóa</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. Modal Chỉnh sửa Series trực tiếp (PUT /api/series/{id}) */}
      {isEditSeriesModalOpen && series && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-lg shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center">
                  <Edit3 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Chỉnh sửa chuỗi bài học
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Cập nhật tiêu đề, mô tả và thứ tự hiển thị
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditSeriesModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateSeries} className="p-6 space-y-4 overflow-y-auto">
              {seriesSubmitError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{seriesSubmitError}</span>
                </div>
              )}

              {/* Tên Series */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Tên chuỗi bài học (Tiếng Việt) *
                </label>
                <input
                  type="text"
                  value={seriesFormName}
                  onChange={(e) => {
                    setSeriesFormName(e.target.value);
                    if (seriesFieldErrors.name) {
                      setSeriesFieldErrors((prev: SeriesFormErrors) => ({ ...prev, name: undefined }));
                    }
                  }}
                  className={cn(
                    "w-full bg-slate-50 dark:bg-slate-800/80 border rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:bg-white dark:focus:bg-slate-800 transition-all",
                    seriesFieldErrors.name
                      ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20 bg-rose-50/30"
                      : "border-slate-200 dark:border-slate-700 focus:ring-[#5B8267]/20"
                  )}
                />
                {seriesFieldErrors.name && (
                  <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                    {seriesFieldErrors.name}
                  </p>
                )}
              </div>

              {/* Tên tiếng Nhật */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Tên tiếng Nhật (Japanese Title)
                </label>
                <input
                  type="text"
                  value={seriesFormJapaneseName}
                  onChange={(e) => setSeriesFormJapaneseName(e.target.value)}
                  placeholder="例: N3文法マスター・実践会話"
                  className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:bg-white dark:focus:bg-slate-800 transition-all"
                />
              </div>

              {/* Slug (Cố định) */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                  <span>Đường dẫn định danh (Slug)</span>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500">Cố định không thể đổi</span>
                </label>
                <input
                  type="text"
                  value={series.slug}
                  disabled
                  className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs font-mono text-slate-500 dark:text-slate-400 cursor-not-allowed select-none"
                />
              </div>

              {/* Tải ảnh bìa (Thumbnail File Upload) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Ảnh bìa chuỗi bài học
                  </label>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500">Định dạng JPG, PNG, WebP</span>
                </div>

                <input
                  ref={thumbnailInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleThumbnailFileChange}
                />

                {thumbnailPreviewUrl || seriesFormThumbnailKey ? (
                  <div className="relative aspect-[21/9] sm:aspect-video w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 group/thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumbnailPreviewUrl || seriesFormThumbnailKey}
                      alt="Ảnh bìa series"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <button
                        type="button"
                        disabled={isUploadingThumbnail}
                        onClick={() => thumbnailInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-xl bg-white text-slate-900 text-xs font-bold hover:bg-slate-100 transition-colors shadow-md inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {isUploadingThumbnail ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>Đổi ảnh</span>
                      </button>
                      <button
                        type="button"
                        disabled={isUploadingThumbnail || isUpdatingSeries}
                        onClick={() => {
                          setSelectedThumbnailFile(null);
                          setSeriesFormThumbnailKey("");
                          setThumbnailPreviewUrl("");
                          if (thumbnailInputRef.current) thumbnailInputRef.current.value = "";
                        }}
                        className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 transition-colors shadow-md inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => !isUploadingThumbnail && thumbnailInputRef.current?.click()}
                    className="w-full aspect-[21/9] rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-[#5B8267] dark:hover:border-[#5B8267] bg-slate-50 dark:bg-slate-800/40 hover:bg-[#5B8267]/5 transition-all flex flex-col items-center justify-center gap-2 cursor-pointer p-4 text-center group/drop"
                  >
                    {isUploadingThumbnail ? (
                      <>
                        <Loader2 className="w-6 h-6 animate-spin text-[#5B8267]" />
                        <span className="text-xs font-bold text-[#5B8267]">Đang tải ảnh lên...</span>
                      </>
                    ) : (
                      <>
                        <div className="w-9 h-9 rounded-xl bg-white dark:bg-slate-800 group-hover/drop:bg-[#5B8267]/10 text-slate-500 group-hover/drop:text-[#5B8267] flex items-center justify-center shadow-xs transition-colors">
                          <ImageIcon className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover/drop:text-[#5B8267] transition-colors">
                            Nhấn để tải tệp ảnh bìa từ máy tính
                          </p>
                          <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">Khuyến nghị tỉ lệ 16:9</p>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Mô tả */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Mô tả chuỗi bài học
                </label>
                <textarea
                  rows={3}
                  value={seriesFormDescription}
                  onChange={(e) => setSeriesFormDescription(e.target.value)}
                  placeholder="Giới thiệu nội dung, giáo trình hoặc mục tiêu của chuỗi bài học..."
                  className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:bg-white dark:focus:bg-slate-800 transition-all resize-none"
                />
              </div>

              {/* Thứ tự & Trạng thái */}
              <div className="grid grid-cols-2 gap-4 pt-1">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Thứ tự hiển thị
                  </label>
                  <input
                    type="number"
                    value={seriesFormDisplayOrder}
                    onChange={(e) =>
                      setSeriesFormDisplayOrder(Number(e.target.value) || 0)
                    }
                    className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:bg-white dark:focus:bg-slate-800 transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Trạng thái</label>
                  <label className="flex items-center gap-2.5 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                    <input
                      type="checkbox"
                      checked={seriesFormIsActive}
                      onChange={(e) => setSeriesFormIsActive(e.target.checked)}
                      className="w-4 h-4 text-[#5B8267] rounded border-slate-300 dark:border-slate-600 focus:ring-[#5B8267]"
                    />
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      Đang hoạt động
                    </span>
                  </label>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditSeriesModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingSeries}
                  className="px-5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs shadow-[#5B8267]/20 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isUpdatingSeries && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Lưu thay đổi</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
