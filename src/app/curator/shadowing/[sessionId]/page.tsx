"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import {
  Home,
  ChevronRight,
  ChevronLeft,
  ArrowLeft,
  Users2,
  Film,
  Globe,
  Lock,
  Clock,
  CheckCircle2,
  PlayCircle,
  CalendarClock,
  Ban,
  AlertCircle,
  Volume2,
  SkipForward,
  Activity,
  FileAudio,
  AlertTriangle,
  Crown,
  UserCheck,
  Award,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Pencil,
  Save,
  X,
  Loader2,
  Video,
  Play,
  Square,
} from "lucide-react";
import {
  shadowingApi,
  shadowingSessionApi,
  shadowingMemberApi,
  shadowingAttemptApi,
  videoApi,
} from "@/api";
import { ShadowingRoleLineDto, ShadowingMaterialDto } from "@/types/shadowing";
import { VideoDetailDto } from "@/types/video";
import { RoomVideoRef } from "@/components/shadowing/room/room-video-sync";
import {
  CuratorAttemptVideoPanel,
  CuratorVideoPlaybackMode,
} from "@/components/shadowing/curator/curator-attempt-video-panel";
import {
  CuratorPlaybackStep,
  buildAttemptPlaybackSteps,
  buildRoleLineMap,
  computeMaterialRange,
  formatPlaybackSeconds,
  parseShadowingSeconds,
  resolvePlaybackMediaUrl,
} from "@/lib/curator-shadowing-playback";
import {
  ShadowingSessionDto,
  ShadowingSessionMemberDto,
  SessionOverviewDto,
} from "@/types/shadowing-session";
import {
  AttemptSummaryDto,
  AttemptViewDto,
  AttemptWithAssessmentsDto,
  AssessmentWithDetailsDto,
  AssessmentDetailDto,
  AttemptDetailDto,
  MissingRoleLineDto,
  ReevaluatedDetailInput,
} from "@/types/shadowing-attempt";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  getSessionStatusBadge,
  getUserInitials,
} from "@/components/shadowing/lobby/lobby-utils";
import {
  formatDateTime,
  isSameId,
  normalizeState,
} from "@/components/shadowing/room/room-utils";
import {
  AssessmentDetailCard,
  getAssessmentDisplayScores,
  getAssessmentTypeLabel,
  isNum,
  round1,
} from "@/components/shadowing/room/room-assessments";
import { cn } from "@/lib/utils";

type SkippedFilter = "all" | "recorded" | "skipped";
type ActiveTab = "attempts" | "members";

function getAttemptStatusBadge(status?: string | null): {
  label: string;
  className: string;
} {
  const norm = normalizeState(status);
  if (norm === "Assessed") {
    return {
      label: "Đã chấm điểm",
      className:
        "bg-[#5B8267]/12 text-[#3d654a] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] border-[#5B8267]/25 dark:border-[#7da78c]/50",
    };
  }
  if (norm === "Completed") {
    return {
      label: "Đã hoàn thành",
      className:
        "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30",
    };
  }
  if (norm === "InProgress") {
    return {
      label: "Đang thực hành",
      className:
        "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30",
    };
  }
  if (norm === "Cancelled" || norm === "AttemptCancelled") {
    return {
      label: "Đã huỷ",
      className:
        "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30",
    };
  }
  return {
    label: status || "Đang chờ",
    className:
      "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700",
  };
}

function getJoinTypeLabel(joinType?: string | null): string {
  const norm = String(joinType || "").toLowerCase();
  if (norm === "host") return "Chủ phòng";
  if (norm === "invitation") return "Được mời";
  if (norm === "publicjoin") return "Tham gia công khai";
  return joinType || "Thành viên";
}

function formatDurationMs(durationMs?: number | null): string {
  if (durationMs == null || durationMs <= 0) return "—";
  const secs = durationMs / 1000;
  if (secs < 60) return `${secs.toFixed(1)} giây`;
  const mins = Math.floor(secs / 60);
  const rem = (secs % 60).toFixed(0).padStart(2, "0");
  return `${mins}:${rem}`;
}

function renderSessionStatusBadge(status?: string | null) {
  const info = getSessionStatusBadge(status);
  const norm = String(status || "").toLowerCase().trim();

  let badgeClass =
    "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";
  let Icon = Clock;

  if (norm === "inprogress") {
    badgeClass =
      "bg-[#5B8267]/12 text-[#3d654a] border-[#5B8267]/25 dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border-[#7da78c]/45";
    Icon = PlayCircle;
  } else if (norm === "scheduled") {
    badgeClass =
      "bg-amber-500/10 text-amber-700 border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30";
    Icon = CalendarClock;
  } else if (norm === "completed") {
    badgeClass =
      "bg-blue-500/10 text-blue-700 border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30";
    Icon = CheckCircle2;
  } else if (norm === "cancelled" || norm === "canceled") {
    badgeClass =
      "bg-rose-500/10 text-rose-700 border-rose-500/25 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30";
    Icon = Ban;
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap",
        badgeClass
      )}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{info.label}</span>
    </span>
  );
}

export default function CuratorShadowingDetailPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const sessionId = String(params?.sessionId || "");
  const requestedAttemptId = searchParams?.get("attemptId") || null;
  const rawReturnTo = searchParams?.get("returnTo") || null;
  const safeReturnTo =
    rawReturnTo &&
    rawReturnTo.startsWith("/curator/") &&
    !rawReturnTo.startsWith("//")
      ? rawReturnTo
      : null;

  const [session, setSession] = useState<ShadowingSessionDto | null>(null);
  const [members, setMembers] = useState<ShadowingSessionMemberDto[]>([]);
  const [overview, setOverview] = useState<SessionOverviewDto | null>(null);
  const [attempts, setAttempts] = useState<AttemptSummaryDto[]>([]);

  const [isLoadingSession, setIsLoadingSession] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [attemptsError, setAttemptsError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>("attempts");
  const [attemptStatusFilter, setAttemptStatusFilter] = useState<string>("all");

  // Selected attempt detail + assessment state
  const [selectedAttemptId, setSelectedAttemptId] = useState<string | null>(null);
  const [attemptView, setAttemptView] = useState<
    AttemptWithAssessmentsDto | AttemptViewDto | null
  >(null);
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string | null>(
    null
  );
  const [expandedAssessmentDetailIds, setExpandedAssessmentDetailIds] =
    useState<Record<string, boolean>>({});
  const [isLoadingAttemptView, setIsLoadingAttemptView] = useState(false);
  const [attemptViewError, setAttemptViewError] = useState<string | null>(null);
  const [skippedFilter, setSkippedFilter] = useState<SkippedFilter>("all");
  const [detailPage, setDetailPage] = useState(1);
  const detailPageSize = 15;

  // Curator reevaluation state
  const [isReevaluating, setIsReevaluating] = useState(false);
  const [reevalOverallFeedback, setReevalOverallFeedback] = useState("");
  const [reevalDetailsDraft, setReevalDetailsDraft] = useState<
    Record<
      string,
      {
        included: boolean;
        accuracyScore: string;
        pitchSimilarityScore: string;
        feedback: string;
      }
    >
  >({});
  const [isSubmittingReeval, setIsSubmittingReeval] = useState(false);
  const [reevalError, setReevalError] = useState<string | null>(null);
  const [justReevaluated, setJustReevaluated] = useState(false);

  // Video comparison & synced learner audio state
  const [videoDetail, setVideoDetail] = useState<VideoDetailDto | null>(null);
  const [roleLines, setRoleLines] = useState<ShadowingRoleLineDto[]>([]);
  const [isLoadingMedia, setIsLoadingMedia] = useState(false);
  const [playbackMode, setPlaybackMode] =
    useState<CuratorVideoPlaybackMode>("idle");
  const playbackModeRef = useRef<CuratorVideoPlaybackMode>("idle");
  const [activeStepId, setActiveStepId] = useState<string | null>(null);
  const [activeCaption, setActiveCaption] = useState("");
  const videoRef = useRef<RoomVideoRef>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const playbackTokenRef = useRef<number>(0);
  const cancelActiveStepRef = useRef<(() => void) | null>(null);

  const fetchSessionAndAttempts = useCallback(
    async (silent = false) => {
      if (!sessionId) return;
      try {
        if (!silent) setIsLoadingSession(true);
        setErrorMsg(null);
        setAttemptsError(null);

        const [sessionRes, membersRes, attemptsRes] = await Promise.allSettled([
          shadowingSessionApi.getShadowingSessionById(sessionId),
          shadowingMemberApi.getShadowingSessionMembers(sessionId),
          shadowingAttemptApi.getShadowingAttempts(sessionId),
        ]);

        if (sessionRes.status === "rejected") {
          throw sessionRes.reason;
        }

        const sessionData = sessionRes.value;
        setSession(sessionData);

        const sessionMembers = sessionData.members || [];
        if (membersRes.status === "fulfilled" && Array.isArray(membersRes.value) && membersRes.value.length > 0) {
          const normalizedMembers: ShadowingSessionMemberDto[] = membersRes.value.map((m) => {
            const raw = m as unknown as Partial<ShadowingSessionMemberDto>;
            const matched = sessionMembers.find(
              (sm) =>
                isSameId(sm.id, m.id) ||
                isSameId(sm.user?.id, m.memberId) ||
                isSameId(sm.user?.id, raw.user?.id)
            );
            return {
              id: m.id,
              user: raw.user ?? matched?.user ?? {
                id: m.memberId || m.id,
                fullName: null,
                email: null,
              },
              joinType:
                m.joinType ||
                matched?.joinType ||
                (m.isHost ? "Host" : "PublicJoin"),
              shadowingRoleId:
                raw.shadowingRoleId ?? m.roleId ?? matched?.shadowingRoleId ?? null,
              joinedAt: m.joinedAt || matched?.joinedAt || "",
              role: raw.role ?? matched?.role ?? null,
            };
          });
          setMembers(normalizedMembers);
        } else {
          setMembers(sessionMembers);
        }

        if (attemptsRes.status === "fulfilled") {
          const listDto = attemptsRes.value;
          setOverview(listDto.overview || null);
          const nextAttempts = listDto.attempts || [];
          setAttempts(nextAttempts);

          setSelectedAttemptId((prev) => {
            if (prev && nextAttempts.some((a) => isSameId(a.id, prev))) {
              return prev;
            }
            if (requestedAttemptId) {
              const matched = nextAttempts.find((a) =>
                isSameId(a.id, requestedAttemptId)
              );
              if (matched) return matched.id;
            }
            return nextAttempts[0]?.id || null;
          });
        } else {
          setOverview(null);
          setAttempts([]);
          setSelectedAttemptId(null);
          const status = (attemptsRes.reason as { response?: { status?: number } })
            ?.response?.status;
          if (status !== 404) {
            setAttemptsError(
              getApiErrorMessage(
                attemptsRes.reason,
                "Không thể tải danh sách Attempt của phòng này."
              )
            );
          }
        }
      } catch (err) {
        setErrorMsg(
          getApiErrorMessage(
            err,
            "Không thể tải thông tin phòng Shadowing. Vui lòng thử lại."
          )
        );
      } finally {
        setIsLoadingSession(false);
      }
    },
    [sessionId, requestedAttemptId]
  );

  useEffect(() => {
    fetchSessionAndAttempts(false);
  }, [fetchSessionAndAttempts]);

  const stopSyncedPlayback = useCallback(() => {
    playbackTokenRef.current += 1;
    if (cancelActiveStepRef.current) {
      const cancel = cancelActiveStepRef.current;
      cancelActiveStepRef.current = null;
      cancel();
    }
    if (activeAudioRef.current) {
      const audio = activeAudioRef.current;
      activeAudioRef.current = null;
      try {
        audio.onplay = null;
        audio.onended = null;
        audio.onpause = null;
        audio.onerror = null;
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
      } catch {}
    }
    videoRef.current?.pause();
    videoRef.current?.setMuted(false);
    setPlaybackMode("idle");
    setActiveStepId(null);
    setActiveCaption("");
  }, []);

  useEffect(() => {
    stopSyncedPlayback();
    setExpandedAssessmentDetailIds({});
    setSelectedAssessmentId(null);
    setIsReevaluating(false);
    setReevalError(null);
  }, [selectedAttemptId, stopSyncedPlayback]);

  useEffect(() => {
    playbackModeRef.current = playbackMode;
  }, [playbackMode]);

  useEffect(() => {
    stopSyncedPlayback();
  }, [activeTab, skippedFilter, detailPage, stopSyncedPlayback]);

  useEffect(() => {
    return () => {
      stopSyncedPlayback();
    };
  }, [stopSyncedPlayback]);

  useEffect(() => {
    const videoId = session?.material?.video?.id;
    const materialId = session?.material?.id;
    if (!sessionId || !videoId) {
      setVideoDetail(null);
      setRoleLines([]);
      return;
    }

    let isCancelled = false;
    setIsLoadingMedia(true);

    const loadMedia = async () => {
      try {
        const videoPromise = videoApi.getVideoById(videoId).catch(() => null);
        const linesPromise = (async () => {
          const collected: ShadowingRoleLineDto[] = [];
          let pageNumber = 1;
          while (pageNumber <= 50) {
            let matRes: ShadowingMaterialDto | null = null;
            try {
              matRes = await shadowingSessionApi.getShadowingSessionMaterial(
                sessionId,
                { linePageNumber: pageNumber, linePageSize: 100 }
              );
            } catch {
              if (materialId) {
                matRes = await shadowingApi
                  .getShadowingMaterialById(videoId, materialId, {
                    linePageNumber: pageNumber,
                    linePageSize: 100,
                  })
                  .catch(() => null);
              }
            }
            if (!matRes) break;
            if (Array.isArray(matRes.roleLines?.items)) {
              collected.push(...matRes.roleLines.items);
            }
            if (!matRes.roleLines?.hasNextPage) break;
            pageNumber += 1;
          }
          collected.sort((a, b) => a.sortOrder - b.sortOrder);
          return collected;
        })();

        const [vid, lines] = await Promise.all([videoPromise, linesPromise]);
        if (isCancelled) return;
        setVideoDetail(vid);
        setRoleLines(lines);
      } finally {
        if (!isCancelled) {
          setIsLoadingMedia(false);
        }
      }
    };

    void loadMedia();
    return () => {
      isCancelled = true;
    };
  }, [sessionId, session?.material?.id, session?.material?.video?.id]);

  const fetchAttemptDetail = useCallback(async () => {
    if (!sessionId || !selectedAttemptId) {
      setAttemptView(null);
      return;
    }

    try {
      setIsLoadingAttemptView(true);
      setAttemptViewError(null);

      const isSkippedParam =
        skippedFilter === "skipped"
          ? true
          : skippedFilter === "recorded"
            ? false
            : undefined;

      const targetAttempt = attempts.find((a) =>
        isSameId(a.id, selectedAttemptId)
      );
      const baseParams = {
        pageNumber: detailPage,
        pageSize: detailPageSize,
        isSkipped: isSkippedParam,
      };

      let data: AttemptWithAssessmentsDto | AttemptViewDto;
      try {
        data = await shadowingAttemptApi.getShadowingAttemptAssessments(
          sessionId,
          selectedAttemptId,
          {
            ...baseParams,
            ...(targetAttempt?.memberId
              ? { memberId: targetAttempt.memberId }
              : {}),
          }
        );
      } catch {
        try {
          data = await shadowingAttemptApi.getShadowingAttemptAssessments(
            sessionId,
            selectedAttemptId,
            baseParams
          );
        } catch {
          data = await shadowingAttemptApi.getShadowingAttempt(
            sessionId,
            selectedAttemptId,
            baseParams
          );
        }
      }

      setAttemptView(data);
    } catch (err) {
      setAttemptView(null);
      setAttemptViewError(
        getApiErrorMessage(
          err,
          "Không thể tải chi tiết lượt thử (Attempt). Vui lòng thử lại."
        )
      );
    } finally {
      setIsLoadingAttemptView(false);
    }
  }, [sessionId, selectedAttemptId, skippedFilter, detailPage, attempts]);

  useEffect(() => {
    fetchAttemptDetail();
  }, [fetchAttemptDetail]);

  const resolveMemberForAttempt = useCallback(
    (attempt: AttemptSummaryDto): ShadowingSessionMemberDto | undefined => {
      return members.find(
        (m) =>
          isSameId(m.id, attempt.memberId) ||
          isSameId(m.user?.id, attempt.memberId)
      );
    },
    [members]
  );

  const resolveRoleTotalLines = useCallback(
    (roleId?: string | null): number | null => {
      if (!roleId || !overview?.material?.roles) return null;
      const found = overview.material.roles.find((r) => isSameId(r.roleId, roleId));
      return found ? found.totalLines : null;
    },
    [overview]
  );

  const filteredAttempts = useMemo(() => {
    if (attemptStatusFilter === "all") return attempts;
    return attempts.filter(
      (a) =>
        normalizeState(a.status).toLowerCase() ===
        attemptStatusFilter.toLowerCase()
    );
  }, [attempts, attemptStatusFilter]);

  const selectedAttemptSummary = useMemo(
    () =>
      attempts.find((a) => isSameId(a.id, selectedAttemptId)) ||
      attemptView?.attempt ||
      null,
    [attempts, selectedAttemptId, attemptView]
  );

  const roleLineMap = useMemo(() => buildRoleLineMap(roleLines), [roleLines]);
  const materialRange = useMemo(
    () => computeMaterialRange(roleLines),
    [roleLines]
  );
  const playbackSteps = useMemo(
    () =>
      buildAttemptPlaybackSteps(
        attemptView?.details?.items || [],
        roleLineMap
      ),
    [attemptView, roleLineMap]
  );

  const playSyncedLearnerStep = useCallback(
    (step: CuratorPlaybackStep, token: number): Promise<void> => {
      return new Promise<void>((resolve) => {
        if (token !== playbackTokenRef.current || !step.audioUrl) {
          resolve();
          return;
        }

        const audio = new Audio(step.audioUrl);
        activeAudioRef.current = audio;
        let finished = false;

        const cleanupAudio = () => {
          if (activeAudioRef.current === audio) {
            activeAudioRef.current = null;
          }
          try {
            audio.onplay = null;
            audio.onended = null;
            audio.onpause = null;
            audio.onerror = null;
            audio.pause();
            audio.removeAttribute("src");
            audio.load();
          } catch {}
        };

        const done = () => {
          if (finished) return;
          finished = true;
          if (cancelActiveStepRef.current === done) {
            cancelActiveStepRef.current = null;
          }
          cleanupAudio();
          videoRef.current?.pause();
          videoRef.current?.setMuted(false);
          resolve();
        };

        cancelActiveStepRef.current = done;

        audio.onplay = () => {
          if (token !== playbackTokenRef.current) {
            done();
            return;
          }
          videoRef.current?.setMuted(true);
          videoRef.current?.playUntil(step.start, step.end);
        };
        audio.onended = done;
        audio.onpause = done;
        audio.onerror = () => {
          toast.error("Không thể phát bản thu của học viên cho câu này.");
          done();
        };

        audio.play().catch(() => {
          toast.error("Trình duyệt chặn phát audio tự động.");
          done();
        });
      });
    },
    []
  );

  const handleWatchOriginalIndependent = useCallback(async () => {
    stopSyncedPlayback();
    const token = ++playbackTokenRef.current;
    setPlaybackMode("original");
    setActiveStepId(null);
    setActiveCaption("Đang phát video gốc độc lập (có âm thanh gốc)");
    videoRef.current?.setMuted(false);
    if (materialRange && materialRange.end > materialRange.start) {
      await videoRef.current?.playSegment(
        materialRange.start,
        materialRange.end
      );
      if (token === playbackTokenRef.current) {
        setPlaybackMode("idle");
        setActiveStepId(null);
        setActiveCaption("");
      }
    } else {
      videoRef.current?.seekTo(0);
      videoRef.current?.play();
    }
  }, [stopSyncedPlayback, materialRange]);

  const handlePlayOriginalLine = useCallback(
    async (detailId: string, line: ShadowingRoleLineDto) => {
      if (!videoRef.current) return;
      stopSyncedPlayback();
      const token = ++playbackTokenRef.current;
      const start = parseShadowingSeconds(line.startTime);
      const rawEnd = parseShadowingSeconds(line.endTime);
      const end = rawEnd > start ? rawEnd : start + 3;

      setPlaybackMode("original");
      setActiveStepId(detailId);
      setActiveCaption(line.text || `Câu #${line.sortOrder}`);
      videoRef.current.setMuted(false);

      await videoRef.current.playSegment(start, end);
      if (token === playbackTokenRef.current) {
        setPlaybackMode("idle");
        setActiveStepId(null);
        setActiveCaption("");
      }
    },
    [stopSyncedPlayback]
  );

  const handlePlaySyncedLearnerLine = useCallback(
    async (
      detail: AttemptDetailDto,
      line: ShadowingRoleLineDto,
      resolvedAudioUrl: string
    ) => {
      stopSyncedPlayback();
      const token = ++playbackTokenRef.current;
      const start = parseShadowingSeconds(line.startTime);
      const rawEnd = parseShadowingSeconds(line.endTime);
      const end = rawEnd > start ? rawEnd : start + 3;

      const step: CuratorPlaybackStep = {
        detailId: detail.id,
        roleLineId: line.id,
        sortOrder: line.sortOrder,
        text: line.text || "",
        start,
        end,
        audioUrl: resolvedAudioUrl,
        isSkipped: Boolean(detail.isSkipped),
      };

      setPlaybackMode("learner_synced");
      setActiveStepId(detail.id);
      setActiveCaption(step.text || `Câu #${line.sortOrder}`);

      await playSyncedLearnerStep(step, token);
      if (token === playbackTokenRef.current) {
        setPlaybackMode("idle");
        setActiveStepId(null);
        setActiveCaption("");
      }
    },
    [stopSyncedPlayback, playSyncedLearnerStep]
  );

  const handlePlayFullAttemptSynced = useCallback(async () => {
    const playableSteps = playbackSteps.filter((s) => Boolean(s.audioUrl));
    if (playableSteps.length === 0) {
      toast.error(
        "Chưa có câu thu âm nào có đủ audio học viên và mốc thời gian."
      );
      return;
    }

    stopSyncedPlayback();
    const token = ++playbackTokenRef.current;
    setPlaybackMode("sequence");

    for (const step of playableSteps) {
      if (token !== playbackTokenRef.current) return;
      setActiveStepId(step.detailId);
      setActiveCaption(step.text || `Câu #${step.sortOrder}`);
      await playSyncedLearnerStep(step, token);
    }

    if (token === playbackTokenRef.current) {
      setPlaybackMode("idle");
      setActiveStepId(null);
      setActiveCaption("");
    }
  }, [playbackSteps, stopSyncedPlayback, playSyncedLearnerStep]);

  const selectedMember = selectedAttemptSummary
    ? resolveMemberForAttempt(selectedAttemptSummary)
    : undefined;

  const assessmentsList = useMemo<AssessmentWithDetailsDto[]>(() => {
    const raw = (attemptView as AttemptWithAssessmentsDto | null)?.assessments;
    return Array.isArray(raw) ? raw : [];
  }, [attemptView]);

  const activeAssessment = useMemo<AssessmentWithDetailsDto | null>(() => {
    if (assessmentsList.length === 0) return null;
    if (selectedAssessmentId) {
      const matched = assessmentsList.find((a) =>
        isSameId(a.id, selectedAssessmentId)
      );
      if (matched) return matched;
    }
    return assessmentsList[assessmentsList.length - 1];
  }, [assessmentsList, selectedAssessmentId]);

  const assessmentDetailMap = useMemo(() => {
    const map = new Map<string, AssessmentDetailDto>();
    (activeAssessment?.details || []).forEach((ad) => {
      if (ad.attemptDetailId) {
        map.set(String(ad.attemptDetailId).toLowerCase(), ad);
      }
    });
    return map;
  }, [activeAssessment]);

  const latestAssessment = useMemo<AssessmentWithDetailsDto | null>(() => {
    if (assessmentsList.length === 0) return null;
    return assessmentsList[assessmentsList.length - 1];
  }, [assessmentsList]);

  const hasActiveReevaluationReport = Boolean(
    (attemptView as AttemptWithAssessmentsDto | null)
      ?.hasActiveReevaluationReport
  );

  const canReevaluate = useMemo(() => {
    return (
      assessmentsList.length > 0 &&
      assessmentsList.length < 2 &&
      !assessmentsList.some((a) => a.type === "CuratorReevaluation") &&
      hasActiveReevaluationReport
    );
  }, [assessmentsList, hasActiveReevaluationReport]);

  const startReevaluation = useCallback(() => {
    if (!latestAssessment) return;
    setReevalOverallFeedback(latestAssessment.overallFeedback || "");
    const nextDrafts: Record<
      string,
      {
        included: boolean;
        accuracyScore: string;
        pitchSimilarityScore: string;
        feedback: string;
      }
    > = {};

    (latestAssessment.details || []).forEach((ad) => {
      if (!ad.attemptDetailId) return;
      const scores = getAssessmentDisplayScores(ad);
      nextDrafts[ad.attemptDetailId] = {
        included: false,
        accuracyScore:
          scores.accuracyScore != null ? String(scores.accuracyScore) : "",
        pitchSimilarityScore:
          scores.pitchScore != null ? String(scores.pitchScore) : "",
        feedback: ad.feedback || "",
      };
    });

    setReevalDetailsDraft(nextDrafts);
    setReevalError(null);
    setIsReevaluating(true);
  }, [latestAssessment]);

  const updateReevalDetailDraft = useCallback(
    (
      attemptDetailId: string,
      patch: Partial<{
        included: boolean;
        accuracyScore: string;
        pitchSimilarityScore: string;
        feedback: string;
      }>,
      fallbackAd?: AssessmentDetailDto
    ) => {
      setReevalDetailsDraft((prev) => {
        const existing = prev[attemptDetailId] ?? {
          included: false,
          accuracyScore:
            fallbackAd && isNum(fallbackAd.accuracyScore)
              ? String(round1(fallbackAd.accuracyScore))
              : "",
          pitchSimilarityScore:
            fallbackAd && isNum(fallbackAd.pitchSimilarityScore)
              ? String(round1(fallbackAd.pitchSimilarityScore))
              : "",
          feedback: fallbackAd?.feedback || "",
        };
        return {
          ...prev,
          [attemptDetailId]: {
            ...existing,
            ...patch,
          },
        };
      });
    },
    []
  );

  const handleSubmitReevaluation = useCallback(async () => {
    if (!sessionId || !selectedAttemptId || !latestAssessment) return;
    setReevalError(null);

    const latestByDetailId = new Map<string, AssessmentDetailDto>();
    (latestAssessment.details || []).forEach((ad) => {
      if (ad.attemptDetailId) {
        latestByDetailId.set(String(ad.attemptDetailId).toLowerCase(), ad);
      }
    });

    const detailsPayload: ReevaluatedDetailInput[] = [];
    for (const [attemptDetailId, draft] of Object.entries(reevalDetailsDraft)) {
      if (!draft.included) continue;

      const accNum = Number(draft.accuracyScore.trim());
      if (
        !draft.accuracyScore.trim() ||
        !Number.isFinite(accNum) ||
        accNum < 0 ||
        accNum > 100
      ) {
        const msg =
          "Điểm độ chính xác của câu đã chỉnh sửa phải nằm trong khoảng 0 – 100.";
        setReevalError(msg);
        toast.error(msg);
        return;
      }

      let pitchNum: number | null = null;
      if (draft.pitchSimilarityScore.trim() !== "") {
        const parsedPitch = Number(draft.pitchSimilarityScore.trim());
        if (
          !Number.isFinite(parsedPitch) ||
          parsedPitch < 0 ||
          parsedPitch > 100
        ) {
          const msg =
            "Điểm cao độ của câu đã chỉnh sửa phải nằm trong khoảng 0 – 100.";
          setReevalError(msg);
          toast.error(msg);
          return;
        }
        pitchNum = parsedPitch;
      }

      if (!draft.feedback.trim()) {
        const msg =
          "Vui lòng nhập nhận xét (feedback) cho tất cả câu bạn đã chỉnh sửa điểm.";
        setReevalError(msg);
        toast.error(msg);
        return;
      }

      const orig = latestByDetailId.get(attemptDetailId.toLowerCase());
      detailsPayload.push({
        attemptDetailId,
        accuracyScore: accNum,
        accuracyAssessmentResponse: orig?.accuracyAssessmentResponse ?? null,
        pitchSimilarityScore: pitchNum,
        pitchSimilarityAssessmentResponse:
          orig?.pitchSimilarityAssessmentResponse ?? null,
        feedback: draft.feedback.trim(),
      });
    }

    if (!reevalOverallFeedback.trim()) {
      const msg = "Vui lòng nhập nhận xét tổng quan trước khi lưu đánh giá lại.";
      setReevalError(msg);
      toast.error(msg);
      return;
    }

    if (detailsPayload.length === 0) {
      const msg =
        "Vui lòng chọn chỉnh sửa ít nhất 1 câu thoại (điểm & nhận xét) trước khi lưu đánh giá lại.";
      setReevalError(msg);
      toast.error(msg);
      return;
    }

    try {
      setIsSubmittingReeval(true);
      await shadowingAttemptApi.reevaluateShadowingAssessment(
        sessionId,
        selectedAttemptId,
        {
          overallFeedback: reevalOverallFeedback.trim(),
          details: detailsPayload,
        }
      );

      toast.success("Đã tạo đánh giá lại (Curator) thành công!");
      setIsReevaluating(false);
      setJustReevaluated(true);
      setSelectedAssessmentId(null);
      await Promise.all([fetchAttemptDetail(), fetchSessionAndAttempts(true)]);
    } catch (err) {
      const msg = getApiErrorMessage(
        err,
        "Không thể lưu đánh giá lại lúc này. Vui lòng thử lại."
      );
      setReevalError(msg);
      toast.error(msg);
    } finally {
      setIsSubmittingReeval(false);
    }
  }, [
    sessionId,
    selectedAttemptId,
    latestAssessment,
    reevalDetailsDraft,
    reevalOverallFeedback,
    fetchAttemptDetail,
    fetchSessionAndAttempts,
  ]);

  if (isLoadingSession) {
    return (
      <div className="space-y-6 animate-pulse pb-10">
        <div className="h-6 w-64 bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="h-44 bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="h-80 bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800" />
          <div className="lg:col-span-2 h-80 bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800" />
        </div>
      </div>
    );
  }

  if (errorMsg || !session) {
    return (
      <div className="space-y-4 pb-10">
        <Link
          href="/curator/shadowing"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#5B8267]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại danh sách phòng luyện nói</span>
        </Link>

        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 p-6 flex items-start gap-3 text-rose-700 dark:text-rose-300">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-2">
            <p className="font-bold text-sm">
              {errorMsg || "Không tìm thấy thông tin phòng Shadowing."}
            </p>
            <button
              type="button"
              onClick={() => fetchSessionAndAttempts(false)}
              className="px-3.5 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
            >
              Thử tải lại
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isPrivate =
    String(session.visibility || "").toLowerCase().trim() === "private";
  const sessionTitle =
    session.title?.trim() ||
    session.material?.name?.trim() ||
    "Phòng Shadowing";
  const detailItems: AttemptDetailDto[] = attemptView?.details?.items || [];
  const missingLines: MissingRoleLineDto[] = attemptView?.missingLines || [];

  return (
    <div className="space-y-4 pb-10">
      {safeReturnTo && (
        <div
          className={cn(
            "rounded-2xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3",
            justReevaluated
              ? "bg-[#5B8267]/12 dark:bg-[#5B8267]/20 border-[#5B8267]/35"
              : "bg-white dark:bg-[#151f28] border-slate-200 dark:border-slate-800"
          )}
        >
          <div className="flex items-center gap-2 text-xs">
            {justReevaluated ? (
              <CheckCircle2 className="w-4 h-4 text-[#476852] dark:text-[#b5dec0] shrink-0" />
            ) : (
              <ArrowLeft className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
            )}
            <span className="font-semibold text-slate-800 dark:text-slate-100">
              {justReevaluated
                ? "Đã lưu đánh giá lại (CuratorReevaluation). Quay lại vé báo cáo để đánh dấu Đã xử lý."
                : "Bạn đang mở phòng Shadowing từ vé báo cáo Curation."}
            </span>
          </div>
          <Link
            href={safeReturnTo}
            className={cn(
              "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors",
              justReevaluated
                ? "bg-[#5B8267] hover:bg-[#476952] text-white shadow-xs"
                : "border border-[#5B8267]/35 dark:border-[#7da78c]/45 bg-[#5B8267]/10 dark:bg-[#5B8267]/25 hover:bg-[#5B8267]/18 text-[#395342] dark:text-[#b5dec0]"
            )}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>
              {justReevaluated
                ? "Quay lại Báo cáo để đánh dấu Đã xử lý"
                : "Quay lại Báo cáo Curation"}
            </span>
          </Link>
        </div>
      )}
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pb-1"
      >
        <Link
          href="/curator/videos"
          className="inline-flex items-center gap-1.5 hover:text-[#5B8267] dark:hover:text-[#b5dec0] transition-colors"
        >
          <Home className="w-3.5 h-3.5" />
          <span>Curator Portal</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5 opacity-60" />
        <Link
          href="/curator/shadowing"
          className="hover:text-[#5B8267] dark:hover:text-[#b5dec0] transition-colors"
        >
          Quản lý phòng luyện nói
        </Link>
        <ChevronRight className="w-3.5 h-3.5 opacity-60" />
        <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[260px]">
          {sessionTitle}
        </span>
      </nav>

      {/* Main 2-Column Split: Left (Compact Session Header + Tabs + Attempt List) | Right (Attempt Detail / Members) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left Column: Compact Session Header Card + Tabs + Attempt List */}
        <div className="xl:col-span-4 space-y-4 min-w-0">
          {/* Compact Session Header Card */}
          <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              {renderSessionStatusBadge(session.status)}

              <span
                className={cn(
                  "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap",
                  isPrivate
                    ? "bg-purple-500/10 text-purple-700 border-purple-500/25 dark:bg-purple-500/15 dark:text-purple-300"
                    : "bg-sky-500/10 text-sky-700 border-sky-500/25 dark:bg-sky-500/15 dark:text-sky-300"
                )}
              >
                {isPrivate ? (
                  <Lock className="w-3 h-3" />
                ) : (
                  <Globe className="w-3 h-3" />
                )}
                <span>{isPrivate ? "Riêng tư" : "Công khai"}</span>
              </span>
            </div>

            <h1 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight leading-snug">
              {sessionTitle}
            </h1>

            <div className="space-y-1.5 text-xs text-slate-500 dark:text-slate-400 pt-0.5">
              <div className="flex items-start gap-1.5 min-w-0">
                <Film className="w-3.5 h-3.5 text-[#5B8267] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <strong className="text-slate-700 dark:text-slate-200 break-words">
                    {session.material?.name || "Trích đoạn"}
                  </strong>
                  {session.material?.video?.title && (
                    <span className="block text-[11px] text-slate-400 truncate" title={session.material.video.title}>
                      Video: {session.material.video.title}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="truncate">
                  Chủ phòng:{" "}
                  <strong className="text-slate-700 dark:text-slate-200">
                    {session.host?.fullName || session.host?.email || "—"}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("attempts")}
              className={cn(
                "flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap",
                activeTab === "attempts"
                  ? "bg-[#5B8267] text-white shadow-sm"
                  : "bg-white dark:bg-[#151f28] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-[#5B8267]/50"
              )}
            >
              <FileAudio className="w-3.5 h-3.5 shrink-0" />
              <span>Quản lý Attempt ({attempts.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("members")}
              className={cn(
                "flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap",
                activeTab === "members"
                  ? "bg-[#5B8267] text-white shadow-sm"
                  : "bg-white dark:bg-[#151f28] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-[#5B8267]/50"
              )}
            >
              <Users2 className="w-3.5 h-3.5 shrink-0" />
              <span>Thành viên ({members.length})</span>
            </button>
          </div>

          {/* Left: Attempt List (when Attempts tab is active) */}
          {activeTab === "attempts" && (
            <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Danh sách Attempt
                </h2>
                <span className="text-[11px] font-semibold text-slate-400">
                  {filteredAttempts.length}/{attempts.length} lượt
                </span>
              </div>

              {/* Filter by Attempt Status */}
              <div className="flex flex-wrap gap-1.5">
                {[
                  { value: "all", label: "Tất cả" },
                  { value: "InProgress", label: "Đang làm" },
                  { value: "Completed", label: "Hoàn thành" },
                  { value: "Assessed", label: "Đã chấm" },
                  { value: "Cancelled", label: "Đã huỷ" },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setAttemptStatusFilter(opt.value)}
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer border",
                      attemptStatusFilter === opt.value
                        ? "bg-[#5B8267] text-white border-[#5B8267]"
                        : "bg-slate-50 dark:bg-[#0e161e] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/50"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {attemptsError ? (
              <div className="p-5 text-xs text-rose-600 dark:text-rose-400 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{attemptsError}</span>
              </div>
            ) : filteredAttempts.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <Activity className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Chưa có Attempt nào
                </p>
                <p className="text-[11px] text-slate-400">
                  Attempt chỉ được tạo sau khi phòng bắt đầu luyện tập (InProgress).
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[680px] overflow-y-auto">
                {filteredAttempts.map((attempt) => {
                  const member = resolveMemberForAttempt(attempt);
                  const badge = getAttemptStatusBadge(attempt.status);
                  const isSelected = isSameId(attempt.id, selectedAttemptId);
                  const roleTotalLines = resolveRoleTotalLines(
                    attempt.roleId || member?.shadowingRoleId || member?.role?.id
                  );

                  return (
                    <button
                      key={attempt.id}
                      type="button"
                      onClick={() => {
                        setSelectedAttemptId(attempt.id);
                        setDetailPage(1);
                      }}
                      className={cn(
                        "w-full text-left p-4 transition-colors cursor-pointer space-y-2.5",
                        isSelected
                          ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/15 border-l-4 border-l-[#5B8267]"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-[#e2ede5] text-[#395342] dark:bg-[#27372e] dark:text-[#c7dccd] ring-1 ring-[#a3c4ad] dark:ring-[#7da78c]/65 font-bold text-[11px] flex items-center justify-center shrink-0">
                            {getUserInitials(member?.user?.fullName)}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-xs text-slate-900 dark:text-white truncate">
                              {member?.user?.fullName || "Thành viên"}
                            </div>
                            {member?.user?.email && (
                              <div className="text-[11px] text-slate-400 truncate">
                                {member.user.email}
                              </div>
                            )}
                          </div>
                        </div>

                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap shrink-0",
                            badge.className
                          )}
                        >
                          {badge.label}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        {member?.role && (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{
                                backgroundColor:
                                  member.role.themeColor || "#5B8267",
                              }}
                            />
                            <span>
                              {member.role.speakerName ||
                                member.role.japaneseName ||
                                "Vai diễn"}
                            </span>
                            {roleTotalLines != null && (
                              <span className="text-slate-400 font-normal">
                                ({roleTotalLines} câu)
                              </span>
                            )}
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2">
                        <span>Bắt đầu: {formatDateTime(attempt.startedAt)}</span>
                        {attempt.completedAt && (
                          <span>Xong: {formatDateTime(attempt.completedAt)}</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
            </div>
          )}
        </div>

        {/* Right Column: Selected Attempt Details & Missing Lines OR Members Table */}
        <div className="xl:col-span-8 min-w-0">
          {activeTab === "attempts" ? (
          <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            {!selectedAttemptSummary ? (
              <div className="p-12 text-center space-y-2">
                <FileAudio className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  Chọn một Attempt để xem chi tiết
                </p>
                <p className="text-xs text-slate-400">
                  Danh sách các câu đã thu âm, câu đã bỏ qua và câu bị thiếu (nếu Attempt bị hủy) sẽ hiển thị tại đây.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {/* Attempt Detail Header */}
                <div className="p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                          Chi tiết Attempt —{" "}
                          {selectedMember?.user?.fullName || "Thành viên"}
                        </h3>
                        <span
                          className={cn(
                            "px-2.5 py-0.5 rounded-full text-[11px] font-bold border",
                            getAttemptStatusBadge(selectedAttemptSummary.status)
                              .className
                          )}
                        >
                          {
                            getAttemptStatusBadge(selectedAttemptSummary.status)
                              .label
                          }
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 flex flex-wrap gap-x-4 gap-y-1">
                        <span>
                          Bắt đầu:{" "}
                          {formatDateTime(selectedAttemptSummary.startedAt)}
                        </span>
                        {selectedAttemptSummary.completedAt && (
                          <span>
                            Hoàn thành:{" "}
                            {formatDateTime(selectedAttemptSummary.completedAt)}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* isSkipped Filter */}
                    <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-[#0e161e] p-1 rounded-xl shrink-0">
                      {(
                        [
                          { value: "all", label: "Tất cả" },
                          { value: "recorded", label: "Đã thu âm" },
                          { value: "skipped", label: "Đã bỏ qua" },
                        ] as { value: SkippedFilter; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setSkippedFilter(opt.value);
                            setDetailPage(1);
                          }}
                          className={cn(
                            "px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                            skippedFilter === opt.value
                              ? "bg-white dark:bg-[#151f28] text-[#5B8267] dark:text-[#b5dec0] shadow-2xs"
                              : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Attempt Details Body */}
                <div className="p-5 space-y-5">
                  <CuratorAttemptVideoPanel
                    video={videoDetail}
                    isLoadingMedia={isLoadingMedia}
                    materialRange={materialRange}
                    playbackSteps={playbackSteps}
                    activeStepId={activeStepId}
                    playbackMode={playbackMode}
                    activeCaption={activeCaption}
                    videoRef={videoRef}
                    onPlaySequence={handlePlayFullAttemptSynced}
                    onStopPlayback={stopSyncedPlayback}
                    onWatchOriginalIndependent={handleWatchOriginalIndependent}
                    onPlaybackStopped={() => {
                      if (playbackModeRef.current === "original") {
                        setPlaybackMode("idle");
                        setActiveStepId(null);
                        setActiveCaption("");
                      }
                    }}
                  />

                  {isLoadingAttemptView ? (
                    <div className="space-y-3 animate-pulse">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <div
                          key={i}
                          className="h-20 rounded-xl bg-slate-100 dark:bg-slate-800/70"
                        />
                      ))}
                    </div>
                  ) : attemptViewError ? (
                    <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 p-4 flex items-center gap-2.5 text-xs text-rose-700 dark:text-rose-300">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{attemptViewError}</span>
                    </div>
                  ) : (
                    <>
                      {/* Assessment Overview Card */}
                      {activeAssessment && (
                        <div className="rounded-xl border border-[#5B8267]/25 bg-[#5B8267]/5 dark:bg-[#5B8267]/10 p-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#5B8267] text-white">
                                <Award className="w-3.5 h-3.5" />
                                <span>
                                  {getAssessmentTypeLabel(activeAssessment.type)}
                                </span>
                              </span>
                              {isNum(activeAssessment.overallScore) && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white tabular-nums">
                                  Tổng quan: {round1(activeAssessment.overallScore)} / 100
                                </span>
                              )}
                              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                {formatDateTime(activeAssessment.createdAt)}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 flex-wrap">
                              {assessmentsList.length > 1 && (
                                <div className="flex items-center gap-1 bg-white dark:bg-[#151f28] p-1 rounded-lg border border-slate-200 dark:border-slate-700">
                                  {assessmentsList.map((asm, i) => {
                                    const isActive = isSameId(
                                      asm.id,
                                      activeAssessment.id
                                    );
                                    return (
                                      <button
                                        key={asm.id}
                                        type="button"
                                        onClick={() => setSelectedAssessmentId(asm.id)}
                                        className={cn(
                                          "px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer",
                                          isActive
                                            ? "bg-[#5B8267] text-white"
                                            : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                                        )}
                                      >
                                        Lần {i + 1} ({asm.type === "CuratorReevaluation" ? "Curator" : "AI"})
                                      </button>
                                    );
                                  })}
                                </div>
                              )}

                              {canReevaluate ? (
                                !isReevaluating && (
                                  <button
                                    type="button"
                                    onClick={startReevaluation}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#5B8267] hover:bg-[#476952] text-white shadow-2xs transition-colors cursor-pointer"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                    <span>Đánh giá lại (Curator)</span>
                                  </button>
                                )
                              ) : assessmentsList.length >= 2 ? (
                                <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400">
                                  Đã đạt tối đa 2 lần đánh giá
                                </span>
                              ) : (
                                assessmentsList.length > 0 && (
                                  <button
                                    type="button"
                                    disabled
                                    title="Chưa có báo cáo yêu cầu chấm lại từ người học"
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800/70 text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700 cursor-not-allowed opacity-70"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                    <span>Đánh giá lại (Curator)</span>
                                  </button>
                                )
                              )}
                            </div>
                          </div>

                          {isReevaluating ? (
                            <div className="rounded-xl bg-white dark:bg-[#151f28] border border-[#5B8267]/30 p-3.5 space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-bold text-slate-900 dark:text-white">
                                  Tạo đánh giá lại của Giảng viên (CuratorReevaluation)
                                </span>
                                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                  Các câu không chỉnh sửa sẽ giữ nguyên từ lần đánh giá trước
                                </span>
                              </div>

                              <div className="space-y-1.5">
                                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                                  Nhận xét tổng quan <span className="text-rose-500">*</span>
                                </label>
                                <textarea
                                  rows={3}
                                  value={reevalOverallFeedback}
                                  onChange={(e) =>
                                    setReevalOverallFeedback(e.target.value)
                                  }
                                  placeholder="Nhập nhận xét tổng quan cho lượt luyện tập của học viên..."
                                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
                                />
                              </div>

                              {reevalError && (
                                <div className="rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 px-3 py-2 flex items-center gap-2 text-xs text-rose-700 dark:text-rose-300">
                                  <AlertCircle className="w-4 h-4 shrink-0" />
                                  <span>{reevalError}</span>
                                </div>
                              )}

                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  disabled={isSubmittingReeval}
                                  onClick={() => {
                                    setIsReevaluating(false);
                                    setReevalError(null);
                                  }}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  <span>Huỷ</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isSubmittingReeval}
                                  onClick={handleSubmitReevaluation}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#5B8267] hover:bg-[#476952] text-white disabled:opacity-50 transition-colors shadow-2xs cursor-pointer"
                                >
                                  {isSubmittingReeval ? (
                                    <>
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      <span>Đang lưu...</span>
                                    </>
                                  ) : (
                                    <>
                                      <Save className="w-3.5 h-3.5" />
                                      <span>Lưu đánh giá lại</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          ) : (
                            activeAssessment.overallFeedback && (
                              <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed bg-white/70 dark:bg-[#151f28]/70 rounded-lg p-3 border border-slate-200/70 dark:border-slate-800">
                                <strong className="text-slate-900 dark:text-white">
                                  Nhận xét tổng quan:{" "}
                                </strong>
                                {activeAssessment.overallFeedback}
                              </p>
                            )
                          )}
                        </div>
                      )}

                      {/* Missing Lines Warning (when attempt cancelled) */}
                      {missingLines.length > 0 && (
                        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900/50 p-4 space-y-3">
                          <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
                            <AlertTriangle className="w-4 h-4 shrink-0" />
                            <h4 className="text-xs font-bold">
                              Các câu thoại chưa hoàn tất do hủy Attempt (
                              {missingLines.length} câu)
                            </h4>
                          </div>

                          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                            {missingLines.map((line) => (
                              <div
                                key={line.roleLineId}
                                className="rounded-lg bg-white/80 dark:bg-[#0e161e] border border-amber-200/70 dark:border-amber-900/40 p-2.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                              >
                                <div className="space-y-0.5 min-w-0">
                                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                                    #{line.sortOrder}{" "}
                                    {line.text || "(Không có nội dung thoại)"}
                                  </div>
                                </div>
                                <span className="text-[11px] font-mono text-amber-700 dark:text-amber-300 whitespace-nowrap shrink-0">
                                  {line.startTime} → {line.endTime}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Attempt Details List */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Chi tiết từng câu (
                            {attemptView?.details?.totalCount ??
                              detailItems.length}
                            )
                          </h4>
                        </div>

                        {detailItems.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-8 text-center text-xs text-slate-400">
                            Không có câu ghi âm hoặc câu bỏ qua nào khớp bộ lọc.
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {detailItems.map((detail, idx) => {
                              const itemIndex =
                                (detailPage - 1) * detailPageSize + idx + 1;
                              const matchedLine = detail.roleLineId
                                ? roleLineMap.get(
                                    String(detail.roleLineId).toLowerCase()
                                  )
                                : undefined;
                              const lineStartSec = matchedLine
                                ? parseShadowingSeconds(matchedLine.startTime)
                                : null;
                              const lineEndSec = matchedLine
                                ? Math.max(
                                    (lineStartSec ?? 0) + 0.1,
                                    parseShadowingSeconds(matchedLine.endTime)
                                  )
                                : null;
                              const resolvedAudioUrl = resolvePlaybackMediaUrl(
                                detail.audioUrl || detail.audioKey
                              );
                              const isActiveLinePlayback = isSameId(
                                activeStepId,
                                detail.id
                              );
                              const matchedAssessmentDetail =
                                assessmentDetailMap.get(
                                  String(detail.id).toLowerCase()
                                );
                              const detailScores = matchedAssessmentDetail
                                ? getAssessmentDisplayScores(
                                    matchedAssessmentDetail
                                  )
                                : null;
                              const isAssessmentExpanded = Boolean(
                                expandedAssessmentDetailIds[detail.id]
                              );

                              return (
                                <div
                                  key={detail.id}
                                  className={cn(
                                    "rounded-xl border bg-slate-50/70 dark:bg-[#0e161e] p-4 space-y-3 transition-all",
                                    isActiveLinePlayback
                                      ? "border-[#5B8267] ring-1 ring-[#5B8267]/30 bg-[#5B8267]/5 dark:bg-[#5B8267]/10"
                                      : "border-slate-200 dark:border-slate-800"
                                  )}
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="w-6 h-6 rounded-lg bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] text-xs font-bold flex items-center justify-center">
                                        {matchedLine?.sortOrder ?? itemIndex}
                                      </span>
                                      {detail.isSkipped ? (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                                          <SkipForward className="w-3 h-3" />
                                          <span>Đã bỏ qua</span>
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45">
                                          <Volume2 className="w-3 h-3" />
                                          <span>Đã thu âm</span>
                                        </span>
                                      )}
                                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                        Thời lượng:{" "}
                                        <strong className="text-slate-700 dark:text-slate-200">
                                          {formatDurationMs(detail.durationMs)}
                                        </strong>
                                      </span>
                                      {lineStartSec !== null &&
                                        lineEndSec !== null && (
                                          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded-md bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700">
                                            {formatPlaybackSeconds(
                                              lineStartSec
                                            )}{" "}
                                            →{" "}
                                            {formatPlaybackSeconds(lineEndSec)}
                                          </span>
                                        )}

                                      {detailScores &&
                                        isNum(detailScores.totalScore) && (
                                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45 tabular-nums">
                                            <Sparkles className="w-3 h-3" />
                                            <span>
                                              {detailScores.totalScore} / 100
                                            </span>
                                          </span>
                                        )}
                                    </div>

                                    <span className="text-[11px] text-slate-400">
                                      Nộp lúc:{" "}
                                      {formatDateTime(detail.submittedAt)}
                                    </span>
                                  </div>

                                  {matchedLine?.text && (
                                    <div className="rounded-lg bg-white/90 dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 px-3 py-2 text-xs font-japanese font-semibold text-slate-800 dark:text-slate-100">
                                      {matchedLine.text}
                                    </div>
                                  )}

                                  {matchedLine && videoDetail && (
                                    <div className="flex flex-wrap items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (
                                            isActiveLinePlayback &&
                                            playbackMode === "original"
                                          ) {
                                            stopSyncedPlayback();
                                          } else {
                                            void handlePlayOriginalLine(
                                              detail.id,
                                              matchedLine
                                            );
                                          }
                                        }}
                                        className={cn(
                                          "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer",
                                          isActiveLinePlayback &&
                                            playbackMode === "original"
                                            ? "bg-sky-600 text-white border-sky-600"
                                            : "bg-white dark:bg-[#151f28] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-500 hover:text-sky-600"
                                        )}
                                        title="Xem đoạn video gốc (có âm thanh gốc) của câu này để đối chiếu"
                                      >
                                        {isActiveLinePlayback &&
                                        playbackMode === "original" ? (
                                          <>
                                            <Square className="w-3 h-3 fill-current" />
                                            <span>Dừng video gốc</span>
                                          </>
                                        ) : (
                                          <>
                                            <Play className="w-3 h-3 fill-current" />
                                            <span>Xem video gốc</span>
                                          </>
                                        )}
                                      </button>

                                      {!detail.isSkipped && resolvedAudioUrl && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            if (
                                              isActiveLinePlayback &&
                                              playbackMode === "learner_synced"
                                            ) {
                                              stopSyncedPlayback();
                                            } else {
                                              void handlePlaySyncedLearnerLine(
                                                detail,
                                                matchedLine,
                                                resolvedAudioUrl
                                              );
                                            }
                                          }}
                                          className={cn(
                                            "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer",
                                            isActiveLinePlayback &&
                                              playbackMode === "learner_synced"
                                              ? "bg-rose-600 text-white border-rose-600"
                                              : "bg-[#5B8267]/12 dark:bg-[#5B8267]/25 border-[#5B8267]/30 text-[#3d654a] dark:text-[#b5dec0] hover:bg-[#5B8267] hover:text-white"
                                          )}
                                          title="Phát đồng bộ hình ảnh video (tắt tiếng gốc) cùng giọng thu âm của học viên"
                                        >
                                          {isActiveLinePlayback &&
                                          playbackMode === "learner_synced" ? (
                                            <>
                                              <Square className="w-3 h-3 fill-current" />
                                              <span>Dừng đối chiếu</span>
                                            </>
                                          ) : (
                                            <>
                                              <Video className="w-3 h-3" />
                                              <span>Video + Audio học viên</span>
                                            </>
                                          )}
                                        </button>
                                      )}
                                    </div>
                                  )}

                                  {!detail.isSkipped && resolvedAudioUrl ? (
                                    <audio
                                      controls
                                      preload="none"
                                      src={resolvedAudioUrl}
                                      onPlay={stopSyncedPlayback}
                                      className="w-full h-9"
                                    />
                                  ) : !detail.isSkipped ? (
                                    <div className="text-[11px] text-slate-400 italic">
                                      Không có URL phát âm thanh cho bản thu này.
                                    </div>
                                  ) : null}

                                  {matchedAssessmentDetail && (
                                    <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 space-y-2.5">
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                                          {isNum(detailScores?.accuracyScore) && (
                                            <span className="px-2 py-0.5 rounded-md bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 tabular-nums">
                                              Độ chính xác:{" "}
                                              <strong>
                                                {detailScores.accuracyScore}
                                              </strong>
                                            </span>
                                          )}
                                          {isNum(detailScores?.pitchScore) && (
                                            <span className="px-2 py-0.5 rounded-md bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 tabular-nums">
                                              Cao độ:{" "}
                                              <strong>
                                                {detailScores.pitchScore}
                                              </strong>
                                            </span>
                                          )}
                                        </div>

                                        <button
                                          type="button"
                                          onClick={() =>
                                            setExpandedAssessmentDetailIds(
                                              (prev) => ({
                                                ...prev,
                                                [detail.id]:
                                                  !prev[detail.id],
                                              })
                                            )
                                          }
                                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 text-[#5B8267] dark:text-[#b5dec0] hover:bg-[#5B8267]/5 transition-colors cursor-pointer"
                                        >
                                          <span>
                                            {isAssessmentExpanded
                                              ? "Ẩn chi tiết đánh giá"
                                              : "Xem chi tiết đánh giá"}
                                          </span>
                                          {isAssessmentExpanded ? (
                                            <ChevronUp className="w-3.5 h-3.5" />
                                          ) : (
                                            <ChevronDown className="w-3.5 h-3.5" />
                                          )}
                                        </button>
                                      </div>

                                      {isReevaluating && !detail.isSkipped && (
                                        <div className="rounded-xl bg-white dark:bg-[#151f28] border border-amber-500/35 p-3 space-y-2.5">
                                          {(() => {
                                            const draft = reevalDetailsDraft[
                                              detail.id
                                            ] ?? {
                                              included: false,
                                              accuracyScore:
                                                detailScores?.accuracyScore != null
                                                  ? String(
                                                      detailScores.accuracyScore
                                                    )
                                                  : "",
                                              pitchSimilarityScore:
                                                detailScores?.pitchScore != null
                                                  ? String(
                                                      detailScores.pitchScore
                                                    )
                                                  : "",
                                              feedback:
                                                matchedAssessmentDetail.feedback ||
                                                "",
                                            };

                                            return (
                                              <>
                                                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer select-none">
                                                  <input
                                                    type="checkbox"
                                                    checked={draft.included}
                                                    onChange={(e) =>
                                                      updateReevalDetailDraft(
                                                        detail.id,
                                                        {
                                                          included:
                                                            e.target.checked,
                                                        },
                                                        matchedAssessmentDetail
                                                      )
                                                    }
                                                    className="w-3.5 h-3.5 rounded border-slate-300 text-[#5B8267] focus:ring-[#5B8267]"
                                                  />
                                                  <span>
                                                    Chỉnh sửa điểm &amp; nhận xét câu này
                                                  </span>
                                                </label>

                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                                  <div className="space-y-1">
                                                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                                      Độ chính xác (0–100) *
                                                    </label>
                                                    <input
                                                      type="number"
                                                      min={0}
                                                      max={100}
                                                      step="0.1"
                                                      value={draft.accuracyScore}
                                                      onChange={(e) =>
                                                        updateReevalDetailDraft(
                                                          detail.id,
                                                          {
                                                            included: true,
                                                            accuracyScore:
                                                              e.target.value,
                                                          },
                                                          matchedAssessmentDetail
                                                        )
                                                      }
                                                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
                                                    />
                                                  </div>

                                                  <div className="space-y-1">
                                                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                                      Độ giống cao độ (0–100)
                                                    </label>
                                                    <input
                                                      type="number"
                                                      min={0}
                                                      max={100}
                                                      step="0.1"
                                                      value={
                                                        draft.pitchSimilarityScore
                                                      }
                                                      onChange={(e) =>
                                                        updateReevalDetailDraft(
                                                          detail.id,
                                                          {
                                                            included: true,
                                                            pitchSimilarityScore:
                                                              e.target.value,
                                                          },
                                                          matchedAssessmentDetail
                                                        )
                                                      }
                                                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
                                                    />
                                                  </div>
                                                </div>

                                                <div className="space-y-1">
                                                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                                    Nhận xét câu thoại{" "}
                                                    {draft.included ? "*" : "(bắt buộc nếu chọn chỉnh sửa)"}
                                                  </label>
                                                  <textarea
                                                    rows={2}
                                                    value={draft.feedback}
                                                    onChange={(e) =>
                                                      updateReevalDetailDraft(
                                                        detail.id,
                                                        {
                                                          included: true,
                                                          feedback:
                                                            e.target.value,
                                                        },
                                                        matchedAssessmentDetail
                                                      )
                                                    }
                                                    placeholder="Nhập nhận xét chi tiết cho câu thu âm này..."
                                                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
                                                  />
                                                </div>
                                              </>
                                            );
                                          })()}
                                        </div>
                                      )}

                                      {isAssessmentExpanded && (
                                        <AssessmentDetailCard
                                          ad={matchedAssessmentDetail}
                                        />
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Details Pagination */}
                      {attemptView?.details &&
                        attemptView.details.totalPages > 1 && (
                          <div className="pt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                            <span>
                              Trang{" "}
                              <strong>{attemptView.details.pageNumber}</strong>{" "}
                              /{" "}
                              <strong>{attemptView.details.totalPages}</strong>
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={!attemptView.details.hasPreviousPage}
                                onClick={() =>
                                  setDetailPage((p) => Math.max(1, p - 1))
                                }
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] font-semibold disabled:opacity-40 cursor-pointer"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" />
                                <span>Trước</span>
                              </button>
                              <button
                                type="button"
                                disabled={!attemptView.details.hasNextPage}
                                onClick={() => setDetailPage((p) => p + 1)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] font-semibold disabled:opacity-40 cursor-pointer"
                              >
                                <span>Sau</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
          ) : (
          /* Tab 2: Members & Roles */
          <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Thành viên trong phòng ({members.length})
            </h2>
          </div>

          {members.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              Chưa có thành viên nào trong phòng này.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0e161e]/60 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4">Thành viên</th>
                    <th className="py-3 px-4">Hình thức tham gia</th>
                    <th className="py-3 px-4">Vai diễn đã chọn</th>
                    <th className="py-3 px-4">Trạng thái Attempt</th>
                    <th className="py-3 px-4">Thời gian vào phòng</th>
                    <th className="py-3 px-4 text-right">Xem Attempt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                  {members.map((member) => {
                    const memberAttempt = attempts.find(
                      (a) =>
                        isSameId(a.memberId, member.id) ||
                        isSameId(a.memberId, member.user?.id)
                    );
                    const attemptBadge = memberAttempt
                      ? getAttemptStatusBadge(memberAttempt.status)
                      : null;

                    return (
                      <tr
                        key={member.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-[#e2ede5] text-[#395342] dark:bg-[#27372e] dark:text-[#c7dccd] ring-1 ring-[#a3c4ad] dark:ring-[#7da78c]/65 font-bold text-[11px] flex items-center justify-center shrink-0">
                              {getUserInitials(member.user?.fullName)}
                            </div>
                            <div>
                              <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                <span>
                                  {member.user?.fullName || "Thành viên"}
                                </span>
                                {String(member.joinType || "").toLowerCase() ===
                                  "host" && (
                                  <Crown className="w-3.5 h-3.5 text-amber-500" />
                                )}
                              </div>
                              {member.user?.email && (
                                <div className="text-[11px] text-slate-400">
                                  {member.user.email}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            <UserCheck className="w-3 h-3" />
                            <span>{getJoinTypeLabel(member.joinType)}</span>
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          {member.role ? (
                            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{
                                  backgroundColor:
                                    member.role.themeColor || "#5B8267",
                                }}
                              />
                              <span className="font-semibold text-slate-800 dark:text-slate-200">
                                {member.role.speakerName ||
                                  member.role.japaneseName ||
                                  "Vai diễn"}
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">
                              Chưa chọn vai
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          {attemptBadge ? (
                            <span
                              className={cn(
                                "px-2.5 py-0.5 rounded-full text-[11px] font-bold border",
                                attemptBadge.className
                              )}
                            >
                              {attemptBadge.label}
                            </span>
                          ) : (
                            <span className="text-slate-400">Chưa có Attempt</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {formatDateTime(member.joinedAt)}
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          {memberAttempt ? (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedAttemptId(memberAttempt.id);
                                setDetailPage(1);
                                setActiveTab("attempts");
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#5B8267]/12 text-[#3d654a] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45 hover:bg-[#5B8267] hover:text-white transition-colors cursor-pointer"
                            >
                              <FileAudio className="w-3.5 h-3.5" />
                              <span>Xem Attempt</span>
                            </button>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          </div>
          )}
        </div>
      </div>
    </div>
  );
}
