"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2, AlertCircle, ListOrdered, FileText } from "lucide-react";
import toast from "react-hot-toast";
import { HubConnectionBuilder, HubConnection, HubConnectionState } from "@microsoft/signalr";

import {
  ShadowingSessionDto,
  ShadowingSessionMemberDto,
  SessionRoleDto,
  SessionProgressLineDto,
  ShadowingSessionOverviewDto,
} from "@/types/shadowing-session";
import { ShadowingRoleLineDto } from "@/types/shadowing";
import { VideoDetailDto, TranscriptSegmentLearningDto } from "@/types/video";
import { SpeakerDto } from "@/types/speaker";
import { AttemptSummaryDto } from "@/types/shadowing-attempt";

import { shadowingSessionApi } from "@/api/shadowing-session.api";
import { shadowingMemberApi } from "@/api/shadowing-member.api";
import { shadowingAttemptApi } from "@/api/shadowing-attempt.api";
import { shadowingInvitationApi } from "@/api/shadowing-invitation.api";
import { videoApi } from "@/api/video.api";
import { speakerApi } from "@/api/speaker.api";
import { profileApi } from "@/api/profile.api";
import { getAccessToken, API_BASE_URL } from "@/api/axios-client";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  PendingSessionInvitation,
  markInvitationResponded,
  reconcilePendingInvitations,
  removeStoredInvitation,
  saveCreatedInvitations,
  updateStoredInvitation,
} from "@/lib/shadowing-invitations";

import {
  parseSeconds,
  parseJwt,
  isSameId,
  normalizeState,
  buildTimelineItems,
  getLeadInItems,
  getItemStepInfo,
  getLineStepInfo,
  resolveAudioUrl,
  parseServerTimestampMs,
  resolveMemberAttemptId,
  computeMemberSkipTracking,
  PlayStepInfo,
  TimelineItem,
} from "@/components/shadowing/room/room-utils";

import {
  RoomHeader,
  RoomVideoSync,
  RoomVideoRef,
  RoomTranscriptSync,
  RoomTimelineLines,
  RoomPracticeConsole,
  RoomRankingChart,
  useSessionAssessments,
  RoleSelectionModal,
  SessionCompletionModal,
} from "@/components/shadowing/room";

export default function ShadowingRoomPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionId = params.sessionId as string;
  const requestedAttemptId = searchParams.get("attemptId")?.trim() || null;

  // Authentication & Identity (initialized synchronously from token if present)
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    const token = getAccessToken();
    if (!token) return null;
    const decoded = parseJwt(token);
    return (
      decoded?.sub ||
      decoded?.nameid ||
      decoded?.uid ||
      decoded?.userId ||
      decoded?.["http://schemas.xmlsoap.org/ws/2005/08/identity/claims/nameidentifier"] ||
      null
    );
  });

  const [currentUserEmail, setCurrentUserEmail] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    const token = getAccessToken();
    if (!token) return null;
    const decoded = parseJwt(token);
    return (
      decoded?.email ||
      decoded?.["http://schemas.xmlsoap.org/ws/2005/08/identity/claims/emailaddress"] ||
      null
    );
  });

  // Core Room States
  const [session, setSession] = useState<ShadowingSessionDto | null>(null);
  const [members, setMembers] = useState<ShadowingSessionMemberDto[]>([]);
  const [pendingInvitations, setPendingInvitations] = useState<PendingSessionInvitation[]>([]);
  const [roles, setRoles] = useState<SessionRoleDto[]>([]);
  const [roleLines, setRoleLines] = useState<ShadowingRoleLineDto[]>([]);
  const [video, setVideo] = useState<VideoDetailDto | null>(null);
  const [segments, setSegments] = useState<TranscriptSegmentLearningDto[]>([]);
  const [materialRange, setMaterialRange] = useState<{ start: number; end: number } | null>(null);

  // Progress & Attempt States
  const [progressMap, setProgressMap] = useState<Map<string, SessionProgressLineDto>>(new Map());
  const [overview, setOverview] = useState<ShadowingSessionOverviewDto | null>(null);
  const [attempt, setAttempt] = useState<AttemptSummaryDto | null>(null);
  const [allAttempts, setAllAttempts] = useState<AttemptSummaryDto[]>([]);

  // Realtime Status
  const [hubStatus, setHubStatus] = useState<"connected" | "reconnecting" | "disconnected" | "error">(
    "disconnected"
  );

  // UI & Playback Settings
  const [videoTime, setVideoTime] = useState<number>(0);
  const autoSeek = true;
  const [autoPlayLeadIn, setAutoPlayLeadIn] = useState<boolean>(true);
  const [playbackText, setPlaybackText] = useState<string>("");
  const [activeScriptTab, setActiveScriptTab] = useState<"timeline" | "transcript">("timeline");
  const [timelineFilterMode, setTimelineFilterMode] = useState<string>("all");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isStarting, setIsStarting] = useState<boolean>(false);
  const [isRoleSelectionOpen, setIsRoleSelectionOpen] = useState<boolean>(false);
  const [isCompletionModalOpen, setIsCompletionModalOpen] = useState<boolean>(false);
  const [isPlayingGroupDub, setIsPlayingGroupDub] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [turnStartedAtMs, setTurnStartedAtMs] = useState<number | null>(null);
  const [reachedLineId, setReachedLineId] = useState<string | null>(null);
  const prevDialogueCompletedRef = useRef<boolean | null>(null);
  const turnTrackingRef = useRef<{ lineId: string | null; startedAtMs: number }>({
    lineId: null,
    startedAtMs: 0,
  });

  // References
  const videoRef = useRef<RoomVideoRef | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const activeCancelStepRef = useRef<(() => void) | null>(null);
  const playerTokenRef = useRef<number>(0);
  const hubConnRef = useRef<HubConnection | null>(null);
  const leadInDoneForLineRef = useRef<string | null>(null);
  const autoSamplePlayedForLineRef = useRef<string | null>(null);
  const reachedLineIdRef = useRef<string | null>(null);
  const isAutoPlayingToLineRef = useRef<boolean>(false);
  const broadcastRef = useRef<BroadcastChannel | null>(null);
  const hasAutoOpenedRoleModalRef = useRef<boolean>(false);
  const prevMembersSnapshotRef = useRef<ShadowingSessionMemberDto[]>([]);
  const hasMembersSnapshotRef = useRef<boolean>(false);
  const notifiedRejectedInvIdsRef = useRef<Set<string>>(new Set());
  const pendingInvitationsRef = useRef<PendingSessionInvitation[]>([]);
  const currentUserIdRef = useRef<string | null>(currentUserId);
  const currentUserEmailRef = useRef<string | null>(currentUserEmail);
  const sessionHostIdRef = useRef<string | null>(null);
  const wasMemberInRoomRef = useRef<boolean>(false);
  const myMemberIdRef = useRef<string | null>(null);
  const hasBeenEjectedRef = useRef<boolean>(false);

  currentUserIdRef.current = currentUserId;
  currentUserEmailRef.current = currentUserEmail;
  sessionHostIdRef.current = session?.host?.id || null;

  useEffect(() => {
    pendingInvitationsRef.current = pendingInvitations;
  }, [pendingInvitations]);

  const notifyInvitationRejected = useCallback(
    (invitationId?: string | null, fallbackName?: string | null) => {
      const normalizedInvId = invitationId ? invitationId.toLowerCase().trim() : "";
      if (normalizedInvId) {
        if (notifiedRejectedInvIdsRef.current.has(normalizedInvId)) {
          return;
        }
        notifiedRejectedInvIdsRef.current.add(normalizedInvId);
      }

      const matchedPending = normalizedInvId
        ? pendingInvitationsRef.current.find((inv) =>
          isSameId(inv.id, normalizedInvId)
        )
        : undefined;
      const who =
        matchedPending?.learnerName ||
        matchedPending?.email ||
        fallbackName ||
        "Một người học";

      toast(`${who} đã từ chối lời mời vào phòng`, { icon: "🚫" });
    },
    []
  );

  const syncMemberAndInvitationNotifications = useCallback(
    (sess: ShadowingSessionDto, isInitialLoad: boolean) => {
      const nextMembers = sess.members || [];
      if (isInitialLoad || !hasMembersSnapshotRef.current) {
        prevMembersSnapshotRef.current = nextMembers;
        hasMembersSnapshotRef.current = true;
        if (Array.isArray(sess.invitations)) {
          sess.invitations.forEach((inv) => {
            const st = String(inv.status || "").toLowerCase().trim();
            if ((st === "rejected" || st === "declined") && inv.id) {
              notifiedRejectedInvIdsRef.current.add(inv.id.toLowerCase().trim());
            }
          });
        }
        return;
      }

      const prevMembers = prevMembersSnapshotRef.current;
      const isExistingMember = (
        list: ShadowingSessionMemberDto[],
        target: ShadowingSessionMemberDto
      ) =>
        list.some(
          (m) =>
            isSameId(m.id, target.id) ||
            (target.user?.id && m.user?.id && isSameId(m.user.id, target.user.id))
        );

      nextMembers.forEach((m) => {
        if (!isExistingMember(prevMembers, m) && !isSameId(m.user?.id, currentUserId)) {
          const who = m.user?.fullName || m.user?.email || "Một người học";
          toast.success(`${who} đã vào phòng`);
        }
      });

      prevMembersSnapshotRef.current = nextMembers;

      if (Array.isArray(sess.invitations)) {
        sess.invitations.forEach((inv) => {
          const st = String(inv.status || "").toLowerCase().trim();
          if (st === "rejected" || st === "declined") {
            const rawInv = inv as unknown as Record<string, unknown>;
            const fallback =
              (typeof rawInv.learnerName === "string" && rawInv.learnerName) ||
              (typeof rawInv.email === "string" && rawInv.email) ||
              null;
            notifyInvitationRejected(inv.id, fallback);
          }
        });
      }
    },
    [currentUserId, notifyInvitationRejected]
  );

  const notifyInvitationRejectedRef = useRef(notifyInvitationRejected);
  useEffect(() => {
    notifyInvitationRejectedRef.current = notifyInvitationRejected;
  }, [notifyInvitationRejected]);

  const syncMemberAndInvitationNotificationsRef = useRef(
    syncMemberAndInvitationNotifications
  );
  useEffect(() => {
    syncMemberAndInvitationNotificationsRef.current =
      syncMemberAndInvitationNotifications;
  }, [syncMemberAndInvitationNotifications]);

  // Broadcast helper for zero-latency local cross-tab sync
  const broadcastAction = useCallback((actionType: string) => {
    try {
      if (broadcastRef.current) {
        broadcastRef.current.postMessage({ type: actionType, sessionId, timestamp: Date.now() });
      }
    } catch { }
  }, [sessionId]);

  // 1. Identify User
  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      router.push(`/login?redirect=/shadowing/${sessionId}`);
      return;
    }
    const decoded = parseJwt(token);
    const uid =
      decoded?.sub ||
      decoded?.nameid ||
      decoded?.uid ||
      decoded?.userId ||
      decoded?.["http://schemas.xmlsoap.org/ws/2005/08/identity/claims/nameidentifier"];
    const uemail =
      decoded?.email ||
      decoded?.["http://schemas.xmlsoap.org/ws/2005/08/identity/claims/emailaddress"];

    if (uid) setCurrentUserId(uid);
    if (uemail) setCurrentUserEmail(uemail);

    profileApi
      .getProfile()
      .then((res: any) => {
        if (res?.id) setCurrentUserId(res.id);
        if (res?.email) setCurrentUserEmail(res.email);
      })
      .catch(() => { });
  }, [sessionId, router]);

  useEffect(() => {
    if (!session) return;
    setPendingInvitations(
      reconcilePendingInvitations({
        sessionId,
        sessionInvitations: session.invitations,
        members,
      })
    );
  }, [sessionId, session, members]);

  // Stop any active audio/video playing
  const stopPlayer = useCallback(() => {
    playerTokenRef.current++;
    if (activeCancelStepRef.current) {
      const cancel = activeCancelStepRef.current;
      activeCancelStepRef.current = null;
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
      } catch { }
    }
    videoRef.current?.pause();
    videoRef.current?.setMuted(false);
    setIsPlayingGroupDub(false);
    setPlaybackText("");
  }, []);

  const ejectRemovedUser = useCallback(
    (message: string) => {
      if (hasBeenEjectedRef.current) return;
      hasBeenEjectedRef.current = true;
      stopPlayer();
      toast.error(message);
      router.replace("/shadowing");
    },
    [stopPlayer, router]
  );

  const ejectRemovedUserRef = useRef(ejectRemovedUser);
  useEffect(() => {
    ejectRemovedUserRef.current = ejectRemovedUser;
  }, [ejectRemovedUser]);

  // Play a single step (either audio URL or video segment)
  const playStep = useCallback(
    (step: PlayStepInfo, token: number): Promise<void> => {
      return new Promise<void>((resolve) => {
        if (token !== playerTokenRef.current) {
          resolve();
          return;
        }

        if (step.url) {
          const audio = new Audio(step.url);
          activeAudioRef.current = audio;
          let finished = false;
          const canFallbackToVideo =
            Boolean(step.fallbackToVideoOnError) &&
            step.start != null &&
            step.end != null &&
            step.end > step.start &&
            Boolean(videoRef.current);
          const hasVideoSegment =
            !step.keepVideoPaused &&
            step.start != null &&
            step.end != null &&
            step.end > step.start &&
            Boolean(videoRef.current);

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
            } catch { }
          };

          const done = () => {
            if (!finished) {
              finished = true;
              if (activeCancelStepRef.current === done) {
                activeCancelStepRef.current = null;
              }
              cleanupAudio();
              if (hasVideoSegment) {
                videoRef.current?.pause();
                videoRef.current?.setMuted(false);
              }
              resolve();
            }
          };

          const triggerFallbackOrError = () => {
            if (finished) return;
            if (token !== playerTokenRef.current) {
              done();
              return;
            }
            if (canFallbackToVideo && step.start != null && step.end != null && videoRef.current) {
              finished = true;
              if (activeCancelStepRef.current === done) {
                activeCancelStepRef.current = null;
              }
              cleanupAudio();
              videoRef.current.setMuted(false);
              videoRef.current.playSegment(step.start, step.end).then(resolve);
              return;
            }
            toast.error(`Không thể phát bản thu: ${step.label}`);
            done();
          };

          activeCancelStepRef.current = done;

          audio.onplay = () => {
            if (token !== playerTokenRef.current) {
              done();
              return;
            }
            if (hasVideoSegment && step.start != null && step.end != null) {
              videoRef.current?.setMuted(true);
              videoRef.current?.playUntil(step.start, step.end);
            }
          };
          audio.onended = done;
          audio.onpause = done;
          audio.onerror = triggerFallbackOrError;

          audio.play().catch(() => {
            triggerFallbackOrError();
          });
        } else if (step.start != null && step.end != null && videoRef.current) {
          videoRef.current.setMuted(false);
          videoRef.current.playSegment(step.start, step.end).then(resolve);
        } else {
          resolve();
        }
      });
    },
    []
  );

  // Play sequential steps (for lead-in or reviewing past lines)
  const runSequentialSteps = useCallback(
    async (steps: PlayStepInfo[]) => {
      stopPlayer();
      const currentToken = ++playerTokenRef.current;

      for (const step of steps) {
        if (currentToken !== playerTokenRef.current) return;
        setPlaybackText(`${step.who}: ${step.label}`);
        await playStep(step, currentToken);
      }

      if (currentToken === playerTokenRef.current) {
        setPlaybackText("");
      }
    },
    [stopPlayer, playStep]
  );

  // 2. Fetch Progress & Attempt State
  const loadState = useCallback(async (currentSession: ShadowingSessionDto, currentLines: ShadowingRoleLineDto[]) => {
    if (!currentSession || currentSession.status === "Cancelled") {
      return;
    }

    const token = getAccessToken();
    const decoded = token ? parseJwt(token) : null;
    const uid = currentUserId || decoded?.sub || decoded?.uid;

    const thisMember = (currentSession.members || []).find(
      (m) => isSameId(m.user?.id, uid)
    );
    const myMemberId = thisMember?.id;
    const myRoleId = thisMember?.shadowingRoleId || thisMember?.role?.id;

    if (currentSession.status !== "Scheduled") {
      try {
        // 2a. Fetch Attempts
        const attemptRes = await shadowingAttemptApi.getShadowingAttempts(sessionId);
        const fetchedAttempts = attemptRes.attempts || [];
        setAllAttempts(fetchedAttempts);

        let myAttempts = fetchedAttempts.filter((a) => {
          return (
            (myMemberId && isSameId(a.memberId, myMemberId)) ||
            (uid && isSameId(a.memberId, uid)) ||
            (myRoleId && isSameId(a.roleId, myRoleId))
          );
        });

        if (!myAttempts.length && fetchedAttempts.length > 0) {
          if (fetchedAttempts.length === 1) {
            myAttempts = fetchedAttempts;
          } else if (myRoleId) {
            const roleMatch = fetchedAttempts.find((a) => isSameId(a.roleId, myRoleId));
            if (roleMatch) myAttempts = [roleMatch];
          }
        }

        const requestedAttempt = requestedAttemptId
          ? fetchedAttempts.find((a) => isSameId(a.id, requestedAttemptId))
          : null;
        const activeAttempt =
          requestedAttempt ||
          myAttempts.find((a) => a.status === "InProgress") ||
          (myAttempts.length ? myAttempts[myAttempts.length - 1] : null);

        if (activeAttempt) {
          setAttempt(activeAttempt);
        }
      } catch (e: any) {
        console.warn("Lỗi tải thông tin lượt luyện tập:", e);
      }
    }

    try {
      // 2b. Fetch Progress
      let page = 1;
      let allProgressLines: SessionProgressLineDto[] = [];
      let ov: ShadowingSessionOverviewDto | null = null;

      while (page <= 50) {
        const progRes = await shadowingSessionApi.getShadowingSessionProgress(sessionId, {
          pageNumber: page,
          pageSize: 100,
        });

        ov = progRes.overview || ov;
        if (progRes.lines?.items) {
          allProgressLines = allProgressLines.concat(progRes.lines.items);
        }

        if (!progRes.lines?.hasNextPage) break;
        page++;
      }

      setOverview(ov);

      const map = new Map<string, SessionProgressLineDto>();
      allProgressLines.forEach((l) => {
        map.set(l.roleLineId, {
          ...l,
          state: normalizeState(l.state) as any,
        });
      });
      setProgressMap(map);

      // Re-sort roleLines according to session progress sortOrder
      setRoleLines((prevLines) => {
        const sorted = [...prevLines].sort((a, b) => {
          const sortA = map.get(a.id)?.sortOrder ?? a.sortOrder;
          const sortB = map.get(b.id)?.sortOrder ?? b.sortOrder;
          return sortA - sortB;
        });
        return sorted;
      });
    } catch (e: any) {
      console.warn("Lỗi tải tiến độ session:", e);
    }
  }, [sessionId, currentUserId, requestedAttemptId]);

  // 3. Main Data Fetcher
  const loadFullRoomData = useCallback(async () => {
    try {
      setIsLoading(true);
      setErrorMessage(null);

      // Fetch session
      const sess = await shadowingSessionApi.getShadowingSessionById(sessionId);
      sess.status = normalizeState(sess.status) as any;

      // Check auto-join for learners who enter the room
      const token = getAccessToken();
      const decoded = token ? parseJwt(token) : null;
      const uid = currentUserId || decoded?.sub || decoded?.uid;
      const uemail = currentUserEmail || decoded?.email || null;

      const isHostUser = isSameId(sess.host?.id, uid);
      const findMatchingMember = (list?: ShadowingSessionMemberDto[] | null) =>
        (list || []).find(
          (m) =>
            isSameId(m.user?.id, uid) ||
            (uemail &&
              m.user?.email &&
              m.user.email.toLowerCase() === uemail.toLowerCase())
        );

      let matchedSelf = findMatchingMember(sess.members);

      const targetStatusNorm = normalizeState(sess.status);
      if (targetStatusNorm === "Scheduled" || targetStatusNorm === "InProgress") {
        const mySessRes = await shadowingSessionApi
          .getMyShadowingSessions({ pageSize: 50 })
          .catch(() => null);
        const otherActiveSession = (mySessRes?.items || []).find((s) => {
          if (isSameId(s.id, sessionId)) return false;
          const st = normalizeState(s.status);
          if (st !== "Scheduled" && st !== "InProgress") return false;
          const isHostInOther = isSameId(s.host?.id, uid);
          const isMemInOther = Boolean(findMatchingMember(s.members));
          return isHostInOther || isMemInOther;
        });
        if (otherActiveSession) {
          throw new Error(
            `Bạn đang là thành viên của phòng "${otherActiveSession.title || "khác"}". Vui lòng rời hoặc hoàn thành phòng hiện tại trước khi vào phòng khác.`
          );
        }
      }

      if (!matchedSelf && !isHostUser && sess.status === "Scheduled") {
        try {
          await shadowingMemberApi.joinShadowingSession(sessionId);
          const freshSess = await shadowingSessionApi.getShadowingSessionById(sessionId);
          sess.members = freshSess.members;
          matchedSelf = findMatchingMember(sess.members);
          broadcastAction("MEMBER_JOINED");
        } catch (joinErr) {
          console.warn("Auto-join phòng thất bại:", joinErr);
        }
      }

      if (matchedSelf && !isHostUser) {
        wasMemberInRoomRef.current = true;
        myMemberIdRef.current = matchedSelf.id;
      }

      syncMemberAndInvitationNotificationsRef.current(sess, true);
      setSession(sess);
      setMembers(sess.members || []);

      const videoId = sess.material?.video?.id;
      if (!videoId) {
        throw new Error("Không tìm thấy thông tin video của bài tập này");
      }

      // Fetch Video detail & full Speaker metadata (avatarUrl + themeColor) alongside material lines
      const [vidDetail, videoSpeakersRes, allSpeakersRes] = await Promise.all([
        videoApi.getVideoById(videoId).catch(() => null),
        speakerApi.getVideoSpeakers(videoId).catch(() => [] as SpeakerDto[]),
        speakerApi.getSpeakers({ pageSize: 100 }).catch(() => null),
      ]);
      setVideo(vidDetail);

      const speakerById = new Map<string, SpeakerDto>();
      const speakerByName = new Map<string, SpeakerDto>();
      const allCandidateSpeakers: SpeakerDto[] = [
        ...(Array.isArray(allSpeakersRes?.items) ? allSpeakersRes.items : []),
        ...(Array.isArray(videoSpeakersRes) ? videoSpeakersRes : []),
      ];
      allCandidateSpeakers.forEach((sp) => {
        if (sp?.id) speakerById.set(String(sp.id).toLowerCase(), sp);
        if (sp?.name) speakerByName.set(sp.name.trim().toLowerCase(), sp);
      });

      // Fetch Material lines with auto-pagination
      let matPage = 1;
      let loadedRoles: SessionRoleDto[] = [];
      let loadedLines: ShadowingRoleLineDto[] = [];
      let startSegId: string | null = null;
      let endSegId: string | null = null;

      while (matPage <= 50) {
        const matRes = await shadowingSessionApi.getShadowingSessionMaterial(sessionId, {
          linePageNumber: matPage,
          linePageSize: 100,
        });

        if (matRes.roles && !loadedRoles.length) {
          loadedRoles = (matRes.roles || []).map((r) => {
            const spId = r.speakerId || (r.speaker as any)?.id || null;
            const spName = r.speaker?.name || null;
            const matchedSp =
              (spId ? speakerById.get(String(spId).toLowerCase()) : undefined) ||
              (spName ? speakerByName.get(spName.trim().toLowerCase()) : undefined);

            return {
              id: r.id,
              speakerId: spId,
              speakerName: spName || matchedSp?.name || `Vai #${r.sortOrder}`,
              japaneseName:
                (r.speaker as any)?.japaneseName || matchedSp?.japaneseName || null,
              avatarKey:
                (r.speaker as any)?.avatarKey || matchedSp?.avatarKey || null,
              avatarUrl:
                (r.speaker as any)?.avatarUrl || matchedSp?.avatarUrl || null,
              themeColor:
                (r.speaker as any)?.themeColor || matchedSp?.themeColor || null,
            };
          });
        }
        if (matRes.roleLines?.items) {
          loadedLines = loadedLines.concat(matRes.roleLines.items);
        }
        startSegId = matRes.startTranscriptSegmentId || startSegId;
        endSegId = matRes.endTranscriptSegmentId || endSegId;

        if (!matRes.roleLines?.hasNextPage) break;
        matPage++;
      }

      loadedLines.sort((a, b) => a.sortOrder - b.sortOrder);
      setRoles(loadedRoles);
      setRoleLines(loadedLines);

      // Fetch all transcript segments
      let segPage = 1;
      let allSegments: TranscriptSegmentLearningDto[] = [];
      while (segPage <= 20) {
        const segRes = await videoApi.getTranscriptLearning(videoId, {
          pageNumber: segPage,
          pageSize: 100,
        });
        if (segRes.items) {
          allSegments = allSegments.concat(segRes.items);
        }
        if (!segRes.hasNextPage) break;
        segPage++;
      }

      allSegments.sort((a, b) => a.sequence - b.sequence);

      // Slice transcript segments to material boundaries
      const startIdx = allSegments.findIndex((s) => s.id === startSegId);
      const endIdx = allSegments.findIndex((s) => s.id === endSegId);
      const boundedSegs =
        startIdx >= 0 && endIdx >= startIdx
          ? allSegments.slice(startIdx, endIdx + 1)
          : allSegments;

      setSegments(boundedSegs);

      if (boundedSegs.length > 0) {
        setMaterialRange({
          start: parseSeconds(boundedSegs[0].startTime),
          end: parseSeconds(boundedSegs[boundedSegs.length - 1].endTime),
        });
      }

      // Load progress & attempt
      await loadState(sess, loadedLines);
    } catch (err: unknown) {
      console.error("Lỗi khi tải phòng luyện tập:", err);
      setErrorMessage(
        getApiErrorMessage(err, "Không thể tải dữ liệu phòng luyện tập. Vui lòng thử lại.")
      );
    } finally {
      setIsLoading(false);
    }
  }, [sessionId, loadState]);

  // Initial load
  useEffect(() => {
    if (sessionId) {
      loadFullRoomData();
    }
  }, [sessionId, loadFullRoomData]);

  const roleLinesRef = useRef<ShadowingRoleLineDto[]>([]);
  useEffect(() => {
    roleLinesRef.current = roleLines;
  }, [roleLines]);

  // Refresh Material lines helper (keeps sample audioUrl fresh after dialogue completes)
  const refreshMaterialLines = useCallback(async () => {
    try {
      let matPage = 1;
      let loadedLines: ShadowingRoleLineDto[] = [];
      while (matPage <= 50) {
        const matRes = await shadowingSessionApi.getShadowingSessionMaterial(sessionId, {
          linePageNumber: matPage,
          linePageSize: 100,
        });
        if (matRes.roleLines?.items) {
          loadedLines = loadedLines.concat(matRes.roleLines.items);
        }
        if (!matRes.roleLines?.hasNextPage) break;
        matPage++;
      }
      if (loadedLines.length > 0) {
        setRoleLines(loadedLines.sort((a, b) => a.sortOrder - b.sortOrder));
      }
    } catch {
      // Ignore silent material refresh errors
    }
  }, [sessionId]);

  // Refresh Session state helper
  const handleRefresh = useCallback(async () => {
    try {
      const sess = await shadowingSessionApi.getShadowingSessionById(sessionId);
      sess.status = normalizeState(sess.status) as any;

      const uid = currentUserIdRef.current;
      const uemail = currentUserEmailRef.current;
      const isHostNow = isSameId(sess.host?.id, uid);
      const matchedSelf = (sess.members || []).find(
        (m) =>
          isSameId(m.user?.id, uid) ||
          (uemail &&
            m.user?.email &&
            m.user.email.toLowerCase() === uemail.toLowerCase())
      );

      if (!isHostNow && wasMemberInRoomRef.current && !matchedSelf) {
        ejectRemovedUserRef.current("Bạn đã bị chủ phòng xoá khỏi phòng luyện tập.");
        return;
      }

      if (matchedSelf && !isHostNow) {
        wasMemberInRoomRef.current = true;
        myMemberIdRef.current = matchedSelf.id;
      }

      syncMemberAndInvitationNotificationsRef.current(sess, false);
      setSession(sess);
      setMembers(sess.members || []);
      await loadState(sess, roleLinesRef.current);
    } catch (err: any) {
      const status = err?.response?.status;
      if ((status === 403 || status === 404) && wasMemberInRoomRef.current) {
        ejectRemovedUserRef.current(
          status === 404
            ? "Phòng luyện tập không còn tồn tại hoặc bạn đã bị xoá khỏi phòng."
            : "Bạn đã bị chủ phòng xoá khỏi phòng luyện tập."
        );
        return;
      }
      console.warn("Lỗi làm mới trạng thái phòng:", err);
    }
  }, [sessionId, loadState]);

  const handleRefreshRef = useRef(handleRefresh);
  useEffect(() => {
    handleRefreshRef.current = handleRefresh;
  }, [handleRefresh]);

  // 4. SignalR Realtime Hub & Cross-tab Sync Setup
  useEffect(() => {
    if (!sessionId) return;
    let isSubscribed = true;

    // Cross-tab broadcast channel for instant multi-user / multi-tab synchronization
    let broadcastChan: BroadcastChannel | null = null;
    try {
      if (typeof window !== "undefined" && "BroadcastChannel" in window) {
        broadcastChan = new BroadcastChannel(`rakushu_shadowing_${sessionId}`);
        broadcastRef.current = broadcastChan;
        broadcastChan.onmessage = (msgEvent) => {
          if (!isSubscribed) return;
          if (msgEvent.data?.sessionId === sessionId) {
            if (msgEvent.data?.type === "INVITATION_REJECTED") {
              notifyInvitationRejectedRef.current(
                msgEvent.data?.invitationId,
                msgEvent.data?.learnerName || msgEvent.data?.email
              );
            }
            handleRefreshRef.current();
          }
        };
      }
    } catch { }

    // Focus, visibility & cross-tab localStorage invitation sync
    const handleVisibilityOrFocus = () => {
      if (!isSubscribed) return;
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        handleRefreshRef.current();
      }
    };
    const handleStorageSync = (event: StorageEvent) => {
      if (!isSubscribed || !event.key) return;
      if (
        event.key === `shadowing_pending_invitations:${sessionId}` ||
        event.key === `shadowing_responded_invitations:${sessionId}`
      ) {
        handleRefreshRef.current();
      }
    };
    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    window.addEventListener("storage", handleStorageSync);

    const token = getAccessToken();
    if (!token) {
      return () => {
        isSubscribed = false;
        window.removeEventListener("focus", handleVisibilityOrFocus);
        document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
        window.removeEventListener("storage", handleStorageSync);
        if (broadcastChan) broadcastChan.close();
      };
    }

    const hubBase = (API_BASE_URL || "http://localhost:5221").replace(/\/+$/, "");
    const hubUrl = `${hubBase}/hubs/shadowing-sessions`;

    const connection = new HubConnectionBuilder()
      .withUrl(hubUrl, {
        accessTokenFactory: () => token,
      })
      .withAutomaticReconnect()
      .build();

    hubConnRef.current = connection;

    const onServerRefresh = () => {
      if (!isSubscribed) return;
      handleRefreshRef.current();
    };

    // Listen to all room lifecycle events
    connection.on("RoleLineCompleted", (payload: any) => {
      if (!isSubscribed) return;
      if (payload.sessionId && payload.sessionId !== sessionId) return;

      // Optimistically update progress in local state while preserving any detail/audioUrl
      setProgressMap((prevMap) => {
        const next = new Map(prevMap);
        const existing = next.get(payload.roleLineId);
        const payloadDetail =
          payload.detail ||
          (payload.audioUrl
            ? {
              ...(existing?.detail || ({} as any)),
              roleLineId: payload.roleLineId,
              audioUrl: payload.audioUrl,
              durationMs: payload.durationMs ?? existing?.detail?.durationMs,
              isSkipped: Boolean(payload.isSkipped),
            }
            : existing?.detail);

        next.set(payload.roleLineId, {
          ...(existing || ({} as any)),
          roleLineId: payload.roleLineId,
          memberId: payload.memberId || existing?.memberId,
          state: (payload.isSkipped ? "Skipped" : "Completed") as any,
          sortOrder: existing?.sortOrder ?? 0,
          detail: payloadDetail ?? null,
        });
        return next;
      });

      // Reload fresh progress (including presigned audioUrl) immediately so next turn lead-in uses the recording
      handleRefreshRef.current();
      setTimeout(() => {
        if (isSubscribed) {
          handleRefreshRef.current();
        }
      }, 450);
    });

    const onInvitationRejected = (payload?: any) => {
      if (!isSubscribed) return;
      notifyInvitationRejectedRef.current(
        payload?.invitationId || payload?.id,
        payload?.learnerName || payload?.email
      );
      handleRefreshRef.current();
    };

    const onInvitationResponded = (payload?: any) => {
      if (!isSubscribed) return;
      const st = String(payload?.status || "").toLowerCase().trim();
      if (st === "rejected" || st === "declined") {
        notifyInvitationRejectedRef.current(
          payload?.invitationId || payload?.id,
          payload?.learnerName || payload?.email
        );
      }
      handleRefreshRef.current();
    };

    const onMemberRemoved = (payload?: any) => {
      if (!isSubscribed) return;
      if (payload?.sessionId && !isSameId(payload.sessionId, sessionId)) return;
      const removedMemberId = payload?.memberId || payload?.id;
      const removedUserId = payload?.userId;
      const matchesMe =
        (removedUserId && isSameId(removedUserId, currentUserIdRef.current)) ||
        (removedMemberId && isSameId(removedMemberId, myMemberIdRef.current));
      if (matchesMe && !isSameId(sessionHostIdRef.current, currentUserIdRef.current)) {
        ejectRemovedUserRef.current("Bạn đã bị chủ phòng xoá khỏi phòng luyện tập.");
        return;
      }
      handleRefreshRef.current();
    };

    connection.on("SessionStarted", onServerRefresh);
    connection.on("SessionStatusChanged", onServerRefresh);
    connection.on("SessionUpdated", onServerRefresh);
    connection.on("AttemptCancelled", onServerRefresh);
    connection.on("AttemptCanceled", onServerRefresh);
    connection.on("MemberJoined", onServerRefresh);
    connection.on("MemberRoleUpdated", onServerRefresh);
    connection.on("RoleChosen", onServerRefresh);
    connection.on("RoleSelected", onServerRefresh);
    connection.on("RolesSwapped", onServerRefresh);
    connection.on("MemberLeft", onServerRefresh);
    connection.on("MemberRemoved", onMemberRemoved);
    connection.on("MemberKicked", onMemberRemoved);
    connection.on("SessionMemberRemoved", onMemberRemoved);
    connection.on("MemberDeleted", onMemberRemoved);
    connection.on("SessionDeleted", () => {
      if (!isSubscribed) return;
      ejectRemovedUserRef.current("Phòng luyện tập đã bị xoá.");
    });
    connection.on("InvitationAccepted", onServerRefresh);
    connection.on("InvitationRejected", onInvitationRejected);
    connection.on("InvitationResponded", onInvitationResponded);
    connection.on("InvitationUpdated", onServerRefresh);
    connection.on("InvitationDeleted", onServerRefresh);
    connection.on("InvitationCreated", onServerRefresh);
    connection.on("InvitationsCreated", onServerRefresh);

    connection.onreconnecting(() => {
      if (isSubscribed) setHubStatus("reconnecting");
    });

    connection.onreconnected(async () => {
      if (isSubscribed) {
        setHubStatus("connected");
        try {
          await connection.invoke("JoinSession", sessionId);
        } catch { }
      }
    });

    connection.onclose(() => {
      if (isSubscribed) setHubStatus("disconnected");
    });

    // Start connection safely
    connection
      .start()
      .then(async () => {
        if (!isSubscribed) {
          connection.stop().catch(() => { });
          return;
        }
        setHubStatus("connected");
        await connection.invoke("JoinSession", sessionId);
      })
      .catch((err) => {
        if (!isSubscribed) return;
        const msg = String(err?.message || "");
        if (msg.includes("stopped during negotiation") || msg.includes("before stop() was called")) {
          return;
        }
        console.warn("SignalR Hub kết nối thất bại:", err);
        setHubStatus("error");
      });

    return () => {
      isSubscribed = false;
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.removeEventListener("storage", handleStorageSync);
      if (broadcastChan) broadcastChan.close();
      if (hubConnRef.current) {
        const conn = hubConnRef.current;
        hubConnRef.current = null;
        if (conn.state === HubConnectionState.Connected || conn.state === HubConnectionState.Connecting) {
          conn.stop().catch(() => { });
        }
      }
    };
  }, [sessionId]);

  // Derived: Current Line & Turns
  const currentLine = useMemo(() => {
    if (session?.status !== "InProgress") return null;
    return roleLines.find((l) => {
      const state = progressMap.get(l.id)?.state || "Pending";
      return state === "Pending";
    }) || null;
  }, [session?.status, roleLines, progressMap]);

  const currentLineOwner = useMemo(() => {
    if (!currentLine) return null;
    const prog = progressMap.get(currentLine.id);
    const rid = prog?.roleId || currentLine.shadowingRoleId;

    return (
      members.find((m) => rid && isSameId(m.shadowingRoleId || m.role?.id, rid)) ||
      members.find(
        (m) =>
          prog?.memberId &&
          (isSameId(m.id, prog.memberId) || isSameId(m.user?.id, prog.memberId))
      ) ||
      null
    );
  }, [currentLine, progressMap, members]);

  const myMember = useMemo(() => {
    return members.find(
      (m) =>
        isSameId(m.user?.id, currentUserId) ||
        (currentUserEmail && m.user?.email && m.user.email.toLowerCase() === currentUserEmail.toLowerCase())
    );
  }, [members, currentUserId, currentUserEmail]);

  useEffect(() => {
    hasAutoOpenedRoleModalRef.current = false;
    hasMembersSnapshotRef.current = false;
    prevMembersSnapshotRef.current = [];
    notifiedRejectedInvIdsRef.current.clear();
    wasMemberInRoomRef.current = false;
    myMemberIdRef.current = null;
    hasBeenEjectedRef.current = false;
    leadInDoneForLineRef.current = null;
    autoSamplePlayedForLineRef.current = null;
    reachedLineIdRef.current = null;
    setReachedLineId(null);
    setIsRoleSelectionOpen(false);
  }, [sessionId]);

  useEffect(() => {
    if (myMember && !isSameId(session?.host?.id, currentUserId)) {
      wasMemberInRoomRef.current = true;
      myMemberIdRef.current = myMember.id;
    }
  }, [myMember, session?.host?.id, currentUserId]);

  useEffect(() => {
    if (!session || session.status !== "Scheduled") {
      setIsRoleSelectionOpen(false);
      return;
    }
    if (
      isLoading ||
      hasAutoOpenedRoleModalRef.current ||
      !myMember ||
      roles.length === 0
    ) {
      return;
    }
    hasAutoOpenedRoleModalRef.current = true;
    const myCurrentRoleId = myMember.shadowingRoleId || myMember.role?.id;
    if (!myCurrentRoleId) {
      setIsRoleSelectionOpen(true);
    }
  }, [isLoading, session, myMember, roles.length]);

  const isMyTurn = useMemo((): boolean => {
    if (!currentLine || !currentLineOwner) return false;
    return Boolean(
      isSameId(currentLineOwner.user?.id, currentUserId) ||
      (myMember?.id && isSameId(currentLineOwner.id, myMember.id))
    );
  }, [currentLine, currentLineOwner, currentUserId, myMember?.id]);

  const isHost = useMemo(() => {
    return isSameId(session?.host?.id, currentUserId);
  }, [session?.host?.id, currentUserId]);

  // Theo dõi mốc thời gian bắt đầu lượt hiện tại để Host kiểm soát timeout hoàn thành câu thoại
  // Chỉ bắt đầu tính giờ theo dõi lượt khi video đã chạy tới mốc câu thoại hiện tại
  useEffect(() => {
    if (
      session?.status !== "InProgress" ||
      !currentLine ||
      reachedLineId !== currentLine.id
    ) {
      if (session?.status !== "InProgress" || !currentLine) {
        turnTrackingRef.current = { lineId: null, startedAtMs: 0 };
      }
      setTurnStartedAtMs(null);
      return;
    }

    if (turnTrackingRef.current.lineId === currentLine.id) {
      return;
    }

    const nowMs = Date.now();
    turnTrackingRef.current = { lineId: currentLine.id, startedAtMs: nowMs };
    setTurnStartedAtMs(nowMs);
  }, [session?.status, currentLine?.id, reachedLineId]);

  const timelineItems = useMemo(() => {
    return buildTimelineItems(roleLines, segments);
  }, [roleLines, segments]);

  const isAllDialogueCompleted = useMemo(() => {
    if (!session) return false;
    const status = normalizeState(session.status);
    if (status === "Scheduled" || status === "Cancelled") return false;
    if (status === "Completed") return true;
    return (
      roleLines.length > 0 &&
      roleLines.every((l) => (progressMap.get(l.id)?.state || "Pending") !== "Pending")
    );
  }, [session, roleLines, progressMap]);

  const allMembersCancelledAttempt = useMemo(() => {
    if (!session) return false;
    const status = normalizeState(session.status);
    if (status === "Scheduled") return false;

    const stats = members
      .map((member) =>
        computeMemberSkipTracking({
          member,
          roleLines,
          progressMap,
          attempts: allAttempts,
          sessionStatus: session.status,
        })
      )
      .filter((s) => s.totalLines > 0);

    if (stats.length > 0) {
      const everyMemberCancelled = stats.every((s) => s.isAttemptCancelled);
      if (!everyMemberCancelled) return false;
      const allLinesResolved =
        roleLines.length > 0 &&
        roleLines.every((l) => (progressMap.get(l.id)?.state || "Pending") !== "Pending");
      return status === "Cancelled" || status === "Completed" || allLinesResolved;
    }

    if (status === "Cancelled") return true;
    if (allAttempts.length > 0) {
      return allAttempts.every((a) => normalizeState(a.status) === "Cancelled");
    }
    return (
      roleLines.length > 0 &&
      roleLines.every(
        (l) => normalizeState(progressMap.get(l.id)?.state) === "AttemptCancelled"
      )
    );
  }, [session, members, roleLines, progressMap, allAttempts]);

  const isAllDialogueCompletedRef = useRef(isAllDialogueCompleted);
  useEffect(() => {
    isAllDialogueCompletedRef.current = isAllDialogueCompleted;
  }, [isAllDialogueCompleted]);

  // Refresh material lines once when dialogue completes so sample audioUrls are fresh
  const refreshedCompletedMaterialRef = useRef<boolean>(false);
  useEffect(() => {
    if (!isAllDialogueCompleted) {
      refreshedCompletedMaterialRef.current = false;
      return;
    }
    if (!refreshedCompletedMaterialRef.current) {
      refreshedCompletedMaterialRef.current = true;
      refreshMaterialLines();
    }
  }, [isAllDialogueCompleted, refreshMaterialLines]);

  // Pronunciation assessments for all members once session completes
  const {
    assessmentsByMember,
    refreshAllAssessments,
    isAnyLoading: isLoadingAssessments,
  } = useSessionAssessments({
    sessionId,
    isVisible: isAllDialogueCompleted,
    members,
    progressMap,
    myMember,
    myAttempt: attempt,
    allAttempts,
    currentUserId,
  });

  const refreshAllAssessmentsRef = useRef(refreshAllAssessments);
  useEffect(() => {
    refreshAllAssessmentsRef.current = refreshAllAssessments;
  }, [refreshAllAssessments]);

  // Poll session state (and silent assessments when completed) every 3 seconds
  useEffect(() => {
    if (!sessionId || isLoading || !session || session.status === "Cancelled") {
      return;
    }

    let inFlight = false;
    const pollTimer = setInterval(async () => {
      if (inFlight) return;
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        return;
      }
      inFlight = true;
      try {
        await handleRefreshRef.current();
        if (isAllDialogueCompletedRef.current) {
          refreshAllAssessmentsRef.current(true);
        }
      } finally {
        inFlight = false;
      }
    }, 3000);

    return () => clearInterval(pollTimer);
  }, [sessionId, isLoading, session?.status]);

  // Reset completion modal state when switching sessions
  useEffect(() => {
    prevDialogueCompletedRef.current = null;
    setIsCompletionModalOpen(false);
  }, [sessionId]);

  // Auto-open celebration modal (or cancelled-room modal when all members cancelled)
  useEffect(() => {
    if (!session) return;
    const shouldOpenSummary = isAllDialogueCompleted || allMembersCancelledAttempt;
    const prev = prevDialogueCompletedRef.current;
    prevDialogueCompletedRef.current = shouldOpenSummary;

    if (!shouldOpenSummary) return;

    const seenKey = allMembersCancelledAttempt
      ? `shadowing_cancelled_seen:${sessionId}`
      : `shadowing_celebration_seen:${sessionId}`;
    const alreadySeen =
      typeof window !== "undefined" && sessionStorage.getItem(seenKey) === "1";

    if (prev === false || (prev === null && !alreadySeen)) {
      setIsCompletionModalOpen(true);
      if (typeof window !== "undefined") {
        sessionStorage.setItem(seenKey, "1");
      }
    }
  }, [session, sessionId, isAllDialogueCompleted, allMembersCancelledAttempt]);

  const latestPlaybackContextRef = useRef({
    sessionStatus: session?.status,
    currentLine,
    isMyTurn,
    autoPlayLeadIn,
    members,
    progressMap,
    runSequentialSteps,
  });
  latestPlaybackContextRef.current = {
    sessionStatus: session?.status,
    currentLine,
    isMyTurn,
    autoPlayLeadIn,
    members,
    progressMap,
    runSequentialSteps,
  };

  const triggerAutoSamplePlay = useCallback((targetLine: ShadowingRoleLineDto) => {
    const ctx = latestPlaybackContextRef.current;
    if (!ctx.isMyTurn || ctx.autoPlayLeadIn) return;
    if (autoSamplePlayedForLineRef.current === targetLine.id) return;

    autoSamplePlayedForLineRef.current = targetLine.id;
    const sampleStep = getLineStepInfo(
      targetLine,
      ctx.members,
      ctx.progressMap,
      "orig"
    );
    ctx.runSequentialSteps([sampleStep]);
  }, []);

  // Chạy video liên tục từ vị trí hiện tại tới timestamp bắt đầu của câu thoại hiện tại,
  // sau khi dừng mới cho phép bắt đầu ghi âm, theo dõi lượt và tự phát âm thanh mẫu 1 lần
  useEffect(() => {
    if (!autoSeek || session?.status !== "InProgress" || !currentLine || !videoRef.current) {
      reachedLineIdRef.current = null;
      setReachedLineId(null);
      return;
    }

    const targetLine = currentLine;
    const ctx = latestPlaybackContextRef.current;
    if (ctx.isMyTurn && ctx.autoPlayLeadIn) {
      if (reachedLineIdRef.current !== targetLine.id) {
        reachedLineIdRef.current = null;
        setReachedLineId(null);
      }
      return;
    }

    if (reachedLineIdRef.current !== targetLine.id) {
      reachedLineIdRef.current = null;
      setReachedLineId(null);
    }

    const targetStart = parseSeconds(targetLine.startTime);
    let cancelled = false;
    isAutoPlayingToLineRef.current = true;

    videoRef.current.playTo(targetStart).then((reached) => {
      isAutoPlayingToLineRef.current = false;
      if (cancelled || !reached) return;
      reachedLineIdRef.current = targetLine.id;
      setReachedLineId(targetLine.id);
      triggerAutoSamplePlay(targetLine);
    });

    return () => {
      isAutoPlayingToLineRef.current = false;
      cancelled = true;
    };
  }, [currentLine?.id, autoSeek, session?.status, autoPlayLeadIn, triggerAutoSamplePlay]);

  // Nếu video đã dừng sẵn ở timestamp của câu hiện tại trước khi xác định isMyTurn = true,
  // tự phát âm thanh mẫu 1 lần ngay khi tới lượt
  useEffect(() => {
    if (
      session?.status === "InProgress" &&
      currentLine &&
      isMyTurn &&
      !autoPlayLeadIn &&
      reachedLineIdRef.current === currentLine.id
    ) {
      triggerAutoSamplePlay(currentLine);
    }
  }, [isMyTurn, currentLine, session?.status, autoPlayLeadIn, triggerAutoSamplePlay]);

  // Play muted video bounded to the original line timestamps while learner records
  const handleStartRecordingVideo = useCallback((start: number, end: number) => {
    if (!videoRef.current || end <= start) return;
    videoRef.current.setMuted(true);
    videoRef.current.playUntil(start, end);
  }, []);

  const handleStopRecordingVideo = useCallback(() => {
    videoRef.current?.pause();
    videoRef.current?.setMuted(false);
  }, []);

  // Auto Lead-In + current reference audio/video playback when my turn begins
  useEffect(() => {
    if (
      !autoPlayLeadIn ||
      !isMyTurn ||
      !currentLine ||
      session?.status !== "InProgress" ||
      attempt?.status === "Cancelled" ||
      leadInDoneForLineRef.current === currentLine.id
    ) {
      return;
    }

    const leadItems = getLeadInItems(currentLine, timelineItems, members, currentUserId);
    const playLeadInNow = async () => {
      if (!videoRef.current) return;
      leadInDoneForLineRef.current = currentLine.id;
      stopPlayer();
      const currentToken = ++playerTokenRef.current;
      isAutoPlayingToLineRef.current = true;
      const targetStart = parseSeconds(currentLine.startTime);

      const abortTransition = (unlockTurn = false) => {
        isAutoPlayingToLineRef.current = false;
        videoRef.current?.pause();
        videoRef.current?.setMuted(false);
        if (currentToken === playerTokenRef.current) {
          setPlaybackText("");
          if (unlockTurn) {
            videoRef.current?.seekTo(targetStart);
            reachedLineIdRef.current = currentLine.id;
            setReachedLineId(currentLine.id);
          }
        }
      };

      const curTime = videoRef.current.getCurrentTime() || 0;
      const firstLeadStart = leadItems.length > 0 ? leadItems[0].start : targetStart;
      let pendingStartAt: number | undefined =
        curTime > Math.min(firstLeadStart, targetStart) + 0.3
          ? Math.min(firstLeadStart, targetStart)
          : undefined;

      for (const item of leadItems) {
        if (currentToken !== playerTokenRef.current) {
          abortTransition(false);
          return;
        }

        const effectiveStart =
          pendingStartAt !== undefined ? Math.min(pendingStartAt, item.start) : undefined;
        const curPos = effectiveStart ?? (videoRef.current.getCurrentTime() || 0);
        const clampedEnd = Math.min(item.end, targetStart);

        if (curPos < item.start - 0.15) {
          setPlaybackText("Đang phát video gốc...");
          const reachedItemStart = await videoRef.current.playTo(item.start, {
            start: pendingStartAt,
            muted: false,
            pauseOnReach: false,
          });
          pendingStartAt = undefined;
          if (!reachedItemStart || currentToken !== playerTokenRef.current) {
            abortTransition(currentToken === playerTokenRef.current);
            return;
          }
        }

        const step = getItemStepInfo(item, members, progressMap);
        const shouldPauseAtItemEnd = clampedEnd >= targetStart - 0.05;
        const itemCurPos =
          pendingStartAt !== undefined ? pendingStartAt : (videoRef.current.getCurrentTime() || 0);

        if (step.url && clampedEnd > itemCurPos + 0.05) {
          setPlaybackText(`${step.who}: ${step.label}`);
          const videoDonePromise = videoRef.current.playTo(clampedEnd, {
            start: pendingStartAt,
            muted: true,
            pauseOnReach: shouldPauseAtItemEnd,
          });
          pendingStartAt = undefined;
          const audioDonePromise = playMemberAudioOnly(step.url, currentToken, () => {
            videoRef.current?.setMuted(false);
          });
          const [videoReached] = await Promise.all([videoDonePromise, audioDonePromise]);
          if (!videoReached || currentToken !== playerTokenRef.current) {
            abortTransition(currentToken === playerTokenRef.current);
            return;
          }
        } else if (step.url) {
          pendingStartAt = undefined;
          setPlaybackText(`${step.who}: ${step.label}`);
          await playMemberAudioOnly(step.url, currentToken);
          if (currentToken !== playerTokenRef.current) {
            abortTransition(false);
            return;
          }
        } else if (clampedEnd > itemCurPos + 0.05) {
          setPlaybackText(`${step.who}: ${step.label}`);
          const reachedItemEnd = await videoRef.current.playTo(clampedEnd, {
            start: pendingStartAt,
            muted: false,
            pauseOnReach: shouldPauseAtItemEnd,
          });
          pendingStartAt = undefined;
          if (!reachedItemEnd || currentToken !== playerTokenRef.current) {
            abortTransition(currentToken === playerTokenRef.current);
            return;
          }
        }
      }

      const posBeforeTarget =
        pendingStartAt !== undefined ? pendingStartAt : (videoRef.current.getCurrentTime() || 0);
      if (posBeforeTarget < targetStart - 0.15) {
        setPlaybackText("Đang phát tới câu thoại của bạn...");
        const reachedTarget = await videoRef.current.playTo(targetStart, {
          start: pendingStartAt,
          muted: false,
          pauseOnReach: false,
        });
        pendingStartAt = undefined;
        if (!reachedTarget || currentToken !== playerTokenRef.current) {
          abortTransition(currentToken === playerTokenRef.current);
          return;
        }
      }

      reachedLineIdRef.current = currentLine.id;
      setReachedLineId(currentLine.id);

      // Cho video chạy hết câu hiện tại trong phân đoạn (từ targetStart -> targetEnd) rồi dừng
      const sampleStep = getLineStepInfo(currentLine, members, progressMap, "orig");
      const targetEnd =
        sampleStep.end && sampleStep.end > targetStart
          ? sampleStep.end
          : targetStart + 3;

      if (currentToken !== playerTokenRef.current) {
        abortTransition(false);
        return;
      }

      setPlaybackText(`${sampleStep.who}: ${sampleStep.label}`);
      if (sampleStep.url) {
        const videoDonePromise = videoRef.current.playTo(targetEnd, {
          start: pendingStartAt,
          muted: true,
          pauseOnReach: true,
        });
        pendingStartAt = undefined;
        const audioDonePromise = playMemberAudioOnly(
          sampleStep.url,
          currentToken,
          () => {
            videoRef.current?.setMuted(false);
          }
        );
        const [videoReached] = await Promise.all([videoDonePromise, audioDonePromise]);
        if (!videoReached || currentToken !== playerTokenRef.current) {
          abortTransition(currentToken === playerTokenRef.current);
          return;
        }
      } else {
        const reachedEnd = await videoRef.current.playTo(targetEnd, {
          start: pendingStartAt,
          muted: false,
          pauseOnReach: true,
        });
        pendingStartAt = undefined;
        if (!reachedEnd || currentToken !== playerTokenRef.current) {
          abortTransition(currentToken === playerTokenRef.current);
          return;
        }
      }

      isAutoPlayingToLineRef.current = false;
      if (currentToken === playerTokenRef.current) {
        videoRef.current.pause();
        videoRef.current.setMuted(false);
        setPlaybackText("");
      }
    };

    // If the previous speaker's role line just completed optimistically and server audioUrl hasn't loaded yet,
    // wait briefly for progressMap refresh so auto lead-in plays the previous speaker's actual recording.
    const isWaitingPrevRecording = leadItems.some((item) => {
      if (item.kind !== "role" || !item.line) return false;
      const prog = progressMap.get(item.line.id);
      return (
        (prog?.state === "Completed" || prog?.state === "Assessed") &&
        !prog.detail?.isSkipped &&
        !prog.detail?.audioUrl &&
        !prog.detail?.audioKey
      );
    });

    if (isWaitingPrevRecording) {
      const fallbackTimer = setTimeout(() => {
        if (leadInDoneForLineRef.current !== currentLine.id) {
          playLeadInNow();
        }
      }, 1500);
      return () => clearTimeout(fallbackTimer);
    }

    playLeadInNow();
  }, [
    autoPlayLeadIn,
    isMyTurn,
    currentLine?.id,
    session?.status,
    attempt?.status,
    timelineItems,
    members,
    myMember?.shadowingRoleId,
    myMember?.role?.id,
    currentUserId,
    progressMap,
    runSequentialSteps,
  ]);

  // Play line audio
  const handlePlayLine = useCallback(
    (line: ShadowingRoleLineDto, source: "default" | "orig") => {
      const step = getLineStepInfo(line, members, progressMap, source);
      runSequentialSteps([step]);
    },
    [members, progressMap, runSequentialSteps]
  );

  // Play extra segment audio
  const handlePlayExtra = useCallback(
    (item: TimelineItem) => {
      const step = getItemStepInfo(item, members, progressMap);
      runSequentialSteps([step]);
    },
    [members, progressMap, runSequentialSteps]
  );

  // Play a specific member audio URL (used in assessments breakdown)
  const handlePlayAudioUrl = useCallback(
    (url: string, who: string, text?: string | null) => {
      runSequentialSteps([
        {
          url,
          label: `Bản thu của ${who}`,
          who,
          text,
        },
      ]);
    },
    [runSequentialSteps]
  );

  // Phát bản thu âm của thành viên song song với video đang chạy (tự dọn khi dừng hoặc lỗi)
  const playMemberAudioOnly = useCallback(
    (url: string, token: number, onError?: () => void): Promise<boolean> => {
      return new Promise<boolean>((resolve) => {
        if (token !== playerTokenRef.current) {
          resolve(false);
          return;
        }
        const audio = new Audio(url);
        activeAudioRef.current = audio;
        let finished = false;

        const finish = (completed: boolean) => {
          if (finished) return;
          finished = true;
          if (activeCancelStepRef.current === cancel) {
            activeCancelStepRef.current = null;
          }
          if (activeAudioRef.current === audio) {
            activeAudioRef.current = null;
          }
          try {
            audio.onended = null;
            audio.onpause = null;
            audio.onerror = null;
            audio.pause();
            audio.removeAttribute("src");
            audio.load();
          } catch { }
          resolve(completed);
        };

        const cancel = () => finish(false);
        activeCancelStepRef.current = cancel;

        audio.onended = () => finish(true);
        audio.onpause = () => finish(false);
        audio.onerror = () => {
          onError?.();
          finish(false);
        };

        audio.play().catch(() => {
          onError?.();
          finish(false);
        });
      });
    },
    []
  );

  // Phát toàn bộ video nhóm chạy một mạch từ đầu:
  // giữ nguyên âm thanh mẫu gốc trong video cho các khoảng trống / câu bị bỏ qua / đã hủy,
  // và tự tắt tiếng video để lồng bản thu của người nói khi chạm đúng mốc câu thoại đã hoàn thành
  const handlePlayGroupDubbedVideo = useCallback(async () => {
    if (timelineItems.length === 0 || !videoRef.current) return;

    stopPlayer();
    const currentToken = ++playerTokenRef.current;
    setIsPlayingGroupDub(true);

    videoRef.current.seekTo(0);
    videoRef.current.setMuted(false);

    const abortPlayback = () => {
      videoRef.current?.pause();
      videoRef.current?.setMuted(false);
      if (currentToken === playerTokenRef.current) {
        setIsPlayingGroupDub(false);
        setPlaybackText("");
      }
    };

    for (let idx = 0; idx < timelineItems.length; idx++) {
      if (currentToken !== playerTokenRef.current) return;
      const item = timelineItems[idx];

      // 1. Chạy một mạch không nhảy tới mốc bắt đầu của đoạn tiếp theo (phát âm thanh gốc trong video)
      if ((videoRef.current.getCurrentTime() || 0) < item.start - 0.15) {
        setPlaybackText("Đang phát video gốc...");
        const reachedStart = await videoRef.current.playTo(item.start, {
          muted: false,
          pauseOnReach: false,
        });
        if (!reachedStart || currentToken !== playerTokenRef.current) {
          abortPlayback();
          return;
        }
      }

      // 2. Xác định xem câu thoại có bản thu âm của thành viên hay bị skip / hủy
      let memberAudioUrl: string | null = null;
      let speakerLabel = "Thành viên";
      let fallbackSuffix = "";

      if (item.kind === "role" && item.line) {
        const line = item.line;
        const prog = progressMap.get(line.id);
        const roleId = prog?.roleId || line.shadowingRoleId;
        const ownerMember =
          members.find((m) => roleId && isSameId(m.shadowingRoleId || m.role?.id, roleId)) ||
          members.find(
            (m) =>
              prog?.memberId &&
              (isSameId(m.id, prog.memberId) || isSameId(m.user?.id, prog.memberId))
          );

        speakerLabel =
          ownerMember?.user?.fullName || ownerMember?.role?.speakerName || "Thành viên";

        const isSkippedOrCancelled =
          prog?.state === "Skipped" ||
          prog?.state === "AttemptCancelled" ||
          Boolean(prog?.detail?.isSkipped);

        if (prog?.state === "Skipped") {
          fallbackSuffix = " (đã bỏ qua)";
        } else if (prog?.state === "AttemptCancelled") {
          fallbackSuffix = " (đã huỷ)";
        }

        if (!isSkippedOrCancelled) {
          if (
            (prog?.state === "Completed" || prog?.state === "Assessed") &&
            (prog.detail?.audioUrl || prog.detail?.audioKey)
          ) {
            memberAudioUrl = resolveAudioUrl(
              prog.detail.audioUrl || prog.detail.audioKey
            );
          }
          if (!memberAudioUrl && ownerMember) {
            const detailItems =
              assessmentsByMember.get(ownerMember.id)?.data?.details?.items || [];
            const matched = detailItems.find(
              (d) => isSameId(d.roleLineId, line.id) && !d.isSkipped && Boolean(d.audioUrl)
            );
            if (matched?.audioUrl) {
              memberAudioUrl = resolveAudioUrl(matched.audioUrl);
            }
          }
        }
      } else if (item.kind === "extra" && item.segment) {
        speakerLabel =
          item.segment.speaker?.name ||
          item.segment.speaker?.speakerLabel ||
          "Nhân vật khác";
      }

      const isLastItem = idx === timelineItems.length - 1;
      const hasMoreVideoAfter =
        !isLastItem || Boolean(materialRange?.end && materialRange.end > item.end + 0.15);

      if (memberAudioUrl) {
        // Khi đến đoạn có bản thu của người nói: tắt tiếng video và phát bản thu song song
        setPlaybackText(`${speakerLabel}: Bản thu của ${speakerLabel}`);
        const videoDonePromise = videoRef.current.playTo(item.end, {
          muted: true,
          pauseOnReach: !hasMoreVideoAfter,
        });
        const audioDonePromise = playMemberAudioOnly(memberAudioUrl, currentToken, () => {
          // Nếu tệp ghi âm lỗi, bật lại âm thanh mẫu trong video để không bị im lặng
          videoRef.current?.setMuted(false);
        });
        const [videoReached] = await Promise.all([videoDonePromise, audioDonePromise]);
        if (!videoReached || currentToken !== playerTokenRef.current) {
          abortPlayback();
          return;
        }
      } else {
        // Nếu người dùng skip, hủy hoặc là câu ngoài vai: chạy tiếp video giữ nguyên âm thanh mẫu trong video
        setPlaybackText(`${speakerLabel}: Âm thanh mẫu trong video${fallbackSuffix}`);
        const reachedEnd = await videoRef.current.playTo(item.end, {
          muted: false,
          pauseOnReach: !hasMoreVideoAfter,
        });
        if (!reachedEnd || currentToken !== playerTokenRef.current) {
          abortPlayback();
          return;
        }
      }
    }

    const lastEnd = timelineItems[timelineItems.length - 1]?.end ?? 0;
    if (
      materialRange?.end &&
      materialRange.end > lastEnd + 0.15 &&
      currentToken === playerTokenRef.current
    ) {
      setPlaybackText("Đang phát hết đoạn video...");
      await videoRef.current.playTo(materialRange.end, {
        muted: false,
        pauseOnReach: true,
      });
    }

    if (currentToken === playerTokenRef.current) {
      videoRef.current?.pause();
      videoRef.current?.setMuted(false);
      setIsPlayingGroupDub(false);
      setPlaybackText("");
    }
  }, [
    timelineItems,
    members,
    progressMap,
    assessmentsByMember,
    materialRange?.end,
    stopPlayer,
    playMemberAudioOnly,
  ]);

  // Video time update handler (cũng hỗ trợ nhận diện khi người học tự phát/tua tay tới đúng mốc câu thoại)
  const handleTimeUpdate = useCallback(
    (t: number) => {
      setVideoTime(t);
      const ctx = latestPlaybackContextRef.current;
      const line = ctx.currentLine;
      if (
        !isAutoPlayingToLineRef.current &&
        ctx.sessionStatus === "InProgress" &&
        line &&
        reachedLineIdRef.current !== line.id &&
        t >= parseSeconds(line.startTime) - 0.15
      ) {
        videoRef.current?.pause();
        reachedLineIdRef.current = line.id;
        setReachedLineId(line.id);
        triggerAutoSamplePlay(line);
      }
    },
    [triggerAutoSamplePlay]
  );

  // Jump to specific segment
  const handleSegmentClick = useCallback((time: number) => {
    videoRef.current?.seekTo(time);
  }, []);

  // Room Header Host Handlers
  const handleStartSession = async () => {
    if (session?.status !== "Scheduled") {
      toast.error("Chỉ có thể bắt đầu khi phòng đang ở trạng thái Sắp diễn ra.");
      return;
    }
    try {
      setIsStarting(true);
      setSession((prev) => (prev ? { ...prev, status: "InProgress" as any } : prev));
      await shadowingSessionApi.startShadowingSession(sessionId);
      broadcastAction("SESSION_STARTED");
      toast.success("Buổi luyện tập đã chính thức bắt đầu!");
      await handleRefresh();
      // Retry state sync after backend database transaction creates attempt rows
      setTimeout(() => handleRefreshRef.current(), 400);
      setTimeout(() => handleRefreshRef.current(), 1200);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, "Không thể bắt đầu buổi luyện tập."));
      await handleRefresh();
    } finally {
      setIsStarting(false);
    }
  };

  const handleCancelSession = async () => {
    try {
      await shadowingSessionApi.cancelShadowingSession(sessionId);
      broadcastAction("SESSION_CANCELLED");
      toast.success("Đã huỷ buổi luyện tập");
      await handleRefresh();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, "Không thể huỷ buổi luyện tập."));
    }
  };

  const handleDeleteSession = async () => {
    try {
      await shadowingSessionApi.deleteShadowingSession(sessionId);
      broadcastAction("SESSION_DELETED");
      toast.success("Đã xoá phòng thành công");
      router.push("/shadowing");
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, "Không thể xoá phòng lúc này."));
    }
  };

  const handleLeaveSession = async () => {
    try {
      await shadowingMemberApi.leaveShadowingSession(sessionId);
      broadcastAction("MEMBER_LEFT");
      toast.success("Đã rời phòng");
      router.push("/shadowing");
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, "Không thể rời phòng lúc này."));
    }
  };

  const selectMemberRole = async (
    memberId: string,
    roleId: string
  ): Promise<boolean> => {
    if (!roleId) {
      toast.error("Vui lòng chọn một vai diễn hợp lệ.");
      return false;
    }
    try {
      setMembers((prev) =>
        prev.map((m) =>
          isSameId(m.id, memberId)
            ? {
              ...m,
              shadowingRoleId: roleId,
              role: roles.find((r) => isSameId(r.id, roleId)) as any,
            }
            : m
        )
      );
      await shadowingMemberApi.chooseShadowingSessionRole(sessionId, memberId, { roleId });
      broadcastAction("ROLE_SELECTED");
      toast.success("Đã cập nhật vai diễn");
      await handleRefresh();
      return true;
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, "Không thể cập nhật vai diễn."));
      await handleRefresh();
      return false;
    }
  };

  const handleSelectRole = async (memberId: string, roleId: string) => {
    await selectMemberRole(memberId, roleId);
  };

  const handleSwapRoles = async (
    firstMemberId: string,
    secondMemberId: string
  ) => {
    if (!isHost) {
      toast.error("Chỉ chủ phòng mới có thể hoán đổi vai diễn.");
      return;
    }
    if (session?.status !== "Scheduled") {
      toast.error(
        "Chỉ có thể hoán đổi vai diễn khi phòng đang ở trạng thái Sắp diễn ra."
      );
      return;
    }
    if (!firstMemberId || !secondMemberId || isSameId(firstMemberId, secondMemberId)) {
      toast.error("Vui lòng chọn 2 thành viên khác nhau để hoán đổi vai diễn.");
      return;
    }

    const firstMember = members.find((m) => isSameId(m.id, firstMemberId));
    const secondMember = members.find((m) => isSameId(m.id, secondMemberId));
    const firstRoleId = firstMember?.shadowingRoleId || firstMember?.role?.id;
    const secondRoleId = secondMember?.shadowingRoleId || secondMember?.role?.id;

    if (!firstMember || !secondMember || !firstRoleId || !secondRoleId) {
      toast.error(
        "Cả hai thành viên đều phải đã chọn vai diễn trước khi hoán đổi."
      );
      return;
    }

    try {
      const firstRoleObj =
        roles.find((r) => isSameId(r.id, firstRoleId)) || firstMember.role;
      const secondRoleObj =
        roles.find((r) => isSameId(r.id, secondRoleId)) || secondMember.role;

      setMembers((prev) =>
        prev.map((m) => {
          if (isSameId(m.id, firstMemberId)) {
            return {
              ...m,
              shadowingRoleId: secondRoleId,
              role: secondRoleObj as any,
            };
          }
          if (isSameId(m.id, secondMemberId)) {
            return {
              ...m,
              shadowingRoleId: firstRoleId,
              role: firstRoleObj as any,
            };
          }
          return m;
        })
      );

      await shadowingMemberApi.swapShadowingSessionRoles(sessionId, {
        firstMemberId,
        secondMemberId,
      });
      broadcastAction("ROLES_SWAPPED");
      toast.success("Đã hoán đổi vai diễn giữa 2 thành viên");
      await handleRefresh();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, "Không thể hoán đổi vai diễn."));
      await handleRefresh();
    }
  };

  const handleKickMember = async (memberId: string) => {
    try {
      setMembers((prev) => prev.filter((m) => !isSameId(m.id, memberId)));
      await shadowingMemberApi.removeShadowingSessionMember(sessionId, memberId);
      broadcastAction("MEMBER_KICKED");
      toast.success("Đã xoá thành viên khỏi phòng");
      await handleRefresh();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, "Không thể xoá thành viên khỏi phòng."));
      await handleRefresh();
    }
  };

  const handleInviteLearners = async (emails: string[]): Promise<string[]> => {
    const res = await shadowingInvitationApi.createShadowingSessionInvitations(
      sessionId,
      {
        emails,
      }
    );
    const saved = saveCreatedInvitations(sessionId, res, emails);
    const emailSet = new Set(emails.map((e) => e.trim().toLowerCase()));
    const matchedLabels = saved
      .filter((inv) => inv.email && emailSet.has(inv.email.trim().toLowerCase()))
      .map((inv) => inv.learnerName || inv.email)
      .filter((val): val is string => Boolean(val));
    const resultLabels = matchedLabels.length > 0 ? matchedLabels : emails;
    broadcastAction("INVITATIONS_SENT");
    await handleRefresh();
    return resultLabels;
  };

  const isStaleInvitationError = (err: unknown): boolean => {
    const resData = (
      err as {
        response?: {
          status?: number;
          data?: { errorCode?: string; detail?: string };
        };
      }
    )?.response;
    const status = resData?.status;
    const errorCode = String(resData?.data?.errorCode || "").toUpperCase();
    const detail = String(resData?.data?.detail || "").toLowerCase();
    return (
      status === 404 ||
      errorCode === "SHADOWING_SESSION_INVITATION_NOT_PENDING" ||
      errorCode === "SHADOWING_INVITATION.NOT_FOUND" ||
      detail.includes("no longer pending")
    );
  };

  const pruneStaleInvitation = (invitationId: string) => {
    markInvitationResponded(sessionId, invitationId);
    setPendingInvitations((prev) =>
      prev.filter((inv) => !isSameId(inv.id, invitationId))
    );
    setSession((prev) =>
      prev?.invitations
        ? {
          ...prev,
          invitations: prev.invitations.filter(
            (inv) => !isSameId(inv.id, invitationId)
          ),
        }
        : prev
    );
  };

  const handleDeleteInvitation = async (invitationId: string) => {
    try {
      await shadowingInvitationApi.deleteShadowingSessionInvitation(invitationId);
      removeStoredInvitation(sessionId, invitationId);
      setPendingInvitations((prev) =>
        prev.filter((inv) => !isSameId(inv.id, invitationId))
      );
      setSession((prev) =>
        prev?.invitations
          ? {
            ...prev,
            invitations: prev.invitations.filter(
              (inv) => !isSameId(inv.id, invitationId)
            ),
          }
          : prev
      );
      broadcastAction("INVITATIONS_UPDATED");
      toast.success("Đã xóa lời mời đang chờ.");
    } catch (err: unknown) {
      if (isStaleInvitationError(err)) {
        pruneStaleInvitation(invitationId);
        broadcastAction("INVITATIONS_UPDATED");
        toast.success(
          "Lời mời này đã được phản hồi hoặc hết hạn và đã được dọn khỏi danh sách."
        );
        await handleRefresh();
        return;
      }
      throw err;
    }
  };

  const handleUpdateInvitation = async (
    invitationId: string,
    email: string,
    learnerName?: string | null
  ) => {
    const trimmedEmail = email.trim();
    try {
      await shadowingInvitationApi.updateShadowingSessionInvitation(invitationId, {
        email: trimmedEmail,
      });
      updateStoredInvitation(sessionId, invitationId, trimmedEmail, learnerName);
      setPendingInvitations((prev) =>
        prev.map((inv) =>
          isSameId(inv.id, invitationId)
            ? {
              ...inv,
              email: trimmedEmail,
              learnerName: learnerName !== undefined ? learnerName : null,
            }
            : inv
        )
      );
      broadcastAction("INVITATIONS_UPDATED");
      toast.success(
        `Đã đổi lời mời sang ${learnerName || trimmedEmail}.`
      );
      await handleRefresh();
    } catch (err: unknown) {
      if (isStaleInvitationError(err)) {
        // Old invitation is no longer Pending (rejected/expired) -> remove stale item & send a fresh invite to the new email
        pruneStaleInvitation(invitationId);
        await handleInviteLearners([trimmedEmail]);
        toast.success(
          `Lời mời cũ đã không còn ở trạng thái Chờ; đã gửi lời mời mới tới ${learnerName || trimmedEmail}.`
        );
        return;
      }
      throw err;
    }
  };

  const handleLineCompleted = useCallback(
    (roleLineId: string, isSkipped: boolean, memberIdOverride?: string | null) => {
      // Optimistically advance progress
      setProgressMap((prev) => {
        const next = new Map(prev);
        const ex = next.get(roleLineId);
        next.set(roleLineId, {
          ...(ex || ({} as any)),
          roleLineId,
          memberId: memberIdOverride ?? ex?.memberId ?? myMember?.id,
          state: isSkipped ? ("Skipped" as any) : ("Completed" as any),
          sortOrder: ex?.sortOrder ?? 0,
        });
        return next;
      });

      broadcastAction("LINE_COMPLETED");
      handleRefresh();
    },
    [myMember?.id, broadcastAction, handleRefresh]
  );

  // Tìm kiếm attemptId của thành viên từ cache hoặc làm mới API 1 lần nếu chưa có
  const resolveOrFetchMemberAttemptId = useCallback(
    async (options: {
      member?: ShadowingSessionMemberDto | null;
      line?: ShadowingRoleLineDto | null;
    }): Promise<string | null> => {
      const { member, line } = options;
      const initial = resolveMemberAttemptId({
        member,
        roleId: line?.shadowingRoleId,
        lineId: line?.id,
        progressMap,
        attempts: allAttempts,
      });
      if (initial.attemptId) return initial.attemptId;

      try {
        const [freshAttemptsRes, freshProgRes] = await Promise.all([
          shadowingAttemptApi.getShadowingAttempts(sessionId).catch(() => null),
          shadowingSessionApi
            .getShadowingSessionProgress(sessionId, { pageNumber: 1, pageSize: 100 })
            .catch(() => null),
        ]);
        const freshProgMap = new Map<string, SessionProgressLineDto>(progressMap);
        if (freshProgRes?.lines?.items) {
          freshProgRes.lines.items.forEach((item) => {
            freshProgMap.set(item.roleLineId, {
              ...item,
              state: normalizeState(item.state) as any,
            });
          });
        }
        const freshAttempts = freshAttemptsRes?.attempts || allAttempts;
        return resolveMemberAttemptId({
          member,
          roleId: line?.shadowingRoleId,
          lineId: line?.id,
          progressMap: freshProgMap,
          attempts: freshAttempts,
        }).attemptId;
      } catch {
        return null;
      }
    },
    [sessionId, progressMap, allAttempts]
  );

  // Host bỏ qua (isSkipped = true) một câu thoại của thành viên khi đã vượt quá tổng thời hạn cho phép
  const handleHostForceSkipLine = useCallback(
    async (
      line: ShadowingRoleLineDto,
      ownerMember?: ShadowingSessionMemberDto | null
    ) => {
      if (!isHost || !line) return;

      const targetAttemptId = await resolveOrFetchMemberAttemptId({
        member: ownerMember,
        line,
      });

      if (!targetAttemptId) {
        toast.error(
          "Không tìm thấy lượt luyện tập (Attempt) của thành viên để bỏ qua câu thoại này."
        );
        return;
      }

      await shadowingAttemptApi.createShadowingAttemptDetail(
        sessionId,
        targetAttemptId,
        {
          roleLineId: line.id,
          isSkipped: true,
        }
      );

      const ownerName =
        ownerMember?.user?.fullName ||
        ownerMember?.user?.email ||
        ownerMember?.role?.speakerName ||
        "thành viên";
      toast.success(`Đã bỏ qua câu thoại của ${ownerName} do vượt quá thời hạn.`);
      handleLineCompleted(line.id, true, ownerMember?.id);
    },
    [isHost, sessionId, resolveOrFetchMemberAttemptId, handleLineCompleted]
  );

  // Host huỷ lượt luyện tập của thành viên khi số câu đã bỏ qua >= 50% tổng số câu của thành viên đó
  const handleHostCancelMemberAttempt = useCallback(
    async (targetMember: ShadowingSessionMemberDto) => {
      if (!isHost || !targetMember) return;

      const skipStats = computeMemberSkipTracking({
        member: targetMember,
        roleLines,
        progressMap,
        attempts: allAttempts,
        isHost,
        isCurrentUser: isSameId(targetMember.user?.id, currentUserId),
        sessionStatus: session?.status,
      });

      if (!skipStats.isOverSkipLimit) {
        toast.error(
          `Thành viên mới bỏ qua ${skipStats.skippedLines}/${skipStats.totalLines} câu (< 50%), chưa đủ điều kiện huỷ lượt.`
        );
        return;
      }

      const targetAttemptId =
        skipStats.attemptId ||
        (await resolveOrFetchMemberAttemptId({ member: targetMember }));

      if (!targetAttemptId) {
        toast.error(
          "Không tìm thấy lượt luyện tập (Attempt) của thành viên để thực hiện huỷ."
        );
        return;
      }

      await shadowingAttemptApi.cancelShadowingAttempt(sessionId, targetAttemptId);

      const memberName =
        targetMember.user?.fullName ||
        targetMember.user?.email ||
        targetMember.role?.speakerName ||
        "thành viên";
      toast.success(
        `Đã huỷ lượt luyện tập của ${memberName} (đã bỏ qua ${skipStats.skippedLines}/${skipStats.totalLines} câu).`
      );
      broadcastAction("ATTEMPT_CANCELLED");
      await handleRefresh();
    },
    [
      isHost,
      roleLines,
      progressMap,
      allAttempts,
      currentUserId,
      session?.status,
      sessionId,
      resolveOrFetchMemberAttemptId,
      broadcastAction,
      handleRefresh,
    ]
  );

  const handleCancelAttempt = async () => {
    if (!attempt) return;
    try {
      await shadowingAttemptApi.cancelShadowingAttempt(sessionId, attempt.id);
      toast.success("Đã huỷ lượt luyện tập cá nhân");
      setAttempt(null);
      await handleRefresh();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, "Không thể huỷ lượt luyện tập."));
    }
  };

  // Render Loading
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-950 flex flex-col items-center justify-center p-4">
        <Loader2 className="w-10 h-10 text-[#5B8267] animate-spin mb-3" />
        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
          Đang chuẩn bị phòng luyện tập Shadowing...
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Đang đồng bộ kịch bản, thành viên và phân vai
        </p>
      </div>
    );
  }

  // Render Error
  if (errorMessage || !session) {
    return (
      <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 max-w-md w-full text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 mx-auto flex items-center justify-center">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Không tìm thấy phòng</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {errorMessage || "Phòng luyện tập không tồn tại hoặc bạn không có quyền truy cập."}
          </p>
          <div className="pt-2">
            <Link
              href="/shadowing"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl text-white bg-[#5B8267] hover:bg-[#476952] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay về Sảnh Shadowing</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentIndex = currentLine ? roleLines.indexOf(currentLine) + 1 : roleLines.length;
  const roleLineCount = timelineItems.filter((i) => i.kind === "role").length;

  return (
    <div className="min-h-full lg:h-full flex flex-col text-slate-900 dark:text-slate-100">
      {/* 1. Header */}
      <RoomHeader
        session={session}
        members={members}
        roles={roles}
        roleLines={roleLines}
        progressMap={progressMap}
        overview={overview}
        currentLine={currentLine}
        currentLineOwner={currentLineOwner}
        segments={segments}
        currentUserId={currentUserId}
        isHost={isHost}
        myMember={myMember}
        hubStatus={hubStatus}
        onStartSession={handleStartSession}
        onCancelSession={handleCancelSession}
        onDeleteSession={handleDeleteSession}
        onLeaveSession={handleLeaveSession}
        onRefresh={handleRefresh}
        onInviteLearners={handleInviteLearners}
        pendingInvitations={pendingInvitations}
        onUpdateInvitation={handleUpdateInvitation}
        onDeleteInvitation={handleDeleteInvitation}
        onSelectRole={handleSelectRole}
        onSwapRoles={handleSwapRoles}
        onKickMember={handleKickMember}
        allAttempts={allAttempts}
        onHostCancelMemberAttempt={handleHostCancelMemberAttempt}
        isStarting={isStarting}
      />

      {/* 2. Main Two-Column Studio Layout */}
      <div className="flex-1 min-h-0 w-full p-4 sm:p-5 lg:overflow-hidden">
        <div className="h-full grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
          {/* Left Column (6 cols = 50% width): Video Player + Interactive Ranking Chart */}
          <div className="lg:col-span-6 lg:h-full lg:min-h-0 flex flex-col gap-4">
            <div className="flex-none">
              <RoomVideoSync
                ref={videoRef}
                video={video}
                materialRange={materialRange}
                onTimeUpdate={handleTimeUpdate}
              />
            </div>

            <RoomRankingChart
              members={members}
              roles={roles}
              timelineItems={timelineItems}
              progressMap={progressMap}
              myMember={myMember}
              currentUserId={currentUserId}
              isHost={isHost}
              sessionStatus={session.status}
              allAttempts={allAttempts}
              assessmentsByMember={assessmentsByMember}
              isAllDialogueCompleted={isAllDialogueCompleted}
              isLoadingAssessments={isLoadingAssessments}
              onRefreshAssessments={refreshAllAssessments}
              onHostCancelMemberAttempt={handleHostCancelMemberAttempt}
              filterMode={timelineFilterMode}
              onSelectFilter={(mode) => {
                setTimelineFilterMode(mode);
                setActiveScriptTab("timeline");
              }}
              onOpenSummary={() => setIsCompletionModalOpen(true)}
              onPlayGroupVideo={handlePlayGroupDubbedVideo}
              onStopGroupVideo={stopPlayer}
              isPlayingGroupVideo={isPlayingGroupDub}
              playbackText={playbackText}
            />
          </div>

          {/* Right Column (6 cols = 50% width): Practice Console (while active) + Tabbed Transcript/Timeline */}
          <div className="lg:col-span-6 lg:h-full lg:min-h-0 flex flex-col gap-4">
            {!isAllDialogueCompleted && (
              <div className="flex-none">
                <RoomPracticeConsole
                  sessionId={sessionId}
                  attemptId={attempt?.id}
                  attemptStatus={attempt?.status}
                  sessionStatus={session.status}
                  currentLine={currentLine}
                  currentIndex={currentIndex}
                  totalLines={roleLines.length}
                  currentOwnerMember={currentLineOwner}
                  isMyTurn={isMyTurn}
                  isHost={isHost}
                  isLineVideoReached={Boolean(currentLine && reachedLineId === currentLine.id)}
                  turnStartedAtMs={turnStartedAtMs}
                  roleLines={roleLines}
                  allAttempts={allAttempts}
                  myMember={myMember}
                  timelineItems={timelineItems}
                  members={members}
                  roles={roles}
                  progressMap={progressMap}
                  currentUserId={currentUserId}
                  autoPlayLeadIn={autoPlayLeadIn}
                  onAutoPlayLeadInChange={setAutoPlayLeadIn}
                  onPlayLeadIn={runSequentialSteps}
                  onStopPlayback={stopPlayer}
                  onStartRecordingVideo={handleStartRecordingVideo}
                  onStopRecordingVideo={handleStopRecordingVideo}
                  onPlayReferenceAudio={(line) => handlePlayLine(line, "orig")}
                  onLineCompleted={handleLineCompleted}
                  onHostForceSkipLine={handleHostForceSkipLine}
                  onHostCancelMemberAttempt={handleHostCancelMemberAttempt}
                  onCancelAttempt={handleCancelAttempt}
                  playbackText={playbackText}
                />
              </div>
            )}

            {/* Unified Tabbed Panel: Danh sách câu thoại & Tiến độ (Mặc định) | Lời thoại đồng bộ */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm flex flex-col overflow-hidden h-[520px] lg:h-auto lg:flex-1 lg:min-h-0">
              {/* Option Tabs Header */}
              <div className="p-2.5 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex-none">
                <div className="w-full flex items-center p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 gap-1">
                  <button
                    type="button"
                    onClick={() => setActiveScriptTab("timeline")}
                    className={`flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] xl:text-xs font-semibold whitespace-nowrap transition-all ${activeScriptTab === "timeline"
                      ? "bg-[#5B8267] text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-700/60"
                      }`}
                  >
                    <ListOrdered className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Danh sách câu thoại &amp; Tiến độ</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${activeScriptTab === "timeline"
                        ? "bg-white/20 text-white"
                        : "bg-slate-300/70 dark:bg-slate-700 text-slate-700 dark:text-slate-300"
                        }`}
                    >
                      {roleLineCount}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveScriptTab("transcript")}
                    className={`flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] xl:text-xs font-semibold whitespace-nowrap transition-all ${activeScriptTab === "transcript"
                      ? "bg-[#5B8267] text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-700/60"
                      }`}
                  >
                    <FileText className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Lời thoại đồng bộ</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${activeScriptTab === "transcript"
                        ? "bg-white/20 text-white"
                        : "bg-slate-300/70 dark:bg-slate-700 text-slate-700 dark:text-slate-300"
                        }`}
                    >
                      {segments.length}
                    </span>
                  </button>
                </div>
              </div>

              {/* Active Tab Content */}
              {activeScriptTab === "timeline" ? (
                <RoomTimelineLines
                  embedded
                  timelineItems={timelineItems}
                  members={members}
                  roles={roles}
                  progressMap={progressMap}
                  currentLineId={currentLine?.id}
                  onPlayLine={handlePlayLine}
                  onPlayExtra={handlePlayExtra}
                  onSeekTo={handleSegmentClick}
                  isPlayingAudio={Boolean(playbackText)}
                  onStopPlayback={stopPlayer}
                  isAllDialogueCompleted={isAllDialogueCompleted}
                  myMember={myMember}
                  currentUserId={currentUserId}
                  assessmentsByMember={assessmentsByMember}
                  isLoadingAssessments={isLoadingAssessments}
                  onRefreshAssessments={refreshAllAssessments}
                  onPlayAudioUrl={handlePlayAudioUrl}
                  filterMode={timelineFilterMode}
                  onFilterModeChange={setTimelineFilterMode}
                  isHost={isHost}
                  sessionStatus={session.status}
                  roleLines={roleLines}
                  allAttempts={allAttempts}
                  isLineVideoReached={Boolean(currentLine && reachedLineId === currentLine.id)}
                  turnStartedAtMs={turnStartedAtMs}
                  onHostForceSkipLine={handleHostForceSkipLine}
                  onHostCancelMemberAttempt={handleHostCancelMemberAttempt}
                />
              ) : (
                <RoomTranscriptSync
                  embedded
                  segments={segments}
                  roleLines={roleLines}
                  members={members}
                  roles={roles}
                  currentLineId={currentLine?.id}
                  videoTime={videoTime}
                  onSegmentClick={handleSegmentClick}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Role selection popup when a learner enters without a chosen character */}
      <RoleSelectionModal
        isOpen={isRoleSelectionOpen && session.status === "Scheduled"}
        sessionTitle={session.title}
        myMember={myMember}
        members={members}
        roles={roles}
        roleLines={roleLines}
        onSelectRole={selectMemberRole}
        onClose={() => setIsRoleSelectionOpen(false)}
      />

      {/* Session completion celebration / cancelled summary modal */}
      <SessionCompletionModal
        isOpen={isCompletionModalOpen}
        isAllMembersCancelled={allMembersCancelledAttempt}
        sessionTitle={session.title}
        members={members}
        roles={roles}
        timelineItems={timelineItems}
        progressMap={progressMap}
        myMember={myMember}
        currentUserId={currentUserId}
        assessmentsByMember={assessmentsByMember}
        onPlayGroupDubbedVideo={() => {
          setIsCompletionModalOpen(false);
          if (typeof window !== "undefined") {
            sessionStorage.setItem(`shadowing_celebration_seen:${sessionId}`, "1");
          }
          handlePlayGroupDubbedVideo();
        }}
        onClose={() => {
          setIsCompletionModalOpen(false);
          if (typeof window !== "undefined") {
            sessionStorage.setItem(
              allMembersCancelledAttempt
                ? `shadowing_cancelled_seen:${sessionId}`
                : `shadowing_celebration_seen:${sessionId}`,
              "1"
            );
          }
        }}
      />
    </div>
  );
}

