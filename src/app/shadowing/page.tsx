"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  shadowingSessionApi,
  shadowingMemberApi,
  shadowingInvitationApi,
  shadowingAttemptApi,
  profileApi,
} from "@/api";
import { shadowingAnalyticsService } from "@/services/shadowing-analytics.service";
import { ShadowingSessionDto } from "@/types/shadowing-session";
import { ShadowingSessionInvitationDto } from "@/types/shadowing-invitation";
import { LearnerProfileResponse } from "@/types/profile";
import {
  LobbyHeader,
  SessionsDirectory,
  LobbySessionFilter,
  LobbySessionScoreInfo,
  VisibilityFilterOption,
} from "@/components/shadowing/lobby";
import {
  isCuratorAssessmentType,
  isNum,
  round1,
  selectPrimaryAssessment,
} from "@/components/shadowing/room/room-assessments";
import { getApiErrorMessage } from "@/lib/api-error";
import { markInvitationResponded } from "@/lib/shadowing-invitations";
import {
  EditSessionModal,
  EditSessionSubmitData,
} from "@/components/shadowing/edit-session-modal";

const isSameId = (a?: string | null, b?: string | null) =>
  !!a && !!b && a.toLowerCase() === b.toLowerCase();

export default function ShadowingLobbyPage() {
  const router = useRouter();

  // State
  const [activeFilter, setActiveFilter] = useState<LobbySessionFilter>("public");
  const [visibilityFilter, setVisibilityFilter] =
    useState<VisibilityFilterOption>("all");
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [publicSessions, setPublicSessions] = useState<ShadowingSessionDto[]>([]);
  const [mySessions, setMySessions] = useState<ShadowingSessionDto[]>([]);
  const [invitations, setInvitations] = useState<ShadowingSessionInvitationDto[]>([]);
  const [sessionScores, setSessionScores] = useState<Map<string, LobbySessionScoreInfo>>(
    () => new Map()
  );
  const [analyticsLoaded, setAnalyticsLoaded] = useState(false);
  const checkedFallbackIdsRef = useRef<Set<string>>(new Set());

  const [isLoadingPublic, setIsLoadingPublic] = useState(true);
  const [isLoadingMine, setIsLoadingMine] = useState(true);
  const [isLoadingInvites, setIsLoadingInvites] = useState(true);

  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [processingInviteId, setProcessingInviteId] = useState<string | null>(null);
  const [editingSession, setEditingSession] = useState<ShadowingSessionDto | null>(
    null
  );

  // Load Current User Profile
  useEffect(() => {
    profileApi
      .getProfile<LearnerProfileResponse>()
      .then((res) => {
        if (res?.id) {
          setCurrentUserId(res.id);
        }
      })
      .catch(() => {
        // Fallback: decode token from localStorage if available
        try {
          const token = localStorage.getItem("rakushu_access_token");
          if (token) {
            const payload = JSON.parse(
              atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
            );
            const uid =
              payload.sub ||
              payload.nameid ||
              payload[
                "http://schemas.xmlsoap.org/ws/2005/08/identity/claims/nameidentifier"
              ] ||
              payload.uid ||
              payload.userId;
            if (uid) setCurrentUserId(uid);
          }
        } catch {}
      });
  }, []);

  // Fetch Functions
  const fetchPublicSessions = useCallback(async () => {
    try {
      setIsLoadingPublic(true);
      const firstPage = await shadowingSessionApi.getAllShadowingSessions({
        visibility: "Public",
        pageNumber: 1,
        pageSize: 50,
      });
      const collected = [...(firstPage.items || [])];
      const maxPages = Math.min(firstPage.totalPages || 1, 10);
      if (maxPages > 1) {
        const extraPages = await Promise.all(
          Array.from({ length: maxPages - 1 }, (_, i) =>
            shadowingSessionApi
              .getAllShadowingSessions({
                visibility: "Public",
                pageNumber: i + 2,
                pageSize: 50,
              })
              .catch(() => null)
          )
        );
        extraPages.forEach((p) => {
          if (p?.items?.length) collected.push(...p.items);
        });
      }
      setPublicSessions(collected);
    } catch {
      setPublicSessions([]);
    } finally {
      setIsLoadingPublic(false);
    }
  }, []);

  const fetchMySessions = useCallback(async () => {
    try {
      setIsLoadingMine(true);
      const firstPage = await shadowingSessionApi.getMyShadowingSessions({
        pageNumber: 1,
        pageSize: 50,
      });
      const collected = [...(firstPage.items || [])];
      const maxPages = Math.min(firstPage.totalPages || 1, 10);
      if (maxPages > 1) {
        const extraPages = await Promise.all(
          Array.from({ length: maxPages - 1 }, (_, i) =>
            shadowingSessionApi
              .getMyShadowingSessions({
                pageNumber: i + 2,
                pageSize: 50,
              })
              .catch(() => null)
          )
        );
        extraPages.forEach((p) => {
          if (p?.items?.length) collected.push(...p.items);
        });
      }
      setMySessions(collected);
    } catch {
      setMySessions([]);
    } finally {
      setIsLoadingMine(false);
    }
  }, []);

  const fetchInvitations = useCallback(async () => {
    try {
      setIsLoadingInvites(true);
      const res = await shadowingInvitationApi.getMyShadowingSessionInvitations({
        status: "Pending",
        pageSize: 50,
      });
      setInvitations(res.items || []);
    } catch {
      setInvitations([]);
    } finally {
      setIsLoadingInvites(false);
    }
  }, []);

  const fetchSessionScores = useCallback(async () => {
    try {
      const analytics = await shadowingAnalyticsService.getShadowingAnalytics({
        period: "all",
      });
      const nextMap = new Map<string, LobbySessionScoreInfo>();
      const latestTimeBySession = new Map<string, number>();

      (analytics?.history || []).forEach((item) => {
        if (!item?.sessionId || !isNum(item.overallScore)) return;
        const key = item.sessionId.toLowerCase();
        const existing = nextMap.get(key);
        const itemTime = item.completedAt ? new Date(item.completedAt).getTime() : 0;
        const prevTime = latestTimeBySession.get(key) ?? -1;

        const itemIsCurator = isCuratorAssessmentType(item.assessmentType);
        const existingIsCurator = existing
          ? isCuratorAssessmentType(existing.assessmentType)
          : false;

        if (
          !existing ||
          (itemIsCurator && !existingIsCurator) ||
          (itemIsCurator === existingIsCurator && itemTime >= prevTime)
        ) {
          nextMap.set(key, {
            overallScore: round1(item.overallScore),
            accuracyScore: isNum(item.accuracyScore) ? round1(item.accuracyScore) : null,
            pitchScore: isNum(item.pitchScore) ? round1(item.pitchScore) : null,
            assessmentType: item.assessmentType,
          });
          latestTimeBySession.set(key, itemTime);
        }
      });

      setSessionScores(nextMap);
    } catch {
      // Bỏ qua nhẹ; sẽ fallback theo từng phòng hoàn thành bên dưới
    } finally {
      setAnalyticsLoaded(true);
    }
  }, []);

  const loadAllData = useCallback(async () => {
    checkedFallbackIdsRef.current.clear();
    await Promise.all([
      fetchPublicSessions(),
      fetchMySessions(),
      fetchInvitations(),
      fetchSessionScores(),
    ]);
  }, [fetchPublicSessions, fetchMySessions, fetchInvitations, fetchSessionScores]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // Fallback: với các phòng đã Completed mà người dùng tham gia nhưng chưa có trong analytics,
  // tự lấy điểm đánh giá phát âm trực tiếp từ attempts/assessments để hiển thị ngay ngoài danh sách
  useEffect(() => {
    if (!analyticsLoaded || !currentUserId) return;
    let cancelled = false;

    const allUniqueSessions = new Map<string, ShadowingSessionDto>();
    [...publicSessions, ...mySessions].forEach((s) => {
      if (s?.id && !allUniqueSessions.has(s.id.toLowerCase())) {
        allUniqueSessions.set(s.id.toLowerCase(), s);
      }
    });

    const missingCompleted = Array.from(allUniqueSessions.values())
      .filter((s) => {
        const isCompleted = String(s.status || "").toLowerCase().trim() === "completed";
        if (!isCompleted) return false;
        const key = s.id.toLowerCase();
        if (sessionScores.has(key) || checkedFallbackIdsRef.current.has(key)) {
          return false;
        }
        const isHost = isSameId(s.host?.id, currentUserId);
        const isMember =
          isHost || (s.members || []).some((m) => isSameId(m.user?.id, currentUserId));
        return isMember;
      })
      .slice(0, 12);

    if (missingCompleted.length === 0) return;

    missingCompleted.forEach((s) => checkedFallbackIdsRef.current.add(s.id.toLowerCase()));

    (async () => {
      const updates: Array<[string, LobbySessionScoreInfo]> = [];
      await Promise.allSettled(
        missingCompleted.map(async (s) => {
          try {
            const attemptListRes = await shadowingAttemptApi.getShadowingAttempts(s.id);
            const attempts = attemptListRes?.attempts || [];
            if (attempts.length === 0) return;

            const myMember = (s.members || []).find((m) =>
              isSameId(m.user?.id, currentUserId)
            );
            const myMemberId = myMember?.id;
            const myRoleId = myMember?.shadowingRoleId || myMember?.role?.id;

            const myAttempt =
              attempts.find(
                (a) =>
                  (myMemberId && isSameId(a.memberId, myMemberId)) ||
                  isSameId(a.memberId, currentUserId) ||
                  (myRoleId && isSameId(a.roleId, myRoleId))
              ) || (attempts.length === 1 ? attempts[0] : undefined);

            if (!myAttempt || String(myAttempt.status || "").toLowerCase() === "cancelled") {
              return;
            }

            const asmRes = await shadowingAttemptApi.getShadowingAttemptAssessments(
              s.id,
              myAttempt.id,
              { pageNumber: 1, pageSize: 20 }
            );
            const primary = selectPrimaryAssessment(asmRes?.assessments || []);
            if (primary && isNum(primary.overallScore)) {
              updates.push([
                s.id.toLowerCase(),
                {
                  overallScore: round1(primary.overallScore),
                  assessmentType: primary.type,
                },
              ]);
            }
          } catch {
            // Bỏ qua nếu phòng không có quyền xem hoặc chưa có điểm
          }
        })
      );

      if (!cancelled && updates.length > 0) {
        setSessionScores((prev) => {
          const merged = new Map(prev);
          updates.forEach(([k, v]) => {
            if (!merged.has(k)) merged.set(k, v);
          });
          return merged;
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [analyticsLoaded, currentUserId, publicSessions, mySessions, sessionScores]);

  const activeMemberSession = useMemo(() => {
    if (!currentUserId) return null;
    const all = [...mySessions, ...publicSessions];
    return (
      all.find((s) => {
        const st = String(s.status || "").toLowerCase().trim();
        if (st !== "scheduled" && st !== "inprogress") return false;
        const isHost = isSameId(s.host?.id, currentUserId);
        const isMem = (s.members || []).some((m) => isSameId(m.user?.id, currentUserId));
        return isHost || isMem;
      }) || null
    );
  }, [mySessions, publicSessions, currentUserId]);

  // Actions
  const handleEnterSession = (sessionId: string) => {
    const target = [...mySessions, ...publicSessions].find((s) =>
      isSameId(s.id, sessionId)
    );
    const targetStatus = String(target?.status || "").toLowerCase().trim();
    const isTargetActive =
      targetStatus === "scheduled" || targetStatus === "inprogress" || !target;
    if (
      activeMemberSession &&
      !isSameId(activeMemberSession.id, sessionId) &&
      isTargetActive
    ) {
      toast.error(
        `Bạn đang là thành viên của phòng "${activeMemberSession.title || "khác"}". Vui lòng rời hoặc hoàn thành phòng hiện tại trước khi vào phòng khác.`
      );
      return;
    }
    router.push(`/shadowing/${sessionId}`);
  };

  const handleJoinSession = async (sessionId: string) => {
    if (activeMemberSession && !isSameId(activeMemberSession.id, sessionId)) {
      toast.error(
        `Bạn đang là thành viên của phòng "${activeMemberSession.title || "khác"}". Vui lòng rời hoặc hoàn thành phòng hiện tại trước khi tham gia phòng khác.`
      );
      return;
    }
    try {
      setJoiningId(sessionId);
      await shadowingMemberApi.joinShadowingSession(sessionId);
      toast.success("Tham gia phòng thành công!");
      await loadAllData();
      router.push(`/shadowing/${sessionId}`);
    } catch (err: unknown) {
      toast.error(
        getApiErrorMessage(err, "Không thể tham gia phòng. Vui lòng thử lại sau.")
      );
    } finally {
      setJoiningId(null);
    }
  };

  const notifySessionRoom = (
    targetSessionId?: string | null,
    type = "INVITATION_RESPONDED",
    extra?: Record<string, unknown>
  ) => {
    if (typeof window === "undefined" || !targetSessionId) return;
    try {
      if ("BroadcastChannel" in window) {
        const ch = new BroadcastChannel(`rakushu_shadowing_${targetSessionId}`);
        ch.postMessage({
          type,
          sessionId: targetSessionId,
          timestamp: Date.now(),
          ...extra,
        });
        ch.close();
      }
    } catch {}
  };

  const handleAcceptInvitation = async (invitationId: string, sessionId: string) => {
    if (activeMemberSession && !isSameId(activeMemberSession.id, sessionId)) {
      toast.error(
        `Bạn đang là thành viên của phòng "${activeMemberSession.title || "khác"}". Vui lòng rời hoặc hoàn thành phòng hiện tại trước khi tham gia phòng khác.`
      );
      return;
    }
    try {
      setProcessingInviteId(invitationId);
      await shadowingInvitationApi.respondShadowingSessionInvitation(invitationId, {
        status: "Accepted",
      });
      markInvitationResponded(sessionId, invitationId);
      setInvitations((prev) => prev.filter((inv) => !isSameId(inv.id, invitationId)));
      notifySessionRoom(sessionId, "INVITATION_ACCEPTED", { invitationId });
      toast.success("Đã chấp nhận lời mời");
      await loadAllData();
      router.push(`/shadowing/${sessionId}`);
    } catch (err: unknown) {
      toast.error(
        getApiErrorMessage(err, "Không thể xử lý lời mời. Vui lòng thử lại.")
      );
    } finally {
      setProcessingInviteId(null);
    }
  };

  const handleDeclineInvitation = async (invitationId: string) => {
    const matchedInvite = invitations.find((inv) => isSameId(inv.id, invitationId));
    try {
      setProcessingInviteId(invitationId);
      await shadowingInvitationApi.respondShadowingSessionInvitation(invitationId, {
        status: "Rejected",
      });
      if (matchedInvite?.sessionId) {
        markInvitationResponded(matchedInvite.sessionId, invitationId);
        notifySessionRoom(matchedInvite.sessionId, "INVITATION_REJECTED", {
          invitationId,
        });
      }
      setInvitations((prev) => prev.filter((inv) => !isSameId(inv.id, invitationId)));
      toast.success("Đã từ chối lời mời");
      await fetchInvitations();
    } catch (err: unknown) {
      toast.error(
        getApiErrorMessage(err, "Không thể từ chối lời mời. Vui lòng thử lại.")
      );
    } finally {
      setProcessingInviteId(null);
    }
  };

  const handleUpdateSession = async (
    targetSessionId: string,
    data: EditSessionSubmitData
  ) => {
    try {
      await shadowingSessionApi.updateShadowingSession(targetSessionId, data);
      toast.success("Đã cập nhật thông tin phòng");
      setEditingSession(null);
      await Promise.all([fetchPublicSessions(), fetchMySessions()]);
    } catch (err: unknown) {
      toast.error(
        getApiErrorMessage(err, "Không thể cập nhật thông tin phòng.")
      );
      throw err;
    }
  };

  const isExpiredSession = (session: ShadowingSessionDto) =>
    String(session.status || "").toLowerCase().trim() === "expired";

  // Ẩn các phiên đã hết hạn (Expired) khỏi danh sách Phòng công khai
  const visiblePublicSessions = useMemo(
    () => publicSessions.filter((session) => !isExpiredSession(session)),
    [publicSessions]
  );

  // Filter "Phòng của tôi": chỉ giữ phòng do chính người dùng làm chủ phòng (hoặc phòng riêng tư được mời)
  // Phòng công khai của người dùng khác đã tham gia sẽ hiển thị ở mục "Phòng công khai"
  const displayedMySessions = useMemo(() => {
    const nonExpired = mySessions.filter((session) => !isExpiredSession(session));
    if (!currentUserId) return nonExpired;
    const myIdLower = currentUserId.toLowerCase();
    return nonExpired.filter((session) => {
      const isHost =
        !!session.host?.id && session.host.id.toLowerCase() === myIdLower;
      const isPrivate =
        String(session.visibility || "").toLowerCase() === "private";
      return isHost || isPrivate;
    });
  }, [mySessions, currentUserId]);

  const handleFilterChange = (nextFilter: LobbySessionFilter) => {
    setActiveFilter(nextFilter);
    setVisibilityFilter("all");
  };

  const handleVisibilityFilterChange = (nextVisibility: VisibilityFilterOption) => {
    setVisibilityFilter(nextVisibility);
  };

  return (
    <div className="w-full space-y-4 px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
      {/* 1. Top Breadcrumb & Controls Bar */}
      <LobbyHeader
        activeFilter={activeFilter}
        onFilterChange={handleFilterChange}
        publicCount={visiblePublicSessions.length}
        myCount={displayedMySessions.length}
        activeMemberSession={activeMemberSession}
        invitations={invitations}
        isLoadingInvites={isLoadingInvites}
        onAcceptInvitation={handleAcceptInvitation}
        onDeclineInvitation={handleDeclineInvitation}
        processingInviteId={processingInviteId}
      />

      {activeMemberSession && (
        <div className="rounded-xl border border-[#5B8267]/30 bg-[#5B8267]/8 dark:bg-[#5B8267]/15 px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <span className="text-slate-700 dark:text-slate-200">
            Bạn đang tham gia phòng{" "}
            <strong className="text-[#395342] dark:text-[#b5dec0]">
              {activeMemberSession.title || "luyện nói"}
            </strong>
            . Không thể tham gia hoặc tạo phòng khác cho đến khi rời hoặc hoàn thành phòng này.
          </span>
          <button
            type="button"
            onClick={() => router.push(`/shadowing/${activeMemberSession.id}`)}
            className="px-3 py-1.5 rounded-lg bg-[#5B8267] hover:bg-[#476952] text-white font-semibold transition-colors shrink-0 self-start sm:self-auto cursor-pointer"
          >
            Quay lại phòng
          </button>
        </div>
      )}

      {/* 2. Full-Width Session Directory (Mặc định: Phòng công khai) */}
      <SessionsDirectory
        mode={activeFilter}
        sessions={activeFilter === "public" ? visiblePublicSessions : displayedMySessions}
        isLoading={activeFilter === "public" ? isLoadingPublic : isLoadingMine}
        currentUserId={currentUserId}
        activeMemberSession={activeMemberSession}
        sessionScores={sessionScores}
        visibilityFilter={visibilityFilter}
        onVisibilityFilterChange={handleVisibilityFilterChange}
        onJoin={handleJoinSession}
        onEnter={handleEnterSession}
        onEdit={(session) => setEditingSession(session)}
        joiningId={joiningId}
      />

      <EditSessionModal
        session={editingSession}
        isOpen={Boolean(editingSession)}
        onClose={() => setEditingSession(null)}
        onSubmit={handleUpdateSession}
      />
    </div>
  );
}

