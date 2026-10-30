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
      series.thumbnailKey.startsWith("data:"))
      ? series.thumbnailKey
      : "";

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-200">
      {/* Toast Alert */}
      {toastMessage && (
        <div
          className={cn(
            "fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl text-xs font-semibold shadow-2xl border animate-in fade-in slide-in-from-bottom-3 duration-200",
            toastMessage.type === "success"
              ? "bg-slate-900 dark:bg-[#151f28] text-white border-emerald-500/40"
              : "bg-red-950 text-white border-red-500/40"
          )}
        >
          {toastMessage.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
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

      {/* ── 1. Breadcrumbs & Top Back Button ── */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <Link
            href="/curator/series"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#5B8267]" />
            <span>Danh sách Series</span>
          </Link>
          <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block" />
          <div className="text-xs text-slate-400 hidden sm:flex items-center gap-1.5">
            <span>Curator</span>
            <ChevronRight className="w-3 h-3" />
            <span>Chuỗi bài học</span>
            <ChevronRight className="w-3 h-3" />
            <span className="font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[200px]">
              {series.name}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
            title="Làm mới dữ liệu"
          >
            <RotateCw className={cn("w-3.5 h-3.5", isRefreshing && "animate-spin text-[#5B8267]")} />
            <span className="hidden sm:inline">Làm mới</span>
          </button>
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

      {/* ── 2. Series Hero Banner ── */}
      <div className="p-6 rounded-3xl border border-slate-200/90 dark:border-slate-800/80 bg-gradient-to-r from-white via-white to-[#5B8267]/5 dark:from-[#151f28] dark:via-[#151f28] dark:to-[#5B8267]/10 shadow-xs">
        <div className="flex flex-col md:flex-row gap-6 items-start md:items-center">
          {/* Thumbnail */}
          <div className="w-full md:w-56 aspect-video rounded-2xl bg-slate-900 border border-slate-200 dark:border-slate-700 overflow-hidden shrink-0 relative flex items-center justify-center shadow-sm">
            {thumbSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={thumbSrc}
                alt={series.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <FolderKanban className="w-12 h-12 text-[#5B8267]" />
            )}
            <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-900/80 text-white backdrop-blur-xs font-mono">
              #{series.displayOrder ?? 0}
            </span>
          </div>

          {/* Details */}
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={cn(
                  "px-2.5 py-0.5 rounded-md text-xs font-bold",
                  series.isActive
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700"
                )}
              >
                {series.isActive ? "● Đang hoạt động" : "Tạm ẩn"}
              </span>
              <span className="font-mono text-xs text-slate-500 bg-slate-100 dark:bg-slate-800/80 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700">
                slug: {series.slug}
              </span>
              <span className="text-xs text-slate-400 font-mono">
                ID: {series.id}
              </span>
            </div>

            {series.japaneseName && (
              <h3 className="font-japanese text-sm font-bold text-[#5B8267] dark:text-[#88be96]">
                {series.japaneseName}
              </h3>
            )}

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {series.name}
            </h1>

            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-3xl leading-relaxed">
              {series.description || "Chưa có mô tả chi tiết cho chuỗi bài học này."}
            </p>
          </div>
        </div>
      </div>

      {/* ── 3. Danh sách Video trong chuỗi bài học ── */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Film className="w-5 h-5 text-[#5B8267]" />
              <span>Danh sách video thuộc chuỗi bài</span>
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-[#5B8267]/15 text-[#5B8267] dark:text-[#88be96]">
                {videos.length} video
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Các video bài học được liên kết trong series này theo lộ trình học tập
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Search video */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchVideoQuery}
                onChange={(e) => setSearchVideoQuery(e.target.value)}
                placeholder="Tìm video trong series..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267]"
              />
            </div>

            <Link
              href={`/curator/videos/upload?seriesId=${series.id}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#496a53] text-white text-xs font-bold shadow-xs transition-colors shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm video mới vào series</span>
            </Link>
          </div>
        </div>

        {/* Videos List / Empty */}
        {filteredVideos.length === 0 ? (
          <div className="p-12 rounded-2xl bg-white dark:bg-[#151f28] border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-3">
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredVideos.map((video, idx) => {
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

              return (
                <div
                  key={video.id}
                  className="rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] p-4 flex flex-col justify-between space-y-3 hover:border-[#5B8267]/50 hover:shadow-md transition-all group"
                >
                  <div className="space-y-3">
                    {/* Video thumbnail */}
                    <div className="relative aspect-video w-full rounded-xl bg-slate-900 overflow-hidden flex items-center justify-center">
                      {videoThumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={videoThumb}
                          alt={video.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <Play className="w-8 h-8 text-[#5B8267]" />
                      )}
                      <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/70 text-white font-mono text-[10px]">
                        {video.duration || "—"}
                      </span>
                      <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/70 text-white font-mono text-[10px] font-bold">
                        #{idx + 1}
                      </span>
                    </div>

                    {/* Title & Desc */}
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-2 group-hover:text-[#5B8267] transition-colors">
                        {video.title}
                      </h4>
                      {video.description && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
                          {video.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Footer actions */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <Link
                      href={`/curator/videos/${video.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B8267] dark:text-[#88be96] hover:underline"
                    >
                      <Film className="w-3.5 h-3.5" />
                      <span>Kiểm định phụ đề</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleDetachVideo(video.id, video.title)}
                      disabled={isDetaching}
                      className="text-[11px] font-semibold text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                      title="Gỡ khỏi series này"
                    >
                      {isDetaching ? "Đang gỡ..." : "Gỡ khỏi series"}
                    </button>
                  </div>
                </div>
              );
            })}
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

              <div>
                <label className="block text-xs font-bold mb-1">Ảnh bìa chuỗi bài</label>
                <input
                  type="text"
                  value={formThumbnailKey}
                  onChange={(e) => {
                    setFormThumbnailKey(e.target.value);
                    setThumbnailPreviewUrl(e.target.value);
                  }}
                  placeholder="URL ảnh hoặc upload tệp..."
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
                />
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
                  className="px-5 py-2 rounded-xl bg-[#5B8267] text-white text-xs font-bold"
                >
                  {isUpdatingSeries ? "Đang lưu..." : "Lưu thay đổi"}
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
