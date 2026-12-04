"use client";

import React, { useMemo, useState } from "react";
import { Trophy, BarChart3, RefreshCw, RotateCcw, Sparkles, Play, Square, Ban } from "lucide-react";
import {
  ShadowingSessionMemberDto,
  SessionRoleDto,
  SessionProgressLineDto,
} from "@/types/shadowing-session";
import { AttemptSummaryDto } from "@/types/shadowing-attempt";
import {
  MemberSkipTrackingInfo,
  TimelineItem,
  computeMemberSkipTracking,
  getRoleColor,
  isSameId,
  normalizeState,
} from "./room-utils";
import {
  MemberAssessmentEntry,
  isNum,
  round1,
  selectPrimaryAssessment,
} from "./room-assessments";
import { HostCancelAttemptModal } from "./host-cancel-attempt-modal";
import { cn } from "@/lib/utils";

interface RoomRankingChartProps {
  members: ShadowingSessionMemberDto[];
  roles: SessionRoleDto[];
  timelineItems: TimelineItem[];
  progressMap: Map<string, SessionProgressLineDto>;
  myMember?: ShadowingSessionMemberDto;
  currentUserId?: string | null;
  isHost?: boolean;
  sessionStatus?: string;
  allAttempts?: AttemptSummaryDto[];
  assessmentsByMember: Map<string, MemberAssessmentEntry>;
  isAllDialogueCompleted: boolean;
  isLoadingAssessments?: boolean;
  onRefreshAssessments?: () => void;
  onHostCancelMemberAttempt?: (member: ShadowingSessionMemberDto) => Promise<void>;
  filterMode: string;
  onSelectFilter: (mode: string) => void;
  onOpenSummary?: () => void;
  onPlayGroupVideo?: () => void;
  onStopGroupVideo?: () => void;
  isPlayingGroupVideo?: boolean;
  playbackText?: string;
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
  skipStats: MemberSkipTrackingInfo;
  isAttemptCancelled: boolean;
  isAllSkipped: boolean;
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
  isHost = false,
  sessionStatus,
  allAttempts = [],
  assessmentsByMember,
  isAllDialogueCompleted,
  isLoadingAssessments = false,
  onRefreshAssessments,
  onHostCancelMemberAttempt,
  filterMode,
  onSelectFilter,
  onOpenSummary,
  onPlayGroupVideo,
  onStopGroupVideo,
  isPlayingGroupVideo = false,
  playbackText = "",
}: RoomRankingChartProps) {
  const [cancelTarget, setCancelTarget] = useState<{
    member: ShadowingSessionMemberDto;
    skipStats: MemberSkipTrackingInfo;
  } | null>(null);
  const [isCancellingTarget, setIsCancellingTarget] = useState(false);

  const roleItems = useMemo(
    () => timelineItems.filter((item) => item.kind === "role" && Boolean(item.line)),
    [timelineItems]
  );

  const roleLines = useMemo(
    () => roleItems.map((it) => it.line!).filter(Boolean),
    [roleItems]
  );

  const rankedItems = useMemo<RankedMemberBar[]>(() => {
    const items: RankedMemberBar[] = members
      .map((member) => {
        const isMine = Boolean(
          (myMember?.id && isSameId(member.id, myMember.id)) ||
            isSameId(member.user?.id, currentUserId)
        );
        const roleId = member.shadowingRoleId || member.role?.id || null;
        const skipStats = computeMemberSkipTracking({
          member,
          roleLines,
          progressMap,
          attempts: allAttempts,
          isHost,
          isCurrentUser: isMine,
          sessionStatus,
        });

        const totalLines = skipStats.totalLines;
        const doneLines = skipStats.doneLines;

        const entry = assessmentsByMember.get(member.id);
        const assessments = entry?.data?.assessments || [];
        const latestAsm = selectPrimaryAssessment(assessments);
        const score =
          latestAsm && isNum(latestAsm.overallScore)
            ? round1(latestAsm.overallScore)
            : null;
        const attNorm = normalizeState(entry?.data?.attempt?.status);
        const isAttemptCancelled =
          skipStats.isAttemptCancelled ||
          attNorm === "Cancelled" ||
          attNorm === "AttemptCancelled";
        const isAllSkipped = skipStats.isAllSkipped && !isAttemptCancelled;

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
          skipStats,
          isAttemptCancelled,
          isAllSkipped,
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
    roleLines,
    progressMap,
    myMember?.id,
    currentUserId,
    allAttempts,
    isHost,
    sessionStatus,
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

        <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
          {isAllDialogueCompleted &&
            (isPlayingGroupVideo ? (
              <button
                type="button"
                onClick={onStopGroupVideo}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/25 transition-colors cursor-pointer"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>Dừng phát</span>
              </button>
            ) : (
              onPlayGroupVideo && (
                <button
                  type="button"
                  onClick={onPlayGroupVideo}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#5B8267] hover:bg-[#476952] text-white transition-colors cursor-pointer"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>Xem video nhóm</span>
                </button>
              )
            ))}

          {isAllDialogueCompleted && onOpenSummary && (
            <button
              type="button"
              onClick={onOpenSummary}
              title="Xem tổng kết hoàn thành"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 transition-colors cursor-pointer"
            >
              <Trophy className="w-3 h-3" />
              <span className="hidden sm:inline">Tổng kết</span>
            </button>
          )}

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

      {isPlayingGroupVideo && playbackText && (
        <div className="px-4 py-2 bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border-b border-[#5B8267]/20 dark:border-[#7da78c]/45 flex items-center justify-between gap-2 text-xs text-[#476952] dark:text-[#b5dec0] font-medium">
          <span className="truncate">Đang phát bản nhóm: {playbackText}</span>
        </div>
      )}

      {/* Interactive Vertical Bar Chart */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 flex flex-col justify-between gap-2 scrollbar-thin">
        {rankedItems.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            Chưa có thành viên tham gia để hiển thị xếp hạng.
          </div>
        ) : (
          <div className="relative flex gap-2">
            {/* Y-Axis Scale */}
            <div className="flex flex-col justify-between items-end pr-1.5 pt-[22px] h-[176px] text-[10px] font-mono text-slate-400 select-none shrink-0">
              <span className="leading-none">100</span>
              <span className="leading-none">75</span>
              <span className="leading-none">50</span>
              <span className="leading-none">25</span>
              <span className="leading-none">0</span>
            </div>

            {/* Chart Plot & Columns */}
            <div className="relative flex-1 min-w-0 overflow-x-auto pb-1">
              <div className="relative min-w-full">
                {/* Horizontal Chart Gridlines aligned with 140px bar range (top: 28px -> bottom: 168px) */}
                <div className="pointer-events-none absolute inset-x-0 top-[28px] h-[140px] flex flex-col justify-between">
                  <div className="w-full border-t border-dashed border-slate-200/90 dark:border-slate-800" />
                  <div className="w-full border-t border-dashed border-slate-200/90 dark:border-slate-800" />
                  <div className="w-full border-t border-dashed border-slate-200/90 dark:border-slate-800" />
                  <div className="w-full border-t border-dashed border-slate-200/90 dark:border-slate-800" />
                  <div className="w-full border-t border-slate-300 dark:border-slate-700" />
                </div>

                {/* Vertical Member Bars */}
                <div className="relative z-10 flex items-stretch justify-around gap-3 px-2">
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

                    const barHeightPx =
                      pct > 0 ? Math.max(8, Math.round((pct / 100) * 140)) : 3;

                    const rankBadgeClass =
                      rank === 1
                        ? "bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30"
                        : rank === 2
                          ? "bg-slate-200/80 dark:bg-slate-700/80 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600"
                          : rank === 3
                            ? "bg-orange-500/15 text-orange-600 dark:text-orange-300 border-orange-500/30"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700";

                    const valueLabel = isAllDialogueCompleted ? (
                      item.score != null ? (
                        <>
                          {item.score}
                          <span className="text-[9.5px] font-medium text-slate-400 ml-0.5">
                            đ
                          </span>
                        </>
                      ) : item.isAttemptCancelled ? (
                        <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400">
                          Đã huỷ
                        </span>
                      ) : item.isAllSkipped ? (
                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                          Đã hoàn thành
                        </span>
                      ) : item.isLoading ? (
                        <span className="text-[10px] font-medium text-slate-400">
                          ...
                        </span>
                      ) : (
                        <span className="text-[10px] font-medium text-slate-400">
                          Chờ chấm
                        </span>
                      )
                    ) : item.isAttemptCancelled ? (
                      <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400">
                        Đã huỷ
                      </span>
                    ) : item.isAllSkipped ? (
                      <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                        Đã hoàn thành
                      </span>
                    ) : (
                      <span>{pct}%</span>
                    );

                    return (
                      <div
                        key={item.member.id}
                        className="flex-1 min-w-[84px] max-w-[150px] flex flex-col items-center"
                      >
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() =>
                            onSelectFilter(isSelected ? "all" : item.filterKey)
                          }
                          className="group w-full flex flex-col items-center cursor-pointer focus:outline-none"
                        >
                          {/* Plot Area (height 168px: top 28px headroom + 140px max bar) */}
                          <div className="h-[168px] w-full flex flex-col items-center justify-end">
                            <span className="text-[11px] font-extrabold tabular-nums text-slate-900 dark:text-slate-100 leading-none mb-1.5">
                              {valueLabel}
                            </span>
                            <div
                              className={cn(
                                "w-12 sm:w-14 rounded-t-xl transition-all duration-500 ease-out relative flex items-end justify-center pb-1.5 shadow-xs group-hover:brightness-110",
                                isSelected &&
                                  "ring-2 ring-offset-2 ring-[#5B8267] dark:ring-offset-slate-900"
                              )}
                              style={{
                                height: `${barHeightPx}px`,
                                backgroundColor: item.roleColor,
                                opacity: pct > 0 ? 1 : 0.35,
                              }}
                            >
                              {barHeightPx >= 28 && (
                                <span className="text-[10px] font-bold text-white/95 drop-shadow-xs tabular-nums">
                                  {isAllDialogueCompleted && item.score != null
                                    ? `${item.score}%`
                                    : `${pct}%`}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* X-Axis Member Label Card */}
                          <div
                            className={cn(
                              "mt-2 w-full rounded-xl px-2 py-1.5 border text-center transition-all space-y-1",
                              isSelected
                                ? "border-[#5B8267] bg-[#5B8267]/10 dark:bg-[#5B8267]/15 shadow-xs"
                                : "border-transparent hover:border-slate-200 dark:hover:border-slate-800 hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                            )}
                          >
                            <div className="flex items-center justify-center gap-1">
                              <span
                                className={cn(
                                  "px-1.5 py-0.5 rounded-md border text-[10px] font-extrabold leading-none shrink-0",
                                  rankBadgeClass
                                )}
                              >
                                #{rank}
                              </span>
                              <span
                                className="w-4 h-4 rounded-full text-white text-[8.5px] font-bold flex items-center justify-center shrink-0"
                                style={{ backgroundColor: item.roleColor }}
                              >
                                {getInitials(item.name)}
                              </span>
                              <span className="text-[11px] font-bold text-slate-900 dark:text-slate-100 truncate">
                                {item.name}
                                {item.isMine && (
                                  <span className="text-[#5B8267] dark:text-[#78A885] ml-0.5">
                                    (Bạn)
                                  </span>
                                )}
                              </span>
                            </div>

                            <div className="flex items-center justify-center gap-1 flex-wrap">
                              <span
                                className="px-1.5 py-0.5 rounded-full text-[9.5px] font-semibold border truncate max-w-full"
                                style={{
                                  backgroundColor: `${item.roleColor}16`,
                                  borderColor: `${item.roleColor}35`,
                                  color: item.roleColor,
                                }}
                              >
                                {item.roleName}
                              </span>
                              {isSelected && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9.5px] font-bold bg-[#5B8267] text-white">
                                  <Sparkles className="w-2.5 h-2.5" />
                                  <span>Lọc</span>
                                </span>
                              )}
                            </div>

                            {item.skipStats.totalLines > 0 && item.skipStats.skippedLines > 0 && (
                              <div className="flex items-center justify-center gap-1 flex-wrap pt-0.5">
                                <span
                                  className={cn(
                                    "px-1.5 py-0.2 rounded-full text-[9.5px] font-semibold border tabular-nums",
                                    item.skipStats.isOverSkipLimit
                                      ? "bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/30"
                                      : "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25"
                                  )}
                                  title={`Đã bỏ qua ${item.skipStats.skippedLines}/${item.skipStats.totalLines} câu (${item.skipStats.skipPercent}%)`}
                                >
                                  Skip {item.skipStats.skippedLines}/{item.skipStats.totalLines} ({item.skipStats.skipPercent}%)
                                </span>
                                {item.skipStats.isAttemptCancelled && (
                                  <span className="px-1.5 py-0.2 rounded-full text-[9.5px] font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25">
                                    Đã huỷ lượt
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </button>

                        {item.skipStats.canHostCancelAttempt && onHostCancelMemberAttempt && (
                          <button
                            type="button"
                            onClick={() =>
                              setCancelTarget({
                                member: item.member,
                                skipStats: item.skipStats,
                              })
                            }
                            className="mt-1 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-2xs transition-colors cursor-pointer"
                            title={`Thành viên đã bỏ qua ${item.skipStats.skippedLines}/${item.skipStats.totalLines} câu (≥ 50%). Bấm để huỷ lượt.`}
                          >
                            <Ban className="w-2.5 h-2.5" />
                            <span>Huỷ lượt</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <HostCancelAttemptModal
        member={cancelTarget?.member || null}
        skipStats={cancelTarget?.skipStats || null}
        isLoading={isCancellingTarget}
        onClose={() => {
          if (!isCancellingTarget) setCancelTarget(null);
        }}
        onConfirm={async () => {
          if (!cancelTarget || !onHostCancelMemberAttempt) return;
          try {
            setIsCancellingTarget(true);
            await onHostCancelMemberAttempt(cancelTarget.member);
            setCancelTarget(null);
          } finally {
            setIsCancellingTarget(false);
          }
        }}
      />
    </div>
  );
}
