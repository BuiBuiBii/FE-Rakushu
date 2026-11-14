"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Play,
  RotateCcw,
  UserPlus,
  Trash2,
  Ban,
  LogOut,
  Copy,
  Check,
  Radio,
  Users,
  Video,
  Globe,
  Lock,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  ShadowingSessionDto,
  ShadowingSessionMemberDto,
  SessionRoleDto,
} from "@/types/shadowing-session";
import { formatDateTime } from "./room-utils";

interface RoomHeaderProps {
  session: ShadowingSessionDto;
  members: ShadowingSessionMemberDto[];
  roles: SessionRoleDto[];
  isHost: boolean;
  myMember?: ShadowingSessionMemberDto;
  hubStatus: "connected" | "reconnecting" | "disconnected" | "error";
  onStartSession: () => Promise<void>;
  onCancelSession: () => Promise<void>;
  onDeleteSession: () => Promise<void>;
  onLeaveSession: () => Promise<void>;
  onRefresh: () => Promise<void>;
  onInviteLearners: (learnerIds: string[]) => Promise<void>;
  isStarting?: boolean;
}

export function RoomHeader({
  session,
  members,
  roles,
  isHost,
  myMember,
  hubStatus,
  onStartSession,
  onCancelSession,
  onDeleteSession,
  onLeaveSession,
  onRefresh,
  onInviteLearners,
  isStarting = false,
}: RoomHeaderProps) {
  const [copied, setCopied] = useState(false);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteInput, setInviteInput] = useState("");
  const [isInviting, setIsInviting] = useState(false);

  const isScheduled = session.status === "Scheduled";
  const isInProgress = session.status === "InProgress";
  const isCompleted = session.status === "Completed";
  const isCancelled = session.status === "Cancelled";

  const totalRoles = roles.length;
  const membersWithRole = members.filter((m) => !!(m.shadowingRoleId || m.role?.id)).length;
  const isReadyToStart =
    totalRoles > 0 &&
    members.length === totalRoles &&
    membersWithRole === totalRoles;

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(session.id);
    setCopied(true);
    toast.success("Đã sao chép mã phòng vào bộ nhớ tạm");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendInvite = async () => {
    const rawIds = inviteInput
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (!rawIds.length) {
      toast.error("Vui lòng nhập ít nhất một mã người học");
      return;
    }

    try {
      setIsInviting(true);
      await onInviteLearners(rawIds);
      setInviteInput("");
      setIsInviteOpen(false);
      toast.success(`Đã gửi lời mời tới ${rawIds.length} người học`);
    } catch (err: any) {
      toast.error(err.message || "Không thể gửi lời mời");
    } finally {
      setIsInviting(false);
    }
  };

  return (
    <div className="w-full bg-card border-b border-border/80 sticky top-0 z-30 shadow-xs">
      <div className="w-full px-4 sm:px-6 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Left: Back, Title, Badges */}
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/shadowing"
            className="p-2 -ml-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
            title="Quay lại sảnh"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-bold text-foreground truncate">
                {session.title || "Phòng luyện tập Shadowing"}
              </h1>

              {/* Status Badge */}
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                  isScheduled
                    ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                    : isInProgress
                    ? "bg-[#5B8267]/15 text-[#5B8267] dark:text-[#78A885] border-[#5B8267]/30"
                    : isCompleted
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                    : "bg-destructive/10 text-destructive border-destructive/20"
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
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground border border-border">
                {session.visibility === "Public" ? (
                  <>
                    <Globe className="w-3 h-3 text-[#5B8267]" />
                    Công khai
                  </>
                ) : (
                  <>
                    <Lock className="w-3 h-3 text-muted-foreground" />
                    Riêng tư
                  </>
                )}
              </span>

              {/* Realtime Hub Status Pill */}
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                  hubStatus === "connected"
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
            <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5 truncate">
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
          {/* Copy Room ID Button */}
          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-border bg-card text-foreground hover:bg-muted transition-colors"
            title="Sao chép mã phòng"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#5B8267]" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-muted-foreground" />
            )}
            <span>Mã phòng</span>
          </button>

          {/* Refresh button */}
          <button
            type="button"
            onClick={onRefresh}
            className="p-2 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-border bg-card text-foreground hover:bg-muted transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Mời thành viên</span>
              </button>

              {/* Start Session */}
              <button
                type="button"
                onClick={onStartSession}
                disabled={!isReadyToStart || isStarting}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded-lg text-white bg-[#5B8267] hover:bg-[#476952] disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-xs"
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
              className="p-2 rounded-lg text-destructive hover:bg-destructive/10 transition-colors"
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
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors border border-border"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Rời phòng</span>
            </button>
          )}
        </div>
      </div>

      {/* Invite Modal / Backdrop */}
      {isInviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-md shadow-xl">
            <h3 className="text-base font-semibold text-foreground mb-2 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-[#5B8267]" />
              Mời người học vào phòng
            </h3>
            <p className="text-xs text-muted-foreground mb-4">
              Nhập mã định danh (ID) của những người học bạn muốn mời, phân tách bằng dấu phẩy
              hoặc xuống dòng. Lời mời sẽ tự động hết hạn 10 phút trước giờ phòng bắt đầu.
            </p>

            <textarea
              rows={4}
              value={inviteInput}
              onChange={(e) => setInviteInput(e.target.value)}
              placeholder="Ví dụ: 7a8b9c..., e1f2d3..."
              className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-[#5B8267] text-foreground resize-none"
            />

            <div className="flex items-center justify-end gap-2 mt-4">
              <button
                type="button"
                onClick={() => setIsInviteOpen(false)}
                className="px-4 py-2 text-sm font-medium rounded-xl border border-border text-foreground hover:bg-muted transition-colors"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={handleSendInvite}
                disabled={isInviting || !inviteInput.trim()}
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
