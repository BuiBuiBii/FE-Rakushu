"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Home,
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
  if (!duration) return "00:00";
  const str = String(duration).trim();

  // Đã ở dạng chuỗi mốc thời gian "HH:mm:ss" hoặc "mm:ss"
  if (str.includes(":")) {
    const parts = str.split(":");
    if (parts.length === 3) {
      const h = parseInt(parts[0], 10) || 0;
      const m = parseInt(parts[1], 10) || 0;
      const s = parseInt(parts[2], 10) || 0;
      if (h > 0) {
        return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
      }
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
    if (parts.length === 2) {
      const m = parseInt(parts[0], 10) || 0;
      const s = parseInt(parts[1], 10) || 0;
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
  }

  // Nếu ở dạng "3m", "3m 5s", "180s", "1h 20m"
  if (str.includes("m") || str.includes("s") || str.includes("h") || str.includes("phút")) {
    const hMatch = str.match(/(\d+)\s*h/i);
    const mMatch = str.match(/(\d+)\s*(?:m|phút)/i);
    const sMatch = str.match(/(\d+)\s*(?:s|giây)/i);
    const h = hMatch ? parseInt(hMatch[1], 10) : 0;
    const m = mMatch ? parseInt(mMatch[1], 10) : 0;
    const s = sMatch ? parseInt(sMatch[1], 10) : 0;
    if (h > 0) {
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  // Nếu là số giây nguyên (VD: 185 -> 03:05)
  const num = Number(str);
  if (!isNaN(num) && num > 0) {
    const h = Math.floor(num / 3600);
    const m = Math.floor((num % 3600) / 60);
    const s = Math.floor(num % 60);
    if (h > 0) {
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  return str;
}

export default function SeriesDetailPage() {
  const [isMounted, setIsMounted] = useState<boolean>(false);
  const params = useParams();
  const router = useRouter();
  const rawId = (params?.id as string) || "";

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // 1. State chính
  const [series, setSeries] = useState<SeriesResponse | null>(null);
  const [videos, setVideos] = useState<ImportedVideo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 2. State tìm kiếm video & phân trang (8 video / trang)
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const VIDEOS_PER_PAGE = 8;

  // 3. State modal sửa video
  const [editingVideo, setEditingVideo] = useState<ImportedVideo | null>(null);
  const [isEditVideoModalOpen, setIsEditVideoModalOpen] = useState(false);

  // 4. State xóa video
  const [deletingVideoId, setDeletingVideoId] = useState<string | null>(null);
  const [isDeletingVideo, setIsDeletingVideo] = useState(false);

  // 5. State modal sửa & xóa Series
  const [isEditSeriesModalOpen, setIsEditSeriesModalOpen] = useState(false);
  const [isUpdatingSeries, setIsUpdatingSeries] = useState(false);
  const [isDeleteSeriesModalOpen, setIsDeleteSeriesModalOpen] = useState(false);
  const [isDeletingSeries, setIsDeletingSeries] = useState(false);
  const [deleteSeriesError, setDeleteSeriesError] = useState<string | null>(null);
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

  // Khóa cuộn trang nền khi mở modal
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (isEditSeriesModalOpen || isDeleteSeriesModalOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isEditSeriesModalOpen, isDeleteSeriesModalOpen]);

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

  // Khi thay đổi từ khóa tìm kiếm -> quay về trang 1
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  const totalPages = Math.ceil(filteredVideos.length / VIDEOS_PER_PAGE) || 1;
  const validCurrentPage = Math.min(Math.max(currentPage, 1), totalPages);
  const startIndex = (validCurrentPage - 1) * VIDEOS_PER_PAGE;
  const paginatedVideos = useMemo(() => {
    return filteredVideos.slice(startIndex, startIndex + VIDEOS_PER_PAGE);
  }, [filteredVideos, startIndex]);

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

  // Xác nhận xóa Series
  const handleConfirmDeleteSeries = async () => {
    if (!series) return;
    setIsDeletingSeries(true);
    setDeleteSeriesError(null);

    try {
      await seriesApi.delete(series.id);
      showToast(`Đã xóa thành công chuỗi bài học "${series.name}"!`);
      router.push("/my-series");
    } catch (err: any) {
      console.error("Lỗi khi xóa series:", err);
      const serverMsg =
        err?.response?.data?.message ||
        err?.response?.data?.title ||
        err?.response?.data?.detail;
      setDeleteSeriesError(
        serverMsg ||
          "Không thể xóa chuỗi bài học. Hãy đảm bảo chuỗi bài học này không chứa video nào."
      );
    } finally {
      setIsDeletingSeries(false);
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

      {/* ── 1. Breadcrumbs ── */}
      <div className="flex items-center justify-between gap-4 flex-wrap pb-2 border-b border-slate-200 dark:border-slate-800">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap py-1"
        >
          <Link
            href="/video_library"
            className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors shrink-0 font-medium"
          >
            <Home className="w-3.5 h-3.5 shrink-0" />
            <span>Kho video</span>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <Link
            href="/my-series"
            className="hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors shrink-0 font-medium"
          >
            Chuỗi bài học
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[220px] sm:max-w-none shrink-0">
            {series?.name || "Chi tiết Series"}
          </span>
        </nav>

        <div className="flex items-center gap-2">
          {series && (
            <>
              <button
                type="button"
                onClick={handleOpenEditSeries}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#496a53] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Sửa Series</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeleteSeriesError(null);
                  setIsDeleteSeriesModalOpen(true);
                }}
                className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400 text-slate-400 transition-colors cursor-pointer"
                title="Xóa series"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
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
              {/* Background image: hiển thị sáng và rõ nét */}
              {bannerImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={bannerImage}
                  alt={series.name}
                  className="absolute inset-0 w-full h-full object-cover object-center select-none brightness-105"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-tr from-slate-950 via-slate-900 to-[#1b2b23] flex items-center justify-center">
                  <FolderKanban className="w-24 h-24 text-white/10" />
                </div>
              )}

              {/* Ambient Overlay Gradients for optimal readability - làm mỏng để ảnh sáng rõ */}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/75 via-slate-950/20 to-transparent pointer-events-none" />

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
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium text-slate-300 bg-black/40 backdrop-blur-md border border-white/10">
                    {videos.length} video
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
              {/* Header: Danh sách video bài học + Search and Add button */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                    Danh sách video bài học
                  </h2>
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
                <div className="space-y-6">
                  {/* Grid hiển thị tối đa 8 video bài học */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
                    {paginatedVideos.map((video, idx) => {
                      const globalIdx = startIndex + idx;
                      const thumbnailAsset = (video as any).mediaAssets?.find((m: any) =>
                        m.mediaType?.toLowerCase().includes("thumbnail")
                      )?.storageKey;
                      const videoThumb =
                        video.thumbnail ||
                        thumbnailAsset ||
                        (video as any).storageKeyOfThumbnail ||
                        (video as any).thumbnailUrl ||
                        (video as any).thumbnailKey ||
                        "";
                      const durationText = formatEpisodeDuration(video.duration);

                      return (
                        <div
                          key={video.id}
                          onClick={() => router.push(`/watch/${video.id}`)}
                          className="w-full rounded-2xl border border-slate-200/90 dark:border-zinc-800/90 bg-white dark:bg-[#18181b] p-3 sm:p-3.5 flex flex-col justify-between space-y-3 hover:border-[#5B8267]/60 dark:hover:border-[#5B8267]/60 hover:shadow-xl transition-all cursor-pointer group"
                          title={`Bấm để xem video tập ${globalIdx + 1}`}
                        >
                          <div className="space-y-3">
                            {/* Video Thumbnail with duration badge */}
                            <div className="relative aspect-video w-full rounded-xl bg-black overflow-hidden flex items-center justify-center">
                              {videoThumb ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={videoThumb}
                                  alt={video.title}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 select-none"
                                />
                              ) : (
                                <Play className="w-10 h-10 text-[#5B8267]" />
                              )}
                              <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 text-white font-medium text-[11px] backdrop-blur-xs font-mono shadow-sm">
                                {durationText}
                              </span>
                            </div>

                            {/* Episode Title & Description */}
                            <div className="space-y-1">
                              <h4 className="font-bold text-sm sm:text-[15px] text-slate-900 dark:text-white line-clamp-2 leading-snug group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 transition-colors">
                                {globalIdx + 1}. {video.title}
                              </h4>
                              <p className="text-xs text-slate-500 dark:text-zinc-400 line-clamp-3 leading-relaxed">
                                {video.description || "Chưa có mô tả cho tập bài học này."}
                              </p>
                            </div>
                          </div>

                          {/* Footer: Tập 1 & trash icon button */}
                          <div className="pt-2.5 border-t border-slate-100 dark:border-zinc-800/90 flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-500">
                              Tập {globalIdx + 1}
                            </span>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeletingVideoId(video.id);
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                              title="Xóa video khỏi series"
                              aria-label="Xóa video"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Phân trang khi có nhiều hơn 1 trang */}
                  {totalPages > 1 && (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-zinc-800/80 text-xs text-slate-500 dark:text-zinc-400">
                      <div>
                        Hiển thị{" "}
                        <strong className="text-slate-800 dark:text-slate-200">
                          {startIndex + 1} - {Math.min(startIndex + VIDEOS_PER_PAGE, filteredVideos.length)}
                        </strong>{" "}
                        /{" "}
                        <strong className="text-slate-800 dark:text-slate-200">
                          {filteredVideos.length}
                        </strong>{" "}
                        video bài học
                      </div>

                      <div className="flex items-center gap-1.5 sm:gap-2">
                        <button
                          type="button"
                          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                          disabled={validCurrentPage <= 1}
                          className="h-8 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#18181b] hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-slate-200 font-semibold flex items-center gap-1 transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Trang trước</span>
                        </button>

                        <div className="flex items-center gap-1">
                          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                            <button
                              key={page}
                              type="button"
                              onClick={() => setCurrentPage(page)}
                              className={cn(
                                "w-8 h-8 rounded-lg font-bold text-xs transition-colors cursor-pointer",
                                page === validCurrentPage
                                  ? "bg-[#5B8267] text-white shadow-xs"
                                  : "bg-white dark:bg-[#18181b] border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
                              )}
                            >
                              {page}
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                          disabled={validCurrentPage >= totalPages}
                          className="h-8 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#18181b] hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-slate-200 font-semibold flex items-center gap-1 transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <span className="hidden sm:inline">Trang sau</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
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

      {/* ── 8. Modal Chỉnh sửa Series (Thiết kế đồng bộ chuẩn với Curator) ── */}
      {isMounted && isEditSeriesModalOpen && series && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
            onClick={() => !isUpdatingSeries && setIsEditSeriesModalOpen(false)}
          />

          <div className="relative w-full max-w-2xl bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden z-10 animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-900/40">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Chỉnh sửa Chuỗi bài học
              </h2>
              <button
                type="button"
                onClick={() => setIsEditSeriesModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateSeries} className="p-6 overflow-y-auto space-y-4">
              {seriesSubmitError && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-300 text-xs">
                  {seriesSubmitError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold mb-1 text-slate-700 dark:text-slate-200">
                  Tên chuỗi bài học *
                </label>
                <input
                  type="text"
                  required
                  value={seriesFormName}
                  onChange={(e) => {
                    setSeriesFormName(e.target.value);
                    if (seriesFieldErrors.name) {
                      setSeriesFieldErrors((prev: SeriesFormErrors) => ({ ...prev, name: undefined }));
                    }
                  }}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                />
                {seriesFieldErrors.name && (
                  <p className="text-[11px] text-red-600 mt-1 font-medium">{seriesFieldErrors.name}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold mb-1 text-slate-700 dark:text-slate-200">
                  Tên tiếng Nhật
                </label>
                <input
                  type="text"
                  value={seriesFormJapaneseName}
                  onChange={(e) => setSeriesFormJapaneseName(e.target.value)}
                  placeholder="例: N3文法マスター・実践会話"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-japanese text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1 text-slate-700 dark:text-slate-200">
                  Thứ tự hiển thị
                </label>
                <input
                  type="number"
                  min={0}
                  value={seriesFormDisplayOrder}
                  onChange={(e) => setSeriesFormDisplayOrder(Number(e.target.value) || 0)}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                />
              </div>

              {/* Ảnh bìa chuỗi bài (Upload từ file) */}
              <div>
                <label className="block text-xs font-bold mb-1.5 text-slate-700 dark:text-slate-200">
                  Ảnh bìa chuỗi bài
                </label>

                <input
                  ref={thumbnailInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleThumbnailFileChange}
                  className="hidden"
                />

                {thumbnailPreviewUrl || seriesFormThumbnailKey ? (
                  <div className="space-y-2">
                    <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-700 shadow-inner group flex items-center justify-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={thumbnailPreviewUrl || seriesFormThumbnailKey}
                        alt="Ảnh bìa series"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2.5 backdrop-blur-xs">
                        <button
                          type="button"
                          onClick={() => thumbnailInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-slate-800 text-xs font-bold shadow-md hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5 text-[#5B8267]" />
                          <span>Chọn tệp khác</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedThumbnailFile(null);
                            setThumbnailPreviewUrl("");
                            setSeriesFormThumbnailKey("");
                            if (thumbnailInputRef.current) thumbnailInputRef.current.value = "";
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600 text-white text-xs font-bold shadow-md hover:bg-red-700 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Gỡ ảnh</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="truncate max-w-[240px]">
                        {selectedThumbnailFile ? `Tệp đã chọn: ${selectedThumbnailFile.name}` : "Ảnh bìa hiện tại của series"}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => thumbnailInputRef.current?.click()}
                          className="text-[#5B8267] font-semibold hover:underline cursor-pointer"
                        >
                          Đổi tệp
                        </button>
                        <span>•</span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedThumbnailFile(null);
                            setThumbnailPreviewUrl("");
                            setSeriesFormThumbnailKey("");
                            if (thumbnailInputRef.current) thumbnailInputRef.current.value = "";
                          }}
                          className="text-red-500 font-semibold hover:underline cursor-pointer"
                        >
                          Xóa ảnh
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => thumbnailInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-[#5B8267] dark:hover:border-[#5B8267] rounded-2xl p-6 text-center cursor-pointer transition-colors bg-slate-50/60 dark:bg-slate-900/40 hover:bg-slate-100/60 dark:hover:bg-slate-800/40 group flex flex-col items-center justify-center space-y-2"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Upload className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        Nhấp để tải tệp ảnh từ máy tính
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Hỗ trợ PNG, JPG, WebP. Tỷ lệ tối ưu 16:9. Ảnh sẽ tự động tải lên S3 khi lưu.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold mb-1 text-slate-700 dark:text-slate-200">
                  Mô tả
                </label>
                <textarea
                  rows={3}
                  value={seriesFormDescription}
                  onChange={(e) => setSeriesFormDescription(e.target.value)}
                  placeholder="Giới thiệu nội dung, giáo trình hoặc mục tiêu của chuỗi bài học..."
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Kích hoạt chuỗi bài học
                </span>
                <input
                  type="checkbox"
                  checked={seriesFormIsActive}
                  onChange={(e) => setSeriesFormIsActive(e.target.checked)}
                  className="w-4 h-4 accent-[#5B8267]"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditSeriesModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingSeries}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#496a53] disabled:opacity-50 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  {isUpdatingSeries && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {isUpdatingSeries
                      ? selectedThumbnailFile
                        ? "Đang tải ảnh & lưu..."
                        : "Đang lưu..."
                      : "Lưu thay đổi"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ── Modal Xóa Series ── */}
      {isMounted && isDeleteSeriesModalOpen && series && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-4 overflow-y-auto">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
            onClick={() => !isDeletingSeries && setIsDeleteSeriesModalOpen(false)}
          />

          <div className="relative w-full max-w-md bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 z-10 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-600 flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Xác nhận xóa chuỗi bài học?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bạn có chắc chắn muốn xóa chuỗi bài học{" "}
                <strong>&ldquo;{series.name}&rdquo;</strong>? Sau khi xóa, các video trong chuỗi này sẽ trở về trạng thái video cá nhân độc lập.
              </p>
            </div>

            {deleteSeriesError && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs">
                {deleteSeriesError}
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsDeleteSeriesModalOpen(false)}
                disabled={isDeletingSeries}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteSeries}
                disabled={isDeletingSeries}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                {isDeletingSeries && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isDeletingSeries ? "Đang xóa..." : "Xác nhận xóa"}</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
