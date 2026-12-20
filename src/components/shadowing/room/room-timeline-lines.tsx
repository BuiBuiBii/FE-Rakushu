"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ListOrdered,
  Play,
  Volume2,
  Mic,
  ChevronRight,
  RefreshCw,
  Award,
  Sparkles,
  AlertCircle,
  Flag,
  Ban,
  SkipForward,
} from "lucide-react";
import toast from "react-hot-toast";
import { LearnerReportModal } from "@/components/watch/learner-report-modal";
import { getApiErrorMessage } from "@/lib/api-error";
import { ShadowingRoleLineDto } from "@/types/shadowing";
import {
  ShadowingSessionMemberDto,
  SessionRoleDto,
  SessionProgressLineDto,
} from "@/types/shadowing-session";
import {
  AttemptDetailDto,
  AssessmentDetailDto,
  AttemptSummaryDto,
} from "@/types/shadowing-attempt";
import {
  MemberSkipTrackingInfo,
  TimelineItem,
  computeMemberSkipTracking,
  computeTurnTimeoutInfo,
  formatDuration,
  getRoleColor,
  isSameId,
  normalizeState,
  STATE_DISPLAY,
} from "./room-utils";
import { HostCancelAttemptModal } from "./host-cancel-attempt-modal";
import {
  MemberAssessmentEntry,
  LineAssessmentDetailPanel,
  LineAssessmentEntry,
  getAssessmentDisplayScores,
  getDetailTotalScore,
  getScoreBadgeStyle,
  getAttemptStatusBadge,
  isCuratorAssessmentType,
  isNum,
  resolveLineAssessmentEntries,
  round1,
  selectPrimaryAssessment,
  useShadowingPassAccuracyScore,
} from "./room-assessments";

interface RoomTimelineLinesProps {
  timelineItems: TimelineItem[];
  members: ShadowingSessionMemberDto[];
  roles: SessionRoleDto[];
  progressMap: Map<string, SessionProgressLineDto>;
  currentLineId?: string | null;
  onPlayLine: (line: ShadowingRoleLineDto, source: "default" | "orig") => void;
  onPlayExtra: (item: TimelineItem) => void;
  onSeekTo: (seconds: number) => void;
  embedded?: boolean;
  isAllDialogueCompleted?: boolean;
  myMember?: ShadowingSessionMemberDto;
  currentUserId?: string | null;
  assessmentsByMember?: Map<string, MemberAssessmentEntry>;
  isLoadingAssessments?: boolean;
  onRefreshAssessments?: () => void;
  onPlayAudioUrl?: (url: string, who: string, text?: string | null) => void;
  isPlayingAudio?: boolean;
  onStopPlayback?: () => void;
  filterMode?: string;
  onFilterModeChange?: (mode: string) => void;
  isHost?: boolean;
  sessionStatus?: string;
  roleLines?: ShadowingRoleLineDto[];
  allAttempts?: AttemptSummaryDto[];
  isLineVideoReached?: boolean;
  turnStartedAtMs?: number | null;
  onHostForceSkipLine?: (
    line: ShadowingRoleLineDto,
    owner?: ShadowingSessionMemberDto | null
  ) => Promise<void>;
  onHostCancelMemberAttempt?: (member: ShadowingSessionMemberDto) => Promise<void>;
}

export function RoomTimelineLines({
  timelineItems,
  members,
  roles,
  progressMap,
  currentLineId,
  onPlayLine,
  onPlayExtra,
  onSeekTo,
  embedded = false,
  isAllDialogueCompleted = false,
  myMember,
  currentUserId = null,
  assessmentsByMember,
  isLoadingAssessments = false,
  onRefreshAssessments,
  onPlayAudioUrl,
  isPlayingAudio = false,
  onStopPlayback,
  filterMode: controlledFilterMode,
  onFilterModeChange,
  isHost = false,
  sessionStatus,
  roleLines = [],
  allAttempts = [],
  isLineVideoReached = false,
  turnStartedAtMs = null,
  onHostForceSkipLine,
  onHostCancelMemberAttempt,
}: RoomTimelineLinesProps) {
  const currentLineRef = useRef<HTMLDivElement | null>(null);
  const prevCompletedRef = useRef<boolean>(false);
  const passAccuracyScore = useShadowingPassAccuracyScore();

  const [internalFilterMode, setInternalFilterMode] = useState<string>("all");
  const filterMode = controlledFilterMode ?? internalFilterMode;
  const setFilterMode = (mode: string) => {
    setInternalFilterMode(mode);
    onFilterModeChange?.(mode);
  };
  const [selectedLineId, setSelectedLineId] = useState<string | null>(null);
  const [isReevalModalOpen, setIsReevalModalOpen] = useState(false);
  const [reevalRequestedAttemptIds, setReevalRequestedAttemptIds] = useState<Record<string, boolean>>({});
  const [trackingNowMs, setTrackingNowMs] = useState<number>(() => Date.now());
  const [hostForceSkipTarget, setHostForceSkipTarget] = useState<{
    line: ShadowingRoleLineDto;
    owner: ShadowingSessionMemberDto;
    totalAllowedMs: number;
  } | null>(null);
  const [isHostSkipping, setIsHostSkipping] = useState(false);
  const [cancelTargetMember, setCancelTargetMember] = useState<{
    member: ShadowingSessionMemberDto;
    skipStats: MemberSkipTrackingInfo;
  } | null>(null);
  const [isCancellingMemberAttempt, setIsCancellingMemberAttempt] = useState(false);

  const isMemberMine = (m?: ShadowingSessionMemberDto | null) =>
    Boolean(
      m &&
      ((myMember?.id && isSameId(m.id, myMember.id)) ||
        isSameId(m.user?.id, currentUserId))
    );

  const activeLine = useMemo(() => {
    if (!currentLineId) return null;
    return (
      roleLines.find((l) => isSameId(l.id, currentLineId)) ||
      timelineItems.find((it) => it.kind === "role" && it.line && isSameId(it.line.id, currentLineId))?.line ||
      null
    );
  }, [currentLineId, roleLines, timelineItems]);

  const activeOwnerMember = useMemo(() => {
    if (!activeLine) return null;
    const prog = progressMap.get(activeLine.id);
    return (
      members.find((m) =>
        isSameId(m.shadowingRoleId || m.role?.id, activeLine.shadowingRoleId)
      ) ||
      members.find(
        (m) =>
          prog?.memberId &&
          (isSameId(m.id, prog.memberId) || isSameId(m.user?.id, prog.memberId))
      ) ||
      null
    );
  }, [activeLine, members, progressMap]);

  const shouldTrackActiveMemberTurn = Boolean(
    isHost &&
      sessionStatus === "InProgress" &&
      activeLine &&
      activeOwnerMember &&
      !isMemberMine(activeOwnerMember) &&
      isLineVideoReached &&
      Boolean(turnStartedAtMs)
  );

  useEffect(() => {
    if (!shouldTrackActiveMemberTurn) return;
    setTrackingNowMs(Date.now());
    const id = setInterval(() => {
      setTrackingNowMs(Date.now());
    }, 250);
    return () => clearInterval(id);
  }, [shouldTrackActiveMemberTurn, currentLineId, turnStartedAtMs]);

  const activeTurnTimeoutInfo = useMemo(
    () =>
      computeTurnTimeoutInfo({
        currentLine: activeLine,
        roleLines,
        progressMap,
      }),
    [activeLine, roleLines, progressMap]
  );

  const activeTurnElapsedMs =
    shouldTrackActiveMemberTurn && turnStartedAtMs
      ? Math.max(0, trackingNowMs - turnStartedAtMs)
      : 0;
  const isActiveTurnTimedOut =
    shouldTrackActiveMemberTurn &&
    activeTurnTimeoutInfo.totalAllowedMs > 0 &&
    activeTurnElapsedMs >= activeTurnTimeoutInfo.totalAllowedMs;
  const activeTurnRemainingMs = Math.max(
    0,
    activeTurnTimeoutInfo.totalAllowedMs - activeTurnElapsedMs
  );

  useEffect(() => {
    setSelectedLineId(null);
  }, [controlledFilterMode]);

  useEffect(() => {
    if (currentLineRef.current) {
      currentLineRef.current.scrollIntoView({
        block: "nearest",
        behavior: "smooth",
      });
    }
  }, [currentLineId]);

  // Annotate role items with their 1-based script index and owner member
  const roleEntries = useMemo(() => {
    let idx = 0;
    return timelineItems
      .filter((item) => item.kind === "role" && Boolean(item.line))
      .map((item) => {
        idx += 1;
        const line = item.line!;
        const prog = progressMap.get(line.id);
        const ownerMember =
          members.find((m) =>
            isSameId(m.shadowingRoleId || m.role?.id, line.shadowingRoleId)
          ) ||
          members.find(
            (m) =>
              prog?.memberId &&
              (isSameId(m.id, prog.memberId) || isSameId(m.user?.id, prog.memberId))
          );
        return {
          item,
          line,
          lineNumber: idx,
          prog,
          ownerMember: ownerMember || null,
          mine: isMemberMine(ownerMember),
        };
      });
  }, [timelineItems, members, progressMap, myMember?.id, currentUserId]);

  const roleNumberMap = useMemo(() => {
    const map = new Map<string, number>();
    roleEntries.forEach((e) => map.set(e.line.id, e.lineNumber));
    return map;
  }, [roleEntries]);

  const hasOwnLines = useMemo(
    () => roleEntries.some((e) => e.mine),
    [roleEntries]
  );

  // Auto-filter to the current user's lines once all dialogue completes
  useEffect(() => {
    if (isAllDialogueCompleted && !prevCompletedRef.current) {
      setSelectedLineId(null);
      setFilterMode(hasOwnLines ? "mine" : "all");
    } else if (!isAllDialogueCompleted && prevCompletedRef.current) {
      setSelectedLineId(null);
      setFilterMode("all");
    }
    prevCompletedRef.current = isAllDialogueCompleted;
  }, [isAllDialogueCompleted, hasOwnLines]);

  const otherMembersWithLines = useMemo(() => {
    const seen = new Set<string>();
    const list: { member: ShadowingSessionMemberDto; count: number }[] = [];
    roleEntries.forEach((e) => {
      if (!e.ownerMember || e.mine) return;
      if (seen.has(e.ownerMember.id)) return;
      seen.add(e.ownerMember.id);
      const count = roleEntries.filter((x) =>
        isSameId(x.ownerMember?.id, e.ownerMember?.id)
      ).length;
      list.push({ member: e.ownerMember, count });
    });
    return list;
  }, [roleEntries]);

  const ownLineCount = useMemo(
    () => roleEntries.filter((e) => e.mine).length,
    [roleEntries]
  );

  // Filtered role entries for step-by-step detail navigation
  const filteredRoleEntries = useMemo(() => {
    if (!isAllDialogueCompleted || filterMode === "all") return roleEntries;
    if (filterMode === "mine") return roleEntries.filter((e) => e.mine);
    return roleEntries.filter((e) => isSameId(e.ownerMember?.id, filterMode));
  }, [isAllDialogueCompleted, filterMode, roleEntries]);

  // Timeline items matching current filter
  const visibleTimelineItems = useMemo(() => {
    if (!isAllDialogueCompleted || filterMode === "all") return timelineItems;
    const allowedLineIds = new Set(filteredRoleEntries.map((e) => e.line.id));
    return timelineItems.filter(
      (item) => item.kind === "role" && item.line && allowedLineIds.has(item.line.id)
    );
  }, [isAllDialogueCompleted, filterMode, timelineItems, filteredRoleEntries]);

  // Resolve assessment data for a line via its ownerMember (prioritizing Curator reevaluation)
  const getLineAssessmentInfo = (
    lineId: string,
    ownerMember?: ShadowingSessionMemberDto | null
  ): {
    memberEntry?: MemberAssessmentEntry;
    attemptDetail: AttemptDetailDto | null;
    matchingDetails: AssessmentDetailDto[];
    matchingEntries: LineAssessmentEntry[];
    primaryAd: AssessmentDetailDto | null;
    isCuratorPrimary: boolean;
    beforeAiScore: number | null;
    totalScore: number | null;
  } => {
    if (!ownerMember || !assessmentsByMember) {
      return {
        attemptDetail: null,
        matchingDetails: [],
        matchingEntries: [],
        primaryAd: null,
        isCuratorPrimary: false,
        beforeAiScore: null,
        totalScore: null,
      };
    }
    const memberEntry = assessmentsByMember.get(ownerMember.id);
    const data = memberEntry?.data;
    if (!data) {
      return {
        memberEntry,
        attemptDetail: null,
        matchingDetails: [],
        matchingEntries: [],
        primaryAd: null,
        isCuratorPrimary: false,
        beforeAiScore: null,
        totalScore: null,
      };
    }
    const attemptDetail =
      (data.details?.items || []).find((d) => isSameId(d.roleLineId, lineId)) || null;
    const matchingEntries = attemptDetail
      ? resolveLineAssessmentEntries(data.assessments, attemptDetail.id)
      : [];
    const matchingDetails = matchingEntries.map((e) => e.ad);
    const primaryEntry = matchingEntries[0] || null;
    const primaryAd = primaryEntry?.ad || null;
    const beforeAiEntry = matchingEntries.find((e) => !e.isCurator) || null;
    const beforeAiScore = beforeAiEntry
      ? getDetailTotalScore(beforeAiEntry.ad, passAccuracyScore)
      : null;
    return {
      memberEntry,
      attemptDetail,
      matchingDetails,
      matchingEntries,
      primaryAd,
      isCuratorPrimary: Boolean(primaryEntry?.isCurator),
      beforeAiScore,
      totalScore: getDetailTotalScore(primaryAd, passAccuracyScore),
    };
  };

  // Active target member for single-member Overall score banner
  const focusedMember = useMemo(() => {
    if (!isAllDialogueCompleted) return null;
    if (filterMode === "mine") return myMember || null;
    if (filterMode !== "all") {
      return members.find((m) => isSameId(m.id, filterMode)) || null;
    }
    return null;
  }, [isAllDialogueCompleted, filterMode, myMember, members]);

  // Selected line entry for Step 2 (AssessmentDetail) view
  const selectedStepIndex = useMemo(() => {
    if (!selectedLineId) return -1;
    return filteredRoleEntries.findIndex((e) => isSameId(e.line.id, selectedLineId));
  }, [selectedLineId, filteredRoleEntries]);

  const selectedEntry =
    selectedStepIndex >= 0 ? filteredRoleEntries[selectedStepIndex] : null;

  // Step 2: Replace list with selected line's AssessmentDetail
  if (isAllDialogueCompleted && selectedEntry) {
    const info = getLineAssessmentInfo(
      selectedEntry.line.id,
      selectedEntry.ownerMember
    );
    const roleName = roles.find((r) =>
      isSameId(r.id, selectedEntry.line.shadowingRoleId)
    )?.speakerName;

    return (
      <LineAssessmentDetailPanel
        line={selectedEntry.line}
        lineNumber={selectedEntry.lineNumber}
        ownerMember={selectedEntry.ownerMember}
        roleName={roleName}
        isMine={selectedEntry.mine}
        attemptDetail={info.attemptDetail}
        matchingDetails={info.matchingDetails}
        matchingEntries={info.matchingEntries}
        isLoading={Boolean(info.memberEntry?.loading)}
        error={info.memberEntry?.error || null}
        currentStepIndex={selectedStepIndex}
        totalSteps={filteredRoleEntries.length}
        onBack={() => setSelectedLineId(null)}
        onPrevStep={() => {
          if (selectedStepIndex > 0) {
            setSelectedLineId(filteredRoleEntries[selectedStepIndex - 1].line.id);
          }
        }}
        onNextStep={() => {
          if (selectedStepIndex < filteredRoleEntries.length - 1) {
            setSelectedLineId(filteredRoleEntries[selectedStepIndex + 1].line.id);
          }
        }}
        onPlayAudioUrl={onPlayAudioUrl}
        onPlayOriginalLine={(line) => onPlayLine(line, "orig")}
      />
    );
  }

  // Members shown in "all" Overall score strip
  const assessedMembersList = members.filter((m) =>
    roleEntries.some((e) => isSameId(e.ownerMember?.id, m.id))
  );

  const getMemberCompletionStatus = (
    m: ShadowingSessionMemberDto,
    entry?: MemberAssessmentEntry
  ) => {
    const attNorm = normalizeState(entry?.data?.attempt?.status);
    const mLines = roleEntries.filter((e) => isSameId(e.ownerMember?.id, m.id));
    const hasCancelledLine = mLines.some(
      (e) => normalizeState(e.prog?.state) === "AttemptCancelled"
    );
    const isCancelled =
      attNorm === "Cancelled" || attNorm === "AttemptCancelled" || hasCancelledLine;
    const isAllSkipped =
      !isCancelled &&
      mLines.length > 0 &&
      mLines.every(
        (e) =>
          normalizeState(e.prog?.state) === "Skipped" ||
          e.prog?.detail?.isSkipped === true
      );
    return { isCancelled, isAllSkipped };
  };

  const focusedEntry = focusedMember
    ? assessmentsByMember?.get(focusedMember.id)
    : undefined;
  const focusedAssessments = focusedEntry?.data?.assessments || [];
  const focusedLatestAsm = selectPrimaryAssessment(focusedAssessments);
  const focusedScoreBreakdown = (() => {
    const details =
      focusedLatestAsm?.details && focusedLatestAsm.details.length > 0
        ? focusedLatestAsm.details
        : (focusedEntry?.data?.details?.items || [])
            .map((d) => resolveLineAssessmentEntries(focusedAssessments, d.id)[0]?.ad)
            .filter((ad): ad is AssessmentDetailDto => Boolean(ad));

    const accList: number[] = [];
    const pitchList: number[] = [];
    const totalList: number[] = [];

    details.forEach((ad) => {
      const scores = getAssessmentDisplayScores(ad, passAccuracyScore);
      if (isNum(scores.accuracyScore)) accList.push(scores.accuracyScore);
      if (isNum(scores.pitchScore)) pitchList.push(scores.pitchScore);
      if (isNum(scores.totalScore)) totalList.push(scores.totalScore);
    });

    const avg = (arr: number[]) =>
      arr.length > 0 ? round1(arr.reduce((a, b) => a + b, 0) / arr.length) : null;

    return {
      accuracyScore: avg(accList),
      pitchScore: avg(pitchList),
      totalScore: avg(totalList),
    };
  })();
  const focusedBeforeAiAsm =
    focusedLatestAsm && isCuratorAssessmentType(focusedLatestAsm.type)
      ? focusedAssessments.find((a) => !isCuratorAssessmentType(a.type)) || null
      : null;
  const focusedCompletionStatus = focusedMember
    ? getMemberCompletionStatus(focusedMember, focusedEntry)
    : { isCancelled: false, isAllSkipped: false };
  const focusedStatus = focusedEntry?.data?.attempt?.status;
  const focusedStatusBadge =
    focusedCompletionStatus.isCancelled && focusedAssessments.length === 0
      ? getAttemptStatusBadge("Cancelled")
      : focusedCompletionStatus.isAllSkipped && focusedAssessments.length === 0
        ? getAttemptStatusBadge("Completed")
        : focusedStatus
          ? getAttemptStatusBadge(focusedStatus)
          : null;

  const content = (
    <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-2.5 scrollbar-thin">
      {/* Merged Assessment Overall & Auto-Filter Bar (shown once dialogue completes) */}
      {isAllDialogueCompleted && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 p-3 space-y-2.5">
          {/* Filter Pills + Manual Refresh */}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              {hasOwnLines && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLineId(null);
                    setFilterMode("mine");
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${filterMode === "mine"
                    ? "bg-[#5B8267] text-white shadow-sm"
                    : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
                    }`}
                >
                  Câu của bạn ({ownLineCount})
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setSelectedLineId(null);
                  setFilterMode("all");
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${filterMode === "all"
                  ? "bg-[#5B8267] text-white shadow-sm"
                  : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
                  }`}
              >
                Tất cả ({roleEntries.length})
              </button>

              {otherMembersWithLines.map(({ member, count }) => (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => {
                    setSelectedLineId(null);
                    setFilterMode(member.id);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${isSameId(filterMode, member.id)
                    ? "bg-[#5B8267] text-white shadow-sm"
                    : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
                    }`}
                >
                  {member.user?.fullName || member.role?.speakerName || "Thành viên"} ({count})
                </button>
              ))}
            </div>

            {onRefreshAssessments && (
              <button
                type="button"
                disabled={isLoadingAssessments}
                onClick={onRefreshAssessments}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <RefreshCw
                  className={`w-3 h-3 ${isLoadingAssessments ? "animate-spin" : ""}`}
                />
                <span>{isLoadingAssessments ? "Đang tải..." : "Tải đánh giá"}</span>
              </button>
            )}
          </div>

          {/* Overall Score Summary */}
          {focusedMember ? (
            <div className="space-y-1.5 pt-1 border-t border-slate-200/70 dark:border-slate-700/60">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-800 dark:text-slate-100">
                    <Sparkles className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span>Đánh giá phát âm</span>
                  </span>

                  {focusedLatestAsm && isNum(focusedLatestAsm.overallScore) && (
                    <div className="inline-flex items-center gap-1.5 flex-wrap">
                      {isCuratorAssessmentType(focusedLatestAsm.type) && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267] text-white">
                          Sau chấm (Curator)
                        </span>
                      )}
                      <span
                        style={getScoreBadgeStyle(focusedLatestAsm.overallScore)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs font-extrabold text-slate-900 dark:text-slate-100"
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>Tổng quan: {round1(focusedLatestAsm.overallScore)} / 100</span>
                      </span>
                      {focusedBeforeAiAsm && isNum(focusedBeforeAiAsm.overallScore) && (
                        <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                          Trước chấm: {round1(focusedBeforeAiAsm.overallScore)}/100
                        </span>
                      )}
                    </div>
                  )}

                  {focusedStatusBadge && (
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${focusedStatusBadge.className}`}
                    >
                      {focusedStatusBadge.label}
                    </span>
                  )}

                  {isMemberMine(focusedMember) &&
                    focusedEntry?.attemptId &&
                    focusedAssessments.length > 0 &&
                    (() => {
                      const hasCuratorReeval = focusedAssessments.some(
                        (a) => a.type === "CuratorReevaluation"
                      );
                      const isOver24h =
                        focusedLatestAsm?.createdAt != null &&
                        Date.now() -
                          new Date(focusedLatestAsm.createdAt).getTime() >
                          24 * 60 * 60 * 1000;
                      const isDisabled = hasCuratorReeval || isOver24h;
                      const disabledTitle = hasCuratorReeval
                        ? "Lượt này đã được chuyên viên chấm lại"
                        : isOver24h
                          ? "Đã quá 24 giờ kể từ lúc chấm, không thể yêu cầu chấm lại"
                          : "Yêu cầu chuyên viên chấm lại";

                      if (reevalRequestedAttemptIds[focusedEntry.attemptId]) {
                        return (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                            <Flag className="w-3 h-3" />
                            <span>Đã gửi yêu cầu chấm lại</span>
                          </span>
                        );
                      }

                      return (
                        <button
                          type="button"
                          disabled={isDisabled}
                          title={disabledTitle}
                          onClick={() => {
                            if (!isDisabled) setIsReevalModalOpen(true);
                          }}
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border transition-colors ${
                            isDisabled
                              ? "bg-slate-100 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700 cursor-not-allowed opacity-70"
                              : "bg-[#E8A33D]/14 hover:bg-[#E8A33D]/25 text-amber-800 dark:text-amber-300 border-[#E8A33D]/35 cursor-pointer"
                          }`}
                        >
                          <Flag className="w-3 h-3" />
                          <span>Yêu cầu chấm lại</span>
                        </button>
                      );
                    })()}
                </div>

                {focusedEntry?.loading && (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Đang tải kết quả...
                  </span>
                )}
              </div>

              {focusedEntry?.error && (
                <div className="flex items-start gap-1.5 text-[11px] text-rose-600 dark:text-rose-400">
                  <AlertCircle className="w-3.5 h-3.5 flex-none mt-0.5" />
                  <span>{focusedEntry.error}</span>
                </div>
              )}

              {focusedLatestAsm?.overallFeedback && (
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {focusedLatestAsm.overallFeedback}
                </p>
              )}

              {focusedEntry?.data &&
                !focusedEntry.loading &&
                focusedAssessments.length === 0 && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {focusedCompletionStatus.isCancelled
                      ? "Lượt luyện tập đã bị huỷ nên không có kết quả đánh giá."
                      : focusedCompletionStatus.isAllSkipped
                        ? "Thành viên đã bỏ qua toàn bộ câu thoại (đã hoàn thành lượt)."
                        : "Chưa có điểm tổng quan. Bấm “Tải đánh giá” để cập nhật kết quả mới nhất."}
                  </p>
                )}
            </div>
          ) : (
            assessedMembersList.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap pt-1 border-t border-slate-200/70 dark:border-slate-700/60">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  <Award className="w-3.5 h-3.5 text-[#5B8267]" />
                  <span>Tổng quan:</span>
                </span>
                {assessedMembersList.map((m) => {
                  const entry = assessmentsByMember?.get(m.id);
                  const latestAsm = selectPrimaryAssessment(entry?.data?.assessments);
                  const { isCancelled, isAllSkipped } = getMemberCompletionStatus(m, entry);
                  const mine = isMemberMine(m);
                  const name = m.user?.fullName || m.role?.speakerName || "Thành viên";
                  const hasScore = Boolean(latestAsm && isNum(latestAsm.overallScore));

                  return (
                    <span
                      key={m.id}
                      style={
                        hasScore && latestAsm
                          ? getScoreBadgeStyle(latestAsm.overallScore)
                          : undefined
                      }
                      className={
                        !hasScore && isCancelled
                          ? "inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-rose-500/30 bg-rose-500/10 text-[11px] font-semibold text-rose-700 dark:text-rose-300"
                          : !hasScore && isAllSkipped
                            ? "inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"
                            : "inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-semibold text-slate-800 dark:text-slate-100"
                      }
                    >
                      <span>
                        {name}
                        {mine ? " (Bạn)" : ""}:
                      </span>
                      <span>
                        {hasScore && latestAsm && isNum(latestAsm.overallScore)
                          ? `${round1(latestAsm.overallScore)}/100`
                          : isCancelled
                            ? "Đã huỷ"
                            : isAllSkipped
                              ? "Đã hoàn thành"
                              : entry?.loading
                                ? "..."
                                : "Chờ chấm"}
                      </span>
                    </span>
                  );
                })}
              </div>
            )
          )}
        </div>
      )}

      {visibleTimelineItems.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
          Chưa có câu thoại phù hợp với bộ lọc hiện tại.
        </div>
      ) : (
        visibleTimelineItems.map((item) => {
          if (item.kind === "extra" && item.segment) {
            const seg = item.segment;
            const spkName =
              seg.speaker?.name || seg.speaker?.speakerLabel || "Nhân vật ngoài vai";

            return (
              <div
                key={item.id}
                onClick={() => onSeekTo(item.start)}
                className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-3 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-slate-100/80 dark:hover:bg-slate-800 transition-colors cursor-pointer flex items-start gap-3"
              >
                <span className="text-xs text-slate-400 font-mono flex-none pt-0.5">
                  •
                </span>

                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 italic">
                    {seg.text}
                  </p>

                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1.5 flex-wrap">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {spkName}
                    </span>
                    <span>•</span>
                    <span>Đoạn dẫn nối tiếp</span>
                    <span>•</span>
                    <span>{formatDuration(item.start)}</span>
                  </div>

                  <div className="mt-2">
                    <button
                      type="button"
                      disabled={isPlayingAudio}
                      onClick={(e) => {
                        e.stopPropagation();
                        onPlayExtra(item);
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <Play className="w-3 h-3 text-[#5B8267]" />
                      <span>Phát đoạn gốc</span>
                    </button>
                  </div>
                </div>

                <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 flex-none">
                  Âm thanh gốc
                </span>
              </div>
            );
          }

          // Role line
          const line = item.line!;
          const lineNumber = roleNumberMap.get(line.id) || 0;
          const prog = progressMap.get(line.id);
          const rawState = prog?.state || "Pending";
          const isCurrent = isSameId(line.id, currentLineId);
          const role = roles.find((r) => isSameId(r.id, line.shadowingRoleId));
          const roleColor = getRoleColor(line.shadowingRoleId, roles);

          const ownerMember =
            members.find((m) =>
              isSameId(m.shadowingRoleId || m.role?.id, line.shadowingRoleId)
            ) ||
            members.find(
              (m) =>
                prog?.memberId &&
                (isSameId(m.id, prog.memberId) || isSameId(m.user?.id, prog.memberId))
            );

          const assessInfo = isAllDialogueCompleted
            ? getLineAssessmentInfo(line.id, ownerMember)
            : null;
          const primaryAd = assessInfo?.primaryAd || null;
          const displayScores = getAssessmentDisplayScores(
            primaryAd,
            passAccuracyScore
          );
          const lineTotalScore =
            assessInfo?.totalScore ?? displayScores.totalScore ?? null;

          const memberAudioUrl =
            ((rawState === "Completed" || rawState === "Assessed") &&
              prog?.detail &&
              !prog.detail.isSkipped &&
              (prog.detail.audioUrl || prog.detail.audioKey)) ||
            (!assessInfo?.attemptDetail?.isSkipped && assessInfo?.attemptDetail?.audioUrl) ||
            "";

          const stateInfo = isCurrent
            ? STATE_DISPLAY.Current
            : STATE_DISPLAY[rawState] || STATE_DISPLAY.Pending;

          const showHostMemberActions = Boolean(
            isHost &&
              sessionStatus === "InProgress" &&
              isCurrent &&
              ownerMember &&
              !isMemberMine(ownerMember)
          );
          const ownerSkipStats =
            showHostMemberActions && ownerMember
              ? computeMemberSkipTracking({
                  member: ownerMember,
                  roleLines,
                  progressMap,
                  attempts: allAttempts,
                  isHost,
                  isCurrentUser: false,
                  sessionStatus,
                })
              : null;
          const canHostCancelMember = Boolean(
            ownerSkipStats?.canHostCancelAttempt &&
              onHostCancelMemberAttempt &&
              !isCancellingMemberAttempt
          );
          const canHostForceSkip = Boolean(
            isActiveTurnTimedOut && onHostForceSkipLine && !isHostSkipping
          );

          return (
            <div
              key={line.id}
              ref={isCurrent ? currentLineRef : null}
              onClick={() => onSeekTo(item.start)}
              className={`rounded-xl border p-3 transition-all cursor-pointer flex items-stretch gap-3 border-l-4 ${isCurrent
                ? "bg-[#5B8267]/10 border-[#5B8267] ring-1 ring-[#5B8267]/30"
                : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                }`}
              style={{ borderLeftColor: roleColor }}
            >
              {/* Index number */}
              <span className="text-xs font-semibold text-slate-400 w-5 text-right flex-none pt-0.5">
                #{lineNumber}
              </span>

              {/* Body */}
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                  {line.text}
                </p>

                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1.5 flex-wrap">
                  <span
                    className="font-semibold text-xs"
                    style={{ color: roleColor }}
                  >
                    {role?.speakerName || "Vai diễn"}
                  </span>
                  <span>•</span>
                  <span className="text-slate-700 dark:text-slate-300">
                    {ownerMember?.user?.fullName || "Chưa có người nhận vai"}
                  </span>
                  <span>•</span>
                  <span>{formatDuration(item.start)}</span>
                </div>

                {/* Play audio + Detail buttons */}
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  {memberAudioUrl && (
                    <button
                      type="button"
                      disabled={isPlayingAudio}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (prog?.detail?.audioUrl) {
                          onPlayLine(line, "default");
                        } else if (onPlayAudioUrl) {
                          onPlayAudioUrl(
                            memberAudioUrl,
                            ownerMember?.user?.fullName || "thành viên",
                            line.text
                          );
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg text-white bg-[#5B8267] hover:bg-[#476952] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Mic className="w-3 h-3 shrink-0" />
                      <span>Bản thu của {ownerMember?.user?.fullName || "thành viên"}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isPlayingAudio}
                    onClick={(e) => {
                      e.stopPropagation();
                      onPlayLine(line, "orig");
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Volume2 className="w-3 h-3 shrink-0 text-slate-500 dark:text-slate-400" />
                    <span>{line.audioUrl ? "Âm thanh mẫu" : "Đoạn video gốc"}</span>
                  </button>

                  {isAllDialogueCompleted && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedLineId(line.id);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-[#5B8267]/40 bg-[#5B8267]/10 hover:bg-[#5B8267] text-[#5B8267] hover:text-white dark:text-[#78A885] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>Chi tiết</span>
                      <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  )}
                </div>
              </div>

              {/* Right Column: State Tag + Score Badge (top) + Host Actions (bottom-right) */}
              <div className="flex flex-col items-end justify-between gap-2 flex-none">
                <div className="flex flex-col items-end gap-1.5">
                  <span
                    className={`text-[11px] px-2.5 py-0.5 rounded-full border ${stateInfo.badgeClass}`}
                  >
                    {stateInfo.label}
                  </span>

                  {isAllDialogueCompleted && (
                    assessInfo?.memberEntry?.loading && !isNum(lineTotalScore) ? (
                      <span className="text-[10px] text-slate-400 dark:text-slate-500">
                        Đang tải điểm...
                      </span>
                    ) : isNum(lineTotalScore) ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLineId(line.id);
                        }}
                        className="flex flex-col items-end gap-0.5 cursor-pointer group"
                        title="Xem chi tiết đánh giá câu này"
                      >
                        <div className="flex items-center gap-1.5 flex-wrap justify-end">
                          {assessInfo?.isCuratorPrimary && (
                            <span className="px-1.5 py-0.5 rounded-full text-[9.5px] font-bold bg-[#5B8267] text-white">
                              Curator
                            </span>
                          )}
                          <span
                            style={getScoreBadgeStyle(lineTotalScore)}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:ring-2 group-hover:ring-[#5B8267]/30 transition-all"
                          >
                            <span>{lineTotalScore}</span>
                            <span className="text-[10px] font-medium opacity-75">/ 100</span>
                          </span>
                        </div>
                        {assessInfo?.isCuratorPrimary && isNum(assessInfo.beforeAiScore) && (
                          <span className="text-[10px] font-medium text-amber-700 dark:text-amber-300">
                            Trước chấm: {assessInfo.beforeAiScore}/100
                          </span>
                        )}
                      </button>
                    ) : null
                  )}
                </div>

                {showHostMemberActions && ownerMember && (
                  <div className="flex items-center justify-end gap-1.5 flex-wrap pt-1">
                    <button
                      type="button"
                      disabled={!canHostCancelMember}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!ownerSkipStats || !canHostCancelMember) return;
                        setCancelTargetMember({
                          member: ownerMember,
                          skipStats: ownerSkipStats,
                        });
                      }}
                      title={
                        canHostCancelMember
                          ? "Thành viên đã bỏ qua từ 50% số câu trở lên. Bấm để huỷ lượt luyện tập của thành viên này."
                          : `Chỉ khả dụng khi thành viên bỏ qua từ 50% số câu trở lên (${ownerSkipStats?.skippedLines ?? 0}/${ownerSkipStats?.totalLines ?? 0} câu)`
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap ${
                        canHostCancelMember
                          ? "bg-rose-600 hover:bg-rose-700 text-white shadow-2xs cursor-pointer"
                          : "bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border border-slate-300/60 dark:border-slate-700 cursor-not-allowed"
                      }`}
                    >
                      <Ban className="w-3 h-3 shrink-0" />
                      <span>Huỷ lượt thành viên</span>
                    </button>

                    <button
                      type="button"
                      disabled={!canHostForceSkip}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!canHostForceSkip) return;
                        setHostForceSkipTarget({
                          line,
                          owner: ownerMember,
                          totalAllowedMs: activeTurnTimeoutInfo.totalAllowedMs,
                        });
                      }}
                      title={
                        isActiveTurnTimedOut
                          ? "Thành viên đã quá thời hạn hoàn thành câu thoại. Bấm để đánh dấu Bỏ qua (isSkipped)."
                          : "Chỉ được phép bỏ qua câu thoại của thành viên sau khi hết thời hạn tối đa"
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap ${
                        canHostForceSkip
                          ? "bg-rose-600 hover:bg-rose-700 text-white shadow-2xs cursor-pointer"
                          : "bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border border-slate-300/60 dark:border-slate-700 cursor-not-allowed"
                      }`}
                    >
                      <SkipForward className="w-3 h-3 shrink-0" />
                      <span>
                        {isHostSkipping
                          ? "Đang bỏ qua..."
                          : isActiveTurnTimedOut
                            ? "Bỏ qua câu này (Quá hạn)"
                            : shouldTrackActiveMemberTurn && activeTurnTimeoutInfo.totalAllowedMs > 0
                              ? `Bỏ qua sau ${Math.ceil(activeTurnRemainingMs / 1000)}s`
                              : "Bỏ qua câu này"}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );

  const reevalModal =
    focusedMember && isMemberMine(focusedMember) && focusedEntry?.attemptId ? (
      <LearnerReportModal
        isOpen={isReevalModalOpen}
        onClose={() => setIsReevalModalOpen(false)}
        targetType="shadowing_attempt"
        shadowingAttempt={{
          attemptId: focusedEntry.attemptId,
          sessionId: focusedEntry.data?.attempt?.sessionId,
          materialName: "Bài luyện Shadowing",
          roleName: focusedMember.role?.speakerName ?? null,
          overallScore:
            focusedLatestAsm?.overallScore ?? focusedScoreBreakdown.totalScore ?? null,
          accuracyScore: focusedScoreBreakdown.accuracyScore,
          pitchScore: focusedScoreBreakdown.pitchScore,
        }}
        onSubmitSuccess={() => {
          const aid = focusedEntry.attemptId;
          if (aid) {
            setReevalRequestedAttemptIds((prev) => ({ ...prev, [aid]: true }));
          }
        }}
      />
    ) : null;

  const hostActionModals = (
    <>
      {hostForceSkipTarget &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => {
              if (!isHostSkipping) setHostForceSkipTarget(null);
            }}
            className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px] animate-in fade-in duration-150"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 text-center space-y-5 animate-in zoom-in-95 duration-150"
            >
              <div className="w-12 h-12 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-500 dark:text-rose-400 mx-auto flex items-center justify-center">
                <SkipForward className="w-5 h-5" />
              </div>

              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Bỏ qua lượt của thành viên?
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {hostForceSkipTarget.owner?.user?.fullName || "Thành viên"} đã vượt quá tổng thời hạn{" "}
                  {(hostForceSkipTarget.totalAllowedMs / 1000).toFixed(1)}s cho câu thoại này. Xác nhận đánh dấu Bỏ qua (isSkipped) để chuyển sang lượt tiếp theo?
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  disabled={isHostSkipping}
                  onClick={() => setHostForceSkipTarget(null)}
                  className="w-full px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  Chờ thêm
                </button>
                <button
                  type="button"
                  disabled={isHostSkipping}
                  onClick={async () => {
                    if (!onHostForceSkipLine) return;
                    try {
                      setIsHostSkipping(true);
                      await onHostForceSkipLine(
                        hostForceSkipTarget.line,
                        hostForceSkipTarget.owner
                      );
                      setHostForceSkipTarget(null);
                    } catch (err: unknown) {
                      toast.error(
                        getApiErrorMessage(
                          err,
                          "Không thể bỏ qua câu thoại của thành viên lúc này."
                        )
                      );
                    } finally {
                      setIsHostSkipping(false);
                    }
                  }}
                  className="w-full px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 transition-colors shadow-sm cursor-pointer"
                >
                  {isHostSkipping ? "Đang xử lý..." : "Xác nhận bỏ qua"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      <HostCancelAttemptModal
        member={cancelTargetMember?.member || null}
        skipStats={cancelTargetMember?.skipStats || null}
        isLoading={isCancellingMemberAttempt}
        onClose={() => {
          if (!isCancellingMemberAttempt) setCancelTargetMember(null);
        }}
        onConfirm={async () => {
          if (!cancelTargetMember || !onHostCancelMemberAttempt) return;
          try {
            setIsCancellingMemberAttempt(true);
            await onHostCancelMemberAttempt(cancelTargetMember.member);
            setCancelTargetMember(null);
          } finally {
            setIsCancellingMemberAttempt(false);
          }
        }}
      />
    </>
  );

  if (embedded) {
    return (
      <>
        {content}
        {reevalModal}
        {hostActionModals}
      </>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm flex flex-col h-[380px]">
      <div className="p-3.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between flex-none">
        <div className="flex items-center gap-2">
          <ListOrdered className="w-4 h-4 text-[#5B8267]" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Danh sách câu thoại &amp; Tiến độ
          </h2>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {timelineItems.filter((i) => i.kind === "role").length} câu luyện
        </span>
      </div>

      {content}
      {reevalModal}
      {hostActionModals}
    </div>
  );
}
