"use client";

import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  ArrowLeft,
  Play,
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
  Clock,
  Loader2,
  Mail,
  Settings,
  Pencil,
  Check,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  ShadowingSessionDto,
  ShadowingSessionMemberDto,
  SessionRoleDto,
  SessionProgressLineDto,
  ShadowingSessionOverviewDto,
} from "@/types/shadowing-session";
import { AttemptSummaryDto } from "@/types/shadowing-attempt";
import { ShadowingRoleLineDto } from "@/types/shadowing";
import { TranscriptSegmentLearningDto } from "@/types/video";
import { formatDateTime, getRoleColor, isSameId } from "./room-utils";
import { RoomMembersRoster } from "./room-members-roster";
import { getApiErrorMessage } from "@/lib/api-error";
import { lookupUserByEmail, LookedUpLearner } from "@/lib/shadowing-learners";
import {
  PendingSessionInvitation,
  isPendingInvitationStatus,
} from "@/lib/shadowing-invitations";
import {
  InviteCollaboratorModal,
  InviteCollaboratorItem,
  CollaboratorAvatar,
  EMAIL_FORMAT_REGEX,
} from "@/components/shadowing/invite-collaborator-modal";

type RoomConfirmState =
  | { kind: "leave" }
  | { kind: "cancel" }
  | { kind: "delete" }
  | { kind: "deleteInvitation"; invitation: PendingSessionInvitation };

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
  onInviteLearners: (emails: string[]) => Promise<string[] | void>;
  pendingInvitations?: PendingSessionInvitation[];
  onUpdateInvitation?: (
    invitationId: string,
    email: string,
    learnerName?: string | null
  ) => Promise<void>;
  onDeleteInvitation?: (invitationId: string) => Promise<void>;
  onSelectRole: (memberId: string, roleId: string) => Promise<void>;
  onSwapRoles?: (firstMemberId: string, secondMemberId: string) => Promise<void>;
  onKickMember: (memberId: string) => Promise<void>;
  allAttempts?: AttemptSummaryDto[];
  onHostCancelMemberAttempt?: (member: ShadowingSessionMemberDto) => Promise<void>;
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
  pendingInvitations = [],
  onUpdateInvitation,
  onDeleteInvitation,
  onSelectRole,
  onSwapRoles,
  onKickMember,
  allAttempts = [],
  onHostCancelMemberAttempt,
  isStarting = false,
}: RoomHeaderProps) {
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [deletingInvitationId, setDeletingInvitationId] = useState<string | null>(null);
  const [editingInvitationId, setEditingInvitationId] = useState<string | null>(null);
  const [editingEmail, setEditingEmail] = useState("");
  const [editingLookup, setEditingLookup] = useState<LookedUpLearner | null>(null);
  const [editingLookupError, setEditingLookupError] = useState<string | null>(null);
  const [isLookingUpEditEmail, setIsLookingUpEditEmail] = useState(false);
  const [updatingInvitationId, setUpdatingInvitationId] = useState<string | null>(null);
  const editLookupSeqRef = useRef(0);
  const [isRosterOpen, setIsRosterOpen] = useState(false);
  const [isHostMenuOpen, setIsHostMenuOpen] = useState(false);
  const [confirmState, setConfirmState] = useState<RoomConfirmState | null>(null);
  const [isConfirmingAction, setIsConfirmingAction] = useState(false);
  const rosterWrapperRef = useRef<HTMLDivElement>(null);
  const hostMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isRosterOpen && !isHostMenuOpen && !confirmState) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest?.('[data-role-select-portal="true"]')) {
        return;
      }
      if (
        isRosterOpen &&
        rosterWrapperRef.current &&
        !rosterWrapperRef.current.contains(event.target as Node)
      ) {
        setIsRosterOpen(false);
      }
      if (
        isHostMenuOpen &&
        hostMenuRef.current &&
        !hostMenuRef.current.contains(event.target as Node)
      ) {
        setIsHostMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsRosterOpen(false);
        setIsHostMenuOpen(false);
        if (!isConfirmingAction) {
          setConfirmState(null);
        }
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isRosterOpen, isHostMenuOpen, confirmState, isConfirmingAction]);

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
  const allMembersChosenRole = members.length > 0 && membersWithRole === members.length;
  const isReadyToStart =
    totalRoles > 0 &&
    members.length === totalRoles &&
    allMembersChosenRole;

  const handleSendInvite = async (items: InviteCollaboratorItem[]) => {
    setInviteError(null);
    const rawEmails = items.map((item) => item.email.trim()).filter(Boolean);
    if (!rawEmails.length) return;

    try {
      const invitedLabels = await onInviteLearners(rawEmails);
      const itemLabels = items.map((i) => i.fullName || i.email);
      const displayTargets =
        Array.isArray(invitedLabels) && invitedLabels.length > 0
          ? invitedLabels
          : itemLabels;
      setInviteError(null);
      setIsInviteOpen(false);
      toast.success(`Đã mời ${displayTargets.join(", ")} vào phòng`);
    } catch (err: unknown) {
      const msg = getApiErrorMessage(
        err,
        "Không thể gửi lời mời. Vui lòng kiểm tra lại email người học."
      );
      setInviteError(msg);
      toast.error(msg);
      throw err;
    }
  };

  const visiblePendingInvitations = pendingInvitations.filter((inv) =>
    isPendingInvitationStatus(inv.status)
  );

  const handleRequestDeletePendingInvitation = (
    invitation: PendingSessionInvitation
  ) => {
    if (!onDeleteInvitation || !isHost || !isScheduled) return;
    setConfirmState({ kind: "deleteInvitation", invitation });
  };

  const executeDeletePendingInvitation = async (
    invitation: PendingSessionInvitation
  ) => {
    if (!onDeleteInvitation || !isHost || !isScheduled) return;

    try {
      setDeletingInvitationId(invitation.id);
      await onDeleteInvitation(invitation.id);
    } catch (err: unknown) {
      toast.error(
        getApiErrorMessage(
          err,
          "Không thể xóa lời mời. Lời mời có thể đã được phản hồi hoặc hết hạn."
        )
      );
      await onRefresh();
    } finally {
      setDeletingInvitationId(null);
    }
  };

  // Debounced lookup when editing a Pending invitation's recipient email
  useEffect(() => {
    if (!editingInvitationId || !isInviteOpen) {
      setEditingLookup(null);
      setEditingLookupError(null);
      setIsLookingUpEditEmail(false);
      return;
    }

    const normalized = editingEmail.trim().toLowerCase();
    if (!normalized || !EMAIL_FORMAT_REGEX.test(normalized)) {
      editLookupSeqRef.current++;
      setEditingLookup(null);
      setEditingLookupError(null);
      setIsLookingUpEditEmail(false);
      return;
    }

    const seq = ++editLookupSeqRef.current;
    setIsLookingUpEditEmail(true);
    setEditingLookupError(null);

    const timer = window.setTimeout(async () => {
      try {
        const found = await lookupUserByEmail(normalized);
        if (editLookupSeqRef.current !== seq) return;
        setEditingLookup(found);
        setEditingLookupError(null);
      } catch (err: unknown) {
        if (editLookupSeqRef.current !== seq) return;
        setEditingLookup(null);
        const status = (err as { response?: { status?: number } })?.response
          ?.status;
        if (status === 404) {
          setEditingLookupError("Không tìm thấy người học với email này.");
        } else {
          setEditingLookupError(
            getApiErrorMessage(err, "Không thể kiểm tra email người học.")
          );
        }
      } finally {
        if (editLookupSeqRef.current === seq) {
          setIsLookingUpEditEmail(false);
        }
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [editingEmail, editingInvitationId, isInviteOpen]);

  const handleStartEditInvitation = (inv: PendingSessionInvitation) => {
    setEditingInvitationId(inv.id);
    setEditingEmail(inv.email || "");
    setEditingLookup(null);
    setEditingLookupError(null);
  };

  const handleCancelEditInvitation = () => {
    setEditingInvitationId(null);
    setEditingEmail("");
    setEditingLookup(null);
    setEditingLookupError(null);
    editLookupSeqRef.current++;
  };

  const handleSaveEditInvitation = async (inv: PendingSessionInvitation) => {
    if (!onUpdateInvitation || !isHost || !isScheduled) return;
    const trimmed = editingEmail.trim().toLowerCase();

    if (!trimmed || !EMAIL_FORMAT_REGEX.test(trimmed)) {
      setEditingLookupError("Vui lòng nhập đúng định dạng email người học.");
      return;
    }
    if (inv.email && inv.email.trim().toLowerCase() === trimmed) {
      handleCancelEditInvitation();
      return;
    }
    const isAlreadyMember = members.some(
      (m) => m.user?.email?.trim().toLowerCase() === trimmed
    );
    if (isAlreadyMember) {
      setEditingLookupError("Người dùng này đã là thành viên trong phòng.");
      return;
    }
    const isAlreadyInvited = visiblePendingInvitations.some(
      (other) =>
        !isSameId(other.id, inv.id) &&
        other.email?.trim().toLowerCase() === trimmed
    );
    if (isAlreadyInvited) {
      setEditingLookupError("Email này đã có trong danh sách lời mời đang chờ.");
      return;
    }

    try {
      setUpdatingInvitationId(inv.id);
      await onUpdateInvitation(inv.id, trimmed, editingLookup?.fullName);
      handleCancelEditInvitation();
    } catch (err: unknown) {
      const msg = getApiErrorMessage(
        err,
        "Không thể đổi người nhận lời mời. Lời mời có thể đã được phản hồi hoặc hết hạn."
      );
      setEditingLookupError(msg);
      toast.error(msg);
    } finally {
      setUpdatingInvitationId(null);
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
                      ? "bg-[#5B8267]/15 text-[#395342] dark:text-[#b5dec0] border-[#5B8267]/30 dark:border-[#7da78c]/50"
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
                  ? "bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] border-[#5B8267]/25 dark:border-[#7da78c]/50"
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
          {/* Start Session (Host when Scheduled; active only when all members joined and chose roles, read-only otherwise) */}
          {isHost && isScheduled && (
            <button
              type="button"
              onClick={isReadyToStart ? onStartSession : undefined}
              disabled={!isReadyToStart || isStarting}
              aria-disabled={!isReadyToStart || isStarting}
              aria-readonly={!isReadyToStart}
              className={
                isReadyToStart
                  ? "inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded-lg text-white bg-[#5B8267] hover:bg-[#476952] disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
                  : "inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 text-slate-400 dark:text-slate-500 cursor-not-allowed select-none"
              }
              title={
                !isReadyToStart
                  ? `Cần đủ ${totalRoles} thành viên và toàn bộ thành viên đều đã chọn vai để bắt đầu`
                  : "Bắt đầu buổi luyện tập"
              }
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{isStarting ? "Đang bắt đầu..." : "Bắt đầu luyện tập"}</span>
            </button>
          )}

          {/* Member leave button if not host and scheduled */}
          {!isHost && isScheduled && myMember && (
            <button
              type="button"
              onClick={() => setConfirmState({ kind: "leave" })}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border border-slate-200 dark:border-slate-700"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Rời phòng</span>
            </button>
          )}

          {/* Members & Roles Button: switches to active speaker turn during practice */}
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
                  onSwapRoles={onSwapRoles}
                  onKickMember={onKickMember}
                  allAttempts={allAttempts}
                  onHostCancelMemberAttempt={onHostCancelMemberAttempt}
                />
              </div>
            )}
          </div>

          {/* Combined Host Room Settings Menu (far right): Mời thành viên, Huỷ phòng, Xoá phòng */}
          {isHost && isScheduled && (
            <div ref={hostMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setIsHostMenuOpen((prev) => !prev)}
                aria-expanded={isHostMenuOpen}
                aria-haspopup="menu"
                className={
                  isHostMenuOpen
                    ? "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#5B8267] bg-[#5B8267]/10 text-[#476952] dark:text-[#84B092] transition-colors"
                    : "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                }
                title="Cài đặt phòng"
              >
                <Settings className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                <span>Cài đặt phòng</span>
                {visiblePendingInvitations.length > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                    {visiblePendingInvitations.length}
                  </span>
                )}
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                    isHostMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isHostMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-1.5 w-52 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg py-1.5 z-50"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsHostMenuOpen(false);
                      setIsInviteOpen(true);
                      void onRefresh();
                    }}
                    className="w-full px-3 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      <UserPlus className="w-3.5 h-3.5 text-[#5B8267]" />
                      <span>Mời thành viên</span>
                    </span>
                    {visiblePendingInvitations.length > 0 && (
                      <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                        {visiblePendingInvitations.length}
                      </span>
                    )}
                  </button>

                  <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsHostMenuOpen(false);
                      setConfirmState({ kind: "cancel" });
                    }}
                    className="w-full px-3 py-2 text-left text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 transition-colors"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Huỷ phòng</span>
                  </button>

                  {members.length <= 1 && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsHostMenuOpen(false);
                        setConfirmState({ kind: "delete" });
                      }}
                      className="w-full px-3 py-2 text-left text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xoá phòng</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* GitHub-style Invite Collaborator Modal */}
      <InviteCollaboratorModal
        isOpen={isInviteOpen}
        onClose={() => {
          if (
            !deletingInvitationId &&
            !updatingInvitationId &&
            !isConfirmingAction &&
            confirmState?.kind !== "deleteInvitation"
          ) {
            setInviteError(null);
            handleCancelEditInvitation();
            setIsInviteOpen(false);
          }
        }}
        roomTitle={session.title}
        confirmLabel="Gửi lời mời"
        submittingLabel="Đang gửi lời mời..."
        existingEmails={
          [
            ...members.map((m) => m.user?.email),
            ...visiblePendingInvitations.map((inv) => inv.email),
          ].filter(Boolean) as string[]
        }
        onConfirm={handleSendInvite}
        externalError={inviteError}
        footerContent={
          visiblePendingInvitations.length > 0 ? (
            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5 flex-wrap">
                <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-500" />
                  <span>
                    Lời mời đang chờ ({visiblePendingInvitations.length})
                  </span>
                </h4>
                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                  Chủ phòng có thể đổi người nhận hoặc xóa lời mời ở trạng thái chờ
                </span>
              </div>

              <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                {visiblePendingInvitations.map((inv) => {
                  const isDeletingThis = deletingInvitationId === inv.id;
                  const isEditingThis = editingInvitationId === inv.id;
                  const isUpdatingThis = updatingInvitationId === inv.id;
                  const primaryLabel =
                    inv.learnerName ||
                    inv.email ||
                    inv.learnerId ||
                    "Lời mời đang chờ";

                  return (
                    <div
                      key={inv.id}
                      className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <p className="text-xs font-medium text-slate-800 dark:text-slate-100 truncate">
                              {primaryLabel}
                            </p>
                          </div>
                          {inv.learnerName && inv.email && (
                            <p className="text-[11px] text-slate-400 truncate pl-5">
                              {inv.email}
                            </p>
                          )}
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
                              Đang chờ
                            </span>
                            {inv.sentAt && (
                              <span className="text-[10px] text-slate-400 dark:text-slate-500">
                                Gửi lúc {formatDateTime(inv.sentAt)}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {onUpdateInvitation && !isEditingThis && (
                            <button
                              type="button"
                              onClick={() => handleStartEditInvitation(inv)}
                              disabled={
                                Boolean(deletingInvitationId) ||
                                Boolean(updatingInvitationId)
                              }
                              title="Đổi người nhận lời mời"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-[#5B8267] hover:text-[#5B8267] disabled:opacity-50 transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Đổi</span>
                            </button>
                          )}

                          {onDeleteInvitation && (
                            <button
                              type="button"
                              onClick={() => handleRequestDeletePendingInvitation(inv)}
                              disabled={
                                Boolean(deletingInvitationId) ||
                                Boolean(updatingInvitationId)
                              }
                              title="Xóa lời mời đang chờ"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-500/20 disabled:opacity-50 transition-colors cursor-pointer"
                            >
                              {isDeletingThis ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="w-3.5 h-3.5" />
                              )}
                              <span>
                                {isDeletingThis ? "Đang xóa..." : "Xóa"}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>

                      {isEditingThis && (
                        <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-700/80 space-y-2">
                          <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                            Nhập email người học mới
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="email"
                              value={editingEmail}
                              disabled={isUpdatingThis}
                              onChange={(e) => setEditingEmail(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  void handleSaveEditInvitation(inv);
                                } else if (e.key === "Escape") {
                                  e.preventDefault();
                                  handleCancelEditInvitation();
                                }
                              }}
                              placeholder="vd: learner2@example.com"
                              className="flex-1 min-w-0 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
                            />

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={isUpdatingThis}
                                onClick={handleCancelEditInvitation}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                                <span>Huỷ</span>
                              </button>
                              <button
                                type="button"
                                disabled={isUpdatingThis || isLookingUpEditEmail}
                                onClick={() => handleSaveEditInvitation(inv)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[#5B8267] hover:bg-[#476952] text-white disabled:opacity-50 transition-colors cursor-pointer"
                              >
                                {isUpdatingThis ? (
                                  <>
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                    <span>Đang lưu...</span>
                                  </>
                                ) : (
                                  <>
                                    <Check className="w-3 h-3" />
                                    <span>Lưu thay đổi</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>

                          {isLookingUpEditEmail && (
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                              <Loader2 className="w-3 h-3 animate-spin text-[#5B8267]" />
                              <span>Đang tìm thông tin người học...</span>
                            </div>
                          )}

                          {!isLookingUpEditEmail && editingLookup && (
                            <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white dark:bg-slate-900 border border-[#5B8267]/30">
                              <div className="flex items-center gap-2 min-w-0">
                                <CollaboratorAvatar
                                  avatarUrl={editingLookup.avatarUrl}
                                  fullName={editingLookup.fullName}
                                  email={editingLookup.email || editingEmail}
                                  sizeClass="w-7 h-7 text-[10px]"
                                />
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                                    {editingLookup.fullName || editingLookup.email}
                                  </p>
                                  {editingLookup.email && (
                                    <p className="text-[10.5px] text-slate-400 truncate">
                                      {editingLookup.email}
                                    </p>
                                  )}
                                </div>
                              </div>
                              {editingLookup.jlptLevel && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/10 text-[#5B8267] border border-[#5B8267]/25 shrink-0">
                                  {editingLookup.jlptLevel}
                                </span>
                              )}
                            </div>
                          )}

                          {!isLookingUpEditEmail && editingLookupError && (
                            <p className="text-[11px] text-rose-600 dark:text-rose-400">
                              {editingLookupError}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : undefined
        }
      />

      {/* Unified Room Action Confirmation Card Modal (Leave / Cancel / Delete / Delete Invitation) */}
      {confirmState &&
        typeof document !== "undefined" &&
        (() => {
          const actionMeta = (() => {
            if (confirmState.kind === "leave") {
              return {
                icon: <LogOut className="w-6 h-6" />,
                title: "Xác nhận rời khỏi phòng?",
                description: session.title ? (
                  <>
                    Bạn có chắc chắn muốn rời khỏi phòng{" "}
                    <strong className="text-slate-700 dark:text-slate-200">
                      &ldquo;{session.title}&rdquo;
                    </strong>{" "}
                    không? Vai nhân vật bạn đã chọn trong phòng sẽ được giải phóng cho người học khác.
                  </>
                ) : (
                  "Bạn có chắc chắn muốn rời khỏi phòng luyện tập này không? Vai nhân vật bạn đã chọn trong phòng sẽ được giải phóng cho người học khác."
                ),
                cancelLabel: "Ở lại phòng",
                confirmLabel: "Xác nhận rời phòng",
                loadingLabel: "Đang rời phòng...",
                handler: onLeaveSession,
              };
            }

            if (confirmState.kind === "cancel") {
              return {
                icon: <Ban className="w-6 h-6" />,
                title: "Xác nhận huỷ buổi luyện tập?",
                description: session.title ? (
                  <>
                    Buổi luyện tập{" "}
                    <strong className="text-slate-700 dark:text-slate-200">
                      &ldquo;{session.title}&rdquo;
                    </strong>{" "}
                    sẽ được chuyển sang trạng thái Đã huỷ và các lời mời đang chờ sẽ bị thu hồi. Các thành viên sẽ không thể tiếp tục buổi luyện tập này.
                  </>
                ) : (
                  "Buổi luyện tập này sẽ được chuyển sang trạng thái Đã huỷ và các lời mời đang chờ sẽ bị thu hồi. Các thành viên sẽ không thể tiếp tục buổi luyện tập này."
                ),
                cancelLabel: "Giữ lại phòng",
                confirmLabel: "Xác nhận huỷ phòng",
                loadingLabel: "Đang huỷ phòng...",
                handler: onCancelSession,
              };
            }

            if (confirmState.kind === "delete") {
              return {
                icon: <Trash2 className="w-6 h-6" />,
                title: "Xác nhận xoá phòng này?",
                description: session.title ? (
                  <>
                    Hành động này sẽ xoá vĩnh viễn phòng{" "}
                    <strong className="text-slate-700 dark:text-slate-200">
                      &ldquo;{session.title}&rdquo;
                    </strong>
                    . Bạn sẽ không thể khôi phục sau khi xoá.
                  </>
                ) : (
                  "Hành động này sẽ xoá vĩnh viễn phòng này. Bạn sẽ không thể khôi phục sau khi xoá."
                ),
                cancelLabel: "Hủy bỏ",
                confirmLabel: "Xác nhận xoá phòng",
                loadingLabel: "Đang xoá phòng...",
                handler: onDeleteSession,
              };
            }

            const { invitation } = confirmState;
            const recipientLabel =
              invitation.learnerName || invitation.email || "người học này";
            return {
              icon: <Trash2 className="w-6 h-6" />,
              title: "Xác nhận xóa lời mời?",
              description: (
                <>
                  Bạn có chắc chắn muốn xóa lời mời đang chờ gửi tới{" "}
                  <strong className="text-slate-700 dark:text-slate-200">
                    {recipientLabel}
                  </strong>
                  {invitation.learnerName && invitation.email
                    ? ` (${invitation.email})`
                    : ""}
                  ? Người học này sẽ không thể tham gia qua lời mời cũ nữa.
                </>
              ),
              cancelLabel: "Hủy bỏ",
              confirmLabel: "Xác nhận xóa",
              loadingLabel: "Đang xóa...",
              handler: () => executeDeletePendingInvitation(invitation),
            };
          })();

          return createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="room-action-confirm-title"
              onClick={() => {
                if (!isConfirmingAction) {
                  setConfirmState(null);
                }
              }}
              className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 animate-in zoom-in-95 duration-200"
              >
                <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
                  {actionMeta.icon}
                </div>

                <div className="text-center space-y-1.5">
                  <h3
                    id="room-action-confirm-title"
                    className="text-base font-bold text-slate-900 dark:text-white"
                  >
                    {actionMeta.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {actionMeta.description}
                  </p>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    disabled={isConfirmingAction}
                    onClick={() => setConfirmState(null)}
                    className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer transition-colors"
                  >
                    {actionMeta.cancelLabel}
                  </button>
                  <button
                    type="button"
                    disabled={isConfirmingAction}
                    onClick={async () => {
                      try {
                        setIsConfirmingAction(true);
                        await actionMeta.handler();
                        setConfirmState(null);
                      } finally {
                        setIsConfirmingAction(false);
                      }
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                  >
                    {isConfirmingAction && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    )}
                    <span>
                      {isConfirmingAction
                        ? actionMeta.loadingLabel
                        : actionMeta.confirmLabel}
                    </span>
                  </button>
                </div>
              </div>
            </div>,
            document.body
          );
        })()}
    </div>
  );
}
