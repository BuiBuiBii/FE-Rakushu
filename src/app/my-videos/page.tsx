"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Search,
  Filter,
  Layers,
  Video,
  CheckCircle2,
  Clock,
  XCircle,
  Loader2,
  AlertTriangle,
  AlertCircle,
  Trash2,
  X,
  Info,
  RotateCw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { VideoStatusCard } from "@/components/video-management/video-status-card";
import { EditVideoModal } from "@/components/video-management/edit-video-modal";
import {
  MOCK_IMPORTED_VIDEOS,
  calculateVideoManagementStats,
} from "@/services/video-management-data";
import {
  ImportedVideo,
  VideoFilterTab,
  VideoProcessingStatus,
} from "@/types/video-management";
import { videoApi, profileApi } from "@/api";
import { LearnerVideoItem } from "@/types/video-api";
import { ContentCategoryItem } from "@/types/profile";
import { toSlug } from "@/lib/slug";
import { cn } from "@/lib/utils";
import { parseApiError } from "@/lib/api-error";

function getCategoryCuratorColor(cat?: any): string {
  if (!cat) return "#5B8267";
  if (cat.themeColor && cat.themeColor.trim()) return cat.themeColor.trim();
  if (cat.badgeColor && cat.badgeColor.trim()) return cat.badgeColor.trim();

  const palette = [
    "#5B8267", "#2E90D9", "#E8A33D", "#E86A92", "#7C3AED", "#E11D48", "#10B981", "#0D9488", "#475569"
  ];
  const str = cat.slug || cat.code || cat.name || cat.id || "";
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return palette[Math.abs(hash) % palette.length];
}

function mapLearnerVideoToImportedVideo(
  item: LearnerVideoItem,
  curatorCats: ContentCategoryItem[] = []
): ImportedVideo {
  const thumbnailAsset = item.mediaAssets?.find(
    (a) =>
      a.mediaType?.toLowerCase() === "thumbnail" ||
      a.contentType?.toLowerCase().startsWith("image/")
  );

  const rawThumbnail = thumbnailAsset?.storageKey || item.series?.thumbnailKey || "";
  let thumbnail =
    "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=400&auto=format&fit=crop";
  if (rawThumbnail.startsWith("http://") || rawThumbnail.startsWith("https://")) {
    thumbnail = rawThumbnail;
  }

  let mappedStatus: VideoProcessingStatus = "pending_review";
  const statusLower = item.status?.toLowerCase() || "";
  if (["approved", "published", "completed", "ready"].includes(statusLower)) {
    mappedStatus = "approved";
  } else if (["rejected", "declined"].includes(statusLower)) {
    mappedStatus = "rejected";
  } else if (["processing", "encoding", "analyzing"].includes(statusLower)) {
    mappedStatus = "processing";
  } else if (["canceled", "cancelled"].includes(statusLower)) {
    mappedStatus = "canceled";
  } else {
    mappedStatus = "pending_review";
  }

  const matchedCat = curatorCats.find(
    (c) =>
      c.id === item.contentCategory?.id ||
      (c.slug && c.slug === item.contentCategory?.slug) ||
      (c.code && c.code === item.contentCategory?.code) ||
      (c.name && c.name === item.contentCategory?.name)
  );

  const categoryName = item.contentCategory
    ? item.contentCategory.name
    : (matchedCat ? matchedCat.name : "Chưa phân loại");

  const categorySlug =
    item.contentCategory?.slug ||
    matchedCat?.slug ||
    (categoryName !== "Chưa phân loại" ? toSlug(categoryName) : undefined);

  const categoryColor = getCategoryCuratorColor(matchedCat || item.contentCategory);

  const importedDate = item.createdAt
    ? new Date(item.createdAt).toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    })
    : "Mới đây";

  const isUrl =
    item.sourceType?.toLowerCase() === "url" ||
    Boolean(item.sourceUrl && (item.sourceUrl.includes("youtube") || item.sourceUrl.includes("http")));

  return {
    id: item.id,
    requestId: item.slug
      ? `REQ-${item.slug.slice(0, 8).toUpperCase()}`
      : `REQ-${item.id.slice(0, 8).toUpperCase()}`,
    title: item.title || "Video không có tiêu đề",
    japaneseTitle: item.contentCategory?.japaneseName || item.series?.japaneseName || undefined,
    sourceUrl: item.sourceUrl,
    sourceType: isUrl ? "url" : "upload",
    fileName: !isUrl ? item.title : undefined,
    thumbnail,
    duration: item.duration || undefined,
    category: categoryName,
    categorySlug,
    categoryColor,
    description: item.description,
    status: mappedStatus,
    importedAt: importedDate,
    contentCategoryId: item.contentCategory?.id,
    seriesId: item.series?.id,
    sortOrder: item.sortOrder || 0,
    processingStage:
      mappedStatus === "pending_review"
        ? "Đang chờ Curator kiểm tra & phê duyệt"
        : mappedStatus === "processing"
          ? "AI Engine đang xử lý bóc tách phụ đề & ngữ pháp"
          : mappedStatus === "approved"
            ? "Đã duyệt: Sẵn sàng học tập với phụ đề AI"
            : mappedStatus === "rejected"
              ? "Yêu cầu bị từ chối kiểm duyệt"
              : undefined,
  };
}

export default function MyVideosPage() {
  const router = useRouter();
  const [videos, setVideos] = useState<ImportedVideo[]>([]);
  const [curatorCats, setCuratorCats] = useState<ContentCategoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    pageNumber: 1,
    totalPages: 1,
    totalCount: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  });

  const [statusFilter, setStatusFilter] = useState<VideoFilterTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  useEffect(() => {
    profileApi
      .getContentCategories()
      .then((cats) => {
        if (Array.isArray(cats) && cats.length > 0) {
          setCuratorCats(cats);
        }
      })
      .catch(() => { });
  }, []);

  const fetchVideos = useCallback(async (page: number = 1, showRefreshSpinner = false) => {
    if (showRefreshSpinner) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setApiError(null);

    try {
      const data = await videoApi.getMyVideos({ pageNumber: page });
      if (data && Array.isArray(data.items)) {
        if (data.items.length > 0) {
          const mapped = data.items.map((item) =>
            mapLearnerVideoToImportedVideo(item, curatorCats)
          );
          setVideos(mapped);
        } else {
          setVideos([]);
        }
        setPagination({
          pageNumber: data.pageNumber || page,
          totalPages: data.totalPages || 1,
          totalCount: data.totalCount || 0,
          hasNextPage: data.hasNextPage || false,
          hasPreviousPage: data.hasPreviousPage || false,
        });
      } else {
        setVideos([]);
      }
    } catch (err: any) {
      console.error("Lỗi khi tải video từ /api/videos/me:", err);
      setApiError("Không thể tải danh sách video từ server. Đang hiển thị dữ liệu mẫu dự phòng.");
      // Fallback to mock data so UI remains interactive if server is not yet online
      setVideos(MOCK_IMPORTED_VIDEOS);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [curatorCats]);

  useEffect(() => {
    if (curatorCats.length > 0) {
      setVideos((prev) =>
        prev.map((v) => {
          const matched = curatorCats.find(
            (c) =>
              c.id === v.contentCategoryId ||
              c.slug === v.categorySlug ||
              c.name === v.category
          );
          if (matched) {
            return {
              ...v,
              categorySlug: matched.slug || v.categorySlug || toSlug(v.category),
              categoryColor: getCategoryCuratorColor(matched),
            };
          }
          return v;
        })
      );
    }
  }, [curatorCats]);

  useEffect(() => {
    fetchVideos(1);
  }, [fetchVideos]);

  // Compute live stats
  const stats = useMemo(() => calculateVideoManagementStats(videos), [videos]);

  // Unique categories for filter dropdown
  const categories = useMemo(() => {
    const set = new Set(videos.map((v) => v.category));
    return Array.from(set);
  }, [videos]);

  // Filtered videos according to Moderation Flow (Flow 1: Digestion)
  const filteredVideos = useMemo(() => {
    return videos.filter((video) => {
      // 1. Status filter: Đang xử lý AI | Đang kiểm tra | Đã duyệt | Bị từ chối | Đã hủy
      if (statusFilter !== "all") {
        if (statusFilter === "processing" && video.status !== "processing") {
          return false;
        }
        if (statusFilter === "pending_review" && video.status !== "pending_review") {
          return false;
        }
        if (
          statusFilter === "approved" &&
          video.status !== "approved" &&
          video.status !== "completed"
        ) {
          return false;
        }
        if (statusFilter === "rejected" && video.status !== "rejected") {
          return false;
        }
        if (statusFilter === "canceled" && video.status !== "canceled") {
          return false;
        }
      }

      // 2. Category filter
      if (categoryFilter !== "all" && video.category !== categoryFilter) {
        return false;
      }
      // 3. Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = video.title.toLowerCase().includes(query);
        const matchesJp = video.japaneseTitle?.toLowerCase().includes(query);
        const matchesDesc = video.description?.toLowerCase().includes(query);
        const matchesReq = video.requestId?.toLowerCase().includes(query);
        if (!matchesTitle && !matchesJp && !matchesDesc && !matchesReq) {
          return false;
        }
      }
      return true;
    });
  }, [videos, statusFilter, categoryFilter, searchQuery]);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [cancelingId, setCancelingId] = useState<string | null>(null);
  const [editingVideo, setEditingVideo] = useState<ImportedVideo | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    type?: "success" | "error" | "info";
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [cancelTarget, setCancelTarget] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3500);
  };

  const handleEdit = (video: ImportedVideo) => {
    router.push(`/my-videos/${video.id}/edit`);
  };

  const handleEditSuccess = (updated: {
    id: string;
    title: string;
    description?: string;
    category: string;
    contentCategoryId?: string;
    seriesId?: string;
    sortOrder?: number;
  }) => {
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
            sortOrder: updated.sortOrder,
          }
          : v
      )
    );
    showToast("🎉 Đã cập nhật thông tin bài học thành công!", "success");
  };

  // Handler: Mở modal xác nhận HỦY yêu cầu kiểm duyệt (Chỉ cho phép khi Pending)
  const handleCancel = (id: string) => {
    const target = videos.find((v) => v.id === id);
    if (!target) return;
    if (target.status !== "pending_review") {
      showToast("Chỉ có thể hủy yêu cầu khi video đang ở trạng thái chờ duyệt (Pending)!", "error");
      return;
    }
    const videoTitle = target?.title || "yêu cầu này";
    setCancelTarget({
      id,
      title: videoTitle,
    });
  };

  // Handler: Thực thi Hủy yêu cầu kiểm duyệt
  const executeCancel = async (id: string) => {
    setCancelingId(id);
    try {
      setVideos((prev) =>
        prev.map((v) =>
          v.id === id
            ? {
                ...v,
                status: "canceled",
                cancelReason: "Đã hủy yêu cầu kiểm duyệt bởi người học.",
                processingStage: undefined,
              }
            : v
        )
      );
      setCancelTarget(null);
      showToast("Đã hủy yêu cầu kiểm duyệt video thành công!", "info");
    } catch (err: any) {
      console.error("Lỗi khi hủy video:", err);
      showToast("Không thể hủy yêu cầu video. Vui lòng thử lại!", "error");
    } finally {
      setCancelingId(null);
    }
  };

  // Handler: Gửi lại yêu cầu duyệt (cho video bị từ chối hoặc đã hủy)
  const handleRetry = (id: string) => {
    setVideos((prev) =>
      prev.map((v) =>
        v.id === id
          ? {
            ...v,
            status: "pending_review",
            rejectReason: undefined,
            cancelReason: undefined,
            curatorFeedback: undefined,
            processingStage: "Đã gửi lại yêu cầu: Đang chờ Curator thẩm định lại",
            importedAt: "Vừa xong",
          }
          : v
      )
    );
    showToast("Đã gửi lại yêu cầu thẩm định bài học!", "info");
  };

  // Kiểm tra UUID hợp lệ trước khi gọi backend API
  const isValidGuid = (val: string) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

  // Handler: Mở xác nhận xóa video (Chỉ cho phép khi Pending hoặc Đã hủy/Từ chối, cấm khi Processing hoặc Approved)
  const handleDeleteRequest = (id: string) => {
    const target = videos.find((v) => v.id === id);
    if (!target) return;
    if (target.status === "processing") {
      showToast("Video đang được AI phân tích (Processing), không thể xóa!", "error");
      return;
    }
    if (target.status === "approved" || target.status === "completed") {
      showToast("Video đã được phê duyệt và xử lý xong, không thể xóa!", "error");
      return;
    }
    const videoTitle = target?.title || "video này";
    setDeleteTarget({
      id,
      title: videoTitle,
    });
  };

  // Handler: Thực thi xóa video qua API DELETE /api/videos/{id}
  const executeDelete = async (id: string) => {
    setDeletingId(id);
    const isRealGuid = isValidGuid(id);

    try {
      if (isRealGuid) {
        await videoApi.deleteVideo(id);
      }
      setVideos((prev) => prev.filter((v) => v.id !== id));
      setPagination((prev) => ({
        ...prev,
        totalCount: Math.max(0, prev.totalCount - 1),
      }));
      setDeleteTarget(null);
      showToast("🎉 Đã xóa video thành công!", "success");
    } catch (err: any) {
      console.error("Lỗi khi xóa video:", err);
      const statusCode = err?.response?.status;
      // Nếu video không còn trên server (404) -> vẫn dọn sạch trên UI
      if (statusCode === 404) {
        setVideos((prev) => prev.filter((v) => v.id !== id));
        setPagination((prev) => ({
          ...prev,
          totalCount: Math.max(0, prev.totalCount - 1),
        }));
        setDeleteTarget(null);
        showToast("Video đã được xóa khỏi hệ thống.", "info");
      } else {
        setDeleteTarget(null);
        const detailed = parseApiError(err);
        showToast(detailed || "Xóa video thất bại. Vui lòng kiểm tra lại!", "error");
      }
    } finally {
      setDeletingId(null);
    }
  };

  // Handler: Import submit -> tạo mới yêu cầu gửi đến Curator (Mục 2 Flow 1)
  const handleImportSubmit = (data: {
    type: "url" | "upload";
    value: string;
    file?: File;
    files?: File[];
    category?: string;
    description?: string;
  }) => {
    const thumbnails = [
      "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1536098561742-ca998e48cbcc?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800&auto=format&fit=crop&q=80",
    ];

    const filesToImport =
      data.files && data.files.length > 0
        ? data.files
        : data.file
          ? [data.file]
          : [];

    if (filesToImport.length > 0) {
      const newVideos: ImportedVideo[] = filesToImport.map((f, idx) => {
        const randomReqNumber = `REQ-2026-${Math.floor(1000 + Math.random() * 9000)}-${idx + 1}`;
        const cleanName = f.name.replace(/\.[^/.]+$/, "");
        return {
          id: `imp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          requestId: randomReqNumber,
          title: cleanName || f.name,
          japaneseTitle: "新規インポート動画・キュレーター審査中",
          sourceType: "upload",
          fileName: f.name,
          thumbnail: thumbnails[idx % thumbnails.length],
          category: data.category || "🎙 Podcast (Đàm thoại tự nhiên & Phỏng vấn)",
          description: data.description,
          status: "pending_review",
          processingStage: "Yêu cầu vừa gửi: Đang chờ Curator kiểm tra tính hợp lệ & bản quyền",
          importedAt: "Vừa xong",
        };
      });

      setVideos((prev) => [...newVideos, ...prev]);
    } else {
      const randomReqNumber = `REQ-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      const newVideo: ImportedVideo = {
        id: `imp-${Date.now()}`,
        requestId: randomReqNumber,
        title:
          data.type === "url"
            ? "Video tiếng Nhật mới nhập từ URL"
            : "Video mới tải lên",
        japaneseTitle: "新規インポート動画・キュレーター審査中",
        sourceUrl: data.type === "url" ? data.value : undefined,
        sourceType: data.type,
        fileName: data.type === "upload" ? data.value : undefined,
        thumbnail: thumbnails[0],
        category: data.category || "🎙 Podcast (Đàm thoại tự nhiên & Phỏng vấn)",
        description: data.description,
        status: "pending_review",
        processingStage: "Yêu cầu vừa gửi: Đang chờ Curator kiểm tra tính hợp lệ & bản quyền",
        importedAt: "Vừa xong",
      };

      setVideos((prev) => [newVideo, ...prev]);
    }
  };

  return (
    <div className="space-y-6 pb-20 pt-2 animate-in fade-in duration-300">
      {/* 1. Header Navigation & Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          {/* Breadcrumb back to Video Library */}
          <Link
            href="/video_library"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#5B8267] transition-colors group"
          >
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
            <span>Quay lại Thư viện video</span>
          </Link>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Danh sách Video đã nhập
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Theo dõi tiến trình tải lên, nhận diện phụ đề và phân tích từ vựng cho video cá nhân.
          </p>
        </div>

        {/* Right CTA: Refresh and Import video button */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => fetchVideos(pagination.pageNumber, true)}
            disabled={isLoading || isRefreshing}
            title="Làm mới danh sách video"
            className="h-11 w-11 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-all cursor-pointer shadow-2xs active:scale-95 disabled:opacity-50"
          >
            <RotateCw className={`w-4 h-4 ${isRefreshing ? "animate-spin text-[#5B8267]" : ""}`} />
          </button>

          <Link
            href="/my-series"
            className="min-h-[44px] px-4 py-2.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-bold shadow-2xs inline-flex items-center gap-2 active:scale-98 transition-all shrink-0 cursor-pointer"
          >
            <Layers className="w-4 h-4 text-[#5B8267]" />
            <span>Series</span>
          </Link>

          <Link
            href="/upload"
            className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs sm:text-sm font-bold shadow-md shadow-[#5B8267]/25 inline-flex items-center gap-2 active:scale-98 transition-all shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Nhập video mới</span>
          </Link>
        </div>
      </div>

      {/* 2. Search Bar & Filter Controls */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm video đã nhập theo tiêu đề, ghi chú hoặc nội dung..."
              className="w-full pl-10 pr-4 py-2 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:border-[#5B8267] transition-all"
            />
          </div>

          {/* Category Dropdown */}
          <div className="flex items-center gap-2 shrink-0">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3.5 py-2 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 cursor-pointer"
            >
              <option value="all">Tất cả thể loại</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Status Pill Tabs */}
        <div className="flex items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800 overflow-x-auto no-scrollbar">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">
            Trạng thái:
          </span>
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 ${statusFilter === "all"
              ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-2xs"
              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
          >
            Tất cả ({stats.total})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("processing")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 inline-flex items-center cursor-pointer ${statusFilter === "processing"
              ? "bg-violet-600 text-white shadow-2xs shadow-violet-600/25"
              : "bg-violet-50 dark:bg-violet-950/30 text-violet-700 dark:text-violet-300 border border-violet-200/80 dark:border-violet-800/40 hover:bg-violet-100 dark:hover:bg-violet-900/40"
              }`}
          >
            <span>AI đang phân tích ({stats.processing})</span>
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("pending_review")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 inline-flex items-center gap-1.5 cursor-pointer ${statusFilter === "pending_review"
              ? "bg-[#E8A33D] text-white shadow-2xs shadow-[#E8A33D]/25"
              : "bg-amber-50 dark:bg-amber-950/30 text-[#9A5C05] dark:text-[#E8A33D] border border-amber-200/80 dark:border-amber-900/30 hover:bg-amber-100"
              }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Đang kiểm tra ({stats.pendingReview})</span>
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("approved")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 inline-flex items-center gap-1.5 cursor-pointer ${statusFilter === "approved"
              ? "bg-[#5B8267] text-white shadow-2xs shadow-[#5B8267]/25"
              : "bg-emerald-50 dark:bg-emerald-950/30 text-[#5B8267] dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-900/30 hover:bg-emerald-100"
              }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Đã duyệt ({stats.approved})</span>
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("rejected")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 inline-flex items-center gap-1.5 cursor-pointer ${statusFilter === "rejected"
              ? "bg-rose-600 text-white shadow-2xs shadow-rose-600/25"
              : "bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400 border border-rose-200/80 dark:border-rose-900/30 hover:bg-rose-100"
              }`}
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Bị từ chối ({stats.rejected})</span>
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("canceled")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 inline-flex items-center gap-1.5 cursor-pointer ${statusFilter === "canceled"
              ? "bg-slate-700 text-white shadow-2xs shadow-slate-700/25"
              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-750"
              }`}
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Đã hủy ({stats.canceled})</span>
          </button>
        </div>
      </div>

      {/* Thông báo lỗi nếu có */}
      {apiError && (
        <div className="p-3.5 sm:p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
            <span>{apiError}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchVideos(pagination.pageNumber)}
            className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold transition-all shrink-0 flex items-center gap-1 cursor-pointer active:scale-95"
          >
            <RotateCw className="w-3 h-3" />
            <span>Thử lại</span>
          </button>
        </div>
      )}

      {/* 4. List of Imported Videos */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-2xs animate-pulse flex flex-col md:flex-row gap-4 sm:gap-5 items-start"
            >
              <div className="w-full md:w-56 lg:w-64 aspect-video rounded-2xl bg-slate-200 dark:bg-slate-800 shrink-0" />
              <div className="flex-1 space-y-3 w-full py-1">
                <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded-xl w-3/4" />
                <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded-lg w-1/3" />
                <div className="h-10 bg-slate-100 dark:bg-slate-800 rounded-xl w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredVideos.length > 0 ? (
        <div className="space-y-4">
          <div className="space-y-4">
            {filteredVideos.map((video) => (
              <VideoStatusCard
                key={video.id}
                video={video}
                onCancel={handleCancel}
                onRetry={handleRetry}
                onDelete={handleDeleteRequest}
                onEdit={handleEdit}
                isDeleting={deletingId === video.id || cancelingId === video.id}
              />
            ))}
          </div>

          {/* Phân trang khi có nhiều hơn 1 trang */}
          {pagination.totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <span>
                Tổng cộng {pagination.totalCount} video (Trang {pagination.pageNumber} / {pagination.totalPages})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!pagination.hasPreviousPage || isLoading}
                  onClick={() => fetchVideos(pagination.pageNumber - 1)}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 disabled:opacity-40 disabled:cursor-not-allowed font-semibold flex items-center gap-1 cursor-pointer transition-all active:scale-95"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Trang trước</span>
                </button>
                <button
                  type="button"
                  disabled={!pagination.hasNextPage || isLoading}
                  onClick={() => fetchVideos(pagination.pageNumber + 1)}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 disabled:opacity-40 disabled:cursor-not-allowed font-semibold flex items-center gap-1 cursor-pointer transition-all active:scale-95"
                >
                  <span>Trang sau</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Empty State */
        <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 text-[#5B8267] flex items-center justify-center mx-auto shadow-inner">
            <Video className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Không tìm thấy video nào
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {searchQuery || statusFilter !== "all" || categoryFilter !== "all"
                ? "Không có video nào khớp với bộ lọc hiện tại. Thử chọn lại trạng thái hoặc tìm kiếm từ khóa khác."
                : "Bạn chưa nhập video bài học nào. Hãy dán link YouTube hoặc tải file video từ máy để bắt đầu phân tích AI."}
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            {(searchQuery || statusFilter !== "all" || categoryFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("all");
                  setCategoryFilter("all");
                }}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Đặt lại bộ lọc
              </button>
            )}
            <Link
              href="/upload"
              className="px-5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs font-bold shadow-xs active:scale-98 transition-all inline-block"
            >
              + Nhập video ngay
            </Link>
          </div>
        </div>
      )}

      {/* Modal Chỉnh Sửa Thông Tin Video */}
      <EditVideoModal
        isOpen={Boolean(editingVideo)}
        video={editingVideo}
        onClose={() => setEditingVideo(null)}
        onSuccess={handleEditSuccess}
      />

      {/* Modal Xác Nhận HỦY Yêu Cầu Kiểm Duyệt */}
      {isMounted && cancelTarget && createPortal(
        <div className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-100 dark:border-amber-900/50">
                <XCircle className="w-5 h-5 stroke-[2.2]" />
              </div>
              <div className="space-y-1 flex-1 min-w-0">
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white leading-snug">
                  Hủy yêu cầu kiểm duyệt?
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Bạn có chắc muốn hủy yêu cầu kiểm duyệt cho bài học{" "}
                  <span className="font-bold text-slate-900 dark:text-white break-words">
                    &ldquo;{cancelTarget.title}&rdquo;
                  </span>
                  ? Trạng thái bài học sẽ chuyển về &ldquo;Đã hủy&rdquo; và bạn có thể gửi lại yêu cầu bất kỳ lúc nào.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                disabled={Boolean(cancelingId)}
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
              >
                Quay lại
              </button>
              <button
                type="button"
                disabled={Boolean(cancelingId)}
                onClick={() => executeCancel(cancelTarget.id)}
                className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-amber-600/25 inline-flex items-center gap-2 transition-all cursor-pointer active:scale-98"
              >
                {cancelingId === cancelTarget.id ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang hủy...</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Xác nhận hủy</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Modal Xác Nhận XÓA Video Khỏi Hệ Thống */}
      {isMounted && deleteTarget && createPortal(
        <div className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-500 dark:text-rose-400 flex items-center justify-center shrink-0 border border-rose-100 dark:border-rose-900/50">
                <Trash2 className="w-5 h-5 stroke-[2.2]" />
              </div>
              <div className="space-y-1 flex-1 min-w-0">
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white leading-snug">
                  Xác nhận xóa video bài học?
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Bạn có chắc chắn muốn xóa bài học{" "}
                  <span className="font-bold text-slate-900 dark:text-white break-words">
                    &ldquo;{deleteTarget.title}&rdquo;
                  </span>{" "}
                  khỏi hệ thống? Thao tác này không thể hoàn tác.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={() => executeDelete(deleteTarget.id)}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-rose-600/25 inline-flex items-center gap-2 transition-all cursor-pointer active:scale-98"
              >
                {deletingId === deleteTarget.id ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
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
        </div>,
        document.body
      )}

      {/* Toast Notification Đẹp mắt (Portal gắn trực tiếp vào document.body) */}
      {isMounted && toast && createPortal(
        <div
          className={cn(
            "fixed bottom-6 right-6 z-[9999] max-w-md px-4 py-3 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-3 animate-in fade-in slide-in-from-bottom-3 duration-200 backdrop-blur-md border",
            toast.type === "error"
              ? "bg-slate-900/95 text-white border-rose-500/40 shadow-rose-950/20"
              : toast.type === "info"
                ? "bg-slate-900/95 text-white border-sky-500/40 shadow-sky-950/20"
                : "bg-slate-900/95 text-white border-emerald-500/40 shadow-emerald-950/20"
          )}
        >
          {toast.type === "error" && (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          {toast.type === "info" && (
            <Info className="w-4 h-4 text-sky-400 shrink-0" />
          )}
          {(!toast.type || toast.type === "success") && (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span className="flex-1 leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Đóng"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>,
        document.body
      )}
    </div>
  );
}
