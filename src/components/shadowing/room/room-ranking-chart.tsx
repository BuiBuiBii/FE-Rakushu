"use client";

import React, { useMemo } from "react";
import { Trophy, BarChart3, RefreshCw, RotateCcw, Sparkles } from "lucide-react";
import {
  ShadowingSessionMemberDto,
  SessionRoleDto,
  SessionProgressLineDto,
} from "@/types/shadowing-session";
import { TimelineItem, getRoleColor, isSameId } from "./room-utils";
import { MemberAssessmentEntry, isNum, round1 } from "./room-assessments";
import { cn } from "@/lib/utils";

interface RoomRankingChartProps {
  members: ShadowingSessionMemberDto[];
  roles: SessionRoleDto[];
  timelineItems: TimelineItem[];
  progressMap: Map<string, SessionProgressLineDto>;
  myMember?: ShadowingSessionMemberDto;
  currentUserId?: string | null;
  assessmentsByMember: Map<string, MemberAssessmentEntry>;
  isAllDialogueCompleted: boolean;
  isLoadingAssessments?: boolean;
  onRefreshAssessments?: () => void;
  filterMode: string;
  onSelectFilter: (mode: string) => void;
}

interface RankedMemberBar {
  member: ShadowingSessionMemberDto;
  isMine: boolean;
  filterKey: string;
  name: string;
  roleName: string;
  roleColor: string;
  score: number | null;
  doneLines: number;
  totalLines: number;
  isLoading: boolean;
}

function getInitials(name?: string | null): string {
  const s = (name || "").trim();
  if (!s) return "?";
  const parts = s.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return s.slice(0, 2).toUpperCase();
}

export function RoomRankingChart({
  members,
  roles,
  timelineItems,
  progressMap,
  myMember,
  currentUserId = null,
  assessmentsByMember,
  isAllDialogueCompleted,
  isLoadingAssessments = false,
  onRefreshAssessments,
  filterMode,
  onSelectFilter,
}: RoomRankingChartProps) {
  const roleItems = useMemo(
    () => timelineItems.filter((item) => item.kind === "role" && Boolean(item.line)),
    [timelineItems]
  );

  const rankedItems = useMemo<RankedMemberBar[]>(() => {
    const items: RankedMemberBar[] = members
      .map((member) => {
        const isMine = Boolean(
          (myMember?.id && isSameId(member.id, myMember.id)) ||
            isSameId(member.user?.id, currentUserId)
        );
        const roleId = member.shadowingRoleId || member.role?.id || null;
        const memberLines = roleItems.filter((item) => {
          const line = item.line!;
          const prog = progressMap.get(line.id);
          if (roleId && isSameId(line.shadowingRoleId, roleId)) return true;
          if (
            prog?.memberId &&
            (isSameId(prog.memberId, member.id) ||
              isSameId(prog.memberId, member.user?.id))
          ) {
            return true;
          }
          return false;
        });

        const totalLines = memberLines.length;
        const doneLines = memberLines.filter((item) => {
          const st = progressMap.get(item.line!.id)?.state;
          return st && st !== "Pending";
        }).length;

        const entry = assessmentsByMember.get(member.id);
        const assessments = entry?.data?.assessments || [];
        const latestAsm = assessments[assessments.length - 1];
        const score =
          latestAsm && isNum(latestAsm.overallScore)
            ? round1(latestAsm.overallScore)
            : null;

        const roleColor = getRoleColor(roleId, roles);
        const roleName =
          member.role?.speakerName ||
          roles.find((r) => isSameId(r.id, roleId))?.speakerName ||
          "Chưa chọn vai";

        return {
          member,
          isMine,
          filterKey: isMine ? "mine" : member.id,
          name: member.user?.fullName || member.role?.speakerName || "Thành viên",
          roleName,
          roleColor,
          score,
          doneLines,
          totalLines,
          isLoading: Boolean(entry?.loading),
        };
      })
      .filter((item) => item.totalLines > 0 || members.length <= 4);

    return items.sort((a, b) => {
      if (isAllDialogueCompleted) {
        const sa = a.score ?? -1;
        const sb = b.score ?? -1;
        if (sb !== sa) return sb - sa;
      }
      const pa = a.totalLines > 0 ? a.doneLines / a.totalLines : 0;
      const pb = b.totalLines > 0 ? b.doneLines / b.totalLines : 0;
      if (pb !== pa) return pb - pa;
      if (a.isMine !== b.isMine) return a.isMine ? -1 : 1;
      return a.name.localeCompare(b.name, "vi");
    });
  }, [
    members,
    roles,
    roleItems,
    progressMap,
    myMember?.id,
    currentUserId,
    assessmentsByMember,
    isAllDialogueCompleted,
  ]);

  const isFiltering = filterMode !== "all";

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm flex flex-col overflow-hidden lg:flex-1 lg:min-h-0">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 flex-none">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#5B8267]/12 dark:bg-[#5B8267]/20 text-[#5B8267] dark:text-[#78A885] flex items-center justify-center shrink-0">
            {isAllDialogueCompleted ? (
              <Trophy className="w-4 h-4" />
            ) : (
              <BarChart3 className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              {isAllDialogueCompleted
                ? "Bảng xếp hạng điểm phát âm"
                : "Tiến độ luyện nói theo thành viên"}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Bấm vào cột thành viên để lọc câu thoại tương ứng
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isFiltering && (
            <button
              type="button"
              onClick={() => onSelectFilter("all")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Tất cả</span>
            </button>
          )}

          {isAllDialogueCompleted && onRefreshAssessments && (
            <button
              type="button"
              disabled={isLoadingAssessments}
              onClick={onRefreshAssessments}
              title="Cập nhật điểm đánh giá"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <RefreshCw
                className={cn("w-3 h-3", isLoadingAssessments && "animate-spin")}
              />
              <span className="hidden sm:inline">
                {isLoadingAssessments ? "Đang tải..." : "Làm mới"}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive Bar Chart */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 flex flex-col justify-between gap-3 scrollbar-thin">
        {rankedItems.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            Chưa có thành viên tham gia để hiển thị xếp hạng.
          </div>
        ) : (
          <div className="space-y-2.5">
            {rankedItems.map((item, idx) => {
              const rank = idx + 1;
              const isSelected =
                (item.isMine && filterMode === "mine") ||
                isSameId(filterMode, item.member.id);

              const pct = isAllDialogueCompleted
                ? item.score != null
                  ? Math.min(100, Math.max(0, item.score))
                  : 0
                : item.totalLines > 0
                  ? Math.round((item.doneLines / item.totalLines) * 100)
                  : 0;

              const rankBadgeClass =
                rank === 1
                  ? "bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30"
                  : rank === 2
                    ? "bg-slate-200/80 dark:bg-slate-700/80 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600"
                    : rank === 3
                      ? "bg-orange-500/15 text-orange-600 dark:text-orange-300 border-orange-500/30"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700";

              return (
                <button
                  key={item.member.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() =>
                    onSelectFilter(isSelected ? "all" : item.filterKey)
                  }
                  className={cn(
                    "w-full text-left rounded-xl p-2.5 border transition-all cursor-pointer space-y-2",
                    isSelected
                      ? "border-[#5B8267] bg-[#5B8267]/10 dark:bg-[#5B8267]/15 ring-2 ring-[#5B8267]/25 shadow-xs"
                      : "border-slate-200/90 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 hover:border-[#5B8267]/50 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  )}
                >
                  {/* Top Meta Row */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={cn(
                          "w-6 h-6 rounded-lg border text-[11px] font-extrabold flex items-center justify-center shrink-0",
                          rankBadgeClass
                        )}
                      >
                        #{rank}
                      </span>

                      <span
                        className="w-6 h-6 rounded-full text-white text-[10px] font-bold flex items-center justify-center shrink-0"
                        style={{ backgroundColor: item.roleColor }}
                      >
                        {getInitials(item.name)}
                      </span>

                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                        {item.name}
                        {item.isMine && (
                          <span className="text-[#5B8267] dark:text-[#78A885] ml-1">
                            (Bạn)
                          </span>
                        )}
                      </span>

                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 border"
                        style={{
                          backgroundColor: `${item.roleColor}16`,
                          borderColor: `${item.roleColor}35`,
                          color: item.roleColor,
                        }}
                      >
                        {item.roleName}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isSelected && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#5B8267] text-white">
                          <Sparkles className="w-2.5 h-2.5" />
                          <span>Đang lọc</span>
                        </span>
                      )}
                      <span className="text-xs font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
                        {isAllDialogueCompleted ? (
                          item.isLoading && item.score == null ? (
                            <span className="text-[11px] font-medium text-slate-400">
                              Đang tải...
                            </span>
                          ) : item.score != null ? (
                            <>
                              {item.score}
                              <span className="text-[10px] font-medium text-slate-400 ml-0.5">
                                / 100
                              </span>
                            </>
                          ) : (
                            <span className="text-[11px] font-medium text-slate-400">
                              Chờ chấm
                            </span>
                          )
                        ) : (
                          <span>
                            {item.doneLines}/{item.totalLines} câu
                          </span>
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Proportional Bar Track with Chart Gridlines */}
                  <div className="relative h-5 rounded-lg bg-slate-200/70 dark:bg-slate-800 overflow-hidden">
                    {/* Subtle quarter gridlines */}
                    <div className="absolute inset-0 flex pointer-events-none">
                      <div className="w-1/4 border-r border-dashed border-slate-300/60 dark:border-slate-700/60" />
                      <div className="w-1/4 border-r border-dashed border-slate-300/60 dark:border-slate-700/60" />
                      <div className="w-1/4 border-r border-dashed border-slate-300/60 dark:border-slate-700/60" />
                    </div>

                    <div
                      className="h-full rounded-lg transition-all duration-500 ease-out flex items-center justify-end pr-2"
                      style={{
                        width: `${pct > 0 ? Math.max(4, pct) : 0}%`,
                        backgroundColor: item.roleColor,
                      }}
                    >
                      {pct >= 18 && (
                        <span className="text-[10px] font-bold text-white drop-shadow-xs tabular-nums">
                          {isAllDialogueCompleted && item.score != null
                            ? `${item.score}%`
                            : `${pct}%`}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* X-Axis Scale Legend */}
        {rankedItems.length > 0 && (
          <div className="pt-1 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[10px] font-mono text-slate-400 px-1 select-none">
            <span>0</span>
            <span>25</span>
            <span>50</span>
            <span>75</span>
            <span>100 {isAllDialogueCompleted ? "điểm" : "%"}</span>
          </div>
        )}
      </div>
    </div>
  );
}
