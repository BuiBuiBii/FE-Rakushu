"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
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
} from "lucide-react";
import { shadowingSessionApi } from "@/api/shadowing-session.api";
import { getAccessToken } from "@/api/axios-client";
import { ShadowingSessionDto } from "@/types/shadowing-session";
import {
  formatSessionDateTime,
  getSessionStatusBadge,
} from "@/components/shadowing/lobby/lobby-utils";
import { cn } from "@/lib/utils";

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
  const [sessions, setSessions] = useState<SessionItemWithMeta[]>([]);
  const [internalLoading, setInternalLoading] = useState<boolean>(true);
  const [currentUserId] = useState<string | null>(() => getUserIdFromToken());

  const fetchScheduledSessions = useCallback(async () => {
    try {
      setInternalLoading(true);
      const [myRes, publicRes] = await Promise.allSettled([
        shadowingSessionApi.getMyShadowingSessions({
          status: "Scheduled",
          pageSize: 10,
        }),
        shadowingSessionApi.getAllShadowingSessions({
          status: "Scheduled",
          visibility: "Public",
          pageSize: 10,
        }),
      ]);

      const mergedMap = new Map<string, SessionItemWithMeta>();

      if (myRes.status === "fulfilled" && Array.isArray(myRes.value?.items)) {
        myRes.value.items.forEach((s) => {
          mergedMap.set(s.id, { ...s, isMine: true });
        });
      }

      if (
        publicRes.status === "fulfilled" &&
        Array.isArray(publicRes.value?.items)
      ) {
        publicRes.value.items.forEach((s) => {
          if (!mergedMap.has(s.id)) {
            mergedMap.set(s.id, { ...s, isMine: false });
          }
        });
      }

      const list = Array.from(mergedMap.values()).sort((a, b) => {
        if (Boolean(a.isMine) !== Boolean(b.isMine)) {
          return a.isMine ? -1 : 1;
        }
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
  }, []);

  useEffect(() => {
    fetchScheduledSessions();
  }, [fetchScheduledSessions]);

  const showSkeleton =
    externalLoading !== undefined ? externalLoading && internalLoading : internalLoading;

  return (
    <div className="w-full h-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 md:p-6 shadow-sm flex flex-col gap-4 transition-all overflow-hidden">
      {/* 1. Header: Tiêu đề bên trái + Nút vào trang Shadowing ở góc trên bên phải */}
      <div className="flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <CalendarClock className="w-4 h-4 text-[#5B8267] shrink-0" />
          <h3 className="text-base font-extrabold text-[#2d3436] dark:text-white tracking-tight truncate">
            Lịch hẹn Shadowing
          </h3>
          {!showSkeleton && sessions.length > 0 && (
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 shrink-0">
              {sessions.length}
            </span>
          )}
        </div>

        <Link
          href="/shadowing"
          className="py-1.5 px-3 sm:px-3.5 rounded-xl bg-[#5B8267] hover:bg-[#476952] text-white font-extrabold text-xs flex items-center gap-1.5 shadow-sm shadow-[#5B8267]/25 transition-all group shrink-0"
        >
          <Users2 className="w-3.5 h-3.5" />
          <span>Vào trang Shadowing</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>

      {/* 2. Danh sách các phiên Shadowing đã lên lịch */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-2.5 max-h-[360px]">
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
            <div className="w-11 h-11 rounded-2xl bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center">
              <CalendarClock className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                Chưa có buổi luyện nói nào được lên lịch
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500 max-w-xs mx-auto leading-relaxed">
                Hãy tạo phòng mới từ video yêu thích hoặc vào trang Shadowing để tham gia cùng bạn học.
              </p>
            </div>
            <Link
              href="/shadowing/create"
              className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#5B8267]/10 hover:bg-[#5B8267]/20 text-[#5B8267] dark:text-emerald-400 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Lên lịch phòng mới</span>
            </Link>
          </div>
        ) : (
          sessions.map((session) => {
            const isHost =
              Boolean(currentUserId) && session.host?.id === currentUserId;
            const isPrivate =
              String(session.visibility || "").toLowerCase() === "private";
            const badge = getSessionStatusBadge(session.status);
            const memberCount =
              session.currentMemberNumbers ??
              (session.members ? session.members.length : 1);

            return (
              <div
                key={session.id}
                className="group p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 hover:border-[#5B8267]/40 hover:shadow-xs transition-all flex flex-col gap-2"
              >
                {/* Hàng 1: Tên phòng + Badge trạng thái */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 transition-colors truncate">
                      {session.title || "Phòng luyện nói Shadowing"}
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
                      "text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0",
                      badge.variant === "warning"
                        ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
                        : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                    )}
                  >
                    {badge.label}
                  </span>
                </div>

                {/* Hàng 2: Thời gian + Thành viên + Nút vào phòng */}
                <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 text-[11px] text-slate-500 dark:text-slate-400 min-w-0 flex-wrap">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                      <Clock className="w-3 h-3 text-[#5B8267] shrink-0" />
                      <span>
                        {formatSessionDateTime(session.scheduledStartAt)}
                      </span>
                    </span>

                    <span className="inline-flex items-center gap-1">
                      <Users2 className="w-3 h-3 text-slate-400 shrink-0" />
                      <span>
                        {memberCount}/{session.maxMemberNumbers || 2}
                      </span>
                    </span>

                    {isHost ? (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 font-semibold text-[10px]">
                        <ShieldCheck className="w-2.5 h-2.5" />
                        <span>Chủ phòng</span>
                      </span>
                    ) : isPrivate ? (
                      <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-500">
                        <Lock className="w-2.5 h-2.5" />
                        <span>Riêng tư</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 text-[10px] text-sky-600 dark:text-sky-400">
                        <Globe className="w-2.5 h-2.5" />
                        <span>Công khai</span>
                      </span>
                    )}
                  </div>

                  <Link
                    href={`/shadowing/${session.id}`}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#5B8267] hover:bg-[#476952] text-white transition-all inline-flex items-center gap-1 shadow-2xs shrink-0"
                  >
                    <span>Vào phòng</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
