"use client";

import React from "react";
import { Users, Crown, Mic, UserX } from "lucide-react";
import {
  ShadowingSessionMemberDto,
  SessionRoleDto,
  ShadowingSessionOverviewDto,
  SessionProgressLineDto,
} from "@/types/shadowing-session";
import { ShadowingRoleLineDto } from "@/types/shadowing";
import { getRoleColor, isSameId } from "./room-utils";

interface RoomMembersRosterProps {
  members: ShadowingSessionMemberDto[];
  roles: SessionRoleDto[];
  roleLines: ShadowingRoleLineDto[];
  progressMap: Map<string, SessionProgressLineDto>;
  overview: ShadowingSessionOverviewDto | null;
  currentRoleId?: string | null;
  currentUserId?: string | null;
  isHost: boolean;
  isScheduled: boolean;
  onSelectRole: (memberId: string, roleId: string) => Promise<void>;
  onKickMember: (memberId: string) => Promise<void>;
}

export function RoomMembersRoster({
  members,
  roles,
  roleLines,
  progressMap,
  overview,
  currentRoleId,
  currentUserId,
  isHost,
  isScheduled,
  onSelectRole,
  onKickMember,
}: RoomMembersRosterProps) {
  // Taken roles
  const takenRoleIds = new Set(
    members.map((m) => m.shadowingRoleId || m.role?.id).filter(Boolean)
  );

  // Overall session progress
  const totalLines = overview?.progress?.totalLines ?? roleLines.length;
  const doneLines =
    overview?.progress?.doneLines ??
    roleLines.filter((l) => {
      const state = progressMap.get(l.id)?.state;
      return state && state !== "Pending";
    }).length;

  const progressPercent = totalLines > 0 ? Math.min(100, Math.round((doneLines / totalLines) * 100)) : 0;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-[#5B8267]" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Thành viên &amp; Phân vai ({members.length}/{roles.length})
          </h2>
        </div>

        <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
          {doneLines}/{totalLines} câu hoàn thành ({progressPercent}%)
        </span>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
        <div
          className="bg-[#5B8267] h-full transition-all duration-300 rounded-full"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Members Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {members.map((member) => {
          const roleId = member.shadowingRoleId || member.role?.id;
          const role = roles.find((r) => isSameId(r.id, roleId));
          const roleColor = getRoleColor(roleId, roles);
          const isCurrentUser = isSameId(member.user?.id, currentUserId);
          const isTurn = currentRoleId && isSameId(roleId, currentRoleId);

          // Lines owned by this member's role
          const myLines = roleLines.filter((l) => isSameId(l.shadowingRoleId, roleId));
          const myDoneCount = myLines.filter((l) => {
            const state = progressMap.get(l.id)?.state;
            return state && state !== "Pending";
          }).length;

          const memberName =
            member.user?.fullName || member.user?.email || "Người học";
          const initial = memberName.charAt(0).toUpperCase();

          const canChangeRole = isScheduled && (isCurrentUser || isHost);
          const canKick = isHost && isScheduled && member.joinType !== "Host";

          return (
            <div
              key={member.id}
              className={`rounded-xl border p-3 flex flex-col gap-2.5 transition-all ${
                isTurn
                  ? "border-[#5B8267] bg-[#5B8267]/5 ring-2 ring-[#5B8267]/20 shadow-sm"
                  : "border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-slate-100/70 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  {/* Avatar */}
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-sm flex-none"
                    style={{ backgroundColor: roleColor }}
                  >
                    {member.role?.avatarUrl ? (
                      <img
                        src={member.role.avatarUrl}
                        alt={memberName}
                        className="w-full h-full rounded-full object-cover"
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
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#5B8267]/15 text-[#5B8267] dark:text-[#78A885] font-medium">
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
                      <span style={{ color: roleColor }} className="font-medium">
                        {role?.speakerName || "Chưa chọn vai"}
                      </span>
                      {!isScheduled && myLines.length > 0 && (
                        <>
                          <span>•</span>
                          <span>
                            {myDoneCount}/{myLines.length} câu
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {isTurn && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B8267] dark:text-[#78A885] px-2 py-0.5 rounded-full bg-[#5B8267]/10 animate-pulse flex-none">
                    <Mic className="w-3 h-3" />
                    Đến lượt
                  </span>
                )}
              </div>

              {/* Role Select Dropdown (During Scheduled) */}
              {canChangeRole && (
                <div className="mt-1">
                  <select
                    value={roleId || ""}
                    onChange={(e) => onSelectRole(member.id, e.target.value)}
                    className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-[#5B8267]"
                  >
                    <option value="">
                      {isCurrentUser ? "— Chọn vai của bạn —" : "— Gán vai cho thành viên —"}
                    </option>
                    {roles.map((r, rIdx) => {
                      const isTaken = takenRoleIds.has(r.id) && !isSameId(r.id, roleId);
                      return (
                        <option key={r.id} value={r.id} disabled={isTaken}>
                          {r.speakerName || `Vai #${rIdx + 1}`}
                          {isTaken ? " (đã có người chọn)" : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}

              {/* Kick button */}
              {canKick && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => onKickMember(member.id)}
                    className="inline-flex items-center gap-1 text-[11px] text-rose-600 dark:text-rose-400 hover:underline p-1"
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
    </div>
  );
}
