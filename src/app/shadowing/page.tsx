"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import {
  shadowingSessionApi,
  shadowingMemberApi,
  shadowingInvitationApi,
  profileApi,
} from "@/api";
import { ShadowingSessionDto } from "@/types/shadowing-session";
import { ShadowingSessionInvitationDto } from "@/types/shadowing-invitation";
import { LearnerProfileResponse } from "@/types/profile";
import {
  LobbyHeader,
  SessionsDirectory,
  LobbySessionFilter,
  VisibilityFilterOption,
} from "@/components/shadowing/lobby";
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

  const [isLoadingPublic, setIsLoadingPublic] = useState(true);
  const [isLoadingMine, setIsLoadingMine] = useState(true);
  const [isLoadingInvites, setIsLoadingInvites] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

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
      const res = await shadowingSessionApi.getAllShadowingSessions({
        visibility: "Public",
        pageSize: 50,
      });
      setPublicSessions(res.items || []);
    } catch {
      setPublicSessions([]);
    } finally {
      setIsLoadingPublic(false);
    }
  }, []);

  const fetchMySessions = useCallback(async () => {
    try {
      setIsLoadingMine(true);
      const res = await shadowingSessionApi.getMyShadowingSessions({
        pageSize: 50,
      });
      setMySessions(res.items || []);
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

  const loadAllData = useCallback(async () => {
    await Promise.all([
      fetchPublicSessions(),
      fetchMySessions(),
      fetchInvitations(),
    ]);
  }, [fetchPublicSessions, fetchMySessions, fetchInvitations]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await loadAllData();
    setIsRefreshing(false);
    toast.success("Đã cập nhật danh sách phòng mới nhất");
  };

  // Actions
  const handleEnterSession = (sessionId: string) => {
    router.push(`/shadowing/${sessionId}`);
  };

  const handleJoinSession = async (sessionId: string) => {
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

  // Filter "Phòng của tôi": chỉ giữ phòng do chính người dùng làm chủ phòng (hoặc phòng riêng tư được mời)
  // Phòng công khai của người dùng khác đã tham gia sẽ hiển thị ở mục "Phòng công khai"
  const displayedMySessions = useMemo(() => {
    if (!currentUserId) return mySessions;
    const myIdLower = currentUserId.toLowerCase();
    return mySessions.filter((session) => {
      const isHost =
        !!session.host?.id && session.host.id.toLowerCase() === myIdLower;
      const isPrivate =
        String(session.visibility || "").toLowerCase() === "private";
      return isHost || isPrivate;
    });
  }, [mySessions, currentUserId]);

  const handleQuickEnter = (roomCode: string) => {
    let cleanId = roomCode.trim();
    if (!cleanId) {
      toast.error("Vui lòng nhập mã phòng để tham gia.");
      return;
    }

    // Hỗ trợ người dùng dán nguyên đường dẫn phòng
    const pathMatch = cleanId.match(/\/shadowing\/([^/?#]+)/i);
    if (pathMatch?.[1]) {
      cleanId = pathMatch[1].trim();
    }

    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(cleanId)) {
      toast.error("Mã phòng không đúng định dạng. Vui lòng kiểm tra lại mã phòng.");
      return;
    }

    router.push(`/shadowing/${cleanId}`);
  };

  const handleFilterChange = (nextFilter: LobbySessionFilter) => {
    setActiveFilter(nextFilter);
    setVisibilityFilter("all");
  };

  const handleVisibilityFilterChange = (nextVisibility: VisibilityFilterOption) => {
    if (activeFilter === "public" && nextVisibility === "Private") {
      setActiveFilter("mine");
      setVisibilityFilter("Private");
      return;
    }
    setVisibilityFilter(nextVisibility);
  };

  return (
    <div className="w-full space-y-4 px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
      <Toaster position="top-right" />

      {/* 1. Top Breadcrumb & Controls Bar */}
      <LobbyHeader
        activeFilter={activeFilter}
        onFilterChange={handleFilterChange}
        publicCount={publicSessions.length}
        myCount={displayedMySessions.length}
        onRefresh={handleManualRefresh}
        isRefreshing={isRefreshing}
        onQuickEnter={handleQuickEnter}
        invitations={invitations}
        isLoadingInvites={isLoadingInvites}
        onAcceptInvitation={handleAcceptInvitation}
        onDeclineInvitation={handleDeclineInvitation}
        processingInviteId={processingInviteId}
      />

      {/* 2. Full-Width Session Directory (Mặc định: Phòng công khai) */}
      <SessionsDirectory
        mode={activeFilter}
        sessions={activeFilter === "public" ? publicSessions : displayedMySessions}
        isLoading={activeFilter === "public" ? isLoadingPublic : isLoadingMine}
        currentUserId={currentUserId}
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

