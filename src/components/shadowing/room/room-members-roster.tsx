"use client";

import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  Users,
  Crown,
  Mic,
  UserX,
  ChevronDown,
  Check,
  User,
  ArrowRight,
  ArrowLeftRight,
  CheckCircle2,
  Loader2,
  Ban,
} from "lucide-react";
import {
  ShadowingSessionMemberDto,
  SessionRoleDto,
  ShadowingSessionOverviewDto,
  SessionProgressLineDto,
} from "@/types/shadowing-session";
import { AttemptSummaryDto } from "@/types/shadowing-attempt";
import { ShadowingRoleLineDto } from "@/types/shadowing";
import { TranscriptSegmentLearningDto } from "@/types/video";
import {
  MemberSkipTrackingInfo,
  computeMemberSkipTracking,
  getRoleColor,
  isSameId,
} from "./room-utils";
import { HostCancelAttemptModal } from "./host-cancel-attempt-modal";

interface RoomMembersRosterProps {
  members: ShadowingSessionMemberDto[];
  roles: SessionRoleDto[];
  roleLines: ShadowingRoleLineDto[];
  progressMap: Map<string, SessionProgressLineDto>;
  overview: ShadowingSessionOverviewDto | null;
  currentRoleId?: string | null;
  currentUserId?: string | null;
  sessionStatus?: string;
  currentLine?: ShadowingRoleLineDto | null;
  currentLineOwner?: ShadowingSessionMemberDto | null;
  segments?: TranscriptSegmentLearningDto[];
  isHost: boolean;
  isScheduled: boolean;
  onSelectRole: (memberId: string, roleId: string) => Promise<void>;
  onSwapRoles?: (firstMemberId: string, secondMemberId: string) => Promise<void>;
  onKickMember: (memberId: string) => Promise<void>;
  allAttempts?: AttemptSummaryDto[];
  onHostCancelMemberAttempt?: (member: ShadowingSessionMemberDto) => Promise<void>;
}

interface RoleSelectDropdownProps {
  roles: SessionRoleDto[];
  selectedRoleId?: string | null;
  takenRoleIds: Set<string>;
  isCurrentUser: boolean;
  onSelect: (roleId: string) => void;
}

function RoleSelectDropdown({
  roles,
  selectedRoleId,
  takenRoleIds,
  isCurrentUser,
  onSelect,
}: RoleSelectDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxRef = useRef<HTMLDivElement>(null);
  const [menuPos, setMenuPos] = useState<{
    top: number;
    left: number;
    width: number;
    openUpward: boolean;
  } | null>(null);

  const updateMenuPosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < 200 && rect.top > spaceBelow;
    setMenuPos({
      top: openUpward ? rect.top - 6 : rect.bottom + 6,
      left: rect.left,
      width: rect.width,
      openUpward,
    });
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    updateMenuPosition();

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const inWrapper = wrapperRef.current?.contains(target);
      const inListbox = listboxRef.current?.contains(target);
      if (!inWrapper && !inListbox) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    const handleReposition = () => {
      updateMenuPosition();
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [isOpen, updateMenuPosition]);

  const selectedRole = selectedRoleId
    ? roles.find((r) => isSameId(r.id, selectedRoleId))
    : undefined;
  const selectedColor = selectedRole
    ? getRoleColor(selectedRole.id, roles)
    : null;

  const placeholderText = isCurrentUser
    ? "— Chọn vai của bạn —"
    : "— Gán vai cho thành viên —";

  return (
    <div ref={wrapperRef} className="relative mt-1">
      {/* Trigger Button */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          if (!isOpen) {
            updateMenuPosition();
          }
          setIsOpen((prev) => !prev);
        }}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-left text-xs transition-all bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 focus:outline-none cursor-pointer"
        style={
          selectedRole && selectedColor
            ? {
              borderColor: `${selectedColor}70`,
              backgroundColor: `${selectedColor}10`,
            }
            : undefined
        }
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {selectedRole ? (
            <>
              {/* Selected Role Avatar */}
              <div
                className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0 overflow-hidden border"
                style={{
                  backgroundColor: selectedColor || "#5B8267",
                  borderColor: selectedColor || "#5B8267",
                }}
              >
                {selectedRole.avatarUrl ? (
                  <img
                    src={selectedRole.avatarUrl}
                    alt={selectedRole.speakerName || "Nhân vật"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  (selectedRole.speakerName || "V").charAt(0).toUpperCase()
                )}
              </div>

              <div className="min-w-0 flex-1 flex items-center gap-1.5">
                <span
                  className="font-semibold truncate"
                  style={{ color: selectedColor || undefined }}
                >
                  {selectedRole.speakerName || "Nhân vật"}
                </span>
                {selectedRole.japaneseName && (
                  <span className="font-japanese text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                    ({selectedRole.japaneseName})
                  </span>
                )}
              </div>

              {/* Theme Color Swatch */}
              {selectedColor && (
                <span
                  className="w-3 h-3 rounded-full shrink-0 border border-white/80 dark:border-slate-800 shadow-2xs"
                  style={{ backgroundColor: selectedColor }}
                  title="Màu chủ đề nhân vật"
                />
              )}
            </>
          ) : (
            <>
              <div className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 border border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-center text-slate-400 shrink-0">
                <User className="w-3.5 h-3.5" />
              </div>
              <span className="text-slate-500 dark:text-slate-400 truncate">
                {placeholderText}
              </span>
            </>
          )}
        </div>

        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${isOpen ? "rotate-180" : ""
            }`}
        />
      </button>

      {/* Dropdown Options List rendered outside clipping ancestors via Portal */}
      {isOpen &&
        menuPos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={listboxRef}
            role="listbox"
            data-role-select-portal="true"
            style={{
              position: "fixed",
              top: menuPos.top,
              left: menuPos.left,
              width: menuPos.width,
              transform: menuPos.openUpward ? "translateY(-100%)" : undefined,
              zIndex: 9999,
            }}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl py-1.5 max-h-60 overflow-y-auto"
          >
            {roles.length === 0 ? (
              <div className="px-3 py-2 text-xs text-slate-400 text-center">
                Chưa có danh sách vai diễn
              </div>
            ) : (
              roles.map((r, rIdx) => {
                const rColor = getRoleColor(r.id, roles);
                const isSelected = isSameId(r.id, selectedRoleId);
                const isTaken =
                  takenRoleIds.has(String(r.id).toLowerCase()) && !isSelected;
                const roleLabel = r.speakerName || `Vai #${rIdx + 1}`;

                return (
                  <button
                    key={r.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={isTaken}
                    onClick={() => {
                      setIsOpen(false);
                      if (!isSelected) {
                        onSelect(r.id);
                      }
                    }}
                    className={`w-full px-3 py-2 flex items-center justify-between gap-2.5 text-left text-xs transition-colors ${isTaken
                      ? "opacity-45 cursor-not-allowed bg-slate-50/50 dark:bg-slate-800/30"
                      : "cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/70"
                      }`}
                    style={
                      isSelected
                        ? { backgroundColor: `${rColor}16` }
                        : undefined
                    }
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      {/* Role Avatar */}
                      <div
                        className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[11px] font-bold shrink-0 overflow-hidden shadow-2xs"
                        style={{
                          backgroundColor: rColor,
                          boxShadow: `0 0 0 2px ${rColor}35`,
                        }}
                      >
                        {r.avatarUrl ? (
                          <img
                            src={r.avatarUrl}
                            alt={roleLabel}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          roleLabel.charAt(0).toUpperCase()
                        )}
                      </div>

                      {/* Role Name & Subtitle */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="font-semibold truncate"
                            style={
                              isSelected ? { color: rColor } : undefined
                            }
                          >
                            {roleLabel}
                          </span>
                          {/* Color Dot */}
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: rColor }}
                          />
                        </div>
                        {r.japaneseName && (
                          <span className="font-japanese text-[10.5px] text-slate-500 dark:text-slate-400 block truncate">
                            {r.japaneseName}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Status / Check */}
                    <div className="shrink-0 flex items-center gap-1.5">
                      {isTaken ? (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                          Đã chọn
                        </span>
                      ) : isSelected ? (
                        <span
                          className="w-5 h-5 rounded-full flex items-center justify-center text-white"
                          style={{ backgroundColor: rColor }}
                        >
                          <Check className="w-3 h-3" />
                        </span>
                      ) : (
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-slate-200 dark:border-slate-700"
                          style={{ backgroundColor: `${rColor}25`, borderColor: `${rColor}70` }}
                        />
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>,
          document.body
        )}
    </div>
  );
}

export function RoomMembersRoster({
  members,
  roles,
  roleLines,
  progressMap,
  overview,
  currentRoleId,
  currentUserId,
  sessionStatus,
  currentLine,
  currentLineOwner,
  segments: _segments = [],
  isHost,
  isScheduled,
  onSelectRole,
  onSwapRoles,
  onKickMember,
  allAttempts = [],
  onHostCancelMemberAttempt,
}: RoomMembersRosterProps) {
  const [isSwapOpen, setIsSwapOpen] = useState(false);
  const [firstMemberId, setFirstMemberId] = useState("");
  const [secondMemberId, setSecondMemberId] = useState("");
  const [isSwapping, setIsSwapping] = useState(false);
  const [confirmKickMember, setConfirmKickMember] =
    useState<ShadowingSessionMemberDto | null>(null);
  const [isKicking, setIsKicking] = useState(false);
  const [cancelAttemptTarget, setCancelAttemptTarget] = useState<{
    member: ShadowingSessionMemberDto;
    skipStats: MemberSkipTrackingInfo;
  } | null>(null);
  const [isCancellingMemberAttempt, setIsCancellingMemberAttempt] = useState(false);

  useEffect(() => {
    if (!confirmKickMember) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isKicking) {
        setConfirmKickMember(null);
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [confirmKickMember, isKicking]);

  const membersWithRoleList = useMemo(
    () =>
      members.filter((m) => Boolean(m.shadowingRoleId || m.role?.id)),
    [members]
  );
  const canSwapRoles = Boolean(
    isHost && isScheduled && onSwapRoles && membersWithRoleList.length >= 2
  );

  useEffect(() => {
    if (!canSwapRoles) {
      if (isSwapOpen) setIsSwapOpen(false);
      return;
    }

    const firstValid = membersWithRoleList.some((m) =>
      isSameId(m.id, firstMemberId)
    );
    const secondValid = membersWithRoleList.some((m) =>
      isSameId(m.id, secondMemberId)
    );

    if (!firstValid || !secondValid || isSameId(firstMemberId, secondMemberId)) {
      setFirstMemberId(membersWithRoleList[0].id);
      setSecondMemberId(membersWithRoleList[1].id);
    }
  }, [canSwapRoles, isSwapOpen, membersWithRoleList, firstMemberId, secondMemberId]);

  const getRoleDisplayName = (member: ShadowingSessionMemberDto): string => {
    const rid = member.shadowingRoleId || member.role?.id;
    const found = rid ? roles.find((r) => isSameId(r.id, rid)) : undefined;
    return found?.speakerName || member.role?.speakerName || "Chưa chọn vai";
  };

  const getMemberDisplayName = (member: ShadowingSessionMemberDto): string =>
    member.user?.fullName || member.user?.email || "Người học";

  const handleFirstMemberChange = (nextFirstId: string) => {
    if (isSameId(nextFirstId, secondMemberId)) {
      setSecondMemberId(firstMemberId);
    }
    setFirstMemberId(nextFirstId);
  };

  const handleSecondMemberChange = (nextSecondId: string) => {
    if (isSameId(nextSecondId, firstMemberId)) {
      setFirstMemberId(secondMemberId);
    }
    setSecondMemberId(nextSecondId);
  };

  const handleConfirmSwap = async () => {
    if (!onSwapRoles || !canSwapRoles) return;
    if (!firstMemberId || !secondMemberId || isSameId(firstMemberId, secondMemberId)) {
      return;
    }
    try {
      setIsSwapping(true);
      await onSwapRoles(firstMemberId, secondMemberId);
      setIsSwapOpen(false);
    } finally {
      setIsSwapping(false);
    }
  };

  const swapFirstMember = membersWithRoleList.find((m) =>
    isSameId(m.id, firstMemberId)
  );
  const swapSecondMember = membersWithRoleList.find((m) =>
    isSameId(m.id, secondMemberId)
  );

  // Taken roles (lowercased for case-insensitive GUID comparison)
  const takenRoleIds = new Set(
    members
      .map((m) => m.shadowingRoleId || m.role?.id)
      .filter((id): id is string => Boolean(id))
      .map((id) => id.toLowerCase())
  );

  // Overall session progress
  const totalLines = overview?.progress?.totalLines ?? roleLines.length;
  const doneLines =
    overview?.progress?.doneLines ??
    roleLines.filter((l) => {
      const state = progressMap.get(l.id)?.state;
      return state && state !== "Pending";
    }).length;

  const progressPercent =
    totalLines > 0
      ? Math.min(100, Math.round((doneLines / totalLines) * 100))
      : 0;

  const isInProgress = sessionStatus === "InProgress";
  const isCompleted = sessionStatus === "Completed";

  // Current active line & immediate next line across the session
  const currentLineIndex = currentLine
    ? roleLines.findIndex((l) => isSameId(l.id, currentLine.id))
    : -1;

  const immediateNextLine =
    isInProgress && currentLineIndex >= 0
      ? roleLines
        .slice(currentLineIndex + 1)
        .find((l) => (progressMap.get(l.id)?.state || "Pending") === "Pending") ||
      null
      : null;

  const activeRole = currentLine
    ? roles.find((r) => isSameId(r.id, currentLine.shadowingRoleId))
    : undefined;
  const activeRoleColor = activeRole
    ? getRoleColor(activeRole.id, roles)
    : "#5B8267";
  const activeOwnerName =
    currentLineOwner?.user?.fullName ||
    currentLineOwner?.user?.email ||
    null;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-[#5B8267]" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Thành viên &amp; Phân vai ({members.length}/{roles.length})
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {isHost && isScheduled && onSwapRoles && (
            <button
              type="button"
              disabled={!canSwapRoles || isSwapping}
              onClick={() => setIsSwapOpen((prev) => !prev)}
              title={
                canSwapRoles
                  ? "Hoán đổi vai diễn giữa 2 thành viên"
                  : "Cần ít nhất 2 thành viên đã chọn vai để hoán đổi"
              }
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${isSwapOpen
                ? "border-[#5B8267] bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-300"
                : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                } disabled:opacity-45 disabled:cursor-not-allowed`}
            >
              <ArrowLeftRight className="w-3 h-3" />
              <span>Hoán đổi vai</span>
            </button>
          )}

          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {doneLines}/{totalLines} câu hoàn thành ({progressPercent}%)
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
        <div
          className="bg-[#5B8267] h-full transition-all duration-300 rounded-full"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Host Swap Roles Panel (Scheduled session, both members must have chosen a role) */}
      {isSwapOpen && canSwapRoles && (
        <div className="rounded-xl border border-[#5B8267]/30 bg-[#5B8267]/5 dark:bg-[#5B8267]/10 p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <ArrowLeftRight className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Hoán đổi vai diễn giữa 2 thành viên</span>
            </p>
            <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
              Cả 2 phải đã chọn vai
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-2 items-center">
            <select
              aria-label="Thành viên thứ nhất"
              value={firstMemberId}
              disabled={isSwapping}
              onChange={(e) => handleFirstMemberChange(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
            >
              {membersWithRoleList.map((m) => (
                <option key={m.id} value={m.id}>
                  {getMemberDisplayName(m)} — {getRoleDisplayName(m)}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={isSwapping}
              onClick={() => {
                const prevFirst = firstMemberId;
                setFirstMemberId(secondMemberId);
                setSecondMemberId(prevFirst);
              }}
              title="Đảo vị trí lựa chọn"
              className="mx-auto p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 hover:text-[#5B8267] transition-colors"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
            </button>

            <select
              aria-label="Thành viên thứ hai"
              value={secondMemberId}
              disabled={isSwapping}
              onChange={(e) => handleSecondMemberChange(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
            >
              {membersWithRoleList.map((m) => (
                <option key={m.id} value={m.id}>
                  {getMemberDisplayName(m)} — {getRoleDisplayName(m)}
                </option>
              ))}
            </select>
          </div>

          {swapFirstMember && swapSecondMember && (
            <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-white/70 dark:bg-slate-900/60 px-2.5 py-1.5 rounded-lg border border-slate-200/70 dark:border-slate-800">
              <strong className="text-slate-800 dark:text-slate-100">
                {getMemberDisplayName(swapFirstMember)}
              </strong>{" "}
              (vai mới:{" "}
              <strong className="text-[#5B8267] dark:text-emerald-400">
                {getRoleDisplayName(swapSecondMember)}
              </strong>
              ) ↔{" "}
              <strong className="text-slate-800 dark:text-slate-100">
                {getMemberDisplayName(swapSecondMember)}
              </strong>{" "}
              (vai mới:{" "}
              <strong className="text-[#5B8267] dark:text-emerald-400">
                {getRoleDisplayName(swapFirstMember)}
              </strong>
              )
            </p>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={isSwapping}
              onClick={() => setIsSwapOpen(false)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={isSwapping || isSameId(firstMemberId, secondMemberId)}
              onClick={handleConfirmSwap}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#5B8267] hover:bg-[#476952] disabled:opacity-50 transition-colors"
            >
              {isSwapping && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isSwapping ? "Đang hoán đổi..." : "Xác nhận đổi vai"}</span>
            </button>
          </div>
        </div>
      )}

      {/* Live Turn Spotlight Banner: Active Speaker + Current Character Dialogue + Next Line */}
      {isInProgress && currentLine && (
        <div
          className="rounded-xl border p-3.5 space-y-2.5 transition-all"
          style={{
            borderColor: `${activeRoleColor}66`,
            backgroundColor: `${activeRoleColor}10`,
          }}
        >
          {/* Row 1: Who is speaking right now */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 overflow-hidden shadow-xs"
                style={{
                  backgroundColor: activeRoleColor,
                  boxShadow: `0 0 0 2px #fff, 0 0 0 4px ${activeRoleColor}60`,
                }}
              >
                {activeRole?.avatarUrl ? (
                  <img
                    src={activeRole.avatarUrl}
                    alt={activeRole.speakerName || "Nhân vật"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  (activeOwnerName || activeRole?.speakerName || "V")
                    .charAt(0)
                    .toUpperCase()
                )}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="relative flex h-2.5 w-2.5 shrink-0">
                    <span
                      className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                      style={{ backgroundColor: activeRoleColor }}
                    />
                    <span
                      className="relative inline-flex rounded-full h-2.5 w-2.5"
                      style={{ backgroundColor: activeRoleColor }}
                    />
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                    {activeOwnerName
                      ? `Đang là lượt nói của ${activeOwnerName}`
                      : `Đang phát lượt của vai ${activeRole?.speakerName || "nhân vật"}`}
                  </span>
                  {activeRole?.speakerName && (
                    <span
                      className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                      style={{
                        backgroundColor: `${activeRoleColor}22`,
                        color: activeRoleColor,
                      }}
                    >
                      Vai {activeRole.speakerName}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
              Câu #{currentLineIndex + 1}/{roleLines.length}
            </span>
          </div>
        </div>
      )}

      {isCompleted && (
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Buổi luyện tập đã hoàn thành tất cả câu thoại.</span>
        </div>
      )}

      {/* Members Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {members.map((member) => {
          const roleId = member.shadowingRoleId || member.role?.id;
          const role = roleId
            ? roles.find((r) => isSameId(r.id, roleId))
            : undefined;
          const hasRole = Boolean(roleId && role);
          const roleColor = hasRole ? getRoleColor(roleId, roles) : "#5B8267";
          const roleAvatar = role?.avatarUrl || member.role?.avatarUrl;

          const isCurrentUser = isSameId(member.user?.id, currentUserId);
          const isTurn = Boolean(currentRoleId && isSameId(roleId, currentRoleId));

          const skipStats = computeMemberSkipTracking({
            member,
            roleLines,
            progressMap,
            attempts: allAttempts,
            isHost,
            isCurrentUser,
            sessionStatus,
          });
          const myDoneCount = skipStats.doneLines;
          const isImmediateNext = Boolean(
            !isTurn &&
            immediateNextLine &&
            isSameId(immediateNextLine.shadowingRoleId, roleId)
          );

          const memberName =
            member.user?.fullName || member.user?.email || "Người học";
          const initial = memberName.charAt(0).toUpperCase();

          const canChangeRole = isScheduled && (isCurrentUser || isHost);
          const canKick = isHost && isScheduled && member.joinType !== "Host";

          // Learner card adopts character's themeColor once a role is assigned
          const cardStyle: React.CSSProperties | undefined = hasRole
            ? {
              borderColor: isTurn ? roleColor : `${roleColor}66`,
              backgroundColor: isTurn ? `${roleColor}1A` : `${roleColor}0E`,
              boxShadow: isTurn ? `0 0 0 2px ${roleColor}33` : undefined,
            }
            : isTurn
              ? {
                borderColor: "#5B8267",
                backgroundColor: "rgba(91, 130, 103, 0.08)",
              }
              : undefined;

          return (
            <div
              key={member.id}
              style={cardStyle}
              className={`rounded-xl border p-3 flex flex-col gap-2.5 transition-all duration-200 ${!hasRole && !isTurn
                ? "border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-slate-100/70 dark:hover:bg-slate-800/70"
                : "shadow-2xs"
                }`}
            >
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  {/* Avatar: displays selected character avatar & themeColor */}
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-sm flex-none overflow-hidden transition-all"
                    style={{
                      backgroundColor: roleColor,
                      boxShadow: hasRole
                        ? `0 0 0 2px #fff, 0 0 0 4px ${roleColor}90`
                        : undefined,
                    }}
                  >
                    {roleAvatar ? (
                      <img
                        src={roleAvatar}
                        alt={role?.speakerName || memberName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      initial
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {memberName}
                      </span>
                      {isCurrentUser && (
                        <span
                          className="text-[10px] px-1.5 py-0.5 rounded-full font-medium transition-colors"
                          style={{
                            backgroundColor: `${roleColor}20`,
                            color: roleColor,
                          }}
                        >
                          Bạn
                        </span>
                      )}
                      {member.joinType === "Host" && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 font-medium">
                          <Crown className="w-2.5 h-2.5" />
                          Chủ phòng
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                      {hasRole && (
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: roleColor }}
                        />
                      )}
                      <span
                        style={{ color: hasRole ? roleColor : undefined }}
                        className={hasRole ? "font-semibold" : "font-medium"}
                      >
                        {role?.speakerName || "Chưa chọn vai"}
                      </span>
                      {!isScheduled && skipStats.totalLines > 0 && (
                        <>
                          <span>•</span>
                          <span>
                            {myDoneCount}/{skipStats.totalLines} câu
                          </span>
                          {skipStats.skippedLines > 0 && (
                            <span
                              className={`px-1.5 py-0.2 rounded-full text-[10px] font-semibold border ${
                                skipStats.isOverSkipLimit
                                  ? "bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/30"
                                  : "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25"
                              }`}
                              title={`Đã bỏ qua ${skipStats.skippedLines}/${skipStats.totalLines} câu (Ngưỡng huỷ lượt của Host: ≥ ${skipStats.thresholdCount} câu)`}
                            >
                              Bỏ qua {skipStats.skippedLines}/{skipStats.totalLines} ({skipStats.skipPercent}%)
                            </span>
                          )}
                          {skipStats.isAttemptCancelled && (
                            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25">
                              Đã huỷ lượt
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {isTurn ? (
                  <span
                    className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full animate-pulse flex-none"
                    style={{
                      backgroundColor: `${roleColor}1F`,
                      color: roleColor,
                    }}
                  >
                    <Mic className="w-3 h-3" />
                    Đang là lượt nói
                  </span>
                ) : (
                  isInProgress &&
                  isImmediateNext && (
                    <span
                      className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full flex-none"
                      style={{
                        backgroundColor: `${roleColor}18`,
                        color: roleColor,
                      }}
                    >
                      <ArrowRight className="w-3 h-3" />
                      Tiếp theo
                    </span>
                  )
                )}
              </div>

              {/* Custom Role Select Dropdown with Avatar & Theme Color (During Scheduled) */}
              {canChangeRole && (
                <RoleSelectDropdown
                  roles={roles}
                  selectedRoleId={roleId}
                  takenRoleIds={takenRoleIds}
                  isCurrentUser={isCurrentUser}
                  onSelect={(nextRoleId) => onSelectRole(member.id, nextRoleId)}
                />
              )}

              {/* Host Cancel Member Attempt when skipped >= 50% */}
              {skipStats.canHostCancelAttempt && onHostCancelMemberAttempt && (
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-rose-500/20">
                  <span className="text-[10.5px] font-semibold text-rose-600 dark:text-rose-400">
                    Đạt ngưỡng bỏ qua ≥ 50% ({skipStats.skippedLines}/{skipStats.totalLines})
                  </span>
                  <button
                    type="button"
                    onClick={() => setCancelAttemptTarget({ member, skipStats })}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-2xs transition-colors cursor-pointer"
                  >
                    <Ban className="w-3 h-3" />
                    <span>Huỷ lượt</span>
                  </button>
                </div>
              )}

              {/* Kick button */}
              {canKick && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setConfirmKickMember(member)}
                    className="inline-flex items-center gap-1 text-[11px] text-rose-600 dark:text-rose-400 hover:underline p-1 cursor-pointer"
                  >
                    <UserX className="w-3 h-3" />
                    <span>Xoá khỏi phòng</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Confirm Kick Member Card Modal */}
      {confirmKickMember &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="kick-member-confirm-title"
            data-role-select-portal="true"
            onClick={() => {
              if (!isKicking) {
                setConfirmKickMember(null);
              }
            }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 animate-in zoom-in-95 duration-200"
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
                <UserX className="w-6 h-6" />
              </div>

              <div className="text-center space-y-1.5">
                <h3
                  id="kick-member-confirm-title"
                  className="text-base font-bold text-slate-900 dark:text-white"
                >
                  Xác nhận xoá thành viên khỏi phòng?
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Bạn có chắc chắn muốn xoá{" "}
                  <strong className="text-slate-700 dark:text-slate-200">
                    &ldquo;
                    {confirmKickMember.user?.fullName ||
                      confirmKickMember.user?.email ||
                      "thành viên này"}
                    &rdquo;
                  </strong>{" "}
                  khỏi buổi luyện tập này không? Vai nhân vật đã chọn (nếu có) sẽ được giải phóng.
                </p>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={isKicking}
                  onClick={() => setConfirmKickMember(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer transition-colors"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  disabled={isKicking}
                  onClick={async () => {
                    try {
                      setIsKicking(true);
                      await onKickMember(confirmKickMember.id);
                      setConfirmKickMember(null);
                    } finally {
                      setIsKicking(false);
                    }
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  {isKicking && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isKicking ? "Đang xoá..." : "Xác nhận xoá"}</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      <HostCancelAttemptModal
        member={cancelAttemptTarget?.member || null}
        skipStats={cancelAttemptTarget?.skipStats || null}
        isLoading={isCancellingMemberAttempt}
        onClose={() => {
          if (!isCancellingMemberAttempt) setCancelAttemptTarget(null);
        }}
        onConfirm={async () => {
          if (!cancelAttemptTarget || !onHostCancelMemberAttempt) return;
          try {
            setIsCancellingMemberAttempt(true);
            await onHostCancelMemberAttempt(cancelAttemptTarget.member);
            setCancelAttemptTarget(null);
          } finally {
            setIsCancellingMemberAttempt(false);
          }
        }}
      />
    </div>
  );
}
