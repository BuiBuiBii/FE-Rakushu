"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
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
  Loader2,
  Calendar,
  Hash,
  Share2,
  Check,
  X,
  AlertCircle,
} from "lucide-react";
import { seriesApi, videoApi } from "@/api";
import {
  SeriesResponse,
  UpdateSeriesRequest,
  SeriesFormErrors,
  validateUpdateSeries,
} from "@/types/series";
import { LearnerVideoItem } from "@/types/video-api";
import {
  ImportedVideo,
  VideoFilterTab,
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

  // 2. State bộ lọc & tìm kiếm video
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<VideoFilterTab>("all");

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
        // Tải chi tiết series (hỗ trợ cả UUID lẫn Slug)
        let seriesResult: SeriesResponse | null = null;
        const isUuid =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            rawId
          );

        try {
          if (isUuid) {
            seriesResult = await seriesApi.getById(rawId);
          } else {
            seriesResult = await seriesApi.getBySlug(rawId);
          }
        } catch {
          // Fallback thử endpoint ngược lại
          if (isUuid) {
            seriesResult = await seriesApi.getBySlug(rawId);
          } else {
            seriesResult = await seriesApi.getById(rawId);
          }
        }

        setSeries(seriesResult);

        // Lấy danh sách video của learner cho series này
        const targetSeriesId = seriesResult?.id || rawId;
        const res = await videoApi.getMyVideos({
          seriesId: targetSeriesId,
          pageSize: 100,
        });

        const items = res.items || [];
        // Lọc các video thực sự thuộc series này (đề phòng backend trả về toàn bộ nếu query param chưa lọc)
        const filteredBySeries = items.filter(
          (v: LearnerVideoItem) =>
            v.series?.id === targetSeriesId ||
            (v.series?.slug && seriesResult && v.series.slug === seriesResult.slug)
        );

        let sourceList: LearnerVideoItem[] = [];
        if (filteredBySeries.length > 0) {
          sourceList = filteredBySeries;
        } else if (items.length > 0 && items.every((v: LearnerVideoItem) => !v.series || v.series.id === targetSeriesId)) {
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

  // Thống kê nhanh video trong series
  const stats = useMemo(() => {
    const total = videos.length;
    const approved = videos.filter(
      (v) => v.status === "approved" || v.status === "completed"
    ).length;
    const pending = videos.filter((v) => v.status === "pending_review").length;
    const processing = videos.filter((v) => v.status === "processing").length;
    const rejected = videos.filter((v) => v.status === "rejected").length;

    return { total, approved, pending, processing, rejected };
  }, [videos]);

  // Bộ lọc video theo tìm kiếm & tab trạng thái
  const filteredVideos = useMemo(() => {
    return videos.filter((v) => {
      // 1. Lọc theo Tab trạng thái
      if (statusFilter === "approved" && v.status !== "approved" && v.status !== "completed") {
        return false;
      }
      if (statusFilter === "pending_review" && v.status !== "pending_review") {
        return false;
      }
      if (statusFilter === "rejected" && v.status !== "rejected") {
        return false;
      }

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
  }, [videos, statusFilter, searchQuery]);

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

  // Mở modal sửa Series
  const handleOpenEditSeries = () => {
    if (!series) return;
    setSeriesFormName(series.name || "");
    setSeriesFormJapaneseName(series.japaneseName || "");
    setSeriesFormThumbnailKey(series.thumbnailKey || "");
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
      const updated = await seriesApi.update(series.id, payload);
      setSeries(updated);
      setIsEditSeriesModalOpen(false);
      showToast("Cập nhật chuỗi bài học thành công!");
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
    <div className="min-h-screen bg-slate-50/60 pb-20">
      {/* Toast thông báo */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 bg-slate-900 text-white rounded-2xl shadow-xl text-xs font-medium animate-in fade-in slide-in-from-bottom-3 duration-200">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. Header / Breadcrumbs */}
      <div className="border-b border-slate-200 bg-white sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Link
              href="/my-series"
              className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:text-[#5B8267] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Chuỗi bài học của tôi</span>
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-900 font-bold truncate max-w-[200px] sm:max-w-xs">
              {series?.name || "Chi tiết Series"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadData(true)}
              disabled={isRefreshing || isLoading}
              className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors disabled:opacity-50 cursor-pointer"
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:text-[#5B8267] hover:border-[#5B8267]/40 hover:bg-white text-xs font-bold transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Chỉnh sửa</span>
              </button>
            )}

            {series && (
              <Link
                href={`/upload?seriesId=${series.id}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs font-bold transition-all shadow-xs shadow-[#5B8267]/20 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm video vào chuỗi</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* 2. Loading State */}
        {isLoading ? (
          <div className="p-12 rounded-3xl bg-white border border-slate-200 text-center space-y-3">
            <Loader2 className="w-8 h-8 text-[#5B8267] animate-spin mx-auto" />
            <p className="text-xs text-slate-500 font-medium">
              Đang tải thông tin chuỗi bài và danh sách video...
            </p>
          </div>
        ) : error ? (
          /* Error State */
          <div className="p-8 rounded-3xl bg-white border border-rose-200 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900">
                Không thể tải chuỗi bài học
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">{error}</p>
            </div>
            <div className="flex items-center justify-center gap-3">
              <Link
                href="/my-series"
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
              >
                Về danh sách Series
              </Link>
              <button
                type="button"
                onClick={() => loadData(true)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
              >
                Thử lại
              </button>
            </div>
          </div>
        ) : series ? (
          <>
            {/* 3. Hero Card thông tin Series */}
            <div className="rounded-3xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
              <div className="p-6 sm:p-8 flex flex-col md:flex-row gap-6 items-start">
                {/* Thumbnail Series */}
                <div className="w-full md:w-64 lg:w-72 aspect-video rounded-2xl bg-slate-900 overflow-hidden relative shrink-0 border border-slate-100 flex items-center justify-center">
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
                    <h1 className="text-xl sm:text-2xl font-black text-slate-900 leading-snug">
                      {series.name}
                    </h1>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-3xl">
                    {series.description || "Chưa có mô tả chi tiết cho chuỗi bài học này."}
                  </p>

                  <div className="pt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500 font-mono">
                    <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100">
                      <span className="text-slate-400">Slug:</span>
                      <span className="text-slate-800 font-semibold">{series.slug}</span>
                    </div>
                    {series.sourceType && (
                      <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100">
                        <span className="text-slate-400">Nguồn:</span>
                        <span className="text-slate-800 font-semibold">{series.sourceType}</span>
                      </div>
                    )}
                    {series.createdAt && (
                      <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {new Date(series.createdAt).toLocaleDateString("vi-VN")}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* 4 Thẻ thống kê nhanh */}
              <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-slate-100 bg-slate-50/50 divide-x divide-y sm:divide-y-0 divide-slate-100">
                <div className="p-4 text-center">
                  <span className="text-xs text-slate-500 font-medium block">Tổng số video</span>
                  <span className="text-lg font-black text-slate-900 mt-0.5 block">
                    {stats.total}
                  </span>
                </div>
                <div className="p-4 text-center">
                  <span className="text-xs text-emerald-600 font-medium block">Đã duyệt / Sẵn sàng</span>
                  <span className="text-lg font-black text-emerald-600 mt-0.5 block">
                    {stats.approved}
                  </span>
                </div>
                <div className="p-4 text-center">
                  <span className="text-xs text-amber-600 font-medium block">Chờ kiểm duyệt</span>
                  <span className="text-lg font-black text-amber-600 mt-0.5 block">
                    {stats.pending}
                  </span>
                </div>
                <div className="p-4 text-center">
                  <span className="text-xs text-sky-600 font-medium block">Đang xử lý AI</span>
                  <span className="text-lg font-black text-sky-600 mt-0.5 block">
                    {stats.processing}
                  </span>
                </div>
              </div>
            </div>

            {/* 4. Bộ điều khiển Danh sách Video (Tìm kiếm & Bộ lọc trạng thái) */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
              {/* Tabs lọc trạng thái */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
                <button
                  type="button"
                  onClick={() => setStatusFilter("all")}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap",
                    statusFilter === "all"
                      ? "bg-slate-900 text-white shadow-xs"
                      : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                  )}
                >
                  Tất cả ({stats.total})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter("approved")}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap",
                    statusFilter === "approved"
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                  )}
                >
                  Đã duyệt ({stats.approved})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter("pending_review")}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap",
                    statusFilter === "pending_review"
                      ? "bg-amber-600 text-white shadow-xs"
                      : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                  )}
                >
                  Chờ duyệt ({stats.pending})
                </button>
                {stats.rejected > 0 && (
                  <button
                    type="button"
                    onClick={() => setStatusFilter("rejected")}
                    className={cn(
                      "px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap",
                      statusFilter === "rejected"
                        ? "bg-rose-600 text-white shadow-xs"
                        : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                    )}
                  >
                    Từ chối ({stats.rejected})
                  </button>
                )}
              </div>

              {/* Ô tìm kiếm video */}
              <div className="relative min-w-[240px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm video trong series..."
                  className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-8 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:border-[#5B8267] transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* 5. Danh sách Video trong Series */}
            {filteredVideos.length === 0 ? (
              <div className="p-12 rounded-3xl bg-white border border-dashed border-slate-200 text-center space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center mx-auto">
                  <Video className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-slate-900">
                    {searchQuery || statusFilter !== "all"
                      ? "Không tìm thấy video phù hợp"
                      : "Chuỗi bài học này chưa có video nào"}
                  </h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    {searchQuery || statusFilter !== "all"
                      ? "Hãy thử tìm kiếm với từ khóa khác hoặc chuyển sang tab Tất cả."
                      : "Bạn có thể tải lên video bài học từ YouTube hoặc file video cá nhân để thêm vào chuỗi bài này."}
                  </p>
                </div>
                {!searchQuery && statusFilter === "all" && (
                  <Link
                    href={`/upload?seriesId=${series.id}`}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs font-bold shadow-md shadow-[#5B8267]/20 transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tải video đầu tiên vào chuỗi này</span>
                  </Link>
                )}
              </div>
            ) : (
              <div className="space-y-3.5">
                {filteredVideos.map((video, index) => {
                  return (
                    <div key={video.id} className="relative group">
                      {/* Huy hiệu số thứ tự bài học trong series */}
                      <div className="absolute -left-2 sm:-left-3 top-4 z-10 hidden sm:flex items-center justify-center w-6 h-6 rounded-full bg-slate-900 text-white text-[10px] font-mono font-bold shadow-sm">
                        {video.sortOrder !== undefined && video.sortOrder > 0
                          ? video.sortOrder
                          : index + 1}
                      </div>

                      <VideoStatusCard
                        video={video}
                        onEdit={(v) => {
                          setEditingVideo(v);
                          setIsEditVideoModalOpen(true);
                        }}
                        onDelete={(id) => setDeletingVideoId(id)}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : null}
      </div>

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
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900">
                Xác nhận xóa video này?
              </h3>
              <p className="text-xs text-slate-500">
                Hành động này sẽ gỡ video khỏi chuỗi bài học và xóa yêu cầu này.
                Bạn sẽ không thể khôi phục sau khi xóa.
              </p>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                disabled={isDeletingVideo}
                onClick={() => setDeletingVideoId(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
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
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center">
                  <Edit3 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Chỉnh sửa chuỗi bài học
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Cập nhật tiêu đề, mô tả và thứ tự hiển thị
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditSeriesModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateSeries} className="p-6 space-y-4 overflow-y-auto">
              {seriesSubmitError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{seriesSubmitError}</span>
                </div>
              )}

              {/* Tên Series */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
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
                    "w-full bg-slate-50 border rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:bg-white transition-all",
                    seriesFieldErrors.name
                      ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20 bg-rose-50/30"
                      : "border-slate-200 focus:ring-[#5B8267]/20"
                  )}
                />
                {seriesFieldErrors.name && (
                  <p className="text-[11px] text-rose-600 font-medium">
                    {seriesFieldErrors.name}
                  </p>
                )}
              </div>

              {/* Tên tiếng Nhật */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Tên tiếng Nhật (Japanese Title)
                </label>
                <input
                  type="text"
                  value={seriesFormJapaneseName}
                  onChange={(e) => setSeriesFormJapaneseName(e.target.value)}
                  placeholder="例: N3文法マスター・実践会話"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:bg-white transition-all"
                />
              </div>

              {/* Slug (Cố định) */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>Đường dẫn định danh (Slug)</span>
                  <span className="text-[10px] text-slate-400">Cố định không thể đổi</span>
                </label>
                <input
                  type="text"
                  value={series.slug}
                  disabled
                  className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-mono text-slate-500 cursor-not-allowed select-none"
                />
              </div>

              {/* URL Thumbnail */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Ảnh bìa (Thumbnail URL)
                </label>
                <input
                  type="text"
                  value={seriesFormThumbnailKey}
                  onChange={(e) => setSeriesFormThumbnailKey(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:bg-white transition-all"
                />
              </div>

              {/* Mô tả */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Mô tả chuỗi bài học
                </label>
                <textarea
                  rows={3}
                  value={seriesFormDescription}
                  onChange={(e) => setSeriesFormDescription(e.target.value)}
                  placeholder="Giới thiệu nội dung, giáo trình hoặc mục tiêu của chuỗi bài học..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:bg-white transition-all resize-none"
                />
              </div>

              {/* Thứ tự & Trạng thái */}
              <div className="grid grid-cols-2 gap-4 pt-1">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">
                    Thứ tự hiển thị
                  </label>
                  <input
                    type="number"
                    value={seriesFormDisplayOrder}
                    onChange={(e) =>
                      setSeriesFormDisplayOrder(Number(e.target.value) || 0)
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:bg-white transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Trạng thái</label>
                  <label className="flex items-center gap-2.5 p-2 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer hover:bg-slate-100 transition-colors">
                    <input
                      type="checkbox"
                      checked={seriesFormIsActive}
                      onChange={(e) => setSeriesFormIsActive(e.target.checked)}
                      className="w-4 h-4 text-[#5B8267] rounded border-slate-300 focus:ring-[#5B8267]"
                    />
                    <span className="text-xs font-medium text-slate-800">
                      Đang hoạt động
                    </span>
                  </label>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditSeriesModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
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
