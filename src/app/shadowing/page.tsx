"use client";

import React, { useState, useEffect, useCallback } from "react";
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
  PublicSessionsCard,
  MySessionsCard,
  PendingInvitationsCard,
} from "@/components/shadowing/lobby";

export default function ShadowingLobbyPage() {
  const router = useRouter();

  // State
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
        status: "Scheduled",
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
    } catch (err: any) {
      toast.error(err?.message || "Không thể tham gia phòng. Vui lòng thử lại sau.");
    } finally {
      setJoiningId(null);
    }
  };

  const handleAcceptInvitation = async (invitationId: string, sessionId: string) => {
    try {
      setProcessingInviteId(invitationId);
      await shadowingInvitationApi.respondShadowingSessionInvitation(invitationId, {
        status: "Accepted",
      });
      toast.success("Đã chấp nhận lời mời");
      await loadAllData();
      router.push(`/shadowing/${sessionId}`);
    } catch (err: any) {
      toast.error(err?.message || "Không thể xử lý lời mời. Vui lòng thử lại.");
    } finally {
      setProcessingInviteId(null);
    }
  };

  const handleDeclineInvitation = async (invitationId: string) => {
    try {
      setProcessingInviteId(invitationId);
      await shadowingInvitationApi.respondShadowingSessionInvitation(invitationId, {
        status: "Rejected",
      });
      toast.success("Đã từ chối lời mời");
      await fetchInvitations();
    } catch (err: any) {
      toast.error(err?.message || "Không thể từ chối lời mời. Vui lòng thử lại.");
    } finally {
      setProcessingInviteId(null);
    }
  };

  const handleQuickEnter = (roomCode: string) => {
    const cleanId = roomCode.trim();
    if (!cleanId) return;
    router.push(`/shadowing/${cleanId}`);
  };

  return (
    <div className="w-full space-y-5 px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
      <Toaster position="top-right" />

      {/* 1. Header Banner */}
      <LobbyHeader
        onRefresh={handleManualRefresh}
        isRefreshing={isRefreshing}
        onQuickEnter={handleQuickEnter}
        pendingCount={invitations.length}
      />

      {/* 2. Main 3-Column Lobby Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Cột 1: Phòng công khai */}
        <PublicSessionsCard
          sessions={publicSessions}
          isLoading={isLoadingPublic}
          currentUserId={currentUserId}
          onJoin={handleJoinSession}
          onEnter={handleEnterSession}
          joiningId={joiningId}
        />

        {/* Cột 2: Phòng của tôi */}
        <MySessionsCard
          sessions={mySessions}
          isLoading={isLoadingMine}
          currentUserId={currentUserId}
          onEnter={handleEnterSession}
        />

        {/* Cột 3: Lời mời nhận được */}
        <PendingInvitationsCard
          invitations={invitations}
          isLoading={isLoadingInvites}
          onAccept={handleAcceptInvitation}
          onDecline={handleDeclineInvitation}
          processingId={processingInviteId}
        />
      </div>
    </div>
  );
}

