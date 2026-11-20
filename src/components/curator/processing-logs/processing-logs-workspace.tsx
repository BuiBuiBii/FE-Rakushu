"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Film,
  GripVertical,
  Home,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { processingJobLogApi, videoApi } from "@/api";
import {
  GetProcessingJobLogsParams,
  ProcessingJobLogDetail,
  ProcessingJobTargetType,
  ProcessingJobType,
} from "@/types/processing-job-log";
import { LearnerVideoItem } from "@/types/video-api";
import { getApiErrorMessage } from "@/lib/api-error";
import { ProcessingDiagramCanvas } from "@/components/curator/processing-logs/processing-diagram-canvas";
import { ProcessingLogPanel } from "@/components/curator/processing-logs/processing-log-panel";
import { ProcessingVideoDirectory } from "@/components/curator/processing-logs/processing-video-directory";
import {
  JOB_TYPE_LABELS,
  JOB_TYPES_BY_TARGET_TYPE,
  PROCESSING_JOB_TYPES,
  PROCESSING_TARGET_TYPES,
  TARGET_TYPE_LABELS,
} from "@/components/curator/processing-logs/log-helpers";

const MIN_LEFT_PCT = 28;
const MAX_LEFT_PCT = 78;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type VideoOwnerFilter = "all" | "learner" | "curator";

function isCuratorVideo(item: LearnerVideoItem): boolean {
  return (
    item.sourceType?.toLowerCase() === "curated" ||
    Boolean(item.slug && item.slug.toLowerCase().startsWith("curator/")) ||
    (!item.learner?.id &&
      item.sourceType?.toLowerCase() !== "uploadedbylearner") ||
    Boolean(
      item.learner?.fullName &&
      /curator|biên tập|tuyển chọn|admin/i.test(item.learner.fullName)
    )
  );
}

function extractVideosFromListResponse(res: unknown): LearnerVideoItem[] {
  const data = res as {
    items?: LearnerVideoItem[];
    data?: { items?: LearnerVideoItem[] };
  };
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data?.items)) return data.data.items;
  return [];
}

function extractVideoItem(res: unknown): LearnerVideoItem | null {
  const rec = res as { id?: string; data?: LearnerVideoItem };
  if (rec && typeof rec.id === "string") return rec as LearnerVideoItem;
  if (rec?.data && typeof rec.data.id === "string") return rec.data;
  return null;
}

interface ProcessingLogsWorkspaceProps {
  portalHref: string;
  portalLabel: string;
}

export function ProcessingLogsWorkspace({
  portalHref,
  portalLabel,
}: ProcessingLogsWorkspaceProps) {
  const [logs, setLogs] = useState<ProcessingJobLogDetail[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // API Filter Parameters (GET /api/processing-job-logs)
  const [videoSearchQuery, setVideoSearchQuery] = useState<string>("");
  const [debouncedVideoSearch, setDebouncedVideoSearch] = useState<string>("");
  const [pinnedTargetId, setPinnedTargetId] = useState<string | null>(null);
  const [pinnedVideoTitle, setPinnedVideoTitle] = useState<string | null>(null);
  const [videoOwnerFilter, setVideoOwnerFilter] =
    useState<VideoOwnerFilter>("all");
  const [videosById, setVideosById] = useState<
    Record<string, LearnerVideoItem>
  >({});
  const checkedVideoIdsRef = useRef<Set<string>>(new Set());
  const hasLoadedInitialVideosRef = useRef<boolean>(false);

  const [targetTypeFilter, setTargetTypeFilter] = useState<
    ProcessingJobTargetType | ""
  >("");
  const [jobTypeFilter, setJobTypeFilter] = useState<ProcessingJobType | "">(
    ""
  );
  const [statusFilter, setStatusFilter] = useState<
    "all" | "success" | "failed"
  >("all");

  // Selection & Right Drawer State
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);
  const [rightSubTab, setRightSubTab] = useState<"list" | "detail">("list");
  const [isQueryInitialized, setIsQueryInitialized] = useState<boolean>(false);
  const preferFailedSelectionRef = useRef<boolean>(false);

  // Resizable Split Pane State ("nút kéo thủ công")
  const [leftWidthPct, setLeftWidthPct] = useState<number>(56);
  const [isRightCollapsed, setIsRightCollapsed] = useState<boolean>(false);
  const [isVideoListCollapsed, setIsVideoListCollapsed] =
    useState<boolean>(true);
  const [videoTotalCount, setVideoTotalCount] = useState<number | null>(null);
  const [isDraggingSplit, setIsDraggingSplit] = useState<boolean>(false);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);

  const showVideoSidebar =
    targetTypeFilter === "" || targetTypeFilter === "Video";

  const hasRequiredFilters =
    Boolean(pinnedTargetId) ||
    (Boolean(targetTypeFilter) && Boolean(jobTypeFilter));

  const fetchLogs = useCallback(async () => {
    if (!hasRequiredFilters) {
      setLogs([]);
      setApiError(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setApiError(null);

    try {
      const baseParams: GetProcessingJobLogsParams = {};
      if (targetTypeFilter) baseParams.targetType = targetTypeFilter;
      if (jobTypeFilter) baseParams.jobType = jobTypeFilter;
      if (statusFilter === "success") baseParams.isSuccess = true;
      if (statusFilter === "failed") baseParams.isFailed = true;

      if (pinnedTargetId) {
        const data = await processingJobLogApi.getProcessingJobLogs({
          ...baseParams,
          targetId: pinnedTargetId,
        });
        setLogs([...data].sort((a, b) => a.sequence - b.sequence));
        return;
      }

      const trimmedSearch = debouncedVideoSearch.trim();
      if (trimmedSearch) {
        if (UUID_REGEX.test(trimmedSearch)) {
          const data = await processingJobLogApi.getProcessingJobLogs({
            ...baseParams,
            targetId: trimmedSearch,
          });
          setLogs([...data].sort((a, b) => a.sequence - b.sequence));
          return;
        }

        const videoRes = await videoApi.getAllVideos({
          pageNumber: 1,
          pageSize: 25,
          searchKey: trimmedSearch,
        });
        const matchedVideos = extractVideosFromListResponse(videoRes);

        if (matchedVideos.length > 0) {
          setVideosById((prev) => {
            const next = { ...prev };
            for (const v of matchedVideos) {
              next[v.id] = v;
              checkedVideoIdsRef.current.add(v.id);
            }
            return next;
          });
        }

        const ownerScopedVideos = matchedVideos.filter((v) => {
          if (videoOwnerFilter === "all") return true;
          const isCurator = isCuratorVideo(v);
          return videoOwnerFilter === "curator" ? isCurator : !isCurator;
        });

        if (ownerScopedVideos.length === 0) {
          setLogs([]);
          return;
        }

        if (ownerScopedVideos.length > 8 && jobTypeFilter) {
          const allowedIds = new Set(ownerScopedVideos.map((v) => v.id));
          const allJobLogs = await processingJobLogApi.getProcessingJobLogs({
            ...baseParams,
            targetType: targetTypeFilter || "Video",
          });
          const filtered = allJobLogs.filter((l) => allowedIds.has(l.targetId));
          setLogs([...filtered].sort((a, b) => a.sequence - b.sequence));
          return;
        }

        const targetsToFetch = ownerScopedVideos.slice(0, 8);
        const batches = await Promise.all(
          targetsToFetch.map((v) =>
            processingJobLogApi.getProcessingJobLogs({
              ...baseParams,
              targetType: targetTypeFilter || "Video",
              targetId: v.id,
            })
          )
        );
        const merged = batches.flat();
        setLogs(merged.sort((a, b) => a.sequence - b.sequence));
        return;
      }

      const data = await processingJobLogApi.getProcessingJobLogs(baseParams);
      setLogs([...data].sort((a, b) => a.sequence - b.sequence));
    } catch (err) {
      setApiError(
        getApiErrorMessage(
          err,
          "Không thể tải nhật ký tiến trình xử lý từ máy chủ."
        )
      );
      setLogs([]);
    } finally {
      setIsLoading(false);
    }
  }, [
    hasRequiredFilters,
    pinnedTargetId,
    debouncedVideoSearch,
    videoOwnerFilter,
    targetTypeFilter,
    jobTypeFilter,
    statusFilter,
  ]);

  useEffect(() => {
    let isCancelled = false;
    const searchParams = new URLSearchParams(window.location.search);
    const targetIdParam = searchParams.get("targetId")?.trim() ?? "";
    const targetTypeParam = searchParams.get("targetType")?.trim() ?? "";
    const jobTypeParam = searchParams.get("jobType")?.trim() ?? "";

    if (targetIdParam) {
      setPinnedTargetId(targetIdParam);
      setVideoSearchQuery(targetIdParam);
      setDebouncedVideoSearch(targetIdParam);
      setIsVideoListCollapsed(true);
      setRightSubTab("detail");
      preferFailedSelectionRef.current = true;

      if (!targetTypeParam || targetTypeParam === "Video") {
        videoApi
          .getVideoById(targetIdParam)
          .then((res) => {
            if (isCancelled) return;
            const item = extractVideoItem(res);
            if (item) {
              setVideosById((prev) => ({ ...prev, [item.id]: item }));
              checkedVideoIdsRef.current.add(item.id);
              if (item.title) {
                setPinnedVideoTitle(item.title);
                setVideoSearchQuery(item.title);
                setDebouncedVideoSearch(item.title);
              }
            }
          })
          .catch(() => {
            // Keep UUID in search input as fallback
          });
      }
    }

    if (
      targetTypeParam === "Video" ||
      targetTypeParam === "ShadowingMaterial" ||
      targetTypeParam === "ShadowingAttemptDetail"
    ) {
      setTargetTypeFilter(targetTypeParam);
    }

    if (
      PROCESSING_JOB_TYPES.includes(jobTypeParam as ProcessingJobType)
    ) {
      setJobTypeFilter(jobTypeParam as ProcessingJobType);
    }

    setIsQueryInitialized(true);

    return () => {
      isCancelled = true;
    };
  }, []);

  // Debounce video search text input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedVideoSearch(videoSearchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [videoSearchQuery]);

  useEffect(() => {
    if (!isQueryInitialized) return;
    if (!hasRequiredFilters) {
      setLogs([]);
      setApiError(null);
      setIsLoading(false);
      return;
    }
    fetchLogs();
  }, [isQueryInitialized, hasRequiredFilters, fetchLogs]);

  // Preload video metadata to support Learner vs Curator filtering
  useEffect(() => {
    if (videoOwnerFilter === "all" && targetTypeFilter !== "Video") return;
    if (!hasLoadedInitialVideosRef.current) {
      hasLoadedInitialVideosRef.current = true;
      videoApi
        .getAllVideos({ pageNumber: 1, pageSize: 100 })
        .then((res) => {
          const items = extractVideosFromListResponse(res);
          if (items.length === 0) return;
          setVideosById((prev) => {
            const next = { ...prev };
            for (const v of items) {
              next[v.id] = v;
              checkedVideoIdsRef.current.add(v.id);
            }
            return next;
          });
        })
        .catch(() => {
          // Non-blocking preload
        });
    }
  }, [videoOwnerFilter, targetTypeFilter]);

  // Resolve missing video metadata for logs when filtering by Learner / Curator
  useEffect(() => {
    if (videoOwnerFilter === "all" || logs.length === 0) return;

    const missingIds = Array.from(
      new Set(
        logs
          .filter(
            (l) =>
              l.targetType === "Video" &&
              !checkedVideoIdsRef.current.has(l.targetId)
          )
          .map((l) => l.targetId)
      )
    );

    if (missingIds.length === 0) return;

    for (const id of missingIds) {
      checkedVideoIdsRef.current.add(id);
    }

    let isCancelled = false;
    Promise.allSettled(
      missingIds.slice(0, 25).map((id) => videoApi.getVideoById(id))
    ).then((results) => {
      if (isCancelled) return;
      const resolved: LearnerVideoItem[] = [];
      for (const r of results) {
        if (r.status === "fulfilled") {
          const item = extractVideoItem(r.value);
          if (item) resolved.push(item);
        }
      }
      if (resolved.length > 0) {
        setVideosById((prev) => {
          const next = { ...prev };
          for (const v of resolved) {
            next[v.id] = v;
          }
          return next;
        });
      }
    });

    return () => {
      isCancelled = true;
    };
  }, [logs, videoOwnerFilter]);

  // Pointer drag handler for manual resizing between left diagram & right list
  useEffect(() => {
    if (!isDraggingSplit) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!splitContainerRef.current) return;
      const rect = splitContainerRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;
      const rawPct = ((e.clientX - rect.left) / rect.width) * 100;
      const clamped = Math.min(MAX_LEFT_PCT, Math.max(MIN_LEFT_PCT, rawPct));
      setLeftWidthPct(Math.round(clamped * 10) / 10);
      if (isRightCollapsed) {
        setIsRightCollapsed(false);
      }
    };

    const handlePointerUp = () => {
      setIsDraggingSplit(false);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [isDraggingSplit, isRightCollapsed]);

  const visibleLogs = useMemo(() => {
    if (!hasRequiredFilters) return [];
    return logs.filter((log) => {
      if (jobTypeFilter && log.jobType !== jobTypeFilter) return false;
      if (videoOwnerFilter !== "all" && log.targetType === "Video") {
        const video = videosById[log.targetId];
        if (!video) return false;
        const isCurator = isCuratorVideo(video);
        if (videoOwnerFilter === "curator" && !isCurator) return false;
        if (videoOwnerFilter === "learner" && isCurator) return false;
      }
      return true;
    });
  }, [logs, hasRequiredFilters, jobTypeFilter, videoOwnerFilter, videosById]);

  useEffect(() => {
    setSelectedLogId((prev) => {
      if (prev && visibleLogs.some((l) => l.id === prev)) {
        return prev;
      }

      if (visibleLogs.length === 0) {
        return null;
      }

      if (preferFailedSelectionRef.current) {
        preferFailedSelectionRef.current = false;
        return visibleLogs.find((l) => l.isFailed)?.id ?? visibleLogs[0]?.id ?? null;
      }

      return visibleLogs[0]?.id ?? null;
    });
  }, [visibleLogs]);

  const selectedLog = useMemo(
    () => visibleLogs.find((l) => l.id === selectedLogId) || null,
    [visibleLogs, selectedLogId]
  );

  const handleSelectLogFromDiagram = useCallback(
    (log: ProcessingJobLogDetail) => {
      setSelectedLogId(log.id);
      if (isRightCollapsed) {
        setIsRightCollapsed(false);
      }
      setRightSubTab("detail");
    },
    [isRightCollapsed]
  );

  const handleSelectLogFromList = useCallback((log: ProcessingJobLogDetail) => {
    setSelectedLogId(log.id);
  }, []);

  const hasActiveFilters =
    Boolean(pinnedTargetId) ||
    Boolean(videoSearchQuery.trim()) ||
    videoOwnerFilter !== "all" ||
    Boolean(targetTypeFilter) ||
    Boolean(jobTypeFilter) ||
    statusFilter !== "all";

  const availableJobTypes = useMemo(
    () =>
      targetTypeFilter
        ? JOB_TYPES_BY_TARGET_TYPE[targetTypeFilter]
        : PROCESSING_JOB_TYPES,
    [targetTypeFilter]
  );

  const handleTargetTypeChange = (
    nextTargetType: ProcessingJobTargetType | ""
  ) => {
    setTargetTypeFilter(nextTargetType);
    if (
      nextTargetType &&
      nextTargetType !== "Video" &&
      videoOwnerFilter !== "all"
    ) {
      setVideoOwnerFilter("all");
    }
    if (
      nextTargetType &&
      jobTypeFilter &&
      !JOB_TYPES_BY_TARGET_TYPE[nextTargetType].includes(jobTypeFilter)
    ) {
      setJobTypeFilter("");
    }
  };

  const handleVideoOwnerChange = (nextOwner: VideoOwnerFilter) => {
    setVideoOwnerFilter(nextOwner);
    if (nextOwner !== "all" && targetTypeFilter !== "Video") {
      handleTargetTypeChange("Video");
    }
  };

  const handleSelectVideoForLogs = useCallback(
    (videoId: string, videoTitle: string) => {
      setPinnedTargetId(videoId);
      setPinnedVideoTitle(videoTitle);
      setVideoSearchQuery(videoTitle);
      setDebouncedVideoSearch(videoTitle);
      setTargetTypeFilter("Video");
      setIsVideoListCollapsed(true);
      setRightSubTab("detail");
      preferFailedSelectionRef.current = true;
    },
    []
  );

  const handleVideosLoaded = useCallback((items: LearnerVideoItem[]) => {
    setVideosById((prev) => {
      const next = { ...prev };
      for (const v of items) {
        next[v.id] = v;
        checkedVideoIdsRef.current.add(v.id);
      }
      return next;
    });
  }, []);

  const handleClearSearch = () => {
    setVideoSearchQuery("");
    setDebouncedVideoSearch("");
    setPinnedTargetId(null);
    setPinnedVideoTitle(null);
  };

  const resetFilters = () => {
    setVideoSearchQuery("");
    setDebouncedVideoSearch("");
    setPinnedTargetId(null);
    setPinnedVideoTitle(null);
    setVideoOwnerFilter("all");
    setTargetTypeFilter("");
    setJobTypeFilter("");
    setStatusFilter("all");
    setIsVideoListCollapsed(true);
  };

  const isVideoOwnerDisabled =
    Boolean(targetTypeFilter) && targetTypeFilter !== "Video";

  return (
    <div className="w-full space-y-4 pb-6">
      {/* ── Breadcrumb Navigation ── */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap pb-1"
      >
        <Link
          href={portalHref}
          className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors"
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>{portalLabel}</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          Nhật ký xử lý Job
        </span>
      </nav>

      {/* API Query Filter Bar + Top Collapsible Video Directory */}
      <div className="bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center gap-2">
          {/* Video Title / targetId Search Input with inline Danh sách Video trigger */}
          <div className="flex-1 min-w-[260px] flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0e161e] pl-3 pr-1.5 py-1 focus-within:ring-2 focus-within:ring-[#5B8267]/30 focus-within:border-[#5B8267]">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0 mr-2 pointer-events-none" />
            <input
              type="text"
              value={videoSearchQuery}
              onChange={(e) => {
                const val = e.target.value;
                setVideoSearchQuery(val);

                const trimmed = val.trim();
                if (!trimmed) {
                  setPinnedTargetId(null);
                  setPinnedVideoTitle(null);
                } else if (UUID_REGEX.test(trimmed)) {
                  setPinnedTargetId(trimmed);
                  setPinnedVideoTitle(null);
                  setIsVideoListCollapsed(true);
                } else if (pinnedVideoTitle && val !== pinnedVideoTitle) {
                  setPinnedTargetId(null);
                  setPinnedVideoTitle(null);
                  if (showVideoSidebar) setIsVideoListCollapsed(false);
                } else if (pinnedTargetId && val !== pinnedTargetId) {
                  setPinnedTargetId(null);
                  if (showVideoSidebar) setIsVideoListCollapsed(false);
                } else if (showVideoSidebar && !jobTypeFilter) {
                  setIsVideoListCollapsed(false);
                }
              }}
              placeholder="Lọc theo tên video hoặc mã đối tượng..."
              className="flex-1 min-w-0 bg-transparent py-1 text-xs text-slate-800 dark:text-slate-100 focus:outline-none"
            />
            {(videoSearchQuery || pinnedTargetId) && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer shrink-0"
                title="Xóa tìm kiếm"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {showVideoSidebar && (
              <>
                <span className="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1.5 shrink-0" />
                <button
                  type="button"
                  onClick={() => setIsVideoListCollapsed((prev) => !prev)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    !isVideoListCollapsed
                      ? "bg-[#5B8267] text-white shadow-2xs"
                      : "bg-white dark:bg-[#151f28] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/60 hover:text-[#5B8267]"
                  }`}
                  title={
                    isVideoListCollapsed
                      ? "Mở danh sách video"
                      : "Thu gọn danh sách video"
                  }
                >
                  <Film className="w-3 h-3 shrink-0" />
                  <span>Danh sách Video</span>
                  {videoTotalCount !== null && (
                    <span
                      className={`text-[10px] font-mono px-1 rounded ${
                        !isVideoListCollapsed
                          ? "bg-white/20 text-white"
                          : "bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989]"
                      }`}
                    >
                      {videoTotalCount}
                    </span>
                  )}
                  {isVideoListCollapsed ? (
                    <ChevronDown className="w-3 h-3 opacity-80" />
                  ) : (
                    <ChevronUp className="w-3 h-3 opacity-80" />
                  )}
                </button>
              </>
            )}
          </div>

          {/* Video Owner Filter: All / Learner / Curator */}
          <div className="w-full lg:w-[155px] shrink-0">
            <select
              value={videoOwnerFilter}
              disabled={isVideoOwnerDisabled}
              onChange={(e) =>
                handleVideoOwnerChange(e.target.value as VideoOwnerFilter)
              }
              title="Lọc theo nguồn video của Learner hoặc Curator"
              className={`w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0e161e] px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 ${
                isVideoOwnerDisabled
                  ? "opacity-50 cursor-not-allowed"
                  : "cursor-pointer"
              }`}
            >
              <option value="all">Tất cả nguồn video</option>
              <option value="learner">Video của Learner</option>
              <option value="curator">Video của Curator</option>
            </select>
          </div>

          {/* targetType */}
          <div className="w-full lg:w-[165px] shrink-0">
            <select
              value={targetTypeFilter}
              onChange={(e) =>
                handleTargetTypeChange(
                  e.target.value as ProcessingJobTargetType | ""
                )
              }
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0e161e] px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 cursor-pointer"
            >
              <option value="">Chọn loại đối tượng</option>
              {PROCESSING_TARGET_TYPES.map((t) => (
                <option key={t} value={t}>
                  {TARGET_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>

          {/* jobType (Scoped by targetType when selected) */}
          <div className="w-full lg:w-[185px] shrink-0">
            <select
              value={jobTypeFilter}
              onChange={(e) => {
                const nextJobType = e.target.value as ProcessingJobType | "";
                setJobTypeFilter(nextJobType);
                if (nextJobType) {
                  setIsVideoListCollapsed(true);
                }
              }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0e161e] px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 cursor-pointer"
            >
              <option value="">Chọn loại tiến trình</option>
              {availableJobTypes.map((jobType) => (
                <option key={jobType} value={jobType}>
                  {JOB_TYPE_LABELS[jobType]}
                </option>
              ))}
            </select>
          </div>

          {/* isSuccess / isFailed + Reset */}
          <div className="w-full lg:w-[140px] shrink-0 flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "all" | "success" | "failed")
              }
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0e161e] px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 cursor-pointer"
            >
              <option value="all">Mọi kết quả</option>
              <option value="success">Thành công</option>
              <option value="failed">Thất bại</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                title="Đặt lại bộ lọc"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Video List (thu gọn từ dưới lên ngay tại thanh search) */}
        {showVideoSidebar && (
          <ProcessingVideoDirectory
            searchQuery={debouncedVideoSearch}
            videoOwnerFilter={videoOwnerFilter}
            selectedVideoId={pinnedTargetId}
            isCollapsed={isVideoListCollapsed}
            onCollapse={() => setIsVideoListCollapsed(true)}
            onSelectVideoForLogs={handleSelectVideoForLogs}
            onResetFilters={resetFilters}
            onVideosLoaded={handleVideosLoaded}
            onTotalCountChange={setVideoTotalCount}
          />
        )}
      </div>

      {/* API Error Banner */}
      {apiError && (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/80 dark:bg-rose-950/30 px-4 py-3 flex items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-300">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{apiError}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchLogs()}
            className="px-3 py-1 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700 transition-colors shrink-0 cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Full-Width Split Workspace: Diagram Canvas + Manual Resizer + Log Details */}
      <div
        ref={splitContainerRef}
        className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] shadow-sm overflow-hidden flex flex-col lg:flex-row lg:h-[calc(100vh-12rem)] lg:min-h-[580px] ${
          isDraggingSplit ? "select-none cursor-col-resize" : ""
        }`}
      >
        {/* LEFT LOG PANE: Interactive Diagrams (DAG / Timeline / Matrix) */}
        <div
          style={
            !isRightCollapsed
              ? ({
                  ["--left-pane-width"]: `${leftWidthPct}%`,
                } as React.CSSProperties)
              : undefined
          }
          className={`min-h-[420px] lg:min-h-0 lg:h-full shrink-0 ${
            isDraggingSplit ? "" : "transition-[width] duration-75"
          } ${
            isRightCollapsed
              ? "w-full flex-1"
              : "w-full lg:w-[var(--left-pane-width)]"
          }`}
        >
          <ProcessingDiagramCanvas
            logs={visibleLogs}
            selectedLogId={selectedLogId}
            onSelectLog={handleSelectLogFromDiagram}
            isLoading={isLoading}
            requiresFilterSelection={!hasRequiredFilters}
          />
        </div>

        {/* MANUAL DRAG RESIZER HANDLE */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Kéo để thay đổi kích thước giữa sơ đồ và danh sách"
          onPointerDown={(e) => {
            if (isRightCollapsed) return;
            e.preventDefault();
            setIsDraggingSplit(true);
          }}
          className={`hidden lg:flex relative w-3 shrink-0 items-center justify-center border-x border-slate-200 dark:border-slate-800 transition-colors z-20 ${
            isRightCollapsed
              ? "bg-slate-100 dark:bg-[#0e161e] cursor-default"
              : isDraggingSplit
                ? "bg-[#5B8267]/25 cursor-col-resize"
                : "bg-slate-100/90 dark:bg-[#0e161e] hover:bg-[#5B8267]/15 cursor-col-resize"
          }`}
          title={
            isRightCollapsed
              ? "Bấm nút mũi tên để mở danh sách"
              : "Kéo trái/phải để điều chỉnh độ rộng danh sách"
          }
        >
          {/* Quick collapse/expand pill button on divider */}
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => setIsRightCollapsed((prev) => !prev)}
            className="absolute top-1/2 -translate-y-1/2 -left-2.5 w-6 h-12 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-500 hover:text-[#5B8267] hover:border-[#5B8267] shadow-md flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer z-30"
            title={
              isRightCollapsed
                ? "Mở khung danh sách bên phải"
                : "Thu gọn khung danh sách / Kéo thanh chia để chỉnh độ rộng"
            }
          >
            {isRightCollapsed ? (
              <ChevronLeft className="w-3.5 h-3.5" />
            ) : (
              <>
                <GripVertical className="w-3 h-3 opacity-75" />
                <ChevronRight className="w-3 h-3" />
              </>
            )}
          </button>
        </div>

        {/* RIGHT LOG PANE: Task List & Log Details */}
        {!isRightCollapsed && (
          <div className="flex-1 min-w-0 min-h-[380px] lg:min-h-0 lg:h-full border-t lg:border-t-0 border-slate-200 dark:border-slate-800">
            <ProcessingLogPanel
              logs={visibleLogs}
              selectedLog={selectedLog}
              onSelectLog={handleSelectLogFromList}
              activeSubTab={rightSubTab}
              onChangeSubTab={setRightSubTab}
            />
          </div>
        )}
      </div>
    </div>
  );
}
