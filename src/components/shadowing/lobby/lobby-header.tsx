"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Home,
  ChevronRight,
  Users,
  FolderHeart,
  Plus,
  Bell,
  Clock,
  Check,
  X,
  Loader2,
  AlertCircle,
  Mail,
} from "lucide-react";
import { ShadowingSessionInvitationDto } from "@/types/shadowing-invitation";
import { ShadowingSessionDto } from "@/types/shadowing-session";
import { formatSessionDateTime } from "./lobby-utils";
import { LobbySessionFilter } from "./sessions-directory";
import { cn } from "@/lib/utils";

const isSameId = (a?: string | null, b?: string | null) =>
  Boolean(a && b && a.toLowerCase() === b.toLowerCase());

interface LobbyHeaderProps {
  activeFilter: LobbySessionFilter;
  onFilterChange: (filter: LobbySessionFilter) => void;
  publicCount: number;
  myCount: number;
  activeMemberSession?: ShadowingSessionDto | null;
  invitations: ShadowingSessionInvitationDto[];
  isLoadingInvites: boolean;
  onAcceptInvitation: (invitationId: string, sessionId: string) => void;
  onDeclineInvitation: (invitationId: string) => void;
  processingInviteId?: string | null;
}

export function LobbyHeader({
  activeFilter,
  onFilterChange,
  publicCount,
  myCount,
  activeMemberSession,
  invitations,
  isLoadingInvites,
  onAcceptInvitation,
  onDeclineInvitation,
  processingInviteId,
}: LobbyHeaderProps) {
  const [isBellOpen, setIsBellOpen] = useState(false);
  const bellWrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isBellOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        bellWrapperRef.current &&
        !bellWrapperRef.current.contains(event.target as Node)
      ) {
        setIsBellOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsBellOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isBellOpen]);

  const pendingCount = invitations.length;

  return (
    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
      {/* Left: Project Standard Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap py-1"
      >
        <Link
          href="/video_library"
          className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors shrink-0 font-medium"
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>Kho video</span>
        </Link>

        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />

        <span className="font-semibold text-slate-800 dark:text-slate-200 shrink-0">
          Luyện tập Shadowing
        </span>

        <span
          className={cn(
            "text-[11px] font-semibold px-2 py-0.5 rounded-full border flex items-center gap-1 shrink-0 ml-1",
            activeFilter === "public"
              ? "bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] border-[#5B8267]/25 dark:border-[#7da78c]/50"
              : "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25"
          )}
        >
          {activeFilter === "public" ? (
            <>
              <Users className="w-3 h-3 text-[#5B8267] dark:text-[#a3c4ad]" />
              <span>Phòng công khai</span>
            </>
          ) : (
            <>
              <FolderHeart className="w-3 h-3" />
              <span>Phòng của tôi</span>
            </>
          )}
        </span>
      </nav>

      {/* Right: Filter (Public/Mine), Create Room, Invitation Notification Bell */}
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Filter Control: Phòng công khai (Mặc định) | Phòng của tôi */}
        <div
          role="group"
          aria-label="Lọc danh sách phòng"
          className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 gap-1"
        >
          <button
            type="button"
            onClick={() => onFilterChange("public")}
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all whitespace-nowrap",
              activeFilter === "public"
                ? "bg-[#5B8267] text-white shadow-xs"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/70 dark:hover:bg-slate-700/60"
            )}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span>Phòng công khai</span>
            <span
              className={cn(
                "px-1.5 py-0.2 rounded-full text-[10px] font-bold",
                activeFilter === "public"
                  ? "bg-white/20 text-white"
                  : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300"
              )}
            >
              {publicCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onFilterChange("mine")}
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all whitespace-nowrap",
              activeFilter === "mine"
                ? "bg-[#5B8267] text-white shadow-xs"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/70 dark:hover:bg-slate-700/60"
            )}
          >
            <FolderHeart className="w-3.5 h-3.5 shrink-0" />
            <span>Phòng của tôi</span>
            <span
              className={cn(
                "px-1.5 py-0.2 rounded-full text-[10px] font-bold",
                activeFilter === "mine"
                  ? "bg-white/20 text-white"
                  : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300"
              )}
            >
              {myCount}
            </span>
          </button>
        </div>

        {/* Create Room Button */}
        {activeMemberSession ? (
          <button
            type="button"
            disabled
            title={`Bạn đang là thành viên của phòng "${activeMemberSession.title || "khác"}". Vui lòng rời hoặc hoàn thành phòng hiện tại trước khi tạo phòng mới.`}
            className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-400 dark:text-slate-500 bg-slate-200 dark:bg-slate-800 cursor-not-allowed inline-flex items-center justify-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo phòng mới</span>
          </button>
        ) : (
          <Link
            href="/shadowing/create"
            className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#5B8267] hover:bg-[#476952] shadow-2xs transition-all inline-flex items-center justify-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo phòng mới</span>
          </Link>
        )}

        {/* Invitations Notification Bell Icon */}
        <div className="relative" ref={bellWrapperRef}>
          <button
            type="button"
            onClick={() => setIsBellOpen((prev) => !prev)}
            className={cn(
              "relative p-2 rounded-xl border transition-all inline-flex items-center justify-center shrink-0",
              isBellOpen
                ? "border-[#5B8267] dark:border-[#7da78c] bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#a3c4ad]"
                : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
            )}
            title="Lời mời tham gia phòng"
            aria-label="Lời mời tham gia phòng"
            aria-expanded={isBellOpen}
          >
            <Bell className="w-4 h-4" />
            {pendingCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow-sm ring-2 ring-white dark:ring-slate-950">
                {pendingCount > 99 ? "99+" : pendingCount}
              </span>
            )}
          </button>

          {/* Popover Dropdown: Pending Invitations */}
          {isBellOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl z-50 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/80 dark:bg-slate-800/50">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#5B8267] dark:text-[#a3c4ad]" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Lời mời nhận được
                  </h3>
                </div>
                {pendingCount > 0 && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400">
                    {pendingCount} lời mời
                  </span>
                )}
              </div>

              <div className="max-h-96 overflow-y-auto p-3 space-y-2.5">
                {isLoadingInvites ? (
                  <div className="py-10 flex flex-col items-center justify-center text-slate-400 gap-2">
                    <Loader2 className="w-5 h-5 animate-spin text-[#5B8267]" />
                    <span className="text-xs">Đang tải lời mời...</span>
                  </div>
                ) : invitations.length === 0 ? (
                  <div className="py-8 px-4 text-center">
                    <Bell className="w-7 h-7 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Không có lời mời nào đang chờ
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Khi bạn bè mời bạn vào một phòng luyện nói, thông báo sẽ hiển thị tại đây.
                    </p>
                  </div>
                ) : (
                  invitations.map((invitation) => {
                    const isProcessing = processingInviteId === invitation.id;
                    return (
                      <div
                        key={invitation.id}
                        className="p-3.5 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-2.5"
                      >
                        <div className="space-y-1">
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 line-clamp-1">
                            {invitation.sessionTitle || "Phòng luyện tập"}
                          </h4>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                            <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>
                              Bắt đầu lúc:{" "}
                              {formatSessionDateTime(invitation.sessionScheduledStartAt)}
                            </span>
                          </div>
                          {invitation.expiredAt && (
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                              <AlertCircle className="w-3 h-3 text-slate-400 shrink-0" />
                              <span>
                                Hạn phản hồi: {formatSessionDateTime(invitation.expiredAt)}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70 flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => onDeclineInvitation(invitation.id)}
                            disabled={isProcessing}
                            className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 transition-all inline-flex items-center gap-1"
                          >
                            <X className="w-3 h-3" />
                            <span>Từ chối</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setIsBellOpen(false);
                              onAcceptInvitation(invitation.id, invitation.sessionId);
                            }}
                            disabled={
                              isProcessing ||
                              Boolean(
                                activeMemberSession &&
                                  !isSameId(activeMemberSession.id, invitation.sessionId)
                              )
                            }
                            title={
                              activeMemberSession &&
                              !isSameId(activeMemberSession.id, invitation.sessionId)
                                ? `Bạn đang là thành viên của phòng "${activeMemberSession.title || "khác"}". Vui lòng rời hoặc hoàn thành phòng hiện tại trước.`
                                : undefined
                            }
                            className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[#5B8267] hover:bg-[#476952] text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all inline-flex items-center gap-1 shadow-2xs"
                          >
                            {isProcessing ? (
                              <>
                                <Loader2 className="w-3 h-3 animate-spin" />
                                <span>Đang xử lý...</span>
                              </>
                            ) : (
                              <>
                                <Check className="w-3 h-3" />
                                <span>Chấp nhận &amp; Vào phòng</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
