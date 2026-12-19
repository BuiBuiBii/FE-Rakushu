"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Home,
  ShieldCheck,
  ArrowRight,
  RotateCw,
  Film,
  LayoutGrid,
  List,
  Play,
  Check,
  X,
  Plus,
  Loader2,
  User,
  Archive,
  Trash2,
  Lock,
  Workflow,
  SlidersHorizontal,
} from "lucide-react";
import {
  IngestionRequest,
  IngestionRequestStatus,
} from "@/types/curator-requests";
import {
  extractValidVideoTimestamp,
  mapLearnerVideoToIngestionRequest,
} from "@/services/curator-requests-mapper";
import { markVideoSoftDeleted } from "@/services/video-management-data";
import { contentCategoryApi, processingJobLogApi, seriesApi, userApi, videoApi } from "@/api";
import { curatorAnalyticsApi, CuratorVideosSummaryCountsDto } from "@/api/curator-analytics.api";
import { ContentCategoryResponse } from "@/types/content-category";
import { SeriesResponse } from "@/types/series";
import { UserLookupDto } from "@/types/user";
import {
  LearnerVideoItem,
  GetLearnerVideosParams,
  VideoStatus,
  VideoStatusName,
} from "@/types/video-api";
import { CuratorVideoStatusBadge } from "@/components/curator/curator-video-status-badge";
import { showTopToast } from "@/lib/toast-helper";
import { cn } from "@/lib/utils";

function getCategoryColor(category?: Partial<ContentCategoryResponse> | null): string {
  if (!category) return "#5B8267";
  if (category.themeColor && category.themeColor.trim()) return category.themeColor.trim();
  if (category.badgeColor && category.badgeColor.trim()) return category.badgeColor.trim();

  const palette = [
    "#5B8267",
    "#2E90D9",
    "#E8A33D",
    "#E86A92",
    "#7C3AED",
    "#E11D48",
    "#10B981",
    "#0D9488",
    "#475569",
  ];
  const str = category.code || category.name || category.id || "";
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return palette[Math.abs(hash) % palette.length];
}

interface FilterDropdownOption {
  value: string;
  label: string;
  subLabel?: string;
  dotColor?: string;
}

interface CuratorFilterDropdownProps {
  value: string;
  options: FilterDropdownOption[];
  onChange: (value: string) => void;
  ariaLabel: string;
  placeholder?: string;
  triggerClassName?: string;
  menuClassName?: string;
}

function CuratorFilterDropdown({
  value,
  options,
  onChange,
  ariaLabel,
  placeholder = "Chọn...",
  triggerClassName,
  menuClassName,
}: CuratorFilterDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const selected = options.find((opt) => opt.value === value) || options[0];

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        className={cn(
          "w-full rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none transition-all flex items-center justify-between gap-2 text-left border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 cursor-pointer",
          triggerClassName
        )}
      >
        {selected ? (
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {selected.dotColor && (
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: selected.dotColor }}
              />
            )}
            <span className="truncate">{selected.label}</span>
            {selected.subLabel && (
              <span className="text-[11px] text-slate-400 truncate">
                ({selected.subLabel})
              </span>
            )}
          </div>
        ) : (
          <span className="text-slate-400 truncate">{placeholder}</span>
        )}
        <ChevronDown
          className={cn(
            "w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150",
            isOpen && "rotate-180"
          )}
        />
      </button>

      {isOpen && (
        <div
          className={cn(
            "absolute top-full left-0 min-w-full mt-1 z-50 bg-white dark:bg-[#151f28] rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 p-1.5 space-y-0.5 max-h-56 overflow-y-auto",
            menuClassName
          )}
        >
          {options.map((opt) => {
            const isSel = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setIsOpen(false);
                }}
                className={cn(
                  "w-full px-2.5 py-1.5 rounded-lg text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer",
                  isSel
                    ? "bg-[#5B8267]/15 text-[#5B8267] font-bold"
                    : "hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                )}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  {opt.dotColor && (
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: opt.dotColor }}
                    />
                  )}
                  <span className="truncate">{opt.label}</span>
                  {opt.subLabel && (
                    <span className="text-[10px] text-slate-400 truncate">
                      ({opt.subLabel})
                    </span>
                  )}
                </div>
                {isSel && <Check className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// Helper for user initials avatar fallback
function getInitials(name: string) {
  const parts = name.trim().split(" ");
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function formatUploadDateTime(rawDate?: string): { label: string; title: string } {
  if (!rawDate) {
    return {
      label: "Chưa rõ ngày đăng",
      title: "Chưa có dữ liệu ngày đăng từ máy chủ",
    };
  }
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime()) || parsed.getFullYear() < 2000) {
    return {
      label: "Chưa rõ ngày đăng",
      title: "Chưa có dữ liệu ngày đăng từ máy chủ",
    };
  }
  return {
    label: parsed.toLocaleString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
    title: `Đăng lúc ${parsed.toLocaleString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })}`,
  };
}

// ─── KPI Card Primitive ───────────────────────────────────────────────────────
const KpiCard: React.FC<{
  title: string;
  value: string | number;
  subtitle: string;
  accent?: boolean;
}> = ({ title, value, subtitle, accent }) => (
  <div
    className={`rounded-xl bg-white dark:bg-[#151f28] p-4 border shadow-xs flex flex-col items-start transition-all hover:border-[#5B8267]/50 ${accent
      ? "border-[#5B8267]/40 ring-1 ring-[#5B8267]/20"
      : "border-slate-200 dark:border-slate-800"
      }`}
  >
    <span className="text-xs text-slate-500 dark:text-slate-400 mb-1">{title}</span>
    <span className="text-2xl font-bold font-mono text-[#5B8267] dark:text-[#7ba989]">{value}</span>
    <span className="text-[11px] text-slate-400 mt-1">{subtitle}</span>
  </div>
);

// ─── Skeleton Loading ─────────────────────────────────────────────────────────
const SkeletonLoader: React.FC = () => (
  <div className="space-y-4 animate-pulse">
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="h-24 bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2"
        >
          <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-1/2" />
          <div className="h-7 bg-slate-200 dark:bg-slate-700 rounded w-3/4" />
        </div>
      ))}
    </div>
    <div className="h-14 bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800" />
    <div className="space-y-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className="h-20 bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800"
        />
      ))}
    </div>
  </div>
);

export default function CuratorVideosPage() {
  const [requests, setRequests] = useState<IngestionRequest[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Pagination state from API GET /api/videos
  const [pagination, setPagination] = useState({
    pageNumber: 1,
    pageSize: 10,
    totalPages: 1,
    totalCount: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  });

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"all" | IngestionRequestStatus>("all");
  const [contentCategoryFilter, setContentCategoryFilter] = useState<string>("all");
  const [seriesFilter, setSeriesFilter] = useState<string>("all");
  const [sourceTypeFilter, setSourceTypeFilter] = useState<string>("all");
  const [sortOrderFilter, setSortOrderFilter] = useState<"default" | "asc" | "desc">("default");
  const [contentCategories, setContentCategories] = useState<ContentCategoryResponse[]>([]);
  const [seriesList, setSeriesList] = useState<SeriesResponse[]>([]);
  const [isFilterPopoverOpen, setIsFilterPopoverOpen] = useState<boolean>(false);
  const filterPopoverRef = useRef<HTMLDivElement | null>(null);
  const userLookupCacheRef = useRef<Map<string, (UserLookupDto & { id?: string; userId?: string }) | null>>(new Map());
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [deleteConfirmTarget, setDeleteConfirmTarget] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [rejectConfirmTarget, setRejectConfirmTarget] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [archiveConfirmTarget, setArchiveConfirmTarget] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [isMounted, setIsMounted] = useState<boolean>(false);

  useEffect(() => {
    setIsMounted(true);

    let active = true;
    Promise.allSettled([
      contentCategoryApi.getAll(),
      seriesApi.getAll({ pageSize: 100 }),
    ]).then(([catsRes, seriesRes]) => {
      if (!active) return;
      if (catsRes.status === "fulfilled" && Array.isArray(catsRes.value)) {
        setContentCategories(catsRes.value);
      }
      if (seriesRes.status === "fulfilled" && Array.isArray(seriesRes.value)) {
        setSeriesList(seriesRes.value);
      }
    });

    return () => {
      active = false;
    };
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

  const router = useRouter();

  const showToast = (msg: string) => {
    showTopToast(msg);
  };

  const handleStartCuration = async (
    id: string,
    title: string,
    currentStatus: IngestionRequestStatus
  ) => {
    if (currentStatus === "importing" || currentStatus === "moderating") {
      showToast("⚠️ Video đang trong quá trình nhập hoặc kiểm duyệt nội dung, tạm thời không thể thao tác.");
      return;
    }

    // Nếu video đang ở trạng thái engine_processing: Cho phép Curator vào xem video và phụ đề (chế độ chỉ đọc)
    if (currentStatus === "engine_processing") {
      setActionLoadingId(id);
      router.push(`/curator/videos/${id}`);
      return;
    }

    // Khi video đang ở trạng thái pending hoặc draft:
    // Bấm nút "Tạo văn bản" sẽ chuyển trạng thái sang Processing để kích hoạt hệ thống tự động tạo segment
    if (currentStatus === "pending_review" || currentStatus === "draft") {
      setActionLoadingId(id);
      try {
        try {
          await videoApi.updateVideoStatus(id, { newStatus: "Processing" });
        } catch {
          await videoApi.updateVideoStatus(id, { newStatus: VideoStatus.Processing });
        }

        // Cập nhật trạng thái video sang engine_processing trên UI
        setRequests((prev) =>
          prev.map((r) =>
            r.id === id ? { ...r, status: "engine_processing" as IngestionRequestStatus } : r
          )
        );

        showToast(`✓ Bắt đầu tạo văn bản 「${title}」. Hệ thống đang tự động tạo phân đoạn và học liệu tiếng Nhật...`);
      } catch (err: any) {
        console.warn("Lỗi khi chuyển trạng thái sang Processing:", err);
        showToast("⚠️ Không thể chuyển trạng thái sang Processing.");
      } finally {
        setActionLoadingId(null);
      }
      return;
    }

    setActionLoadingId(id);
    try {
      router.push(`/curator/videos/${id}`);
    } catch (err) {
      console.warn("Lỗi khi điều hướng vào video:", err);
      router.push(`/curator/videos/${id}`);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleReviewStatus = async (
    id: string,
    title: string,
    targetStatus: VideoStatusName = "Reviewing"
  ) => {
    const existing = requests.find((r) => r.id === id);
    if (existing && (existing.status === "importing" || existing.status === "moderating")) {
      showToast("⚠️ Video đang trong quá trình nhập hoặc kiểm duyệt nội dung, tạm thời không thể thao tác.");
      return;
    }

    setActionLoadingId(id);
    try {
      // 1. Thử gửi tên trạng thái enum string (Draft, Pending, Rejected, Processing, Reviewing, Ready, Archived)
      try {
        await videoApi.updateVideoStatus(id, { newStatus: targetStatus });
      } catch (firstErr: any) {
        // 2. Nếu backend C# không cấu hình JsonStringEnumConverter (HTTP 400), gửi số enum (1..7)
        const numericStatus = VideoStatus[targetStatus];
        if (typeof numericStatus === "number") {
          await videoApi.updateVideoStatus(id, { newStatus: numericStatus });
        } else {
          throw firstErr;
        }
      }

      // Ánh xạ sang IngestionRequestStatus để cập nhật UI ngay lập tức
      let nextIngestionStatus: IngestionRequestStatus = "pending_review";
      if (targetStatus === "Ready") nextIngestionStatus = "completed";
      else if (targetStatus === "Reviewing") nextIngestionStatus = "reviewing";
      else if (targetStatus === "Processing") nextIngestionStatus = "engine_processing";
      else if (targetStatus === "Rejected") nextIngestionStatus = "rejected";
      else if (targetStatus === "Draft") nextIngestionStatus = "draft";
      else if (targetStatus === "Archived") nextIngestionStatus = "archived";
      else nextIngestionStatus = "pending_review";

      setRequests((prev) =>
        prev.map((r) =>
          r.id === id
            ? {
              ...r,
              status: nextIngestionStatus,
              copyright: {
                ...r.copyright,
                status: targetStatus === "Rejected" ? "flagged" : "passed",
              },
            }
            : r
        )
      );

      const statusLabelsVi: Record<VideoStatusName, string> = {
        Draft: "Bản nháp (Draft = 1)",
        Pending: "Chờ kiểm định (Pending = 2)",
        Rejected: "Bị từ chối (Rejected = 3)",
        Processing: "Đang xử lý (Processing = 4)",
        Reviewing: "Đang kiểm duyệt (Reviewing = 5)",
        Ready: "Sẵn sàng (Ready = 6)",
        Archived: "Đã lưu trữ (Archived = 7)",
      };

      if (targetStatus === "Archived") {
        markVideoSoftDeleted(id);
      }

      showToast(`✓ Đã chuyển trạng thái video 「${title}」 sang "${statusLabelsVi[targetStatus]}".`);
    } catch (err: any) {
      console.error(`Lỗi khi chuyển trạng thái sang ${targetStatus}:`, err?.response?.data || err);
      const data = err?.response?.data;
      const msg =
        (typeof data === "string" ? data : data?.message || data?.title) ||
        err?.message ||
        "Không thể cập nhật trạng thái lên máy chủ.";
      showToast(`⚠️ [HTTP ${err?.response?.status || "Lỗi"}]: ${msg}`);

      // Cập nhật lạc quan (optimistic) trên UI
      let nextIngestionStatus: IngestionRequestStatus = "pending_review";
      if (targetStatus === "Ready") nextIngestionStatus = "completed";
      else if (targetStatus === "Reviewing") nextIngestionStatus = "reviewing";
      else if (targetStatus === "Processing") nextIngestionStatus = "engine_processing";
      else if (targetStatus === "Rejected") nextIngestionStatus = "rejected";
      else if (targetStatus === "Draft") nextIngestionStatus = "draft";
      else if (targetStatus === "Archived") nextIngestionStatus = "archived";

      setRequests((prev) =>
        prev.map((r) =>
          r.id === id
            ? {
              ...r,
              status: nextIngestionStatus,
              copyright: {
                ...r.copyright,
                status: targetStatus === "Rejected" ? "flagged" : "passed",
              },
            }
            : r
        )
      );
    } finally {
      setActionLoadingId(null);
    }
  };
  const handleQuickApprove = handleReviewStatus;

  const handleDeleteVideo = (id: string, title: string) => {
    // Kích hoạt toast xác nhận xóa
    setDeleteConfirmTarget({ id, title });
  };

  const handleExecuteDelete = async (id: string, title: string) => {
    setActionLoadingId(id);
    try {
      await videoApi.deleteVideo(id);
      markVideoSoftDeleted(id);
      setRequests((prev) => prev.filter((r) => r.id !== id));
      setPagination((prev) => ({
        ...prev,
        totalCount: Math.max(0, prev.totalCount - 1),
      }));
      setDeleteConfirmTarget(null);
      showToast(`✓ Đã xóa video bản nháp 「${title}」 thành công.`);
    } catch (err: any) {
      console.error("Lỗi khi xóa video bản nháp:", err);
      const statusCode = err?.response?.status;
      if (statusCode === 404) {
        setRequests((prev) => prev.filter((r) => r.id !== id));
        setPagination((prev) => ({
          ...prev,
          totalCount: Math.max(0, prev.totalCount - 1),
        }));
        setDeleteConfirmTarget(null);
        showToast(`Video 「${title}」 đã được xóa khỏi hệ thống.`);
      } else {
        const data = err?.response?.data;
        const msg =
          (typeof data === "string" ? data : data?.message || data?.title) ||
          err?.message ||
          "Không thể xóa video bản nháp.";
        showToast(`⚠️ [HTTP ${err?.response?.status || "Lỗi"}]: ${msg}`);
      }
    } finally {
      setActionLoadingId(null);
    }
  };

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const latestFetchIdRef = useRef<number>(0);

  const applyCachedUsers = useCallback((items: IngestionRequest[]): IngestionRequest[] => {
    return items.map((req) => {
      const emailKey = req.learner.learnerEmail?.trim().toLowerCase();
      if (!emailKey) return req;
      const cached = userLookupCacheRef.current.get(emailKey);
      if (!cached) return req;
      return {
        ...req,
        learner: {
          ...req.learner,
          learnerAvatar: cached.avatarUrl || req.learner.learnerAvatar,
          learnerName: cached.fullName?.trim() || req.learner.learnerName,
        },
      };
    });
  }, []);

  // Fetch data from GET /api/videos
  const fetchRequests = useCallback(
    async (page: number = 1, showRefresh: boolean = false) => {
      const fetchId = ++latestFetchIdRef.current;
      if (showRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setApiError(null);

      try {
        const params: GetLearnerVideosParams = {
          pageNumber: page,
          pageSize: seriesFilter === "standalone" ? 100 : pagination.pageSize,
        };

        if (debouncedSearch) {
          params.searchKey = debouncedSearch;
        }
        if (contentCategoryFilter !== "all") {
          params.contentCategoryId = contentCategoryFilter;
        }
        if (seriesFilter !== "all" && seriesFilter !== "standalone") {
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

        const data = await videoApi.getAllVideos(params);
        if (fetchId !== latestFetchIdRef.current) return;

        if (data && Array.isArray(data.items)) {
          if (data.items.length > 0) {
            const mapped: IngestionRequest[] = applyCachedUsers(
              data.items.map((item: LearnerVideoItem) =>
                mapLearnerVideoToIngestionRequest(item)
              )
            );
            setRequests(mapped);

            // Làm giàu avatar & tên thật người đăng từ GET /api/users/by-email
            const uncachedEmails = Array.from(
              new Set(
                mapped
                  .map((r) => r.learner.learnerEmail?.trim())
                  .filter(
                    (email): email is string =>
                      Boolean(email) &&
                      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
                      !userLookupCacheRef.current.has(email.toLowerCase())
                  )
              )
            );

            if (uncachedEmails.length > 0) {
              void Promise.allSettled(
                uncachedEmails.map(async (email) => {
                  try {
                    const res = await userApi.getUserByEmail(email);
                    const user = ((res as any)?.data || res) as
                      | (UserLookupDto & { id?: string; userId?: string })
                      | null;
                    userLookupCacheRef.current.set(email.toLowerCase(), user || null);
                    return { email: email.toLowerCase(), user };
                  } catch {
                    userLookupCacheRef.current.set(email.toLowerCase(), null);
                    return null;
                  }
                })
              ).then((results) => {
                if (fetchId !== latestFetchIdRef.current) return;
                const resolvedMap = new Map<
                  string,
                  UserLookupDto & { id?: string; userId?: string }
                >();
                for (const result of results) {
                  if (result.status === "fulfilled" && result.value?.user) {
                    resolvedMap.set(result.value.email, result.value.user);
                  }
                }
                if (resolvedMap.size === 0) return;
                setRequests((prev) =>
                  prev.map((req) => {
                    const key = req.learner.learnerEmail?.trim().toLowerCase();
                    const user = key ? resolvedMap.get(key) : undefined;
                    if (!user) return req;
                    return {
                      ...req,
                      learner: {
                        ...req.learner,
                        learnerAvatar: user.avatarUrl || req.learner.learnerAvatar,
                        learnerName: user.fullName?.trim() || req.learner.learnerName,
                      },
                    };
                  })
                );
              });
            }

            // Nếu GET /api/videos chưa trả về createdAt, lấy ngày tạo thật từ chi tiết video hoặc processing log
            const missingDateIds = mapped.filter((r) => !r.createdAt).map((r) => r.id);
            if (missingDateIds.length > 0) {
              void Promise.allSettled(
                missingDateIds.map(async (videoId) => {
                  try {
                    const detailRes: any = await videoApi.getVideoById(videoId);
                    const detail = detailRes?.data || detailRes;
                    const detailTs = extractValidVideoTimestamp(
                      detail?.createdAt,
                      detail?.uploadedAt,
                      detail?.createdDate,
                      detail?.createdTime,
                      detail?.createdOn,
                      detail?.submittedAt,
                      detail?.publishedAt,
                      detail?.created_at,
                      detail?.updatedAt
                    );
                    if (detailTs) return { videoId, createdAt: detailTs };
                  } catch {
                    // Thử fallback sang processing job log nếu chi tiết video không có timestamp
                  }

                  try {
                    const logs = await processingJobLogApi.getProcessingJobLogs({
                      targetId: videoId,
                      targetType: "Video",
                    });
                    const earliestLogTs = logs
                      .map((l) => extractValidVideoTimestamp(l.startAt, l.endAt))
                      .filter(Boolean)
                      .sort((a, b) => new Date(a).getTime() - new Date(b).getTime())[0];
                    if (earliestLogTs) return { videoId, createdAt: earliestLogTs };
                  } catch {
                    // Bỏ qua nếu không lấy được log
                  }

                  return null;
                })
              ).then((results) => {
                if (fetchId !== latestFetchIdRef.current) return;
                const resolvedDates = new Map<string, string>();
                for (const result of results) {
                  if (result.status === "fulfilled" && result.value?.createdAt) {
                    resolvedDates.set(result.value.videoId, result.value.createdAt);
                  }
                }
                if (resolvedDates.size === 0) return;
                setRequests((prev) =>
                  prev.map((req) => {
                    const realCreatedAt = resolvedDates.get(req.id);
                    return realCreatedAt && !req.createdAt
                      ? { ...req, createdAt: realCreatedAt }
                      : req;
                  })
                );
              });
            }
          } else {
            setRequests([]);
          }
          setPagination((prev) => ({
            ...prev,
            pageNumber: data.pageNumber || page,
            totalPages: data.totalPages || 1,
            totalCount: data.totalCount || 0,
            hasNextPage: data.hasNextPage || false,
            hasPreviousPage: data.hasPreviousPage || false,
          }));
        } else {
          setRequests([]);
        }
      } catch (err: any) {
        console.error("Lỗi khi gọi GET /api/videos:", err);
        const status = err?.response?.status;
        const statusText = err?.response?.statusText || "";
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          "Không thể kết nối đến máy chủ API.";
        setApiError(
          `[HTTP ${status || "Error"}${statusText ? ` - ${statusText}` : ""}]: ${msg}.`
        );
        setRequests([]);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [
      pagination.pageSize,
      debouncedSearch,
      applyCachedUsers,
      contentCategoryFilter,
      seriesFilter,
      sourceTypeFilter,
      sortOrderFilter,
    ]
  );

  const [videoSummary, setVideoSummary] = useState<CuratorVideosSummaryCountsDto | null>(null);

  const fetchVideoSummary = useCallback(async () => {
    try {
      const summary = await curatorAnalyticsApi.getSummary();
      setVideoSummary(summary.videos);
    } catch {
      // Giữ số liệu hiện tại nếu không tải được summary
    }
  }, []);

  // Trigger fetch when debouncedSearch or pagination changes
  useEffect(() => {
    fetchRequests(pagination.pageNumber);
    fetchVideoSummary();
  }, [fetchRequests, fetchVideoSummary, pagination.pageNumber]);

  // KPI Computations (DB-wide via GET /api/analytics/curator/summary)
  const stats = useMemo(() => {
    if (videoSummary) {
      return {
        total: videoSummary.totalVideos,
        pending:
          videoSummary.pendingReviewTotal ??
          videoSummary.pendingCount + videoSummary.reviewingCount,
        processing: videoSummary.processingCount,
        completed: videoSummary.readyCount,
        rejected: videoSummary.rejectedCount,
      };
    }
    return {
      total: pagination.totalCount > 0 ? pagination.totalCount : null,
      pending: null,
      processing: null,
      completed: null,
      rejected: null,
    };
  }, [videoSummary, pagination.totalCount]);

  // Dropdown options for ContentCategory & Series (all metadata merged with loaded videos)
  const categoryOptions = useMemo(() => {
    const map = new Map<string, { id: string; name: string; japaneseName?: string; color: string }>();
    contentCategories
      .filter((c) => c && c.id && c.name && c.isActive !== false)
      .forEach((c) =>
        map.set(c.id, {
          id: c.id,
          name: c.name,
          japaneseName: c.japaneseName || undefined,
          color: getCategoryColor(c),
        })
      );
    requests.forEach((req) => {
      const catName = req.videos?.[0]?.category;
      if (req.contentCategoryId && catName && catName !== "Chưa phân loại" && !map.has(req.contentCategoryId)) {
        map.set(req.contentCategoryId, {
          id: req.contentCategoryId,
          name: catName,
          color: getCategoryColor({ id: req.contentCategoryId, name: catName }),
        });
      }
    });
    return Array.from(map.values());
  }, [contentCategories, requests]);

  const seriesOptions = useMemo(() => {
    const map = new Map<string, string>();
    seriesList.forEach((s) => {
      const label = s?.name || s?.japaneseName;
      if (s?.id && label) {
        map.set(s.id, label);
      }
    });
    requests.forEach((req) => {
      if (req.seriesId && req.seriesName && !map.has(req.seriesId)) {
        map.set(req.seriesId, req.seriesName);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [seriesList, requests]);

  const categoryDropdownOptions = useMemo<FilterDropdownOption[]>(
    () => [
      { value: "all", label: "Tất cả thể loại" },
      ...categoryOptions.map((cat) => ({
        value: cat.id,
        label: cat.name,
        subLabel: cat.japaneseName,
        dotColor: cat.color,
      })),
    ],
    [categoryOptions]
  );

  const seriesDropdownOptions = useMemo<FilterDropdownOption[]>(
    () => [
      { value: "all", label: "Tất cả series" },
      { value: "standalone", label: "Video đơn lẻ" },
      ...seriesOptions.map((s) => ({
        value: s.id,
        label: s.name,
      })),
    ],
    [seriesOptions]
  );

  const sourceTypeDropdownOptions = useMemo<FilterDropdownOption[]>(
    () => [
      { value: "all", label: "Tất cả loại nguồn" },
      { value: "Curated", label: "Video tuyển chọn" },
      { value: "UploadedByLearner", label: "Học viên tải lên" },
      { value: "ImportedFromExternal", label: "Liên kết ngoài" },
    ],
    []
  );

  const sortOrderDropdownOptions = useMemo<FilterDropdownOption[]>(
    () => [
      { value: "default", label: "Mặc định" },
      { value: "asc", label: "Tăng dần" },
      { value: "desc", label: "Giảm dần" },
    ],
    []
  );

  const statusDropdownOptions = useMemo<FilterDropdownOption[]>(
    () => [
      { value: "all", label: "Tất cả trạng thái" },
      { value: "draft", label: "Bản nháp" },
      { value: "importing", label: "Đang nhập video" },
      { value: "moderating", label: "Đang kiểm duyệt nội dung" },
      { value: "pending_review", label: "Chờ duyệt" },
      { value: "rejected", label: "Bị từ chối" },
      { value: "engine_processing", label: "Đang xử lý" },
      { value: "reviewing", label: "Cần kiểm duyệt" },
      { value: "completed", label: "Sẵn sàng" },
      { value: "archived", label: "Đã lưu trữ" },
    ],
    []
  );

  // Client-side filtering for UI tabs (status, standalone series)
  const filteredRequests = useMemo(() => {
    return requests.filter((req) => {
      // Status
      if (statusFilter !== "all" && req.status !== statusFilter) return false;
      // Standalone videos (no series)
      if (seriesFilter === "standalone" && (req.seriesId || req.seriesName)) return false;
      return true;
    });
  }, [requests, statusFilter, seriesFilter]);

  const activePopoverFilterCount =
    (contentCategoryFilter !== "all" ? 1 : 0) +
    (seriesFilter !== "all" ? 1 : 0) +
    (sourceTypeFilter !== "all" ? 1 : 0) +
    (sortOrderFilter !== "default" ? 1 : 0);

  const selectedCategoryName = useMemo(
    () => categoryOptions.find((c) => c.id === contentCategoryFilter)?.name,
    [categoryOptions, contentCategoryFilter]
  );

  const selectedSeriesName = useMemo(() => {
    if (seriesFilter === "standalone") return "Video đơn lẻ";
    return seriesOptions.find((s) => s.id === seriesFilter)?.name;
  }, [seriesOptions, seriesFilter]);

  const sourceTypeLabelMap: Record<string, string> = {
    Curated: "Video tuyển chọn",
    UploadedByLearner: "Học viên tải lên",
    ImportedFromExternal: "Liên kết ngoài",
  };

  const resetToFirstPage = () => {
    setPagination((prev) => (prev.pageNumber === 1 ? prev : { ...prev, pageNumber: 1 }));
  };

  const resetFilters = () => {
    setStatusFilter("all");
    setContentCategoryFilter("all");
    setSeriesFilter("all");
    setSourceTypeFilter("all");
    setSortOrderFilter("default");
    setSearchQuery("");
    resetToFirstPage();
  };

  return (
    <div className="w-full space-y-6 text-slate-800 dark:text-slate-100 pb-12">
      {/* ── Modal Xác nhận xoá video bản nháp ── */}
      {deleteConfirmTarget && isMounted && createPortal((() => {
        const targetReq = requests.find((r) => r.id === deleteConfirmTarget.id);
        const categoryLabel = targetReq?.videos?.[0]?.category || "Tuyển chọn";
        const durationSeconds = targetReq?.videos?.reduce((acc, v) => acc + (v.durationSeconds || 0), 0) || 0;
        const durationText = durationSeconds > 0 ? ` • ~${Math.round(durationSeconds / 60)} phút` : "";

        return (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-4 overflow-hidden"
          >
            {/* Full-screen backdrop tràn viền 100% viewport */}
            <div
              onClick={() => {
                if (actionLoadingId !== deleteConfirmTarget.id) {
                  setDeleteConfirmTarget(null);
                }
              }}
              className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity duration-150 animate-in fade-in"
            />

            <div
              className="relative z-10 w-full max-w-md bg-white dark:bg-[#151f28] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 animate-in zoom-in-95 duration-150"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-950/50 flex items-center justify-center text-red-600 dark:text-red-400 shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Xác nhận xoá bản nháp video?
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Thao tác này sẽ xoá video bản nháp khỏi hệ thống. Thao tác này không thể hoàn tác.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e1720] border border-slate-200 dark:border-slate-800 space-y-1 text-xs">
                <div className="font-bold text-sm text-slate-900 dark:text-white line-clamp-2">
                  {deleteConfirmTarget.title}
                </div>
                <div className="text-slate-500 dark:text-slate-400">
                  {categoryLabel}{durationText} • Bản nháp
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmTarget(null)}
                  disabled={actionLoadingId === deleteConfirmTarget.id}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleExecuteDelete(
                      deleteConfirmTarget.id,
                      deleteConfirmTarget.title
                    )
                  }
                  disabled={actionLoadingId === deleteConfirmTarget.id}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
                >
                  {actionLoadingId === deleteConfirmTarget.id ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang xoá...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xác nhận xoá</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        );
      })(), document.body)}

      {/* ── Modal Xác nhận từ chối video (Thay thế alert confirm) ── */}
      {rejectConfirmTarget && isMounted && createPortal((() => {
        const targetReq = requests.find((r) => r.id === rejectConfirmTarget.id);
        const categoryLabel = targetReq?.videos?.[0]?.category || "Tuyển chọn";
        const durationSeconds = targetReq?.videos?.reduce((acc, v) => acc + (v.durationSeconds || 0), 0) || 0;
        const durationText = durationSeconds > 0 ? ` • ~${Math.round(durationSeconds / 60)} phút` : "";

        return (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-4 overflow-hidden"
          >
            {/* Full-screen backdrop tràn viền 100% viewport */}
            <div
              onClick={() => {
                if (actionLoadingId !== rejectConfirmTarget.id) {
                  setRejectConfirmTarget(null);
                }
              }}
              className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity duration-150 animate-in fade-in"
            />

            <div
              className="relative z-10 w-full max-w-md bg-white dark:bg-[#151f28] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 animate-in zoom-in-95 duration-150"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950/50 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0">
                  <XCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Xác nhận từ chối video?
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Video này sẽ được chuyển sang trạng thái <strong>Bị từ chối</strong>.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e1720] border border-slate-200 dark:border-slate-800 space-y-1 text-xs">
                <div className="font-bold text-sm text-slate-900 dark:text-white line-clamp-2">
                  {rejectConfirmTarget.title}
                </div>
                <div className="text-slate-500 dark:text-slate-400">
                  {categoryLabel}{durationText}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectConfirmTarget(null)}
                  disabled={actionLoadingId === rejectConfirmTarget.id}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const target = rejectConfirmTarget;
                    setRejectConfirmTarget(null);
                    await handleReviewStatus(target.id, target.title, "Rejected");
                  }}
                  disabled={actionLoadingId === rejectConfirmTarget.id}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
                >
                  {actionLoadingId === rejectConfirmTarget.id ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang xử lý...</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Xác nhận từ chối</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        );
      })(), document.body)}

      {archiveConfirmTarget && isMounted && createPortal((() => {
        const targetReq = requests.find((r) => r.id === archiveConfirmTarget.id);
        const categoryLabel = targetReq?.videos?.[0]?.category || "Tuyển chọn";
        const durationSeconds = targetReq?.videos?.reduce((acc, v) => acc + (v.durationSeconds || 0), 0) || 0;
        const durationText = durationSeconds > 0 ? ` • ~${Math.round(durationSeconds / 60)} phút` : "";

        return (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-4 overflow-hidden"
          >
            {/* Full-screen backdrop tràn viền 100% viewport */}
            <div
              onClick={() => {
                if (actionLoadingId !== archiveConfirmTarget.id) {
                  setArchiveConfirmTarget(null);
                }
              }}
              className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity duration-150 animate-in fade-in"
            />

            <div
              className="relative z-10 w-full max-w-md bg-white dark:bg-[#151f28] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 animate-in zoom-in-95 duration-150"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950/50 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0">
                  <Archive className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Xác nhận xóa mềm video?
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Video này sẽ được chuyển vào trạng thái <strong>Lưu trữ (Đã xóa mềm)</strong>.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e1720] border border-slate-200 dark:border-slate-800 space-y-1 text-xs">
                <div className="font-bold text-sm text-slate-900 dark:text-white line-clamp-2">
                  {archiveConfirmTarget.title}
                </div>
                <div className="text-slate-500 dark:text-slate-400">
                  {categoryLabel}{durationText}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setArchiveConfirmTarget(null)}
                  disabled={actionLoadingId === archiveConfirmTarget.id}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const target = archiveConfirmTarget;
                    setArchiveConfirmTarget(null);
                    await handleReviewStatus(target.id, target.title, "Archived");
                  }}
                  disabled={actionLoadingId === archiveConfirmTarget.id}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
                >
                  {actionLoadingId === archiveConfirmTarget.id ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang xử lý...</span>
                    </>
                  ) : (
                    <>
                      <Archive className="w-3.5 h-3.5" />
                      <span>Xác nhận xóa mềm</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        );
      })(), document.body)}

      {/* ── Breadcrumb Navigation & Primary Action ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap"
        >
          <Link
            href="/curator/videos"
            className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors"
          >
            <Home className="w-3.5 h-3.5 shrink-0" />
            <span>Curator</span>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            Video &amp; Phụ đề
          </span>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            href="/curator/videos/upload"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs sm:text-sm font-semibold shadow-sm transition-all hover:shadow-md hover:ring-2 hover:ring-[#5B8267]/30 active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            <span>Đăng tải video tuyển chọn</span>
          </Link>
        </div>
      </div>

      {/* ── API Connection Notice / Fallback Banner ── */}
      {apiError && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-bold">Lưu ý kết nối API Backend:</span>
            <p className="text-amber-700 dark:text-amber-400">{apiError}</p>
          </div>
        </div>
      )}

      {isLoading ? (
        <SkeletonLoader />
      ) : (
        <>
          {/* ── Master KPI Cards ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              title="Tổng video nạp"
              value={stats.total !== null ? `${stats.total} Videos` : "--"}
              subtitle="Yêu cầu từ học viên & tuyển chọn"
            />
            <KpiCard
              title="Chờ kiểm định"
              value={stats.pending !== null ? `${stats.pending} Cần duyệt` : "--"}
              subtitle="Chờ curator xác minh & tiếp nhận"
              accent={(stats.pending ?? 0) > 0}
            />
            <KpiCard
              title="AI Đang xử lý"
              value={stats.processing !== null ? `${stats.processing} Đang chạy` : "--"}
              subtitle="Tách phụ đề ASR & bóc tách từ vựng"
              accent={(stats.processing ?? 0) > 0}
            />
            <KpiCard
              title="Đã xuất bản / Hoàn tất"
              value={stats.completed !== null ? `${stats.completed} Video` : "--"}
              subtitle="Đã sẵn sàng cho học viên học tập"
            />
          </div>

          {/* ── Filter Bar ── */}
          <div className="bg-white dark:bg-[#151f28] p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div className="flex flex-1 items-center gap-2.5 flex-wrap">
                {/* Filter Popover Button & Panel */}
                <div className="relative" ref={filterPopoverRef}>
                  <button
                    type="button"
                    onClick={() => setIsFilterPopoverOpen((prev) => !prev)}
                    aria-expanded={isFilterPopoverOpen}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                      isFilterPopoverOpen || activePopoverFilterCount > 0
                        ? "border-[#5B8267] bg-[#5B8267]/10 text-[#5B8267] dark:text-[#a3c4ad]"
                        : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600"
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
                    <div className="absolute left-0 top-full mt-2 w-[320px] sm:w-[440px] z-40 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 shadow-xl p-4 space-y-4 animate-in fade-in zoom-in-95 duration-150">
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
                              setContentCategoryFilter("all");
                              setSeriesFilter("all");
                              setSourceTypeFilter("all");
                              setSortOrderFilter("default");
                              resetToFirstPage();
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
                          <CuratorFilterDropdown
                            value={contentCategoryFilter}
                            options={categoryDropdownOptions}
                            onChange={(val) => {
                              setContentCategoryFilter(val);
                              resetToFirstPage();
                            }}
                            ariaLabel="Lọc theo thể loại nội dung"
                            menuClassName="w-64 sm:w-72"
                          />
                        </div>

                        {/* Series Filter */}
                        <div className="space-y-1.5">
                          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            Series bài học
                          </label>
                          <CuratorFilterDropdown
                            value={seriesFilter}
                            options={seriesDropdownOptions}
                            onChange={(val) => {
                              setSeriesFilter(val);
                              resetToFirstPage();
                            }}
                            ariaLabel="Lọc theo series"
                            menuClassName="w-64 sm:w-72"
                          />
                        </div>

                        {/* SourceType Filter */}
                        <div className="space-y-1.5">
                          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            Loại nguồn
                          </label>
                          <CuratorFilterDropdown
                            value={sourceTypeFilter}
                            options={sourceTypeDropdownOptions}
                            onChange={(val) => {
                              setSourceTypeFilter(val);
                              resetToFirstPage();
                            }}
                            ariaLabel="Lọc theo loại nguồn"
                          />
                        </div>

                        {/* Sort Ascending Filter */}
                        <div className="space-y-1.5">
                          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            Thứ tự sắp xếp
                          </label>
                          <CuratorFilterDropdown
                            value={sortOrderFilter}
                            options={sortOrderDropdownOptions}
                            onChange={(val) => {
                              setSortOrderFilter(val as "default" | "asc" | "desc");
                              resetToFirstPage();
                            }}
                            ariaLabel="Sắp xếp theo thứ tự"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => setIsFilterPopoverOpen(false)}
                          className="px-3.5 py-1.5 rounded-lg bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Xong
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Search */}
                <div className="relative flex-1 min-w-[240px]">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Tìm theo tiêu đề video, email hoặc tên người đăng..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#5B8267]"
                  />
                </div>

                {/* Status Filter */}
                <div className="w-full sm:w-48 shrink-0">
                  <CuratorFilterDropdown
                    value={statusFilter}
                    options={statusDropdownOptions}
                    onChange={(val) => setStatusFilter(val as "all" | IngestionRequestStatus)}
                    ariaLabel="Lọc theo trạng thái"
                    menuClassName="right-0 left-auto w-56"
                  />
                </div>
              </div>

              {/* View Mode Toggle */}
              <div className="flex items-center gap-1 border border-slate-200 dark:border-slate-700 rounded-lg p-0.5 self-end md:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className={`p-1.5 rounded-md transition-colors ${viewMode === "table"
                    ? "bg-[#5B8267] text-white shadow-xs"
                    : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    }`}
                  title="Dạng bảng chi tiết"
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={`p-1.5 rounded-md transition-colors ${viewMode === "grid"
                    ? "bg-[#5B8267] text-white shadow-xs"
                    : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    }`}
                  title="Dạng lưới thẻ"
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Active Popover Filter Chips */}
            {activePopoverFilterCount > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-[11px]">
                <span className="font-semibold text-slate-400">Đang lọc:</span>
                {contentCategoryFilter !== "all" && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-medium">
                    <span>Thể loại: {selectedCategoryName || contentCategoryFilter}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setContentCategoryFilter("all");
                        resetToFirstPage();
                      }}
                      className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                      aria-label="Xóa lọc thể loại"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {seriesFilter !== "all" && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-medium">
                    <span>Series: {selectedSeriesName || seriesFilter}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSeriesFilter("all");
                        resetToFirstPage();
                      }}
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
                      onClick={() => {
                        setSourceTypeFilter("all");
                        resetToFirstPage();
                      }}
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
                      onClick={() => {
                        setSortOrderFilter("default");
                        resetToFirstPage();
                      }}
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

          {/* ── Content View (Table or Grid) ── */}
          {filteredRequests.length === 0 ? (
            /* Empty State */
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center bg-white dark:bg-[#151f28]/60 space-y-3">
              <Film className="w-10 h-10 text-slate-400 mx-auto" />
              <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
                Không tìm thấy video nào phù hợp
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                Không có video hoặc yêu cầu nạp nào khớp với tiêu chí bộ lọc hiện tại.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] transition-colors cursor-pointer"
              >
                Đặt lại toàn bộ bộ lọc
              </button>
            </div>
          ) : viewMode === "table" ? (
            /* ── Table View ── */
            <div className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto shadow-xs">
              <table className="w-full min-w-[920px] table-fixed text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0e161e] text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                    <th className="py-3.5 pl-5 pr-3 w-[33%]">Tên tựa đề</th>
                    <th className="py-3.5 px-3 w-[20%]">Người đăng</th>
                    <th className="py-3.5 px-3 w-[20%]">Nội dung &amp; Thể loại</th>
                    <th className="py-3.5 px-3 w-[10%] text-center">Trạng thái</th>
                    <th className="py-3.5 pl-3 pr-5 w-[17%] text-center">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredRequests.map((req) => {
                    const firstVideo = req.videos[0];
                    const totalSeconds = req.videos.reduce((acc, v) => acc + (v.durationSeconds || 0), 0);
                    const totalMinutes = Math.ceil(totalSeconds / 60);
                    const totalSizeFormatted =
                      firstVideo?.fileSizeFormatted ||
                      `${(
                        req.videos.reduce((acc, v) => acc + (v.fileSizeBytes || 0), 0) /
                        (1024 * 1024)
                      ).toFixed(1)} MB`;

                    const isPrePendingLocked =
                      req.status === "importing" || req.status === "moderating";
                    const uploadDateInfo = formatUploadDateTime(req.createdAt);

                    return (
                      <tr
                        key={req.id}
                        className={`transition-colors ${
                          isPrePendingLocked
                            ? "opacity-80 bg-slate-50/40 dark:bg-slate-900/20"
                            : "hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                        }`}
                      >
                        {/* Mã & Video nạp */}
                        <td className="py-3.5 pl-5 pr-3 align-middle">
                          <div className="flex items-center gap-3">
                            {/* Thumbnail direct detail link */}
                            {isPrePendingLocked ? (
                              <div
                                className="relative w-16 h-10 rounded-md overflow-hidden bg-slate-900 shrink-0 border border-slate-200 dark:border-slate-700 shadow-2xs cursor-not-allowed"
                                title="Video đang nhập hoặc kiểm duyệt nội dung, tạm thời không thể xem"
                              >
                                <img
                                  src={
                                    firstVideo?.thumbnailUrl ||
                                    "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=400&auto=format&fit=crop"
                                  }
                                  alt={req.title}
                                  className="w-full h-full object-cover opacity-60"
                                />
                                <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                                  <Lock className="w-3.5 h-3.5 text-white/90" />
                                </div>
                                <span className="absolute bottom-0.5 right-0.5 px-1 py-0.2 rounded text-[8px] font-mono font-bold bg-black/80 text-white backdrop-blur-2xs">
                                  {totalMinutes}m
                                </span>
                              </div>
                            ) : (
                              <Link
                                href={`/curator/videos/${req.id}`}
                                className="relative w-16 h-10 rounded-md overflow-hidden bg-slate-900 shrink-0 border border-slate-200 dark:border-slate-700 shadow-2xs group cursor-pointer block"
                                title="Vào xem thông tin chi tiết video"
                              >
                                <img
                                  src={
                                    firstVideo?.thumbnailUrl ||
                                    "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=400&auto=format&fit=crop"
                                  }
                                  alt={req.title}
                                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                />
                                <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Play className="w-3.5 h-3.5 text-white fill-white ml-0.5" />
                                </div>
                                <span className="absolute bottom-0.5 right-0.5 px-1 py-0.2 rounded text-[8px] font-mono font-bold bg-black/80 text-white backdrop-blur-2xs">
                                  {totalMinutes}m
                                </span>
                              </Link>
                            )}

                            <div className="min-w-0 space-y-0.5">
                              {isPrePendingLocked ? (
                                <span
                                  className="font-bold text-xs text-slate-400 dark:text-slate-500 cursor-not-allowed line-clamp-1 block"
                                  title="Chỉ có thể nhấn khi video ở trạng thái Chờ kiểm định (Pending)"
                                >
                                  {req.title}
                                </span>
                              ) : (
                                <Link
                                  href={`/curator/videos/${req.id}`}
                                  className="font-bold text-xs text-slate-900 dark:text-white hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors line-clamp-1 block"
                                  title={req.title}
                                >
                                  {req.title}
                                </Link>
                              )}
                              <span
                                className="text-[10px] text-slate-400 block font-mono"
                                title={uploadDateInfo.title}
                              >
                                {uploadDateInfo.label}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Người nạp */}
                        <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <div className="relative w-7 h-7 rounded-full overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700 bg-[#5B8267]/15">
                              <span className="absolute inset-0 flex items-center justify-center font-bold text-[10px] text-[#5B8267] dark:text-[#7ba989] font-mono">
                                {getInitials(req.learner.learnerName)}
                              </span>
                              {req.learner.learnerAvatar ? (
                                <img
                                  src={req.learner.learnerAvatar}
                                  alt={req.learner.learnerName}
                                  className="relative z-10 w-full h-full object-cover"
                                  onError={(e) => {
                                    (e.target as HTMLElement).style.display = "none";
                                  }}
                                />
                              ) : null}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`font-semibold text-slate-800 dark:text-slate-200 text-xs truncate block leading-tight ${
                                    req.isCuratorUpload ? "max-w-[110px]" : "max-w-[140px]"
                                  }`}
                                >
                                  {req.learner.learnerName}
                                </span>
                                {req.isCuratorUpload && (
                                  <span className="text-[9px] font-semibold px-1.5 py-0.2 rounded-full shrink-0 border bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border-[#5B8267]/30">
                                    Curator
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] text-slate-400 block font-mono truncate max-w-[140px] mt-0.5">
                                {req.learner.learnerEmail}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Nội dung & Thể loại */}
                        <td className="py-3.5 px-3 align-middle">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${req.videos.length > 1
                                  ? "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-400/30"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                                  }`}
                              >
                                <Film className="w-3 h-3 shrink-0" />
                                {req.videos.length === 1 ? "1 Video" : `${req.videos.length} Videos`}
                              </span>
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium whitespace-nowrap">
                                {firstVideo?.category || "Tuyển chọn"}
                              </span>
                            </div>
                            <p
                              className="font-medium text-xs text-slate-800 dark:text-slate-200 truncate max-w-xs"
                              title={firstVideo?.title || req.title}
                            >
                              {firstVideo?.title || req.title}
                            </p>
                          </div>
                        </td>

                        {/* Trạng thái */}
                        <td className="py-3.5 px-3 align-middle whitespace-nowrap text-center">
                          <div className="flex items-center justify-center">
                            <CuratorVideoStatusBadge status={req.status} size="md" className="min-w-[126px] justify-center" />
                          </div>
                        </td>

                        {/* Thao tác */}
                        <td className="py-3.5 pl-3 pr-5 text-center align-middle whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5">
                            {req.status === "completed" ? (
                              <div className="flex items-center justify-center gap-1.5">
                                <Link
                                  href={`/curator/videos/${req.id}`}
                                  className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] dark:bg-[#5B8267] dark:hover:bg-[#6b9678] text-white active:scale-[0.98] transition-all shadow-xs"
                                  title="Vào xem thông tin chi tiết và phụ đề video bên trong"
                                >
                                  <span>Chi tiết</span>
                                  <ArrowRight className="w-3 h-3 shrink-0" />
                                </Link>
                                {req.isCuratorUpload && (
                                  <button
                                    type="button"
                                    onClick={() => setArchiveConfirmTarget({ id: req.id, title: req.title })}
                                    disabled={actionLoadingId === req.id}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors border border-transparent hover:border-rose-400/30 cursor-pointer"
                                    title="Xóa mềm (Lưu trữ video này)"
                                  >
                                    <Archive className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            ) : req.status === "archived" ? (
                              <button
                                type="button"
                                onClick={() => handleStartCuration(req.id, req.title, req.status)}
                                disabled={actionLoadingId === req.id}
                                className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-[0.98] transition-all cursor-pointer"
                                title="Vào xem thông tin và phụ đề video đã lưu trữ"
                              >
                                <span>Xem video</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            ) : req.status === "reviewing" ? (
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleReviewStatus(req.id, req.title, "Ready")
                                  }
                                  disabled={actionLoadingId === req.id}
                                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[#5B8267] bg-[#5B8267] hover:bg-[#4a6b54] dark:bg-[#5B8267] dark:hover:bg-[#6b9678] text-white active:scale-[0.98] transition-all shadow-xs disabled:opacity-60 cursor-pointer"
                                  title="Phê duyệt sang Sẵn sàng"
                                >
                                  {actionLoadingId === req.id ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  )}
                                  <span>Duyệt</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleStartCuration(req.id, req.title, req.status)}
                                  disabled={actionLoadingId === req.id}
                                  className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold border border-[#5B8267]/40 text-[#5B8267] dark:text-[#7ba989] hover:bg-[#5B8267]/10 active:scale-[0.98] transition-all cursor-pointer"
                                  title="Vào chỉnh sửa thông tin video"
                                >
                                  <span>Sửa</span>
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              </div>
                            ) : req.status === "engine_processing" ? (
                              <button
                                type="button"
                                onClick={() => handleStartCuration(req.id, req.title, req.status)}
                                disabled={actionLoadingId === req.id}
                                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-400/40 hover:bg-sky-500/25 active:scale-[0.98] transition-all cursor-pointer w-full max-w-[135px]"
                                title="Vào xem video và theo dõi tiến trình phụ đề AI (Chế độ chỉ đọc)"
                              >
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-500 shrink-0" />
                                <span>Xem video</span>
                                <ArrowRight className="w-3 h-3 ml-0.5" />
                              </button>
                            ) : isPrePendingLocked ? (
                              <button
                                type="button"
                                disabled
                                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800/80 text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700/80 cursor-not-allowed opacity-80"
                                title={
                                  req.status === "importing"
                                    ? "Video đang nhập từ YouTube, chỉ có thể thao tác khi chuyển sang Chờ kiểm định"
                                    : "Video đang kiểm duyệt nội dung, chỉ có thể thao tác khi chuyển sang Chờ kiểm định"
                                }
                              >
                                <Lock className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  {req.status === "importing" ? "Đang nhập" : "Đang kiểm duyệt"}
                                </span>
                              </button>
                            ) : req.status === "rejected" ? (
                              <span className="text-xs text-rose-500 font-medium">Bị từ chối</span>
                            ) : (
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleStartCuration(req.id, req.title, req.status)
                                  }
                                  disabled={actionLoadingId === req.id}
                                  className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] active:scale-[0.98] transition-all shadow-xs disabled:opacity-60 cursor-pointer"
                                  title="Bắt đầu tạo văn bản (Chuyển sang Processing để hệ thống tự động tạo phân đoạn)"
                                >
                                  {actionLoadingId === req.id && (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  )}
                                  <span>
                                    {actionLoadingId === req.id ? "Đang xử lý..." : "Tạo văn bản"}
                                  </span>
                                </button>
                                {req.status === "draft" && req.isCuratorUpload ? (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteVideo(req.id, req.title)}
                                    disabled={actionLoadingId === req.id}
                                    className={`p-1.5 rounded-lg transition-colors border cursor-pointer ${deleteConfirmTarget?.id === req.id
                                      ? "bg-rose-500/20 text-rose-600 dark:text-rose-400 border-rose-400/50"
                                      : "text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 border-transparent hover:border-rose-400/30"
                                      }`}
                                    title="Xóa vĩnh viễn video bản nháp này"
                                  >
                                    {actionLoadingId === req.id ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-500" />
                                    ) : (
                                      <Trash2 className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setRejectConfirmTarget({ id: req.id, title: req.title })}
                                    disabled={actionLoadingId === req.id}
                                    className={`p-1.5 rounded-lg transition-colors border cursor-pointer ${rejectConfirmTarget?.id === req.id
                                      ? "bg-rose-500/20 text-rose-600 dark:text-rose-400 border-rose-400/50"
                                      : "text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 border-transparent hover:border-rose-400/30"
                                      }`}
                                    title="Từ chối video này (Chuyển sang Bị từ chối)"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            )}
                            <Link
                              href={`/curator/processing-logs?targetId=${encodeURIComponent(req.id)}&targetType=Video`}
                              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:text-[#5B8267] dark:hover:text-[#b5dec0] hover:border-[#5B8267]/50 dark:hover:border-[#7da78c]/55 hover:bg-[#5B8267]/10 dark:hover:bg-[#5B8267]/20 transition-colors shrink-0"
                              title="Xem chi tiết Processing Job Log của video này"
                            >
                              <Workflow className="w-3 h-3" />
                              <span>Log</span>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            /* ── Grid View ── */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 gap-5 items-stretch">
              {filteredRequests.map((req) => {
                const firstVideo = req.videos[0];
                const totalSeconds = req.videos.reduce((acc, v) => acc + (v.durationSeconds || 0), 0);
                const totalMinutes = Math.ceil(totalSeconds / 60);

                const isPrePendingLocked =
                  req.status === "importing" || req.status === "moderating";
                const uploadDateInfo = formatUploadDateTime(req.createdAt);

                return (
                  <div
                    key={req.id}
                    className={`h-full flex flex-col justify-between bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs transition-all ${
                      isPrePendingLocked
                        ? "opacity-85"
                        : "hover:border-[#5B8267]/50 hover:shadow-md"
                    }`}
                  >
                    <div className="space-y-3">
                      {/* Thumbnail with overlay badges */}
                      {isPrePendingLocked ? (
                        <div
                          className="relative w-full aspect-video rounded-xl overflow-hidden bg-slate-900 border border-slate-200 dark:border-slate-700 shrink-0 cursor-not-allowed"
                          title="Video đang nhập hoặc kiểm duyệt nội dung, tạm thời không thể xem"
                        >
                          <img
                            src={
                              firstVideo?.thumbnailUrl ||
                              "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=400&auto=format&fit=crop"
                            }
                            alt={req.title}
                            className="w-full h-full object-cover opacity-60"
                          />
                          <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                            <div className="w-10 h-10 rounded-full bg-slate-900/80 text-white flex items-center justify-center border border-white/15 shadow-lg">
                              <Lock className="w-4 h-4" />
                            </div>
                          </div>

                          {/* Top Left: Category */}
                          <div className="absolute top-2 left-2 flex items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-black/70 text-white backdrop-blur-xs border border-white/10">
                              {firstVideo?.category || "Tuyển chọn"}
                            </span>
                          </div>

                          {/* Bottom Right: Duration */}
                          <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-black/85 text-white backdrop-blur-xs">
                            {totalMinutes}m
                          </span>
                        </div>
                      ) : (
                        <Link
                          href={`/curator/videos/${req.id}`}
                          className="relative w-full aspect-video rounded-xl overflow-hidden bg-slate-900 border border-slate-200 dark:border-slate-700 shrink-0 group cursor-pointer block"
                          title="Vào xem thông tin chi tiết video"
                        >
                          <img
                            src={
                              firstVideo?.thumbnailUrl ||
                              "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=400&auto=format&fit=crop"
                            }
                            alt={req.title}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-black/35 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <div className="w-10 h-10 rounded-full bg-[#5B8267] text-white flex items-center justify-center shadow-lg transform group-hover:scale-110 transition-transform">
                              <Play className="w-4 h-4 fill-white ml-0.5" />
                            </div>
                          </div>

                          {/* Top Left: Category */}
                          <div className="absolute top-2 left-2 flex items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-black/70 text-white backdrop-blur-xs border border-white/10">
                              {firstVideo?.category || "Tuyển chọn"}
                            </span>
                          </div>

                          {/* Bottom Right: Duration */}
                          <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-black/85 text-white backdrop-blur-xs">
                            {totalMinutes}m
                          </span>
                        </Link>
                      )}

                      {/* Header Title & Upload Date */}
                      <div className="space-y-1">
                        {isPrePendingLocked ? (
                          <span
                            className="font-bold text-sm text-slate-400 dark:text-slate-500 cursor-not-allowed line-clamp-2 block"
                            title="Chỉ có thể nhấn khi video ở trạng thái Chờ kiểm định (Pending)"
                          >
                            {req.title}
                          </span>
                        ) : (
                          <Link
                            href={`/curator/videos/${req.id}`}
                            className="font-bold text-sm text-slate-900 dark:text-white hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors line-clamp-2 block"
                            title={req.title}
                          >
                            {req.title}
                          </Link>
                        )}
                        <span
                          className="text-[10px] text-slate-400 block font-mono"
                          title={uploadDateInfo.title}
                        >
                          {uploadDateInfo.label}
                        </span>
                      </div>

                      {/* Uploader & Status Info */}
                      <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="relative w-6 h-6 rounded-full overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700 bg-[#5B8267]/15">
                            <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-[#5B8267] dark:text-[#7ba989] font-mono">
                              {getInitials(req.learner.learnerName)}
                            </span>
                            {req.learner.learnerAvatar ? (
                              <img
                                src={req.learner.learnerAvatar}
                                alt={req.learner.learnerName}
                                className="relative z-10 w-full h-full object-cover"
                                onError={(e) => {
                                  (e.target as HTMLElement).style.display = "none";
                                }}
                              />
                            ) : null}
                          </div>
                          <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[100px] text-[11px]">
                            {req.learner.learnerName}
                          </span>
                          {req.isCuratorUpload && (
                            <span className="text-[9px] font-semibold px-1.5 py-0.2 rounded bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] shrink-0 border border-[#5B8267]/30">
                              Curator
                            </span>
                          )}
                        </div>

                        {/* Status badge (7 VideoStatus) */}
                        <CuratorVideoStatusBadge status={req.status} size="sm" />
                      </div>
                    </div>

                    {/* Bottom Action Footer */}
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-1.5 mt-3">
                      {req.status === "completed" ? (
                        <div className="flex items-center gap-1.5 w-full">
                          <Link
                            href={`/curator/videos/${req.id}`}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] dark:bg-[#5B8267] dark:hover:bg-[#6b9678] text-white shadow-xs transition-colors"
                            title="Vào xem thông tin chi tiết và phụ đề video bên trong"
                          >
                            <span>Chi tiết</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                          {req.isCuratorUpload && (
                            <button
                              type="button"
                              onClick={() => setArchiveConfirmTarget({ id: req.id, title: req.title })}
                              disabled={actionLoadingId === req.id}
                              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                              title="Xóa mềm (Lưu trữ video này)"
                            >
                              <Archive className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ) : req.status === "archived" ? (
                        <button
                          type="button"
                          onClick={() => handleStartCuration(req.id, req.title, req.status)}
                          disabled={actionLoadingId === req.id}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          title="Vào xem thông tin và phụ đề video đã lưu trữ"
                        >
                          <span>Xem video</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : req.status === "reviewing" ? (
                        <div className="flex items-center justify-center gap-1.5 w-full">
                          <button
                            type="button"
                            onClick={() =>
                              handleReviewStatus(req.id, req.title, "Ready")
                            }
                            disabled={actionLoadingId === req.id}
                            className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] dark:bg-[#5B8267] dark:hover:bg-[#6b9678] text-white shadow-xs disabled:opacity-60 cursor-pointer"
                            title="Phê duyệt sang Sẵn sàng"
                          >
                            {actionLoadingId === req.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            <span>Duyệt</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStartCuration(req.id, req.title, req.status)}
                            disabled={actionLoadingId === req.id}
                            className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-[#5B8267]/40 text-[#5B8267] dark:text-[#7ba989] hover:bg-[#5B8267]/10 transition-colors cursor-pointer"
                            title="Vào chỉnh sửa thông tin video"
                          >
                            <span>Sửa</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      ) : req.status === "engine_processing" ? (
                        <button
                          type="button"
                          onClick={() => handleStartCuration(req.id, req.title, req.status)}
                          disabled={actionLoadingId === req.id}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-400/40 hover:bg-sky-500/25 active:scale-[0.98] transition-all cursor-pointer"
                          title="Vào xem video và theo dõi tiến trình phụ đề AI (Chế độ chỉ đọc)"
                        >
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-500 shrink-0" />
                          <span>Xem video (Đang xử lý AI)</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : isPrePendingLocked ? (
                        <button
                          type="button"
                          disabled
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800/80 text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700/80 cursor-not-allowed opacity-80"
                          title={
                            req.status === "importing"
                              ? "Video đang nhập từ YouTube, chỉ có thể thao tác khi chuyển sang Chờ kiểm định"
                              : "Video đang kiểm duyệt nội dung, chỉ có thể thao tác khi chuyển sang Chờ kiểm định"
                          }
                        >
                          <Lock className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {req.status === "importing"
                              ? "Đang nhập video..."
                              : "Đang kiểm duyệt nội dung..."}
                          </span>
                        </button>
                      ) : req.status === "rejected" ? (
                        <div className="w-full text-center py-1">
                          <span className="text-xs text-rose-500 font-medium">Video bị từ chối</span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center gap-2 w-full">
                          <button
                            type="button"
                            onClick={() =>
                              handleStartCuration(req.id, req.title, req.status)
                            }
                            disabled={actionLoadingId === req.id}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
                            title="Bắt đầu tạo văn bản (Chuyển sang Processing để hệ thống tự động tạo phân đoạn)"
                          >
                            {actionLoadingId === req.id && (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            )}
                            <span>
                              {actionLoadingId === req.id ? "Đang xử lý..." : "Tạo văn bản"}
                            </span>
                          </button>
                          {req.status === "draft" && req.isCuratorUpload ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteVideo(req.id, req.title)}
                              disabled={actionLoadingId === req.id}
                              className="p-2 rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors border border-slate-200 dark:border-slate-700 hover:border-rose-400/40 cursor-pointer"
                              title="Xóa vĩnh viễn video bản nháp này"
                            >
                              {actionLoadingId === req.id ? (
                                <Loader2 className="w-4 h-4 animate-spin text-rose-500" />
                              ) : (
                                <Trash2 className="w-4 h-4" />
                              )}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setRejectConfirmTarget({ id: req.id, title: req.title })}
                              disabled={actionLoadingId === req.id}
                              className={`p-2 rounded-xl transition-colors border cursor-pointer ${rejectConfirmTarget?.id === req.id
                                ? "bg-rose-500/20 text-rose-600 dark:text-rose-400 border-rose-400/50"
                                : "text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 border border-slate-200 dark:border-slate-700 hover:border-rose-400/40"
                                }`}
                              title="Từ chối video này"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      )}
                      <Link
                        href={`/curator/processing-logs?targetId=${encodeURIComponent(req.id)}&targetType=Video`}
                        className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:text-[#5B8267] dark:hover:text-[#b5dec0] hover:border-[#5B8267]/50 dark:hover:border-[#7da78c]/55 hover:bg-[#5B8267]/10 dark:hover:bg-[#5B8267]/20 transition-colors shrink-0"
                        title="Xem chi tiết Processing Job Log của video này"
                      >
                        <Workflow className="w-3.5 h-3.5" />
                        <span>Log</span>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ── Pagination Controls ── */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 text-xs text-slate-500 dark:text-slate-400">
            <div>
              Hiển thị{" "}
              <strong className="text-slate-800 dark:text-slate-200">
                {filteredRequests.length}
              </strong>{" "}
              /{" "}
              <strong className="text-slate-800 dark:text-slate-200">
                {pagination.totalCount || filteredRequests.length}
              </strong>{" "}
              video nạp
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fetchRequests(pagination.pageNumber - 1)}
                disabled={!pagination.hasPreviousPage && pagination.pageNumber <= 1}
                className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold flex items-center gap-1 transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Trang trước</span>
              </button>

              <span className="px-2 font-mono font-medium text-slate-700 dark:text-slate-300">
                {pagination.pageNumber} / {pagination.totalPages}
              </span>

              <button
                type="button"
                onClick={() => fetchRequests(pagination.pageNumber + 1)}
                disabled={!pagination.hasNextPage && pagination.pageNumber >= pagination.totalPages}
                className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold flex items-center gap-1 transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>Trang sau</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
