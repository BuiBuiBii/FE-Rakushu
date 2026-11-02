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
  ChevronDown,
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

function formatEpisodeDuration(duration?: string | number): string {
  if (!duration) return "24m";
  const str = String(duration).trim();
  if (str.includes("m") || str.includes("s") || str.includes("phút")) return str;
  const parts = str.split(":");
  if (parts.length === 3) {
    const h = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    if (h > 0) return `${h * 60 + m}m`;
    return `${m}m`;
  }
  if (parts.length === 2) {
    const m = parseInt(parts[0], 10);
    const s = parseInt(parts[1], 10);
    if (m > 0) return `${m}m`;
    return `${s}s`;
  }
  const num = Number(str);
  if (!isNaN(num) && num > 0) {
    const m = Math.floor(num / 60);
    if (m > 0) return `${m}m`;
    return `${num}s`;
  }
  return str;
}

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

  // Danh sách video khớp từ khóa tìm kiếm
  const filteredVideos = useMemo(() => {
    if (!searchQuery.trim()) return videos;
    const q = searchQuery.toLowerCase().trim();
    return videos.filter((v) => {
      const matchTitle = v.title?.toLowerCase().includes(q);
      const matchJa = v.japaneseTitle?.toLowerCase().includes(q);
      const matchCat = v.category?.toLowerCase().includes(q);
      const matchReq = v.requestId?.toLowerCase().includes(q);
      const matchDesc = v.description?.toLowerCase().includes(q);
      return matchTitle || matchJa || matchCat || matchReq || matchDesc;
    });
  }, [videos, searchQuery]);

  // Episodes carousel scrolling logic
  const episodesCarouselRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkCarouselScroll = useCallback(() => {
    const el = episodesCarouselRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 10);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 10);
  }, []);

  const handleScrollEpisodes = (direction: "left" | "right") => {
    const el = episodesCarouselRef.current;
    if (!el) return;
    const scrollAmount = Math.max(el.clientWidth * 0.75, 340);
    el.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
  };

  useEffect(() => {
    const el = episodesCarouselRef.current;
    if (!el) return;
    checkCarouselScroll();
    el.addEventListener("scroll", checkCarouselScroll, { passive: true });
    window.addEventListener("resize", checkCarouselScroll);
    return () => {
      el.removeEventListener("scroll", checkCarouselScroll);
      window.removeEventListener("resize", checkCarouselScroll);
    };
  }, [checkCarouselScroll, filteredVideos]);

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

  const thumbSrc =
    series?.thumbnailKey &&
    (series.thumbnailKey.startsWith("http://") ||
      series.thumbnailKey.startsWith("https://") ||
      series.thumbnailKey.startsWith("blob:") ||
      series.thumbnailKey.startsWith("data:") ||
      series.thumbnailKey.startsWith("/"))
      ? series.thumbnailKey
      : series?.thumbnailKey || "";

  const firstVideoThumb = videos[0]?.thumbnail || "";
  const bannerImage = thumbSrc || firstVideoThumb || "";

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-200">
      {/* Toast thông báo */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 bg-slate-900 text-white rounded-2xl shadow-xl text-xs font-medium animate-in fade-in slide-in-from-bottom-3 duration-200">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── 1. Breadcrumbs & Top Back Button ── */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <Link
            href="/my-series"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#5B8267]" />
            <span>Danh sách Series</span>
          </Link>
          <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block" />
          <div className="text-xs text-slate-400 hidden sm:flex items-center gap-1.5">
            <span>Chuỗi bài học của tôi</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[200px]">
              {series?.name || "Chi tiết Series"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={isRefreshing || isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
            title="Làm mới dữ liệu"
          >
            <RotateCw
              className={cn("w-3.5 h-3.5", isRefreshing && "animate-spin text-[#5B8267]")}
            />
            <span className="hidden sm:inline">Làm mới</span>
          </button>

          {series && (
            <button
              type="button"
              onClick={handleOpenEditSeries}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#496a53] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Sửa Series</span>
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
            {/* ── 2. Series Hero Banner (Cinematic Netflix-Style) ── */}
            <div className="relative w-full rounded-3xl overflow-hidden shadow-2xl border border-slate-800/80 bg-slate-950 min-h-[340px] sm:min-h-[400px] md:min-h-[450px] flex flex-col justify-end">
              {/* Background image */}
              {bannerImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={bannerImage}
                  alt={series.name}
                  className="absolute inset-0 w-full h-full object-cover object-center select-none"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-tr from-slate-950 via-slate-900 to-[#1b2b23] flex items-center justify-center">
                  <FolderKanban className="w-24 h-24 text-white/10" />
                </div>
              )}

              {/* Ambient Overlay Gradients for optimal readability */}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-transparent pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/50 to-transparent pointer-events-none" />
              <div className="absolute inset-0 bg-black/20 pointer-events-none" />

              {/* Top-right order badge */}
              <div className="absolute top-4 right-4 z-10">
                <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-black/60 text-white/90 backdrop-blur-md border border-white/10 shadow-sm">
                  #{series.displayOrder ?? 0}
                </span>
              </div>

              {/* Bottom-left Content: Series Name & Metadata (No finish sign-up button) */}
              <div className="relative z-10 p-6 sm:p-8 md:p-10 max-w-3xl space-y-3">
                {/* Badges */}
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={cn(
                      "px-2.5 py-0.5 rounded-full text-xs font-bold backdrop-blur-md shadow-xs",
                      series.isActive
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        : "bg-slate-800/80 text-slate-300 border border-slate-700/80"
                    )}
                  >
                    {series.isActive ? "● Đang hoạt động" : "Tạm ẩn"}
                  </span>

                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium text-slate-300 bg-black/40 backdrop-blur-md border border-white/10">
                    {videos.length} video
                  </span>

                  <span className="font-mono text-xs text-slate-400 bg-black/40 backdrop-blur-md px-2.5 py-0.5 rounded-full border border-white/10">
                    slug: {series.slug}
                  </span>
                </div>

                {/* Japanese Name */}
                {series.japaneseName && (
                  <h3 className="font-japanese text-sm sm:text-base font-bold text-emerald-400 drop-shadow-md">
                    {series.japaneseName}
                  </h3>
                )}

                {/* Main Series Title */}
                <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight drop-shadow-lg leading-tight">
                  {series.name}
                </h1>

                {/* Description */}
                <p className="text-xs sm:text-sm md:text-base text-slate-300 line-clamp-3 leading-relaxed drop-shadow-sm max-w-2xl pt-1">
                  {series.description || "Chưa có mô tả chi tiết cho chuỗi bài học này."}
                </p>
              </div>
            </div>

            {/* ── 3. Danh sách Video trong chuỗi bài học (Netflix Episodes Carousel) ── */}
            <div className="space-y-5 pt-4">
              {/* Header: "Episodes" title with Season pill + Search and Add button */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                    Episodes
                  </h2>

                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700/80 text-xs font-semibold text-slate-700 dark:text-zinc-200 shadow-xs cursor-default">
                    <span>Season 1</span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-400" />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* Search video */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Tìm tập trong series..."
                      className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267]"
                    />
                  </div>

                  <Link
                    href={`/upload?seriesId=${series.id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#496a53] text-white text-xs font-bold shadow-xs transition-colors shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tải video vào chuỗi này</span>
                  </Link>
                </div>
              </div>

              {/* Carousel of Episodes */}
              {filteredVideos.length === 0 ? (
                <div className="p-12 rounded-3xl bg-white dark:bg-zinc-900/60 border border-dashed border-slate-200 dark:border-zinc-800 text-center space-y-3">
                  <Film className="w-10 h-10 text-slate-400 mx-auto" />
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    {searchQuery
                      ? "Không tìm thấy video nào phù hợp với từ khóa"
                      : "Chưa có video nào trong chuỗi bài học này"}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    {searchQuery
                      ? "Hãy thử tìm kiếm bằng từ khóa khác."
                      : "Bạn có thể tải lên video bài học mới vào chuỗi này để bắt đầu học tập."}
                  </p>
                  {!searchQuery && (
                    <Link
                      href={`/upload?seriesId=${series.id}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#496a53] text-white text-xs font-bold shadow-xs transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm video ngay</span>
                    </Link>
                  )}
                </div>
              ) : (
                <div className="relative group/carousel -mx-2 sm:-mx-4 px-2 sm:px-4">
                  {/* Left chevron navigation arrow */}
                  {canScrollLeft && (
                    <button
                      type="button"
                      onClick={() => handleScrollEpisodes("left")}
                      className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-8 sm:w-10 h-16 sm:h-20 bg-black/60 hover:bg-black/90 text-white flex items-center justify-center rounded-r-xl backdrop-blur-md border border-white/10 shadow-2xl transition-all cursor-pointer hover:scale-105"
                      title="Tập trước"
                    >
                      <ChevronLeft className="w-5 h-5 text-white" />
                    </button>
                  )}

                  {/* Right chevron navigation arrow */}
                  {canScrollRight && (
                    <button
                      type="button"
                      onClick={() => handleScrollEpisodes("right")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-8 sm:w-10 h-16 sm:h-20 bg-black/60 hover:bg-black/90 text-white flex items-center justify-center rounded-l-xl backdrop-blur-md border border-white/10 shadow-2xl transition-all cursor-pointer hover:scale-105"
                      title="Tập kế tiếp"
                    >
                      <ChevronRight className="w-5 h-5 text-white" />
                    </button>
                  )}

                  {/* Carousel track */}
                  <div
                    ref={episodesCarouselRef}
                    className="flex gap-4 overflow-x-auto scroll-smooth pb-4 pt-1 px-1 no-scrollbar snap-x snap-mandatory"
                  >
                    {filteredVideos.map((video, idx) => {
                      const durationText = formatEpisodeDuration(video.duration);

                      return (
                        <div
                          key={video.id}
                          className="w-[280px] sm:w-[320px] md:w-[350px] shrink-0 snap-start rounded-2xl border border-slate-200/90 dark:border-zinc-800/90 bg-white dark:bg-[#18181b] p-3 sm:p-3.5 flex flex-col justify-between space-y-3 hover:border-slate-400 dark:hover:border-zinc-600 hover:shadow-xl transition-all group"
                        >
                          <div className="space-y-3">
                            {/* Video Thumbnail with duration badge & Play button */}
                            <Link
                              href={`/watch/${video.id}`}
                              className="relative aspect-video w-full rounded-xl bg-black overflow-hidden flex items-center justify-center block cursor-pointer group/thumb"
                            >
                              {video.thumbnail ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={video.thumbnail}
                                  alt={video.title}
                                  className="w-full h-full object-cover group-hover/thumb:scale-105 transition-transform duration-300 select-none"
                                />
                              ) : (
                                <Play className="w-10 h-10 text-[#5B8267]" />
                              )}

                              {/* Hover play button */}
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center">
                                <div className="w-12 h-12 rounded-full bg-[#5B8267]/90 text-white flex items-center justify-center shadow-lg transform scale-90 group-hover/thumb:scale-100 transition-transform">
                                  <Play className="w-5 h-5 ml-0.5 fill-white" />
                                </div>
                              </div>

                              <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 text-white font-medium text-[11px] backdrop-blur-xs font-mono shadow-sm">
                                {durationText}
                              </span>
                            </Link>

                            {/* Episode Title & Description */}
                            <div className="space-y-1">
                              <Link
                                href={`/watch/${video.id}`}
                                className="font-bold text-sm sm:text-[15px] text-slate-900 dark:text-white line-clamp-2 leading-snug group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 transition-colors block cursor-pointer"
                              >
                                {idx + 1}. {video.title}
                              </Link>
                              <p className="text-xs text-slate-500 dark:text-zinc-400 line-clamp-3 leading-relaxed">
                                {video.description || "Chưa có mô tả cho tập bài học này."}
                              </p>
                            </div>
                          </div>

                          {/* Learner actions: Watch, Edit, Delete */}
                          <div className="pt-2.5 border-t border-slate-100 dark:border-zinc-800/90 flex items-center justify-between gap-2">
                            <Link
                              href={`/watch/${video.id}`}
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B8267] dark:text-[#88be96] hover:underline"
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />
                              <span>Xem video</span>
                            </Link>

                            <div className="flex items-center gap-2">
                              <Link
                                href={`/my-videos/${video.id}/edit`}
                                className="text-[11px] font-semibold text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                                title="Chỉnh sửa bài học"
                              >
                                Sửa
                              </Link>
                              <span className="text-slate-300 dark:text-slate-700">•</span>
                              <button
                                type="button"
                                onClick={() => setDeletingVideoId(video.id)}
                                className="text-[11px] font-semibold text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
                                title="Xóa bài học"
                              >
                                Xóa
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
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
