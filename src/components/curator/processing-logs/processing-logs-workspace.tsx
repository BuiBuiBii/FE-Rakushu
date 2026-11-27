"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Cpu,
  Film,
  GripVertical,
  Home,
  Layers,
  Search,
  Users,
  X,
} from "lucide-react";
import {
  processingJobLogApi,
  shadowingApi,
  shadowingAttemptApi,
  shadowingSessionApi,
  videoApi,
} from "@/api";
import {
  GetProcessingJobLogsParams,
  ProcessingJobLogDetail,
  ProcessingJobTargetType,
  ProcessingJobType,
} from "@/types/processing-job-log";
import { ShadowingMaterialDto } from "@/types/shadowing";
import { ShadowingSessionDto } from "@/types/shadowing-session";
import { AttemptDetailDto, AttemptSummaryDto } from "@/types/shadowing-attempt";
import { LearnerVideoItem } from "@/types/video-api";
import { getApiErrorMessage } from "@/lib/api-error";
import { ProcessingDiagramCanvas } from "@/components/curator/processing-logs/processing-diagram-canvas";
import { ProcessingLogPanel } from "@/components/curator/processing-logs/processing-log-panel";
import { ProcessingVideoDirectory } from "@/components/curator/processing-logs/processing-video-directory";
import {
  CustomFilterOption,
  CustomFilterSelect,
} from "@/components/curator/processing-logs/custom-filter-select";
import {
  getLogState,
  JOB_TYPE_LABELS,
  JOB_TYPES_BY_TARGET_TYPE,
  PROCESSING_JOB_TYPES,
  TARGET_TYPE_LABELS,
} from "@/components/curator/processing-logs/log-helpers";

const MIN_LEFT_PCT = 28;
const MAX_LEFT_PCT = 78;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type VideoOwnerFilter = "all" | "learner" | "curator";
type JobStatusFilter = "all" | "running" | "success" | "failed";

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
  const [sourceVideoBreadcrumb, setSourceVideoBreadcrumb] = useState<{
    videoId: string;
    sectionLabel: string;
    videoTitle: string;
  } | null>(null);
  const [manualTargetId, setManualTargetId] = useState<string | null>(null);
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
  const [statusFilter, setStatusFilter] = useState<JobStatusFilter>("all");

  // Level Drill-down State: Material & Assessment (ShadowingAttemptDetail)
  const [materials, setMaterials] = useState<ShadowingMaterialDto[]>([]);
  const [isLoadingMaterials, setIsLoadingMaterials] = useState<boolean>(false);
  const [selectedMaterialId, setSelectedMaterialId] = useState<string | null>(
    null
  );

  const [sessions, setSessions] = useState<ShadowingSessionDto[]>([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState<boolean>(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    null
  );

  const [attempts, setAttempts] = useState<AttemptSummaryDto[]>([]);
  const [isLoadingAttempts, setIsLoadingAttempts] = useState<boolean>(false);
  const [selectedAttemptId, setSelectedAttemptId] = useState<string | null>(
    null
  );

  const [attemptDetails, setAttemptDetails] = useState<AttemptDetailDto[]>([]);
  const [isLoadingAttemptDetails, setIsLoadingAttemptDetails] =
    useState<boolean>(false);
  const [selectedAttemptDetailId, setSelectedAttemptDetailId] = useState<
    string | null
  >(null);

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

  const effectiveTargetId = useMemo(() => {
    if (manualTargetId) return manualTargetId;
    if (targetTypeFilter === "ShadowingMaterial") {
      return selectedMaterialId;
    }
    if (targetTypeFilter === "ShadowingAttemptDetail") {
      return selectedAttemptDetailId;
    }
    return pinnedTargetId;
  }, [
    manualTargetId,
    targetTypeFilter,
    selectedMaterialId,
    selectedAttemptDetailId,
    pinnedTargetId,
  ]);

  const isFetchingLogsRef = useRef<boolean>(false);

  const hasRequiredFilters =
    Boolean(effectiveTargetId) ||
    (Boolean(targetTypeFilter) && Boolean(jobTypeFilter));

  const fetchLogs = useCallback(async (options?: { silent?: boolean }) => {
    const isSilent = Boolean(options?.silent);
    if (!hasRequiredFilters) {
      setLogs([]);
      setApiError(null);
      setIsLoading(false);
      return;
    }

    if (isSilent && isFetchingLogsRef.current) {
      return;
    }

    isFetchingLogsRef.current = true;
    if (!isSilent) {
      setIsLoading(true);
      setApiError(null);
    }

    try {
      const baseParams: GetProcessingJobLogsParams = {};
      if (targetTypeFilter) baseParams.targetType = targetTypeFilter;
      if (jobTypeFilter) baseParams.jobType = jobTypeFilter;
      if (statusFilter === "success") baseParams.isSuccess = true;
      if (statusFilter === "failed") baseParams.isFailed = true;

      if (effectiveTargetId) {
        const data = await processingJobLogApi.getProcessingJobLogs({
          ...baseParams,
          targetId: effectiveTargetId,
        });
        setLogs([...data].sort((a, b) => a.sequence - b.sequence));
        return;
      }

      // Khi đã chọn một Video cụ thể nhưng chuyển sang cấp Material / Assessment
      // mà video đó chưa có Material hoặc AttemptDetail nào -> không được fallback sang lấy log toàn cục của video khác
      if (
        pinnedTargetId &&
        (targetTypeFilter === "ShadowingMaterial" ||
          targetTypeFilter === "ShadowingAttemptDetail")
      ) {
        setLogs([]);
        return;
      }

      const trimmedSearch = debouncedVideoSearch.trim();
      if (
        trimmedSearch &&
        (targetTypeFilter === "" || targetTypeFilter === "Video")
      ) {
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
      if (!isSilent) {
        setApiError(
          getApiErrorMessage(
            err,
            "Không thể tải nhật ký tiến trình xử lý từ máy chủ."
          )
        );
        setLogs([]);
      }
    } finally {
      isFetchingLogsRef.current = false;
      if (!isSilent) {
        setIsLoading(false);
      }
    }
  }, [
    hasRequiredFilters,
    effectiveTargetId,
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
    const fromParam = searchParams.get("from")?.trim() ?? "";
    const videoTypeParam = searchParams.get("videoType")?.trim() ?? "";
    const videoTitleParam = searchParams.get("videoTitle")?.trim() ?? "";

    if (targetIdParam) {
      setIsVideoListCollapsed(true);
      setRightSubTab("detail");
      preferFailedSelectionRef.current = true;

      if (targetTypeParam === "ShadowingMaterial") {
        setSelectedMaterialId(targetIdParam);
        setManualTargetId(targetIdParam);
        setVideoSearchQuery(targetIdParam);
        setDebouncedVideoSearch(targetIdParam);
      } else if (targetTypeParam === "ShadowingAttemptDetail") {
        setSelectedAttemptDetailId(targetIdParam);
        setManualTargetId(targetIdParam);
        setVideoSearchQuery(targetIdParam);
        setDebouncedVideoSearch(targetIdParam);
      } else {
        setPinnedTargetId(targetIdParam);
        setVideoSearchQuery(videoTitleParam || targetIdParam);
        setDebouncedVideoSearch(videoTitleParam || targetIdParam);
        if (videoTitleParam) {
          setPinnedVideoTitle(videoTitleParam);
        }

        if (
          portalLabel === "Curator" &&
          (fromParam === "video" || targetTypeParam === "Video")
        ) {
          setSourceVideoBreadcrumb({
            videoId: targetIdParam,
            sectionLabel: videoTypeParam || "Video & Phụ đề",
            videoTitle: videoTitleParam || targetIdParam,
          });
        }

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
              if (
                portalLabel === "Curator" &&
                (fromParam === "video" || targetTypeParam === "Video")
              ) {
                setSourceVideoBreadcrumb({
                  videoId: targetIdParam,
                  sectionLabel:
                    videoTypeParam ||
                    (isCuratorVideo(item) ? "Video Tuyển chọn" : "Video Học viên"),
                  videoTitle: item.title || videoTitleParam || targetIdParam,
                });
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

  // Load Shadowing Materials for the pinned Video when Material or Assessment level is active
  useEffect(() => {
    if (
      targetTypeFilter !== "ShadowingMaterial" &&
      targetTypeFilter !== "ShadowingAttemptDetail"
    ) {
      return;
    }

    if (!pinnedTargetId) {
      setMaterials([]);
      return;
    }

    let isCancelled = false;
    setIsLoadingMaterials(true);
    shadowingApi
      .getShadowingMaterials(pinnedTargetId, { pageNumber: 1, pageSize: 50 })
      .then((res) => {
        if (isCancelled) return;
        const items = Array.isArray(res?.items) ? res.items : [];
        setMaterials(items);
        setSelectedMaterialId((prev) => {
          if (prev && items.some((m) => m.id === prev)) return prev;
          return items[0]?.id ?? null;
        });
      })
      .catch(() => {
        if (isCancelled) return;
        setMaterials([]);
      })
      .finally(() => {
        if (!isCancelled) setIsLoadingMaterials(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [targetTypeFilter, pinnedTargetId]);

  // Load Shadowing Sessions when Assessment level is active
  useEffect(() => {
    if (targetTypeFilter !== "ShadowingAttemptDetail") return;

    let isCancelled = false;
    setIsLoadingSessions(true);
    shadowingSessionApi
      .getAllShadowingSessions({ pageNumber: 1, pageSize: 50 })
      .then((res) => {
        if (isCancelled) return;
        const allItems = Array.isArray(res?.items) ? res.items : [];
        const scoped = pinnedTargetId
          ? allItems.filter((s) => s.material?.video?.id === pinnedTargetId)
          : allItems;
        setSessions(scoped);
        setSelectedSessionId((prev) => {
          if (prev && scoped.some((s) => s.id === prev)) return prev;
          return scoped[0]?.id ?? null;
        });
      })
      .catch(() => {
        if (isCancelled) return;
        setSessions([]);
      })
      .finally(() => {
        if (!isCancelled) setIsLoadingSessions(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [targetTypeFilter, pinnedTargetId]);

  // Load Attempts for the selected Shadowing Session
  useEffect(() => {
    if (targetTypeFilter !== "ShadowingAttemptDetail" || !selectedSessionId) {
      setAttempts([]);
      setSelectedAttemptId(null);
      return;
    }

    let isCancelled = false;
    setIsLoadingAttempts(true);
    shadowingAttemptApi
      .getShadowingAttempts(selectedSessionId)
      .then((res) => {
        if (isCancelled) return;
        const list = Array.isArray(res?.attempts) ? res.attempts : [];
        setAttempts(list);
        setSelectedAttemptId((prev) => {
          if (prev && list.some((a) => a.id === prev)) return prev;
          return (
            list.find((a) => a.status !== "Cancelled")?.id ??
            list[0]?.id ??
            null
          );
        });
      })
      .catch(() => {
        if (isCancelled) return;
        setAttempts([]);
        setSelectedAttemptId(null);
      })
      .finally(() => {
        if (!isCancelled) setIsLoadingAttempts(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [targetTypeFilter, selectedSessionId]);

  // Load Attempt Details (ShadowingAttemptDetail targetIds) for the selected Attempt
  useEffect(() => {
    if (
      targetTypeFilter !== "ShadowingAttemptDetail" ||
      !selectedSessionId ||
      !selectedAttemptId
    ) {
      setAttemptDetails([]);
      return;
    }

    let isCancelled = false;
    setIsLoadingAttemptDetails(true);
    shadowingAttemptApi
      .getShadowingAttempt(selectedSessionId, selectedAttemptId, {
        pageNumber: 1,
        pageSize: 50,
      })
      .then((res) => {
        if (isCancelled) return;
        const list = Array.isArray(res?.details?.items)
          ? res.details.items
          : [];
        setAttemptDetails(list);
        setSelectedAttemptDetailId((prev) => {
          if (prev && list.some((d) => d.id === prev)) return prev;
          return list.find((d) => !d.isSkipped)?.id ?? list[0]?.id ?? null;
        });
      })
      .catch(() => {
        if (isCancelled) return;
        setAttemptDetails([]);
      })
      .finally(() => {
        if (!isCancelled) setIsLoadingAttemptDetails(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [targetTypeFilter, selectedSessionId, selectedAttemptId]);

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

  // Auto-polling logs every 3 seconds
  useEffect(() => {
    if (!isQueryInitialized || !hasRequiredFilters) return;
    const timer = setInterval(() => {
      if (
        typeof document !== "undefined" &&
        document.visibilityState === "hidden"
      ) {
        return;
      }
      fetchLogs({ silent: true });
    }, 3000);
    return () => clearInterval(timer);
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
      if (statusFilter !== "all" && getLogState(log) !== statusFilter) {
        return false;
      }
      if (videoOwnerFilter !== "all" && log.targetType === "Video") {
        const video = videosById[log.targetId];
        if (!video) return false;
        const isCurator = isCuratorVideo(video);
        if (videoOwnerFilter === "curator" && !isCurator) return false;
        if (videoOwnerFilter === "learner" && isCurator) return false;
      }
      return true;
    });
  }, [
    logs,
    hasRequiredFilters,
    jobTypeFilter,
    statusFilter,
    videoOwnerFilter,
    videosById,
  ]);

  const hasRunningLogs = useMemo(
    () => visibleLogs.some((log) => getLogState(log) === "running"),
    [visibleLogs]
  );
  const [liveNowMs, setLiveNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!hasRunningLogs) return;
    setLiveNowMs(Date.now());
    const timer = window.setInterval(() => {
      if (
        typeof document !== "undefined" &&
        document.visibilityState === "hidden"
      ) {
        return;
      }
      setLiveNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [hasRunningLogs]);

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
    setManualTargetId(null);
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
    if (nextTargetType && nextTargetType !== "Video") {
      setIsVideoListCollapsed(true);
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
      setSourceVideoBreadcrumb((prev) =>
        prev
          ? {
              videoId,
              sectionLabel: prev.sectionLabel,
              videoTitle,
            }
          : null
      );
      setManualTargetId(null);
      setSelectedMaterialId(null);
      setSelectedSessionId(null);
      setSelectedAttemptId(null);
      setSelectedAttemptDetailId(null);
      setVideoSearchQuery(videoTitle);
      setDebouncedVideoSearch(videoTitle);
      setTargetTypeFilter((prev) =>
        prev === "ShadowingMaterial" || prev === "ShadowingAttemptDetail"
          ? prev
          : "Video"
      );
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
    setSourceVideoBreadcrumb(null);
    setManualTargetId(null);
    setSelectedMaterialId(null);
    setSelectedSessionId(null);
    setSelectedAttemptId(null);
    setSelectedAttemptDetailId(null);
  };

  const resetFilters = () => {
    setVideoSearchQuery("");
    setDebouncedVideoSearch("");
    setPinnedTargetId(null);
    setPinnedVideoTitle(null);
    setSourceVideoBreadcrumb(null);
    setManualTargetId(null);
    setSelectedMaterialId(null);
    setSelectedSessionId(null);
    setSelectedAttemptId(null);
    setSelectedAttemptDetailId(null);
    setVideoOwnerFilter("all");
    setTargetTypeFilter("");
    setJobTypeFilter("");
    setStatusFilter("all");
    setIsVideoListCollapsed(true);
  };

  const isVideoOwnerDisabled =
    Boolean(targetTypeFilter) && targetTypeFilter !== "Video";

  const videoOwnerOptions = useMemo<CustomFilterOption[]>(
    () => [
      { value: "all", label: "Tất cả nguồn video" },
      {
        value: "learner",
        label: "Video của Learner",
        description: "Video do học viên tải lên",
      },
      {
        value: "curator",
        label: "Video của Curator",
        description: "Video bài học do Curator quản lý",
      },
    ],
    []
  );

  const targetTypeOptions = useMemo<CustomFilterOption[]>(
    () => [
      { value: "", label: "Chọn đối tượng" },
      {
        value: "Video",
        label: TARGET_TYPE_LABELS.Video,
        description: "Pipeline xử lý video gốc",
      },
      {
        value: "ShadowingMaterial",
        label: TARGET_TYPE_LABELS.ShadowingMaterial,
        description: "Tách âm thanh & chuẩn hóa học liệu",
      },
      {
        value: "ShadowingAttemptDetail",
        label: TARGET_TYPE_LABELS.ShadowingAttemptDetail,
        description: "Chấm điểm phát âm & ngữ điệu",
      },
    ],
    []
  );

  const jobTypeOptions = useMemo<CustomFilterOption[]>(
    () => [
      { value: "", label: "Tất cả loại tiến trình" },
      ...availableJobTypes.map((jobType) => ({
        value: jobType,
        label: JOB_TYPE_LABELS[jobType],
      })),
    ],
    [availableJobTypes]
  );

  const statusOptions = useMemo<CustomFilterOption[]>(
    () => [
      { value: "all", label: "Mọi kết quả" },
      {
        value: "running",
        label: "Đang chạy",
        dotClassName: "bg-sky-500",
      },
      {
        value: "success",
        label: "Thành công",
        dotClassName: "bg-[#5B8267] dark:bg-[#7da78c]",
      },
      {
        value: "failed",
        label: "Thất bại",
        dotClassName: "bg-rose-500",
      },
    ],
    []
  );

  const materialOptions = useMemo<CustomFilterOption[]>(
    () =>
      materials.map((m, idx) => ({
        value: m.id,
        label: m.name?.trim() || `Material #${idx + 1}`,
        badge: `v${m.version} · ${m.status || "—"}`,
        description: `ID: ${m.id.slice(0, 8)}...`,
        dotClassName:
          m.status === "Ready"
            ? "bg-[#5B8267] dark:bg-[#7da78c]"
            : m.status === "Failed"
              ? "bg-rose-500"
              : "bg-sky-500",
      })),
    [materials]
  );

  const sessionOptions = useMemo<CustomFilterOption[]>(
    () =>
      sessions.map((s, idx) => ({
        value: s.id,
        label:
          s.title?.trim() ||
          s.material?.name?.trim() ||
          `Phiên #${idx + 1}`,
        badge: s.status,
        description: `${s.host?.fullName || s.host?.email || "Host"} · ${s.material?.video?.title || "Video"
          }`,
      })),
    [sessions]
  );

  const attemptOptions = useMemo<CustomFilterOption[]>(
    () =>
      attempts.map((a, idx) => ({
        value: a.id,
        label: `Lượt luyện #${idx + 1}`,
        badge: a.status,
        description: new Date(a.startedAt).toLocaleString("vi-VN"),
        dotClassName:
          a.status === "Assessed" || a.status === "Completed"
            ? "bg-[#5B8267] dark:bg-[#7da78c]"
            : a.status === "Cancelled"
              ? "bg-rose-500"
              : "bg-sky-500",
      })),
    [attempts]
  );

  const attemptDetailOptions = useMemo<CustomFilterOption[]>(
    () =>
      attemptDetails.map((d, idx) => ({
        value: d.id,
        label: `Câu #${idx + 1}${d.isSkipped ? " (Đã bỏ qua)" : ""}`,
        badge: d.durationMs ? `${(d.durationMs / 1000).toFixed(1)}s` : "—",
        description: `ID: ${d.id.slice(0, 8)}...`,
        dotClassName: d.isSkipped ? "bg-slate-400" : "bg-[#5B8267]",
      })),
    [attemptDetails]
  );

  const searchPlaceholder =
    targetTypeFilter === "ShadowingMaterial"
      ? "Tìm tên video hoặc dán mã Material (UUID)..."
      : targetTypeFilter === "ShadowingAttemptDetail"
        ? "Tìm tên video hoặc dán mã Attempt Detail (UUID)..."
        : "Tìm theo tên video hoặc dán mã đối tượng (UUID)...";

  const showLevelDrilldownBar =
    targetTypeFilter === "ShadowingMaterial" ||
    targetTypeFilter === "ShadowingAttemptDetail";

  const hasSourceVideoBreadcrumb = Boolean(
    sourceVideoBreadcrumb && pinnedTargetId === sourceVideoBreadcrumb.videoId
  );

  const activeBreadcrumbVideoTitle = pinnedTargetId
    ? pinnedVideoTitle || videosById[pinnedTargetId]?.title || null
    : null;

  return (
    <div className="w-full space-y-4 pb-6">
      {/* ── Breadcrumb Navigation ── */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap pb-1"
      >
        <Link
          href={portalHref}
          className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors shrink-0"
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>{portalLabel}</span>
        </Link>
        {hasSourceVideoBreadcrumb && sourceVideoBreadcrumb && (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <Link
              href="/curator/videos"
              className="hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors shrink-0"
            >
              {sourceVideoBreadcrumb.sectionLabel}
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <Link
              href={`/curator/videos/${encodeURIComponent(sourceVideoBreadcrumb.videoId)}`}
              className="hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors truncate max-w-[240px] sm:max-w-[360px] shrink-0"
              title={sourceVideoBreadcrumb.videoTitle}
            >
              {sourceVideoBreadcrumb.videoTitle}
            </Link>
          </>
        )}
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        {!hasSourceVideoBreadcrumb && activeBreadcrumbVideoTitle ? (
          <>
            <button
              type="button"
              onClick={handleClearSearch}
              className="hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors shrink-0 cursor-pointer"
            >
              Nhật ký xử lý Job
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span
              className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[260px] sm:max-w-[420px] shrink-0"
              title={activeBreadcrumbVideoTitle}
            >
              {activeBreadcrumbVideoTitle}
            </span>
          </>
        ) : (
          <span className="font-semibold text-slate-800 dark:text-slate-200 shrink-0">
            Nhật ký xử lý Job
          </span>
        )}
      </nav>

      {/* API Query Filter Bar + Level Drill-down + Top Collapsible Video Directory */}
      <div className="bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-xs space-y-2.5">
        <div className="flex flex-col lg:flex-row lg:items-center gap-2">
          {/* Custom Search Input with inline Danh sách Video trigger */}
          <div className="flex-1 min-w-[260px] flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-[#0e161e] pl-3 pr-1.5 py-1 transition-all focus-within:ring-2 focus-within:ring-[#5B8267]/25 focus-within:border-[#5B8267] focus-within:bg-white dark:focus-within:bg-[#0e161e]">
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
                  setManualTargetId(null);
                } else if (UUID_REGEX.test(trimmed)) {
                  if (
                    targetTypeFilter === "ShadowingMaterial" ||
                    targetTypeFilter === "ShadowingAttemptDetail"
                  ) {
                    setManualTargetId(trimmed);
                  } else {
                    setPinnedTargetId(trimmed);
                    setPinnedVideoTitle(null);
                    setManualTargetId(null);
                  }
                  setIsVideoListCollapsed(true);
                } else {
                  setManualTargetId(null);
                  if (pinnedVideoTitle && val !== pinnedVideoTitle) {
                    setPinnedTargetId(null);
                    setPinnedVideoTitle(null);
                    if (showVideoSidebar) setIsVideoListCollapsed(false);
                  } else if (pinnedTargetId && val !== pinnedTargetId) {
                    setPinnedTargetId(null);
                    if (showVideoSidebar) setIsVideoListCollapsed(false);
                  } else if (showVideoSidebar && !jobTypeFilter) {
                    setIsVideoListCollapsed(false);
                  }
                }
              }}
              placeholder={searchPlaceholder}
              className="flex-1 min-w-0 bg-transparent py-1 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
            />
            {(videoSearchQuery || pinnedTargetId || manualTargetId) && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer shrink-0"
                title="Xóa tìm kiếm"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            <span className="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1.5 shrink-0" />
            <button
              type="button"
              onClick={() => {
                if (!showVideoSidebar) {
                  handleTargetTypeChange("Video");
                  setIsVideoListCollapsed(false);
                } else {
                  setIsVideoListCollapsed((prev) => !prev);
                }
              }}
              className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${showVideoSidebar && !isVideoListCollapsed
                ? "bg-[#5B8267] text-white shadow-2xs"
                : "bg-white dark:bg-[#151f28] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/60 hover:text-[#5B8267]"
                }`}
              title={
                showVideoSidebar && !isVideoListCollapsed
                  ? "Thu gọn danh sách video"
                  : "Mở danh sách video"
              }
            >
              <Film className="w-3 h-3 shrink-0" />
              <span>Danh sách Video</span>
              {videoTotalCount !== null && (
                <span
                  className={`text-[10px] font-mono px-1 rounded ${showVideoSidebar && !isVideoListCollapsed
                    ? "bg-white/20 text-white"
                    : "bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0]"
                    }`}
                >
                  {videoTotalCount}
                </span>
              )}
              {showVideoSidebar && !isVideoListCollapsed ? (
                <ChevronUp className="w-3 h-3 opacity-80" />
              ) : (
                <ChevronDown className="w-3 h-3 opacity-80" />
              )}
            </button>
          </div>

          {/* Custom Video Owner Filter */}
          <CustomFilterSelect
            value={videoOwnerFilter}
            options={videoOwnerOptions}
            onChange={(val) => handleVideoOwnerChange(val as VideoOwnerFilter)}
            disabled={isVideoOwnerDisabled}
            icon={<Users className="w-3.5 h-3.5" />}
            title="Lọc theo nguồn video của Learner hoặc Curator"
            className="w-full lg:w-[172px] shrink-0"
          />

          {/* Custom Target Level Filter */}
          <CustomFilterSelect
            value={targetTypeFilter}
            options={targetTypeOptions}
            onChange={(val) =>
              handleTargetTypeChange(val as ProcessingJobTargetType | "")
            }
            placeholder="Chọn đối tượng"
            icon={<Layers className="w-3.5 h-3.5" />}
            title="Chọn đối tượng: Video, Material hoặc Assessment"
            className="w-full lg:w-[188px] shrink-0"
          />

          {/* Custom Job Type Filter */}
          <CustomFilterSelect
            value={jobTypeFilter}
            options={jobTypeOptions}
            onChange={(val) => {
              const nextJobType = val as ProcessingJobType | "";
              setJobTypeFilter(nextJobType);
              if (nextJobType) {
                setIsVideoListCollapsed(true);
              }
            }}
            placeholder="Chọn loại tiến trình"
            icon={<Cpu className="w-3.5 h-3.5" />}
            searchable
            searchPlaceholder="Tìm tiến trình..."
            className="w-full lg:w-[205px] shrink-0"
          />

          {/* Custom Status Filter */}
          <CustomFilterSelect
            value={statusFilter}
            options={statusOptions}
            onChange={(val) => setStatusFilter(val as JobStatusFilter)}
            icon={<Activity className="w-3.5 h-3.5" />}
            menuAlign="right"
            className="w-full lg:w-[152px] shrink-0"
            menuClassName="w-48"
          />
        </div>

        {/* Context Drill-down Bar for Material or Assessment */}
        {showLevelDrilldownBar && (
          <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-end gap-2.5">
            {/* Drill-down Pickers for Material or Assessment */}
            {targetTypeFilter === "ShadowingMaterial" && (
              <div className="flex flex-wrap items-center gap-2 flex-1 xl:justify-end">
                {!pinnedTargetId && !manualTargetId ? (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Chọn một Video hoặc dán mã học liệu (UUID) để xem log Học
                    liệu.
                  </span>
                ) : isLoadingMaterials ? (
                  <span className="text-[11px] text-slate-400">
                    Đang tải danh sách học liệu...
                  </span>
                ) : materials.length === 0 ? (
                  <span className="text-[11px] text-amber-600 dark:text-amber-400">
                    Video này chưa có học liệu nào.
                  </span>
                ) : (
                  <CustomFilterSelect
                    value={selectedMaterialId || ""}
                    options={materialOptions}
                    onChange={(val) => {
                      setManualTargetId(null);
                      setSelectedMaterialId(val);
                    }}
                    placeholder="Chọn học liệu..."
                    icon={<Layers className="w-3.5 h-3.5" />}
                    searchable
                    searchPlaceholder="Tìm học liệu..."
                    menuAlign="right"
                    className="w-full sm:w-72"
                    menuClassName="w-80"
                  />
                )}
              </div>
            )}

            {targetTypeFilter === "ShadowingAttemptDetail" && (
              <div className="flex flex-wrap items-center gap-2 flex-1 xl:justify-end">
                {isLoadingSessions ? (
                  <span className="text-[11px] text-slate-400">
                    Đang tải danh sách đánh giá phát âm...
                  </span>
                ) : sessions.length === 0 && !manualTargetId ? (
                  <span className="text-[11px] text-amber-600 dark:text-amber-400">
                    {pinnedTargetId
                      ? "Video này chưa có lượt đánh giá phát âm nào."
                      : "Chưa có lượt đánh giá phát âm nào."}
                  </span>
                ) : (
                  <>
                    <CustomFilterSelect
                      value={selectedSessionId || ""}
                      options={sessionOptions}
                      onChange={(val) => {
                        setManualTargetId(null);
                        setSelectedSessionId(val);
                      }}
                      placeholder="Chọn Phiên..."
                      searchable
                      searchPlaceholder="Tìm phiên..."
                      className="w-full sm:w-52"
                      menuClassName="w-72"
                    />
                    <CustomFilterSelect
                      value={selectedAttemptId || ""}
                      options={attemptOptions}
                      onChange={(val) => {
                        setManualTargetId(null);
                        setSelectedAttemptId(val);
                      }}
                      disabled={isLoadingAttempts || attempts.length === 0}
                      placeholder={
                        isLoadingAttempts
                          ? "Đang tải lượt..."
                          : attempts.length === 0
                            ? "Chưa có lượt luyện"
                            : "Chọn Lượt..."
                      }
                      className="w-full sm:w-44"
                      menuClassName="w-60"
                    />
                    <CustomFilterSelect
                      value={selectedAttemptDetailId || ""}
                      options={attemptDetailOptions}
                      onChange={(val) => {
                        setManualTargetId(null);
                        setSelectedAttemptDetailId(val);
                      }}
                      disabled={
                        isLoadingAttemptDetails || attemptDetails.length === 0
                      }
                      placeholder={
                        isLoadingAttemptDetails
                          ? "Đang tải câu..."
                          : attemptDetails.length === 0
                            ? "Chưa có câu luyện"
                            : "Chọn Câu đánh giá..."
                      }
                      searchable
                      searchPlaceholder="Tìm câu..."
                      menuAlign="right"
                      className="w-full sm:w-48"
                      menuClassName="w-64"
                    />
                  </>
                )}
              </div>
            )}
          </div>
        )}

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
        className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] shadow-sm overflow-hidden flex flex-col lg:flex-row lg:h-[calc(100vh-12rem)] lg:min-h-[580px] ${isDraggingSplit ? "select-none cursor-col-resize" : ""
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
          className={`min-h-[420px] lg:min-h-0 lg:h-full shrink-0 ${isDraggingSplit ? "" : "transition-[width] duration-75"
            } ${isRightCollapsed
              ? "w-full flex-1"
              : "w-full lg:w-[var(--left-pane-width)]"
            }`}
        >
          {(() => {
            const isLoadingTargetContext =
              (targetTypeFilter === "ShadowingMaterial" && isLoadingMaterials) ||
              (targetTypeFilter === "ShadowingAttemptDetail" &&
                (isLoadingSessions ||
                  isLoadingAttempts ||
                  isLoadingAttemptDetails));

            const noMaterialsForPinnedVideo =
              Boolean(pinnedTargetId) &&
              !manualTargetId &&
              targetTypeFilter === "ShadowingMaterial" &&
              !isLoadingMaterials &&
              materials.length === 0;

            const noAttemptsForPinnedVideo =
              Boolean(pinnedTargetId) &&
              !manualTargetId &&
              targetTypeFilter === "ShadowingAttemptDetail" &&
              !isLoadingSessions &&
              !isLoadingAttempts &&
              !isLoadingAttemptDetails &&
              (sessions.length === 0 ||
                attempts.length === 0 ||
                attemptDetails.length === 0);

            const emptyTitle = noMaterialsForPinnedVideo
              ? "Video này chưa có học liệu nào"
              : noAttemptsForPinnedVideo
                ? "Video này chưa có lượt đánh giá phát âm nào"
                : undefined;

            const emptyDescription = noMaterialsForPinnedVideo
              ? "Video đã chọn hiện chưa có học liệu nào được tạo."
              : noAttemptsForPinnedVideo
                ? "Video đã chọn hiện chưa có lượt đánh giá phát âm nào."
                : undefined;

            return (
              <ProcessingDiagramCanvas
                logs={visibleLogs}
                selectedLogId={selectedLogId}
                onSelectLog={handleSelectLogFromDiagram}
                isLoading={isLoading || isLoadingTargetContext}
                requiresFilterSelection={
                  !hasRequiredFilters &&
                  !noMaterialsForPinnedVideo &&
                  !noAttemptsForPinnedVideo
                }
                emptyTitle={emptyTitle}
                emptyDescription={emptyDescription}
                nowMs={liveNowMs}
              />
            );
          })()}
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
          className={`hidden lg:flex relative w-3 shrink-0 items-center justify-center border-x border-slate-200 dark:border-slate-800 transition-colors z-20 ${isRightCollapsed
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
            {(() => {
              const activeSession =
                sessions.find((s) => s.id === selectedSessionId) || null;
              const activeAttemptDetail =
                selectedLog?.targetType === "ShadowingAttemptDetail"
                  ? attemptDetails.find((d) => d.id === selectedLog.targetId) ||
                  null
                  : null;
              const resolvedVideoId =
                pinnedTargetId ||
                materials.find((m) => m.id === selectedLog?.targetId)?.videoId ||
                activeSession?.material?.video?.id ||
                null;
              const resolvedMaterialId =
                selectedLog?.targetType === "ShadowingMaterial"
                  ? selectedLog.targetId
                  : activeSession?.material?.id || selectedMaterialId || null;

              return (
                <ProcessingLogPanel
                  logs={visibleLogs}
                  selectedLog={selectedLog}
                  onSelectLog={handleSelectLogFromList}
                  activeSubTab={rightSubTab}
                  onChangeSubTab={setRightSubTab}
                  selectedVideoId={resolvedVideoId}
                  selectedMaterialId={resolvedMaterialId}
                  selectedAttemptDetail={activeAttemptDetail}
                  nowMs={liveNowMs}
                />
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
}
