"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Users2,
  CalendarClock,
  Clock,
  Film,
  ArrowRight,
  Plus,
  ShieldCheck,
  Globe,
  Lock,
  LogIn,
  Loader2,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { shadowingSessionApi } from "@/api/shadowing-session.api";
import { shadowingMemberApi } from "@/api/shadowing-member.api";
import { getAccessToken } from "@/api/axios-client";
import { getApiErrorMessage } from "@/lib/api-error";
import { ShadowingSessionDto } from "@/types/shadowing-session";
import {
  formatSessionDateTime,
  getSessionStatusBadge,
} from "@/components/shadowing/lobby/lobby-utils";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 3;

const isSameId = (a?: string | null, b?: string | null) =>
  Boolean(a && b && a.toLowerCase() === b.toLowerCase());

interface ScheduledShadowingCardProps {
  isLoading?: boolean;
}

interface SessionItemWithMeta extends ShadowingSessionDto {
  isMine?: boolean;
}

function getUserIdFromToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const token = getAccessToken();
    if (!token) return null;
    const base64Url = token.split(".")[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    const decoded = JSON.parse(jsonPayload);
    return (
      decoded?.sub ||
      decoded?.nameid ||
      decoded?.uid ||
      decoded?.userId ||
      decoded?.[
        "http://schemas.xmlsoap.org/ws/2005/08/identity/claims/nameidentifier"
      ] ||
      null
    );
  } catch {
    return null;
  }
}

export function ScheduledShadowingCard({
  isLoading: externalLoading,
}: ScheduledShadowingCardProps) {
  const router = useRouter();
  const [sessions, setSessions] = useState<SessionItemWithMeta[]>([]);
  const [internalLoading, setInternalLoading] = useState<boolean>(true);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [currentUserId] = useState<string | null>(() => getUserIdFromToken());

  const fetchScheduledSessions = useCallback(async () => {
    try {
      setInternalLoading(true);
      const [myInProgressRes, myScheduledRes, publicRes] = await Promise.allSettled([
        shadowingSessionApi.getMyShadowingSessions({
          status: "InProgress",
          pageSize: 30,
        }),
        shadowingSessionApi.getMyShadowingSessions({
          status: "Scheduled",
          pageSize: 30,
        }),
        shadowingSessionApi.getAllShadowingSessions({
          status: "Scheduled",
          visibility: "Public",
          pageSize: 30,
        }),
      ]);

      const mergedMap = new Map<string, SessionItemWithMeta>();

      const addMineIfActive = (items?: ShadowingSessionDto[] | null) => {
        if (!Array.isArray(items)) return;
        items.forEach((s) => {
          const st = String(s.status || "").toLowerCase();
          if (st === "scheduled" || st === "inprogress") {
            mergedMap.set(s.id, { ...s, isMine: true });
          }
        });
      };

      if (myInProgressRes.status === "fulfilled") {
        addMineIfActive(myInProgressRes.value?.items);
      }
      if (myScheduledRes.status === "fulfilled") {
        addMineIfActive(myScheduledRes.value?.items);
      }

      if (
        publicRes.status === "fulfilled" &&
        Array.isArray(publicRes.value?.items)
      ) {
        publicRes.value.items.forEach((s) => {
          if (mergedMap.has(s.id)) return;
          const st = String(s.status || "").toLowerCase();
          if (st !== "scheduled") return;
          const alreadyMember = Boolean(
            currentUserId &&
              (isSameId(s.host?.id, currentUserId) ||
                (s.members || []).some((m) => isSameId(m.user?.id, currentUserId)))
          );
          mergedMap.set(s.id, { ...s, isMine: alreadyMember });
        });
      }

      const list = Array.from(mergedMap.values()).sort((a, b) => {
        // 1. Sessions user participates in come before joinable public sessions
        if (Boolean(a.isMine) !== Boolean(b.isMine)) {
          return a.isMine ? -1 : 1;
        }
        // 2. For user's sessions, InProgress comes before Scheduled
        const aInProg = String(a.status || "").toLowerCase() === "inprogress";
        const bInProg = String(b.status || "").toLowerCase() === "inprogress";
        if (aInProg !== bInProg) {
          return aInProg ? -1 : 1;
        }
        // 3. Sort chronologically by scheduledStartAt
        const timeA = a.scheduledStartAt
          ? new Date(a.scheduledStartAt).getTime()
          : Number.MAX_SAFE_INTEGER;
        const timeB = b.scheduledStartAt
          ? new Date(b.scheduledStartAt).getTime()
          : Number.MAX_SAFE_INTEGER;
        return timeA - timeB;
      });

      setSessions(list);
    } catch {
      setSessions([]);
    } finally {
      setInternalLoading(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    fetchScheduledSessions();
  }, [fetchScheduledSessions]);

  const activeMemberSession = useMemo(() => {
    return (
      sessions.find((s) => {
        const st = String(s.status || "").toLowerCase().trim();
        if (st !== "scheduled" && st !== "inprogress") return false;
        const isHost = isSameId(s.host?.id, currentUserId);
        const isMem = (s.members || []).some((m) =>
          isSameId(m.user?.id, currentUserId)
        );
        return Boolean(s.isMine) || isHost || isMem;
      }) || null
    );
  }, [sessions, currentUserId]);

  const handleJoinPublicSession = async (sessionId: string) => {
    if (activeMemberSession && !isSameId(activeMemberSession.id, sessionId)) {
      const msg = `Bạn đang là thành viên của phòng "${activeMemberSession.title || "khác"}". Vui lòng rời hoặc hoàn thành phòng hiện tại trước khi tham gia phòng khác.`;
      setJoinError(msg);
      toast.error(msg);
      return;
    }
    try {
      setJoinError(null);
      setJoiningId(sessionId);
      await shadowingMemberApi.joinShadowingSession(sessionId);
      toast.success("Tham gia phòng thành công!");
      router.push(`/shadowing/${sessionId}`);
    } catch (err: unknown) {
      const msg = getApiErrorMessage(
        err,
        "Không thể tham gia phòng. Vui lòng thử lại sau."
      );
      setJoinError(msg);
      toast.error(msg);
      setJoiningId(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(sessions.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedSessions = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return sessions.slice(start, start + PAGE_SIZE);
  }, [sessions, safePage]);

  const showSkeleton =
    externalLoading !== undefined ? externalLoading && internalLoading : internalLoading;

  return (
    <div className="w-full h-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 md:p-6 shadow-sm flex flex-col gap-4 transition-all overflow-hidden">
      {/* 1. Header: Tiêu đề bên trái + Nút vào luyện nói ở góc trên bên phải */}
      <div className="flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <CalendarClock className="w-4 h-4 text-[#5B8267] dark:text-[#a3c4ad] shrink-0" />
          <h3 className="text-base font-extrabold text-[#2d3436] dark:text-white tracking-tight truncate">
            Lịch luyện nói
          </h3>
          {!showSkeleton && sessions.length > 0 && (
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-transparent dark:border-[#7da78c]/40 shrink-0">
              {sessions.length}
            </span>
          )}
        </div>

        <Link
          href="/shadowing"
          className="py-1.5 px-3 sm:px-3.5 rounded-xl bg-[#5B8267] hover:bg-[#476952] text-white font-extrabold text-xs flex items-center gap-1.5 shadow-sm shadow-[#5B8267]/25 transition-all group shrink-0"
        >
          <Users2 className="w-3.5 h-3.5" />
          <span>Vào luyện nói</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>

      {/* Inline error when joining fails */}
      {joinError && (
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-2 flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300 shrink-0">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span className="flex-1">{joinError}</span>
        </div>
      )}

      {/* 2. Danh sách các phiên luyện nói (phân trang 3 lịch/trang) */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-2.5">
        {showSkeleton ? (
          <div className="space-y-2.5 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div
                key={`sk-sh-${i}`}
                className="h-[88px] w-full rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/50"
              />
            ))}
          </div>
        ) : sessions.length === 0 ? (
          <div className="h-full min-h-[210px] py-8 px-4 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col items-center justify-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#a3c4ad] flex items-center justify-center">
              <CalendarClock className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                Chưa có buổi luyện nói nào được lên lịch
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500 max-w-xs mx-auto leading-relaxed">
                Hãy tạo phòng mới từ video yêu thích hoặc vào luyện nói để tham gia cùng bạn học.
              </p>
            </div>
            <Link
              href="/shadowing/create"
              className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#5B8267]/10 dark:bg-[#5B8267]/25 hover:bg-[#5B8267]/20 dark:hover:bg-[#5B8267]/35 text-[#5B8267] dark:text-[#b5dec0] border border-transparent dark:border-[#7da78c]/45 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Lên lịch phòng mới</span>
            </Link>
          </div>
        ) : (
          paginatedSessions.map((session) => {
            const isHost = isSameId(session.host?.id, currentUserId);
            const isMember = Boolean(session.isMine) || isHost;
            const isOtherActiveBlocked = Boolean(
              activeMemberSession && !isSameId(activeMemberSession.id, session.id)
            );
            const activeBlockReason = isOtherActiveBlocked
              ? `Bạn đang là thành viên của phòng "${activeMemberSession?.title || "khác"}". Vui lòng rời hoặc hoàn thành phòng hiện tại trước khi vào phòng khác.`
              : undefined;
            const isInProgress =
              String(session.status || "").toLowerCase() === "inprogress";
            const isPrivate =
              String(session.visibility || "").toLowerCase() === "private";
            const badge = getSessionStatusBadge(session.status);
            const memberCount =
              session.currentMemberNumbers ??
              (session.members ? session.members.length : 1);
            const maxMembers = session.maxMemberNumbers || 2;
            const isFull = memberCount >= maxMembers;
            const isJoining = joiningId === session.id;

            return (
              <div
                key={session.id}
                className={cn(
                  "group p-3.5 rounded-2xl border transition-all flex flex-col gap-2",
                  isMember && isInProgress
                    ? "border-[#5B8267]/40 dark:border-[#7da78c]/55 bg-[#5B8267]/5 dark:bg-[#5B8267]/20 hover:border-[#5B8267]/60 dark:hover:border-[#a3c4ad]/70"
                    : "border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 hover:border-[#5B8267]/40 dark:hover:border-[#7da78c]/50 hover:shadow-xs"
                )}
              >
                {/* Hàng 1: Tên phòng + Badge trạng thái */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-[#5B8267] dark:group-hover:text-[#a3c4ad] transition-colors truncate">
                      {session.title || "Phòng luyện nói"}
                    </h4>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      <Film className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">
                        {session.material?.video?.title || "Video bài học"}
                      </span>
                    </div>
                  </div>

                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0",
                      isInProgress
                        ? "bg-[#5B8267]/15 dark:bg-[#5B8267]/30 text-[#395342] dark:text-[#c7dccd] border-[#5B8267]/30 dark:border-[#7da78c]/55"
                        : badge.variant === "warning"
                          ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
                          : "bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] border-[#5B8267]/20 dark:border-[#7da78c]/45"
                    )}
                  >
                    {isInProgress && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#5B8267] dark:bg-[#a3c4ad] animate-pulse" />
                    )}
                    <span>{badge.label}</span>
                  </span>
                </div>

                {/* Hàng 2: Thời gian + Thành viên + Vai trò/Chủ phòng + Nút hành động */}
                <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 min-w-0 flex-wrap">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                      <Clock className="w-3 h-3 text-[#5B8267] shrink-0" />
                      <span>
                        {formatSessionDateTime(session.scheduledStartAt)}
                      </span>
                    </span>

                    <span className="inline-flex items-center gap-1">
                      <Users2 className="w-3 h-3 text-slate-400 shrink-0" />
                      <span>
                        {memberCount}/{maxMembers}
                      </span>
                    </span>

                    {isHost ? (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] font-semibold text-[10px]">
                        <ShieldCheck className="w-2.5 h-2.5" />
                        <span>Chủ phòng</span>
                      </span>
                    ) : isMember ? (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-700 dark:text-sky-300 font-semibold text-[10px]">
                        {isPrivate ? <Lock className="w-2.5 h-2.5" /> : <Users2 className="w-2.5 h-2.5" />}
                        <span>Đã tham gia</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] text-sky-600 dark:text-sky-400 truncate max-w-[140px]">
                        <Globe className="w-2.5 h-2.5 shrink-0" />
                        <span className="truncate">
                          {session.host?.fullName || "Công khai"}
                        </span>
                      </span>
                    )}
                  </div>

                  {isMember ? (
                    isOtherActiveBlocked ? (
                      <button
                        type="button"
                        disabled
                        title={activeBlockReason}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed inline-flex items-center gap-1 shrink-0"
                      >
                        <span>Đang ở phòng khác</span>
                      </button>
                    ) : (
                      <Link
                        href={`/shadowing/${session.id}`}
                        className={cn(
                          "px-3 py-1.5 rounded-xl text-xs font-bold text-white transition-all inline-flex items-center gap-1 shadow-2xs shrink-0",
                          isInProgress
                            ? "bg-[#5B8267] hover:bg-[#476952] dark:bg-[#5B8267] dark:hover:bg-[#6b9678] dark:ring-1 dark:ring-[#a3c4ad]/45"
                            : "bg-[#5B8267] hover:bg-[#476952] dark:bg-[#5B8267] dark:hover:bg-[#6b9678]"
                        )}
                      >
                        <span>{isInProgress ? "Vào luyện" : "Vào phòng"}</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleJoinPublicSession(session.id)}
                      disabled={isFull || isJoining || isOtherActiveBlocked}
                      title={isOtherActiveBlocked ? activeBlockReason : undefined}
                      className={cn(
                        "px-3 py-1.5 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1 shadow-2xs shrink-0",
                        isFull || isOtherActiveBlocked
                          ? "bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed shadow-none"
                          : "bg-[#5B8267] hover:bg-[#476952] text-white cursor-pointer"
                      )}
                    >
                      {isJoining ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" />
                          <span>Đang vào...</span>
                        </>
                      ) : isOtherActiveBlocked ? (
                        <span>Đang ở phòng khác</span>
                      ) : isFull ? (
                        <span>Đủ người</span>
                      ) : (
                        <>
                          <LogIn className="w-3 h-3" />
                          <span>Tham gia</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 3. Phân trang: 3 lịch / trang */}
      {!showSkeleton && totalPages > 1 && (
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Trang {safePage}/{totalPages} · {sessions.length} lịch
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              aria-label="Trang trước"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                className={cn(
                  "min-w-[26px] h-7 px-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer",
                  page === safePage
                    ? "bg-[#5B8267] text-white"
                    : "border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
                )}
              >
                {page}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              aria-label="Trang sau"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
