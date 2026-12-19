"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Home,
  Plus,
  Search,
  SlidersHorizontal,
  Layers,
  Video,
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
  isVideoSoftDeleted,
} from "@/services/video-management-data";
import {
  ImportedVideo,
  VideoFilterTab,
  VideoProcessingStatus,
} from "@/types/video-management";
import { videoApi, profileApi, seriesApi } from "@/api";
import { LearnerVideoItem, GetLearnerVideosParams, resolveVideoRejectionReason } from "@/types/video-api";
import { ContentCategoryItem } from "@/types/profile";
import { getCategoryVietnameseName } from "@/types/category-videos";
import { SeriesResponse } from "@/types/series";
import { toSlug } from "@/lib/slug";
import { cn } from "@/lib/utils";
import { parseApiError } from "@/lib/api-error";
import { showTopToast } from "@/lib/toast-helper";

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

  const isSoftDeleted = isVideoSoftDeleted(
    item.id,
    item.status,
    (item as any).isDeleted,
    (item as any).deletedAt
  );

  let mappedStatus: VideoProcessingStatus = "pending_review";
  const statusLower = item.status?.toLowerCase().trim() || "";
  if (isSoftDeleted) {
    mappedStatus = "archived";
  } else if (statusLower === "importing") {
    mappedStatus = "importing";
  } else if (statusLower === "moderating") {
    mappedStatus = "moderating";
  } else if (["approved", "published", "completed", "ready"].includes(statusLower)) {
    mappedStatus = "approved";
  } else if (["rejected", "declined"].includes(statusLower)) {
    mappedStatus = "rejected";
  } else if (["processing", "engine_processing", "encoding", "analyzing", "4"].includes(statusLower)) {
    mappedStatus = "processing";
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

  const categoryJapaneseName =
    item.contentCategory?.japaneseName ||
    matchedCat?.japaneseName ||
    undefined;

  const categoryColor = getCategoryCuratorColor(matchedCat || item.contentCategory);

  const importedDate = item.createdAt
    ? new Date(item.createdAt).toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    })
    : "Mới đây";

  const normalizedSourceType = item.sourceType?.toLowerCase() || "";
  const isUrl =
    normalizedSourceType === "url" ||
    normalizedSourceType === "importedfromexternal" ||
    (normalizedSourceType !== "uploadedbylearner" &&
      normalizedSourceType !== "curated" &&
      Boolean(
        item.sourceUrl &&
          (item.sourceUrl.includes("youtube") ||
            item.sourceUrl.includes("youtu.be") ||
            item.sourceUrl.includes("http"))
      ));

  const rejectReason =
    mappedStatus === "rejected" ? resolveVideoRejectionReason(item) : undefined;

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
    categoryJapaneseName,
    categoryColor,
    description: item.description,
    status: mappedStatus,
    isSoftDeleted,
    rejectReason,
    importedAt: importedDate,
    contentCategoryId: item.contentCategory?.id,
    seriesId: item.series?.id || (item as any).seriesId || undefined,
    seriesName: item.series?.name || item.series?.japaneseName || undefined,
    seriesSlug: item.series?.slug || undefined,
    sortOrder: item.sortOrder || 0,
    processingStage:
      isSoftDeleted
        ? "Đã bị xóa bởi Curator"
        : mappedStatus === "importing"
          ? "Đang nhập video từ YouTube (Importing)..."
          : mappedStatus === "moderating"
            ? "Đang kiểm duyệt nội dung video (Moderating)..."
            : mappedStatus === "pending_review"
              ? "Đang chờ kiểm định (Pending)"
              : mappedStatus === "processing"
                ? "Đang xử lý"
                : mappedStatus === "approved"
                  ? "Đã duyệt: Sẵn sàng học tập với phụ đề AI"
                  : mappedStatus === "rejected"
                    ? rejectReason
                    : undefined,
  };
}

export default function MyVideosPage() {
  const router = useRouter();
  const [videos, setVideos] = useState<ImportedVideo[]>([]);
  const [curatorCats, setCuratorCats] = useState<ContentCategoryItem[]>([]);
  const [mySeriesMap, setMySeriesMap] = useState<Map<string, SeriesResponse>>(() => new Map());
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
  const [seriesFilter, setSeriesFilter] = useState<string>("all");
  const [sourceTypeFilter, setSourceTypeFilter] = useState<
    "all" | "UploadedByLearner" | "ImportedFromExternal"
  >("all");
  const [sortOrderFilter, setSortOrderFilter] = useState<"default" | "asc" | "desc">("default");
  const [isFilterPopoverOpen, setIsFilterPopoverOpen] = useState<boolean>(false);
  const filterPopoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    profileApi
      .getContentCategories()
      .then((cats) => {
        if (Array.isArray(cats) && cats.length > 0) {
          setCuratorCats(cats);
        }
      })
      .catch(() => { });

    seriesApi
      .getMySeries()
      .then((seriesList) => {
        if (Array.isArray(seriesList) && seriesList.length > 0) {
          const map = new Map<string, SeriesResponse>();
          seriesList.forEach((s) => {
            if (s?.id) map.set(s.id, s);
          });
          setMySeriesMap(map);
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
      const params: GetLearnerVideosParams = { pageNumber: page };
      if (categoryFilter !== "all") {
        const matchedCat = curatorCats.find((c) => c.name === categoryFilter);
        if (matchedCat?.id) {
          params.contentCategoryId = matchedCat.id;
        }
      }
      if (seriesFilter === "standalone") {
        params.pageSize = 100;
      } else if (seriesFilter !== "all") {
        params.seriesId = seriesFilter;
      }
      if (sourceTypeFilter !== "all") {
        params.sourceType = sourceTypeFilter;
      }
      if (sortOrderFilter === "asc") {
        params.sortAscending = true;
      } else if (sortOrderFilter === "desc") {
        params.sortAscending = false;
      }

      const data = await videoApi.getMyVideos(params);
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
  }, [curatorCats, categoryFilter, seriesFilter, sourceTypeFilter, sortOrderFilter]);

  useEffect(() => {
    if (curatorCats.length > 0 || mySeriesMap.size > 0) {
      setVideos((prev) =>
        prev.map((v) => {
          const matched = curatorCats.find(
            (c) =>
              c.id === v.contentCategoryId ||
              c.slug === v.categorySlug ||
              c.name === v.category
          );
          const matchedSeries = v.seriesId ? mySeriesMap.get(v.seriesId) : undefined;
          return {
            ...v,
            ...(matched
              ? {
                  categorySlug: matched.slug || v.categorySlug || toSlug(v.category),
                  categoryJapaneseName: matched.japaneseName || v.categoryJapaneseName,
                  categoryColor: getCategoryCuratorColor(matched),
                }
              : {}),
            ...(matchedSeries && !v.seriesName
              ? {
                  seriesName: matchedSeries.name || matchedSeries.japaneseName,
                  seriesSlug: matchedSeries.slug,
                }
              : {}),
          };
        })
      );
    }
  }, [curatorCats, mySeriesMap]);

  useEffect(() => {
    fetchVideos(1);
  }, [fetchVideos]);

  // Compute live stats
  const stats = useMemo(() => calculateVideoManagementStats(videos), [videos]);

  // All active categories from system API merged with any category present on loaded videos
  const categoryOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: { value: string; label: string }[] = [];

    const formatCategoryLabel = (name: string, slugOrCode?: string, jaName?: string) => {
      const viName = getCategoryVietnameseName(name, slugOrCode) || name;
      const trimmedJa = jaName?.trim();
      return trimmedJa && trimmedJa !== viName ? `${viName} · ${trimmedJa}` : viName;
    };

    curatorCats
      .filter((c) => c && c.name && c.isActive !== false)
      .forEach((c) => {
        if (!seen.has(c.name)) {
          seen.add(c.name);
          list.push({
            value: c.name,
            label: formatCategoryLabel(c.name, c.slug || c.code, c.japaneseName),
          });
        }
      });

    videos.forEach((v) => {
      if (v.category && !seen.has(v.category)) {
        seen.add(v.category);
        list.push({
          value: v.category,
          label: formatCategoryLabel(v.category, v.categorySlug, v.categoryJapaneseName),
        });
      }
    });

    return list;
  }, [curatorCats, videos]);

  // Unique series options for filter dropdown (merged from mySeriesMap + loaded videos)
  const seriesOptions = useMemo(() => {
    const map = new Map<string, string>();
    mySeriesMap.forEach((s, id) => {
      const label = s.name || s.japaneseName;
      if (id && label) {
        map.set(id, label);
      }
    });
    videos.forEach((v) => {
      if (v.seriesId && v.seriesName && !map.has(v.seriesId)) {
        map.set(v.seriesId, v.seriesName);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [mySeriesMap, videos]);

  // Filtered videos according to Moderation Flow (Flow 1: Digestion)
  const filteredVideos = useMemo(() => {
    const list = videos.filter((video) => {
      // 1. Status filter: Chờ kiểm định | Đang xử lý | Đã duyệt | Bị từ chối | Đã xóa bởi Curator
      if (statusFilter !== "all") {
        if (
          statusFilter === "pending_review" &&
          (video.isSoftDeleted || video.status !== "pending_review")
        ) {
          return false;
        }
        if (
          statusFilter === "processing" &&
          (video.isSoftDeleted ||
            (video.status !== "processing" &&
              video.status !== "importing" &&
              video.status !== "moderating"))
        ) {
          return false;
        }
        if (
          statusFilter === "approved" &&
          (video.isSoftDeleted || (video.status !== "approved" && video.status !== "completed"))
        ) {
          return false;
        }
        if (statusFilter === "rejected" && (video.isSoftDeleted || video.status !== "rejected")) {
          return false;
        }
        if (statusFilter === "archived" && !video.isSoftDeleted && video.status !== "archived") {
          return false;
        }
      }

      // 2. Category filter
      if (categoryFilter !== "all" && video.category !== categoryFilter) {
        return false;
      }
      // 3. Series filter
      if (seriesFilter === "standalone") {
        if (video.seriesId || video.seriesName) {
          return false;
        }
      } else if (seriesFilter !== "all" && video.seriesId !== seriesFilter) {
        return false;
      }
      // 4. Source type filter (Tệp từ máy vs YouTube)
      if (sourceTypeFilter === "UploadedByLearner" && video.sourceType !== "upload") {
        return false;
      }
      if (sourceTypeFilter === "ImportedFromExternal" && video.sourceType !== "url") {
        return false;
      }
      // 5. Search query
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

    // Fallback sort client-side khi dùng mock data
    if (apiError && sortOrderFilter !== "default") {
      return [...list].sort((a, b) => {
        const diff = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
        return sortOrderFilter === "asc" ? diff : -diff;
      });
    }
    return list;
  }, [
    videos,
    statusFilter,
    categoryFilter,
    seriesFilter,
    sourceTypeFilter,
    searchQuery,
    sortOrderFilter,
    apiError,
  ]);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingVideo, setEditingVideo] = useState<ImportedVideo | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Đóng popover bộ lọc khi click ra ngoài hoặc nhấn Escape
  useEffect(() => {
    if (!isFilterPopoverOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        filterPopoverRef.current &&
        !filterPopoverRef.current.contains(event.target as Node)
      ) {
        setIsFilterPopoverOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsFilterPopoverOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isFilterPopoverOpen]);

  const activePopoverFilterCount =
    (categoryFilter !== "all" ? 1 : 0) +
    (seriesFilter !== "all" ? 1 : 0) +
    (sourceTypeFilter !== "all" ? 1 : 0) +
    (sortOrderFilter !== "default" ? 1 : 0);

  const selectedCategoryLabel = useMemo(
    () => categoryOptions.find((c) => c.value === categoryFilter)?.label || categoryFilter,
    [categoryOptions, categoryFilter]
  );

  const selectedSeriesName = useMemo(() => {
    if (seriesFilter === "standalone") return "Video đơn lẻ";
    return seriesOptions.find((s) => s.id === seriesFilter)?.name || seriesFilter;
  }, [seriesOptions, seriesFilter]);

  const sourceTypeLabelMap: Record<string, string> = {
    UploadedByLearner: "Tệp từ máy",
    ImportedFromExternal: "YouTube",
  };

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    showTopToast(message, type);
  };

  const handleEdit = (video: ImportedVideo) => {
    if (video.status === "rejected") return;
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
            seriesName: updated.seriesId
              ? mySeriesMap.get(updated.seriesId)?.name ||
                mySeriesMap.get(updated.seriesId)?.japaneseName
              : undefined,
            seriesSlug: updated.seriesId
              ? mySeriesMap.get(updated.seriesId)?.slug
              : undefined,
            sortOrder: updated.sortOrder,
          }
          : v
      )
    );
    showToast("🎉 Đã cập nhật thông tin bài học thành công!", "success");
  };

  // Kiểm tra UUID hợp lệ trước khi gọi backend API
  const isValidGuid = (val: string) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

  // Handler: Mở xác nhận xóa video (Chỉ cho phép khi Pending)
  const handleDeleteRequest = (id: string) => {
    const target = videos.find((v) => v.id === id);
    if (!target) return;
    if (target.status !== "pending_review") {
      showToast("Chỉ có thể xóa video khi đang ở trạng thái chờ kiểm định!", "error");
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
          japaneseTitle: "新規インポート動画・読み込み中",
          sourceType: "upload",
          fileName: f.name,
          thumbnail: thumbnails[idx % thumbnails.length],
          category: data.category || "🎙 Podcast (Đàm thoại tự nhiên & Phỏng vấn)",
          description: data.description,
          status: "pending_review",
          processingStage: "Đang chờ kiểm định (Pending)",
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
            : "Video tiếng Nhật mới",
        japaneseTitle: "新規インポート動画・読み込み中",
        sourceUrl: data.type === "url" ? data.value : undefined,
        sourceType: data.type,
        fileName: data.type === "upload" ? data.value : undefined,
        thumbnail: thumbnails[0],
        category: data.category || "🎙 Podcast (Đàm thoại tự nhiên & Phỏng vấn)",
        description: data.description,
        status: "pending_review",
        processingStage: "Đang chờ kiểm định (Pending)",
        importedAt: "Vừa xong",
      };

      setVideos((prev) => [newVideo, ...prev]);
    }
  };

  return (
    <div className="space-y-7 pb-6 pt-1 animate-in fade-in duration-300">
      {/* 1. Breadcrumb & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"
        >
          <Link
            href="/video_library"
            className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#88be96] transition-colors font-medium"
          >
            <Home className="w-3.5 h-3.5 shrink-0" />
            <span>Kho video</span>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="font-semibold text-[#5B8267] dark:text-[#88be96]">
            Video của tôi
          </span>
        </nav>

        {/* Right CTA: Series and Import video button */}
        <div className="flex items-center gap-2.5 shrink-0">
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

      {/* 2. Search Bar & Filter Controls (Popover Style giống Curator) */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
          <div className="flex flex-1 items-center gap-2.5 flex-wrap">
            {/* Filter Popover Button & Panel (đầu thanh search) */}
            <div className="relative" ref={filterPopoverRef}>
              <button
                type="button"
                onClick={() => setIsFilterPopoverOpen((prev) => !prev)}
                aria-expanded={isFilterPopoverOpen}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl border text-xs font-semibold transition-all cursor-pointer ${
                  isFilterPopoverOpen || activePopoverFilterCount > 0
                    ? "border-[#5B8267] bg-[#5B8267]/10 text-[#5B8267] dark:text-[#a3c4ad]"
                    : "border-slate-200/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600"
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Bộ lọc</span>
                {activePopoverFilterCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#5B8267] text-white text-[10px] font-bold">
                    {activePopoverFilterCount}
                  </span>
                )}
              </button>

              {isFilterPopoverOpen && (
                <div className="absolute left-0 top-full mt-2 w-[310px] sm:w-[400px] z-40 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl p-4 space-y-4 animate-in fade-in zoom-in-95 duration-150">
                  <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <SlidersHorizontal className="w-4 h-4 text-[#5B8267] dark:text-[#7ba989]" />
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        Bộ lọc
                      </span>
                    </div>
                    {activePopoverFilterCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCategoryFilter("all");
                          setSeriesFilter("all");
                          setSourceTypeFilter("all");
                          setSortOrderFilter("default");
                        }}
                        className="text-[11px] font-semibold text-rose-500 hover:text-rose-600 cursor-pointer"
                      >
                        Xóa bộ lọc
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Content Category Filter */}
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        Thể loại nội dung
                      </label>
                      <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        aria-label="Lọc theo thể loại"
                        className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] cursor-pointer"
                      >
                        <option value="all">Tất cả thể loại</option>
                        {categoryOptions.map((cat) => (
                          <option key={cat.value} value={cat.value}>
                            {cat.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Series Filter */}
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        Series bài học
                      </label>
                      <select
                        value={seriesFilter}
                        onChange={(e) => setSeriesFilter(e.target.value)}
                        aria-label="Lọc theo series"
                        className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] cursor-pointer"
                      >
                        <option value="all">Tất cả series</option>
                        <option value="standalone">Video đơn lẻ</option>
                        {seriesOptions.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* SourceType Filter */}
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        Loại nguồn
                      </label>
                      <select
                        value={sourceTypeFilter}
                        onChange={(e) =>
                          setSourceTypeFilter(
                            e.target.value as "all" | "UploadedByLearner" | "ImportedFromExternal"
                          )
                        }
                        aria-label="Lọc theo nguồn video"
                        className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] cursor-pointer"
                      >
                        <option value="all">Tất cả nguồn</option>
                        <option value="UploadedByLearner">Tệp từ máy</option>
                        <option value="ImportedFromExternal">YouTube</option>
                      </select>
                    </div>

                    {/* Sort Order Filter */}
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        Thứ tự sắp xếp
                      </label>
                      <select
                        value={sortOrderFilter}
                        onChange={(e) =>
                          setSortOrderFilter(e.target.value as "default" | "asc" | "desc")
                        }
                        aria-label="Sắp xếp theo thứ tự"
                        className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] cursor-pointer"
                      >
                        <option value="default">Mặc định</option>
                        <option value="asc">Tăng dần</option>
                        <option value="desc">Giảm dần</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setIsFilterPopoverOpen(false)}
                      className="px-3.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Xong
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Search input */}
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm kiếm video của tôi theo tiêu đề, ghi chú hoặc nội dung..."
                className="w-full pl-10 pr-4 py-2 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:border-[#5B8267] transition-all"
              />
            </div>

            {/* Status Filter Dropdown */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as VideoFilterTab)}
              aria-label="Lọc theo trạng thái"
              className="px-3.5 py-2 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 cursor-pointer shrink-0"
            >
              <option value="all">Tất cả trạng thái ({stats.total})</option>
              <option value="pending_review">Chờ kiểm định ({stats.pendingReview})</option>
              <option value="processing">Đang xử lý ({stats.processing})</option>
              <option value="approved">Đã duyệt ({stats.approved})</option>
              <option value="rejected">Bị từ chối ({stats.rejected})</option>
              {(stats.softDeleted || 0) > 0 && (
                <option value="archived">Đã xóa bởi Curator ({stats.softDeleted})</option>
              )}
            </select>
          </div>
        </div>

        {/* Active Popover Filter Chips */}
        {activePopoverFilterCount > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-[11px]">
            <span className="font-semibold text-slate-400">Đang lọc:</span>
            {categoryFilter !== "all" && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-medium">
                <span>Thể loại: {selectedCategoryLabel}</span>
                <button
                  type="button"
                  onClick={() => setCategoryFilter("all")}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                  aria-label="Xóa lọc thể loại"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {seriesFilter !== "all" && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-medium">
                <span>Series: {selectedSeriesName}</span>
                <button
                  type="button"
                  onClick={() => setSeriesFilter("all")}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                  aria-label="Xóa lọc series"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {sourceTypeFilter !== "all" && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-medium">
                <span>Loại nguồn: {sourceTypeLabelMap[sourceTypeFilter] || sourceTypeFilter}</span>
                <button
                  type="button"
                  onClick={() => setSourceTypeFilter("all")}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                  aria-label="Xóa lọc loại nguồn"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {sortOrderFilter !== "default" && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-medium">
                <span>Thứ tự: {sortOrderFilter === "asc" ? "Tăng dần" : "Giảm dần"}</span>
                <button
                  type="button"
                  onClick={() => setSortOrderFilter("default")}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                  aria-label="Xóa lọc thứ tự"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>
        )}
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

      {/* 4. List of Imported Videos (2 videos per row on large screens) */}
      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 xl:gap-8">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-2xs animate-pulse flex flex-col sm:flex-row gap-5 items-stretch"
            >
              <div className="w-full sm:w-52 lg:w-56 xl:w-72 aspect-video sm:aspect-auto sm:min-h-[200px] sm:self-stretch rounded-2xl bg-slate-200 dark:bg-slate-800 shrink-0" />
              <div className="flex-1 space-y-3 w-full py-1">
                <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded-xl w-3/4" />
                <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded-lg w-1/3" />
                <div className="h-10 bg-slate-100 dark:bg-slate-800 rounded-xl w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredVideos.length > 0 ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 xl:gap-8 items-stretch">
            {filteredVideos.map((video) => (
              <VideoStatusCard
                key={video.id}
                video={video}
                onDelete={handleDeleteRequest}
                onEdit={handleEdit}
                isDeleting={deletingId === video.id}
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
          <div className="w-14 h-14 rounded-2xl bg-[#f3f7f4] dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#a3c4ad] border border-transparent dark:border-[#7da78c]/40 flex items-center justify-center mx-auto shadow-inner">
            <Video className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Không tìm thấy video nào
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {searchQuery ||
              statusFilter !== "all" ||
              categoryFilter !== "all" ||
              seriesFilter !== "all" ||
              sourceTypeFilter !== "all" ||
              sortOrderFilter !== "default"
                ? "Không có video nào khớp với bộ lọc hiện tại. Thử chọn lại trạng thái hoặc tìm kiếm từ khóa khác."
                : "Bạn chưa nhập video bài học nào. Hãy dán link YouTube hoặc tải file video từ máy để bắt đầu phân tích AI."}
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            {(searchQuery ||
              statusFilter !== "all" ||
              categoryFilter !== "all" ||
              seriesFilter !== "all" ||
              sourceTypeFilter !== "all" ||
              sortOrderFilter !== "default") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("all");
                  setCategoryFilter("all");
                  setSeriesFilter("all");
                  setSourceTypeFilter("all");
                  setSortOrderFilter("default");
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
    </div>
  );
}
