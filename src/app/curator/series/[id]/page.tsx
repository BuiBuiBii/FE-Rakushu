"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Search,
  FolderKanban,
  RotateCw,
  Film,
  Edit3,
  Trash2,
  CheckCircle2,
  Clock,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ExternalLink,
  Play,
  Upload,
  Image as ImageIcon,
  Loader2,
  AlertCircle,
  AlertTriangle,
  X,
  Check,
  Hash,
  Home,
  ShieldCheck,
  Video as VideoIcon,
  Eye,
} from "lucide-react";
import { seriesApi, videoApi, storageApi } from "@/api";
import {
  SeriesResponse,
  UpdateSeriesRequest,
  SeriesFormErrors,
  validateUpdateSeries,
} from "@/types/series";
import { LearnerVideoItem } from "@/types/video-api";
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

export default function CuratorSeriesDetailPage() {
  const [isMounted, setIsMounted] = useState<boolean>(false);
  const params = useParams();
  const router = useRouter();
  const rawId = (params?.id as string) || "";

  useEffect(() => {
    setIsMounted(true);
  }, []);


  // 1. State chính
  const [series, setSeries] = useState<SeriesResponse | null>(null);
  const [videos, setVideos] = useState<LearnerVideoItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 2. Tìm kiếm video trong chuỗi bài
  const [searchVideoQuery, setSearchVideoQuery] = useState("");

  // 3. State Modal sửa Series
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isUpdatingSeries, setIsUpdatingSeries] = useState(false);
  const [formName, setFormName] = useState("");
  const [formJapaneseName, setFormJapaneseName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formThumbnailKey, setFormThumbnailKey] = useState("");
  const [selectedThumbnailFile, setSelectedThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState<string>("");
  const [formDisplayOrder, setFormDisplayOrder] = useState<number>(0);
  const [formIsActive, setFormIsActive] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<SeriesFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const thumbnailInputRef = useRef<HTMLInputElement | null>(null);

  // 4. State Modal Xóa Series
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Khóa cuộn trang nền khi mở modal
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (isEditModalOpen || isDeleteModalOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isEditModalOpen, isDeleteModalOpen]);

  // 5. State gỡ video khỏi series
  const [detachingVideoId, setDetachingVideoId] = useState<string | null>(null);

  // 6. Toast thông báo
  const [toastMessage, setToastMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const showToast = (text: string, type: "success" | "error" = "success") => {
    setToastMessage({ text, type });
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
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawId);

        // Tra cứu Series
        if (isUuid) {
          try {
            seriesResult = await seriesApi.getById(rawId);
          } catch {
            try {
              const all = await seriesApi.getAll();
              seriesResult = all.find((s) => s.id === rawId) || null;
            } catch {}
          }
        } else {
          try {
            seriesResult = await seriesApi.getBySlug(rawId);
          } catch {
            try {
              const all = await seriesApi.getAll();
              seriesResult = all.find((s) => s.slug === rawId) || null;
            } catch {}
          }
        }

        if (!seriesResult) {
          setError("Không tìm thấy thông tin chuỗi bài học này trong hệ thống.");
          setIsLoading(false);
          setIsRefreshing(false);
          return;
        }

        setSeries(seriesResult);

        // Tải danh sách video thuộc series này
        try {
          const videoRes = await videoApi.getAllVideos({
            seriesId: seriesResult.id,
            pageSize: 100,
          });
          const items = Array.isArray(videoRes?.items) ? videoRes.items : [];
          setVideos(items);
        } catch (videoErr) {
          console.warn("Không thể tải video theo seriesId từ getAllVideos, thử fallback sang getCuratedVideos:", videoErr);
          try {
            const fallbackRes = await videoApi.getCuratedVideos({
              seriesId: seriesResult.id,
              pageSize: 100,
            });
            const items = Array.isArray(fallbackRes?.items) ? fallbackRes.items : [];
            setVideos(items);
          } catch {
            setVideos([]);
          }
        }
      } catch (err: any) {
        console.error("Lỗi khi tải chi tiết series:", err);
        setError(
          err.response?.data?.message ||
          "Đã xảy ra lỗi khi tải dữ liệu chuỗi bài học. Vui lòng thử lại sau."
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

  // Mở modal sửa series
  const handleOpenEditModal = () => {
    if (!series) return;
    setFormName(series.name || "");
    setFormJapaneseName(series.japaneseName || "");
    setFormDescription(series.description || "");
    setFormThumbnailKey(series.thumbnailKey || "");
    setSelectedThumbnailFile(null);
    setThumbnailPreviewUrl(series.thumbnailKey || "");
    setFormDisplayOrder(series.displayOrder ?? 0);
    setFormIsActive(series.isActive !== false);
    setFieldErrors({});
    setFormError(null);
    setIsEditModalOpen(true);
  };

  // Chọn tệp ảnh bìa từ máy tính
  const handleThumbnailFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setFormError("Vui lòng chọn tệp hình ảnh hợp lệ (PNG, JPG, WebP).");
      return;
    }

    setSelectedThumbnailFile(file);
    const localUrl = URL.createObjectURL(file);
    setThumbnailPreviewUrl(localUrl);
    setFormError(null);
  };

  // Submit cập nhật series
  const handleSaveSeries = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!series) return;

    setFieldErrors({});
    setFormError(null);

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
      setFormError(firstErr || "Dữ liệu chưa hợp lệ.");
      return;
    }

    setIsUpdatingSeries(true);

    try {
      let activeThumbnailKey = formThumbnailKey.trim();

      if (selectedThumbnailFile) {
        try {
          const uploadRes = await storageApi.uploadFile(selectedThumbnailFile);
          if (uploadRes?.key) {
            activeThumbnailKey = uploadRes.key;
          }
        } catch {
          setFormError("Không thể tải ảnh bìa lên S3.");
          setIsUpdatingSeries(false);
          return;
        }
      }

      const updatePayload: UpdateSeriesRequest = {
        name: formName.trim(),
        japaneseName: formJapaneseName.trim() || undefined,
        thumbnailKey: activeThumbnailKey || undefined,
        description: formDescription.trim() || undefined,
        displayOrder: formDisplayOrder,
        isActive: formIsActive,
      };

      const updated = await seriesApi.update(series.id, updatePayload);
      const resolved = (updated as any)?.data || updated || {};

      setSeries((prev) =>
        prev
          ? {
              ...prev,
              name: formName.trim(),
              japaneseName: formJapaneseName.trim() || undefined,
              thumbnailKey: thumbnailPreviewUrl || activeThumbnailKey || prev.thumbnailKey,
              description: formDescription.trim() || undefined,
              displayOrder: formDisplayOrder,
              isActive: formIsActive,
              ...resolved,
            }
          : null
      );

      setIsEditModalOpen(false);
      showToast("Cập nhật thông tin chuỗi bài học thành công!");
    } catch (err: any) {
      console.error("Lỗi khi lưu series:", err);
      setFormError(
        err.response?.data?.message || "Không thể cập nhật chuỗi bài học."
      );
    } finally {
      setIsUpdatingSeries(false);
    }
  };

  // Xác nhận xóa Series
  const handleConfirmDelete = async () => {
    if (!series) return;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      await seriesApi.delete(series.id);
      showToast(`Đã xóa thành công chuỗi bài học "${series.name}"!`);
      router.push("/curator/series");
    } catch (err: any) {
      console.error("Lỗi khi xóa series:", err);
      const serverMsg =
        err.response?.data?.message ||
        err.response?.data?.title ||
        err.response?.data?.detail;
      setDeleteError(
        serverMsg ||
        "Không thể xóa chuỗi bài học. Hãy đảm bảo chuỗi bài học này không chứa video nào."
      );
    } finally {
      setIsDeleting(false);
    }
  };

  // Gỡ một video khỏi series này
  const handleDetachVideo = async (videoId: string, videoTitle: string) => {
    if (
      !confirm(
        `Bạn có chắc chắn muốn gỡ video "${videoTitle}" khỏi chuỗi bài học này không?`
      )
    ) {
      return;
    }

    setDetachingVideoId(videoId);
    try {
      // Gọi videoApi.updateVideo để gán seriesId: null hoặc rỗng
      await videoApi.updateVideo(videoId, {
        seriesId: undefined,
      } as any);

      setVideos((prev) => prev.filter((v) => v.id !== videoId));
      showToast(`Đã gỡ video "${videoTitle}" khỏi chuỗi bài học!`);
    } catch (err: any) {
      console.error("Lỗi khi gỡ video khỏi series:", err);
      showToast(
        err.response?.data?.message || "Không thể gỡ video khỏi series.",
        "error"
      );
    } finally {
      setDetachingVideoId(null);
    }
  };

  // Lọc video theo tìm kiếm
  const filteredVideos = useMemo(() => {
    if (!searchVideoQuery.trim()) return videos;
    const q = searchVideoQuery.toLowerCase();
    return videos.filter(
      (v) =>
        v.title?.toLowerCase().includes(q) ||
        v.description?.toLowerCase().includes(q)
    );
  }, [videos, searchVideoQuery]);

  // Phân trang video (tối đa 8 video / trang)
  const VIDEOS_PER_PAGE = 8;
  const [currentPage, setCurrentPage] = useState(1);

  // Khi thay đổi từ khóa tìm kiếm -> quay về trang 1
  useEffect(() => {
    setCurrentPage(1);
  }, [searchVideoQuery]);

  const totalPages = Math.ceil(filteredVideos.length / VIDEOS_PER_PAGE) || 1;
  const validCurrentPage = Math.min(Math.max(currentPage, 1), totalPages);
  const startIndex = (validCurrentPage - 1) * VIDEOS_PER_PAGE;
  const paginatedVideos = useMemo(() => {
    return filteredVideos.slice(startIndex, startIndex + VIDEOS_PER_PAGE);
  }, [filteredVideos, startIndex]);

  if (isLoading) {
    return (
      <div className="space-y-6 pb-20 animate-pulse">
        <div className="h-6 bg-slate-200 dark:bg-slate-700/60 rounded w-48" />
        <div className="h-56 bg-slate-200 dark:bg-slate-700/60 rounded-2xl w-full" />
        <div className="h-64 bg-slate-200 dark:bg-slate-700/60 rounded-2xl w-full" />
      </div>
    );
  }

  if (error || !series) {
    return (
      <div className="p-12 rounded-3xl bg-white dark:bg-[#151f28] border border-rose-200 dark:border-rose-900/60 text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          {error || "Không tìm thấy chuỗi bài học"}
        </h2>
        <div className="pt-2">
          <Link
            href="/curator/series"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] text-white text-xs font-bold shadow-xs hover:bg-[#496a53]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại danh sách Series</span>
          </Link>
        </div>
      </div>
    );
  }

  const thumbSrc =
    series.thumbnailKey &&
    (series.thumbnailKey.startsWith("http://") ||
      series.thumbnailKey.startsWith("https://") ||
      series.thumbnailKey.startsWith("blob:") ||
      series.thumbnailKey.startsWith("data:") ||
      series.thumbnailKey.startsWith("/"))
      ? series.thumbnailKey
      : series.thumbnailKey || "";

  const firstVideoThumb = (() => {
    const v = videos[0];
    if (!v) return "";
    const thumbnailAsset = v.mediaAssets?.find((m) =>
      m.mediaType?.toLowerCase().includes("thumbnail")
    )?.storageKey;
    return (
      thumbnailAsset ||
      (v as any).storageKeyOfThumbnail ||
      (v as any).thumbnailUrl ||
      (v as any).thumbnailKey ||
      ""
    );
  })();

  const bannerImage = thumbSrc || firstVideoThumb || "";

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-200">
      {/* Toast Alert */}
      {toastMessage && (
        <div
          className={cn(
            "fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl text-xs font-semibold shadow-2xl border animate-in fade-in slide-in-from-bottom-3 duration-200",
            toastMessage.type === "success"
              ? "bg-slate-900 dark:bg-[#151f28] text-white border-[#5B8267]/50 dark:border-[#7da78c]/55"
              : "bg-red-950 text-white border-red-500/40"
          )}
        >
          {toastMessage.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-[#b5dec0] shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          )}
          <span>{toastMessage.text}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="p-1 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* ── 1. Breadcrumbs ── */}
      <div className="flex items-center justify-between gap-4 flex-wrap pb-2 border-b border-slate-200 dark:border-slate-800">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap py-1"
        >
          <Link
            href="/curator"
            className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#b5dec0] transition-colors shrink-0 font-medium"
          >
            <Home className="w-3.5 h-3.5 shrink-0" />
            <span>Curator</span>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <Link
            href="/curator/series"
            className="hover:text-[#5B8267] dark:hover:text-[#b5dec0] transition-colors shrink-0 font-medium"
          >
            Chuỗi bài học
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[220px] sm:max-w-none shrink-0">
            {series.name}
          </span>
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleOpenEditModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#496a53] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Sửa Series</span>
          </button>
          <button
            type="button"
            onClick={() => setIsDeleteModalOpen(true)}
            className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400 text-slate-400 transition-colors cursor-pointer"
            title="Xóa series"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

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
            <h3 className="font-japanese text-sm sm:text-base font-bold text-[#b5dec0] drop-shadow-md">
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
                value={searchVideoQuery}
                onChange={(e) => setSearchVideoQuery(e.target.value)}
                placeholder="Tìm tập trong series..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267]"
              />
            </div>

            <Link
              href={`/curator/videos/upload?seriesId=${series.id}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#496a53] text-white text-xs font-bold shadow-xs transition-colors shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm video vào series</span>
            </Link>
          </div>
        </div>

        {/* Carousel of Episodes */}
        {filteredVideos.length === 0 ? (
          <div className="p-12 rounded-3xl bg-white dark:bg-zinc-900/60 border border-dashed border-slate-200 dark:border-zinc-800 text-center space-y-3">
            <Film className="w-10 h-10 text-slate-400 mx-auto" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              {searchVideoQuery
                ? "Không tìm thấy video nào phù hợp với từ khóa"
                : "Chưa có video nào trong chuỗi bài học này"}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {searchVideoQuery
                ? "Hãy thử tìm kiếm bằng từ khóa khác."
                : "Bạn có thể tải lên video mới hoặc chọn gán video sẵn có vào chuỗi bài học này."}
            </p>
            {!searchVideoQuery && (
              <Link
                href={`/curator/videos/upload?seriesId=${series.id}`}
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
                const thumbnailAsset = video.mediaAssets?.find((m) =>
                  m.mediaType?.toLowerCase().includes("thumbnail")
                )?.storageKey;
                const videoThumb =
                  thumbnailAsset ||
                  (video as any).storageKeyOfThumbnail ||
                  (video as any).thumbnailUrl ||
                  (video as any).thumbnailKey ||
                  "";
                const isDetaching = detachingVideoId === video.id;
                const durationText = formatEpisodeDuration(video.duration);

                return (
                  <div
                    key={video.id}
                    onClick={() => router.push(`/curator/videos/${video.id}`)}
                    className="w-full rounded-2xl border border-slate-200/90 dark:border-zinc-800/90 bg-white dark:bg-[#18181b] p-3 sm:p-3.5 flex flex-col justify-between space-y-3 hover:border-[#5B8267]/60 dark:hover:border-[#5B8267]/60 hover:shadow-xl transition-all cursor-pointer group"
                    title={`Bấm để vào chi tiết kiểm định tập ${globalIdx + 1}`}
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
                        <h4 className="font-bold text-sm sm:text-[15px] text-slate-900 dark:text-white line-clamp-2 leading-snug group-hover:text-[#5B8267] dark:group-hover:text-[#b5dec0] transition-colors">
                          {globalIdx + 1}. {video.title}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 line-clamp-3 leading-relaxed">
                          {video.description || "Chưa có mô tả cho tập phim này."}
                        </p>
                      </div>
                    </div>

                    {/* Curator Footer actions: Icon thùng rác gỡ khỏi series */}
                    <div className="pt-2.5 border-t border-slate-100 dark:border-zinc-800/90 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-500">
                        Tập {globalIdx + 1}
                      </span>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDetachVideo(video.id, video.title);
                        }}
                        disabled={isDetaching}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer disabled:opacity-50"
                        title="Gỡ khỏi series"
                        aria-label="Gỡ khỏi series"
                      >
                        {isDetaching ? (
                          <Loader2 className="w-4 h-4 animate-spin text-red-500" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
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

      {/* ── Modal Sửa Series ── */}
      {isMounted && isEditModalOpen && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
            onClick={() => !isUpdatingSeries && setIsEditModalOpen(false)}
          />

          <div className="relative w-full max-w-2xl bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden z-10 animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-900/40">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Chỉnh sửa Chuỗi bài học
              </h2>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSeries} className="p-6 overflow-y-auto space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold mb-1">Tên chuỗi bài học *</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Tên tiếng Nhật</label>
                <input
                  type="text"
                  value={formJapaneseName}
                  onChange={(e) => setFormJapaneseName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-japanese text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Thứ tự hiển thị</label>
                <input
                  type="number"
                  min={0}
                  value={formDisplayOrder}
                  onChange={(e) => setFormDisplayOrder(Number(e.target.value) || 0)}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-xs"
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

                {thumbnailPreviewUrl || formThumbnailKey ? (
                  <div className="space-y-2">
                    <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-700 shadow-inner group flex items-center justify-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={thumbnailPreviewUrl || formThumbnailKey}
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
                            setFormThumbnailKey("");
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
                            setFormThumbnailKey("");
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
                <label className="block text-xs font-bold mb-1">Mô tả</label>
                <textarea
                  rows={3}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                <span className="text-xs font-bold">Kích hoạt chuỗi bài học</span>
                <input
                  type="checkbox"
                  checked={formIsActive}
                  onChange={(e) => setFormIsActive(e.target.checked)}
                  className="w-4 h-4 accent-[#5B8267]"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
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
      {isMounted && isDeleteModalOpen && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-4 overflow-y-auto">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
            onClick={() => !isDeleting && setIsDeleteModalOpen(false)}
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
                <strong>&ldquo;{series.name}&rdquo;</strong>?
              </p>
            </div>

            {deleteError && (
              <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs">
                {deleteError}
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl border text-xs font-semibold"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
              >
                {isDeleting ? "Đang xóa..." : "Xác nhận xóa"}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
