"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Play,
  RotateCcw,
  UserPlus,
  Trash2,
  Ban,
  LogOut,
  Radio,
  Users,
  Video,
  Globe,
  Lock,
  ChevronDown,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  ShadowingSessionDto,
  ShadowingSessionMemberDto,
  SessionRoleDto,
  SessionProgressLineDto,
  ShadowingSessionOverviewDto,
} from "@/types/shadowing-session";
import { ShadowingRoleLineDto } from "@/types/shadowing";
import { TranscriptSegmentLearningDto } from "@/types/video";
import { formatDateTime, getRoleColor, isSameId } from "./room-utils";
import { RoomMembersRoster } from "./room-members-roster";
import { getApiErrorMessage } from "@/lib/api-error";

interface RoomHeaderProps {
  session: ShadowingSessionDto;
  members: ShadowingSessionMemberDto[];
  roles: SessionRoleDto[];
  roleLines: ShadowingRoleLineDto[];
  progressMap: Map<string, SessionProgressLineDto>;
  overview: ShadowingSessionOverviewDto | null;
  currentLine: ShadowingRoleLineDto | null;
  currentLineOwner: ShadowingSessionMemberDto | null;
  segments: TranscriptSegmentLearningDto[];
  currentUserId: string | null;
  isHost: boolean;
  myMember?: ShadowingSessionMemberDto;
  hubStatus: "connected" | "reconnecting" | "disconnected" | "error";
  onStartSession: () => Promise<void>;
  onCancelSession: () => Promise<void>;
  onDeleteSession: () => Promise<void>;
  onLeaveSession: () => Promise<void>;
  onRefresh: () => Promise<void>;
  onInviteLearners: (emails: string[]) => Promise<void>;
  onSelectRole: (memberId: string, roleId: string) => Promise<void>;
  onKickMember: (memberId: string) => Promise<void>;
  isStarting?: boolean;
}

export function RoomHeader({
  session,
  members,
  roles,
  roleLines,
  progressMap,
  overview,
  currentLine,
  currentLineOwner,
  segments,
  currentUserId,
  isHost,
  myMember,
  hubStatus,
  onStartSession,
  onCancelSession,
  onDeleteSession,
  onLeaveSession,
  onRefresh,
  onInviteLearners,
  onSelectRole,
  onKickMember,
  isStarting = false,
}: RoomHeaderProps) {
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteInput, setInviteInput] = useState("");
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [isInviting, setIsInviting] = useState(false);
  const [isRosterOpen, setIsRosterOpen] = useState(false);
  const rosterWrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isRosterOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest?.('[data-role-select-portal="true"]')) {
        return;
      }
      if (
        rosterWrapperRef.current &&
        !rosterWrapperRef.current.contains(event.target as Node)
      ) {
        setIsRosterOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsRosterOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isRosterOpen]);

  const isScheduled = session.status === "Scheduled";
  const isInProgress = session.status === "InProgress";
  const isCompleted = session.status === "Completed";

  const activeTurnRole =
    isInProgress && currentLine
      ? roles.find((r) => isSameId(r.id, currentLine.shadowingRoleId))
      : undefined;
  const activeTurnColor = activeTurnRole
    ? getRoleColor(activeTurnRole.id, roles)
    : "#5B8267";
  const activeTurnOwnerName =
    currentLineOwner?.user?.fullName || currentLineOwner?.user?.email || null;
  const isActiveTurnMine = Boolean(
    currentLineOwner?.user?.id && isSameId(currentLineOwner.user.id, currentUserId)
  );

  const totalRoles = roles.length;
  const membersWithRole = members.filter((m) => !!(m.shadowingRoleId || m.role?.id)).length;
  const isReadyToStart =
    totalRoles > 0 &&
    members.length === totalRoles &&
    membersWithRole === totalRoles;

  const handleSendInvite = async () => {
    setInviteError(null);
    const rawEmails = Array.from(
      new Set(
        inviteInput
          .split(/[\s,;]+/)
          .map((s) => s.trim())
          .filter(Boolean)
      )
    );

    if (!rawEmails.length) {
      const msg = "Vui lòng nhập ít nhất một email người học để gửi lời mời.";
      setInviteError(msg);
      toast.error(msg);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const invalidEmails = rawEmails.filter((email) => !emailRegex.test(email));
    if (invalidEmails.length > 0) {
      const msg = `Email không đúng định dạng (${invalidEmails.join(", ")}). Vui lòng kiểm tra lại.`;
      setInviteError(msg);
      toast.error(msg);
      return;
    }

    try {
      setIsInviting(true);
      await onInviteLearners(rawEmails);
      setInviteInput("");
      setInviteError(null);
      setIsInviteOpen(false);
      toast.success(`Đã gửi lời mời tới ${rawEmails.length} người học`);
    } catch (err: unknown) {
      const msg = getApiErrorMessage(
        err,
        "Không thể gửi lời mời. Vui lòng kiểm tra lại email người học."
      );
      setInviteError(msg);
      toast.error(msg);
    } finally {
      setIsInviting(false);
    }
  };

  return (
    <div className="w-full bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30 shadow-sm">
      <div className="w-full px-4 sm:px-6 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Left: Back, Title, Badges */}
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/shadowing"
            className="p-2 -ml-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Quay lại sảnh"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
                {session.title || "Phòng luyện tập Shadowing"}
              </h1>

              {/* Status Badge */}
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${isScheduled
                  ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                  : isInProgress
                    ? "bg-[#5B8267]/15 text-[#5B8267] dark:text-[#78A885] border-[#5B8267]/30"
                    : isCompleted
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                      : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                  }`}
              >
                {isScheduled
                  ? "Sắp diễn ra"
                  : isInProgress
                    ? "Đang luyện tập"
                    : isCompleted
                      ? "Đã hoàn thành"
                      : "Đã huỷ"}
              </span>

              {/* Visibility Badge */}
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                {session.visibility === "Public" ? (
                  <>
                    <Globe className="w-3 h-3 text-[#5B8267]" />
                    Công khai
                  </>
                ) : (
                  <>
                    <Lock className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                    Riêng tư
                  </>
                )}
              </span>

              {/* Realtime Hub Status Pill */}
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${hubStatus === "connected"
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                  : hubStatus === "reconnecting"
                    ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 animate-pulse"
                    : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                  }`}
                title="Trạng thái kết nối trực tiếp phòng"
              >
                <Radio className="w-3 h-3" />
                {hubStatus === "connected"
                  ? "Trực tiếp"
                  : hubStatus === "reconnecting"
                    ? "Đang kết nối lại"
                    : "Mất kết nối"}
              </span>
            </div>

            {/* Video & Material sub-info */}
            <div className="flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {session.material?.video?.title && (
                <span className="flex items-center gap-1 truncate">
                  <Video className="w-3.5 h-3.5 flex-none" />
                  <span className="truncate">{session.material.video.title}</span>
                </span>
              )}
              <span>•</span>
              <span className="flex items-center gap-1 flex-none">
                <Users className="w-3.5 h-3.5" />
                <span>
                  {members.length}/{totalRoles} thành viên
                </span>
              </span>
              <span>•</span>
              <span className="flex-none">
                Thời gian: {formatDateTime(session.scheduledStartAt)}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 flex-wrap justify-end">
          {/* Refresh button */}
          <button
            type="button"
            onClick={onRefresh}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            title="Làm mới trạng thái"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Host Actions when Scheduled */}
          {isHost && isScheduled && (
            <>
              {/* Invite button */}
              <button
                type="button"
                onClick={() => setIsInviteOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Mời thành viên</span>
              </button>

              {/* Start Session */}
              <button
                type="button"
                onClick={onStartSession}
                disabled={!isReadyToStart || isStarting}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded-lg text-white bg-[#5B8267] hover:bg-[#476952] disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
                title={
                  !isReadyToStart
                    ? `Cần đủ ${totalRoles} thành viên và mọi người đều đã chọn vai để bắt đầu`
                    : "Bắt đầu buổi luyện tập"
                }
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{isStarting ? "Đang bắt đầu..." : "Bắt đầu luyện tập"}</span>
              </button>

              {/* Cancel Session */}
              <button
                type="button"
                onClick={onCancelSession}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors"
                title="Huỷ buổi luyện tập này"
              >
                <Ban className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Huỷ phòng</span>
              </button>
            </>
          )}

          {/* Host delete button if solo */}
          {isHost && isScheduled && members.length <= 1 && (
            <button
              type="button"
              onClick={onDeleteSession}
              className="p-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors"
              title="Xoá phòng này vĩnh viễn"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}

          {/* Member leave button if not host and scheduled */}
          {!isHost && isScheduled && myMember && (
            <button
              type="button"
              onClick={onLeaveSession}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border border-slate-200 dark:border-slate-700"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Rời phòng</span>
            </button>
          )}

          {/* Top-right Members & Roles Button: switches to active speaker turn during practice */}
          <div ref={rosterWrapperRef} className="relative">
            <button
              type="button"
              onClick={() => setIsRosterOpen((prev) => !prev)}
              aria-expanded={isRosterOpen}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold transition-all shadow-2xs cursor-pointer hover:brightness-95"
              style={
                isInProgress && currentLine
                  ? {
                    borderColor: `${activeTurnColor}70`,
                    backgroundColor: `${activeTurnColor}14`,
                    color: activeTurnColor,
                  }
                  : undefined
              }
              title={
                isInProgress && currentLine
                  ? `Đang là lượt nói của ${activeTurnOwnerName || activeTurnRole?.speakerName || "thành viên"
                  }`
                  : "Xem danh sách thành viên & phân vai"
              }
            >
              {isInProgress && currentLine ? (
                <>
                  <div className="relative shrink-0">
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] font-bold overflow-hidden"
                      style={{ backgroundColor: activeTurnColor }}
                    >
                      {activeTurnRole?.avatarUrl ? (
                        <img
                          src={activeTurnRole.avatarUrl}
                          alt={activeTurnRole.speakerName || "Nhân vật"}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        (activeTurnOwnerName || activeTurnRole?.speakerName || "L")
                          .charAt(0)
                          .toUpperCase()
                      )}
                    </div>
                    <span
                      className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-slate-900 animate-pulse"
                      style={{ backgroundColor: activeTurnColor }}
                    />
                  </div>

                  <div className="flex items-center gap-1.5 max-w-[200px] sm:max-w-[260px]">
                    <span className="truncate text-slate-900 dark:text-slate-100 font-bold">
                      Lượt: {activeTurnOwnerName || activeTurnRole?.speakerName || "Thành viên"}
                      {isActiveTurnMine ? " (Bạn)" : ""}
                    </span>
                    {activeTurnRole?.speakerName && (
                      <span
                        className="px-1.5 py-0.5 rounded-full text-[10px] font-bold shrink-0"
                        style={{
                          backgroundColor: `${activeTurnColor}24`,
                          color: activeTurnColor,
                        }}
                      >
                        {activeTurnRole.speakerName}
                      </span>
                    )}
                  </div>

                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
                    ({members.length}/{totalRoles})
                  </span>
                </>
              ) : (
                <>
                  <Users className="w-4 h-4 text-[#5B8267] shrink-0" />
                  <span className="text-slate-700 dark:text-slate-200 whitespace-nowrap">
                    Thành viên &amp; Phân vai ({members.length}/{totalRoles})
                  </span>
                </>
              )}

              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-150 ${isRosterOpen ? "rotate-180" : ""
                  }`}
              />
            </button>

            {isRosterOpen && (
              <div className="absolute right-0 top-full mt-2 w-[360px] sm:w-[540px] max-w-[calc(100vw-2rem)] z-50 rounded-2xl shadow-2xl max-h-[82vh] overflow-y-auto">
                <RoomMembersRoster
                  members={members}
                  roles={roles}
                  roleLines={roleLines}
                  progressMap={progressMap}
                  overview={overview}
                  currentRoleId={currentLine?.shadowingRoleId}
                  currentUserId={currentUserId}
                  sessionStatus={session.status}
                  currentLine={currentLine}
                  currentLineOwner={currentLineOwner}
                  segments={segments}
                  isHost={isHost}
                  isScheduled={isScheduled}
                  onSelectRole={onSelectRole}
                  onKickMember={onKickMember}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Invite Modal / Backdrop */}
      {isInviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 w-full max-w-md shadow-xl">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-2 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-[#5B8267]" />
              Mời người học vào phòng
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Nhập địa chỉ email của những người học bạn muốn mời, phân tách bằng dấu phẩy
              hoặc xuống dòng. Lời mời sẽ tự động hết hạn sau 1 giờ kể từ thời gian bắt đầu dự kiến.
            </p>

            <textarea
              rows={4}
              value={inviteInput}
              onChange={(e) => {
                setInviteInput(e.target.value);
                if (inviteError) setInviteError(null);
              }}
              placeholder="Ví dụ: learner1@example.com, learner2@example.com"
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#5B8267] text-slate-900 dark:text-slate-100 resize-none"
            />
            {inviteError && (
              <p className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400">
                {inviteError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 mt-4">
              <button
                type="button"
                onClick={() => {
                  setInviteError(null);
                  setIsInviteOpen(false);
                }}
                className="px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={handleSendInvite}
                disabled={isInviting}
                className="px-4 py-2 text-sm font-medium rounded-xl text-white bg-[#5B8267] hover:bg-[#476952] disabled:opacity-50 transition-colors"
              >
                {isInviting ? "Đang gửi..." : "Gửi lời mời"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
