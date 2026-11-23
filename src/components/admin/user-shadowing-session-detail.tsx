"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  ArrowLeft,
  Loader2,
  Users,
  Calendar,
  Globe,
  Lock,
  Crown,
  UserCheck,
  Film,
  Award,
  Volume2,
  SkipForward,
  CheckCircle2,
  Sparkles,
  AlertCircle,
  ShieldAlert,
  Mic,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { shadowingSessionApi } from "@/api/shadowing-session.api";
import { shadowingAttemptApi } from "@/api/shadowing-attempt.api";
import { shadowingApi } from "@/api/shadowing.api";
import { ShadowingMaterialDto, ShadowingRoleLineDto } from "@/types/shadowing";
import {
  ShadowingSessionDto,
  ShadowingSessionMemberDto,
} from "@/types/shadowing-session";
import {
  AttemptDetailDto,
  AttemptSummaryDto,
  AttemptWithAssessmentsDto,
} from "@/types/shadowing-attempt";
import {
  AssessmentDetailCard,
  getAssessmentDisplayScores,
  getAssessmentTypeLabel,
  getAttemptStatusBadge,
  getScoreTier,
  fetchAttemptAssessmentsWithFallback,
  round1,
} from "@/components/shadowing/room/room-assessments";
import { isSameId } from "@/components/shadowing/room/room-utils";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  UserRelatedSession,
  formatAdminDateTime,
  getHttpStatusCode,
  getJoinTypeLabel,
  getSessionStatusDisplay,
} from "./user-shadowing-helpers";

interface UserShadowingSessionDetailProps {
  sessionItem: UserRelatedSession;
  targetUserId: string;
  onBack: () => void;
  hideBackButton?: boolean;
  backLabel?: string;
}

interface AzureMetaSnippet {
  DisplayText?: string;
  NBest?: Array<{
    FluencyScore?: number;
    CompletenessScore?: number;
    PronScore?: number;
  }>;
}

interface SpeakerAttemptBundle {
  key: string;
  member: ShadowingSessionMemberDto | null;
  attempt: AttemptSummaryDto;
  assessmentData: AttemptWithAssessmentsDto | null;
  error: string | null;
}

function parseAzureMeta(raw?: string | null): AzureMetaSnippet | null {
  if (!raw) return null;
  if (typeof raw === "object") return raw as AzureMetaSnippet;
  try {
    return JSON.parse(raw) as AzureMetaSnippet;
  } catch {
    return null;
  }
}

export function UserShadowingSessionDetail({
  sessionItem,
  targetUserId,
  onBack,
  hideBackButton = false,
  backLabel = "Quay lại danh sách phiên",
}: UserShadowingSessionDetailProps) {
  const [session, setSession] = useState<ShadowingSessionDto>(
    sessionItem.session
  );
  const [speakerBundles, setSpeakerBundles] = useState<SpeakerAttemptBundle[]>(
    []
  );
  const [roleLinesById, setRoleLinesById] = useState<
    Map<string, ShadowingRoleLineDto>
  >(() => new Map());
  const [selectedSpeakerKey, setSelectedSpeakerKey] = useState<string>("ALL");
  const [selectedAssessmentIdByBundle, setSelectedAssessmentIdByBundle] =
    useState<Record<string, string>>({});
  const [expandedDetailIds, setExpandedDetailIds] = useState<
    Record<string, boolean>
  >({});
  const [isLoading, setIsLoading] = useState(true);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadSessionDetail = useCallback(async () => {
    const baseSession = sessionItem.session;
    if (!baseSession?.id) return;

    setIsLoading(true);
    setPermissionDenied(false);
    setErrorMsg(null);

    try {
      // 1. Làm mới thông tin chi tiết phiên (nếu endpoint cho phép)
      let currentSession = baseSession;
      try {
        const fresh = await shadowingSessionApi.getShadowingSessionById(
          baseSession.id
        );
        if (fresh?.id) currentSession = fresh;
      } catch {
        // Giữ dữ liệu phiên sẵn có nếu endpoint detail bị giới hạn quyền
      }
      setSession(currentSession);

      const members = Array.isArray(currentSession.members)
        ? currentSession.members
        : [];

      // 2. Tải danh sách câu thoại gốc của học liệu (tùy chọn, không chặn nếu bị 403)
      const linesMap = new Map<string, ShadowingRoleLineDto>();
      try {
        let materialDto: ShadowingMaterialDto | null = null;
        try {
          materialDto = await shadowingSessionApi.getShadowingSessionMaterial(
            currentSession.id,
            { linePageNumber: 1, linePageSize: 100 }
          );
        } catch {
          const videoId = currentSession.material?.video?.id;
          const materialId = currentSession.material?.id;
          if (videoId && materialId) {
            materialDto = await shadowingApi.getShadowingMaterialById(
              videoId,
              materialId,
              { linePageNumber: 1, linePageSize: 100 }
            );
          }
        }
        const items = materialDto?.roleLines?.items || [];
        items.forEach((line) => {
          if (line?.id) linesMap.set(line.id, line);
        });
      } catch {
        // Fallback sang DisplayText trong kết quả chấm nếu không đọc được material
      }
      setRoleLinesById(linesMap);

      // 3. Tải tất cả attempts trong phiên
      const attemptList = await shadowingAttemptApi.getShadowingAttempts(
        currentSession.id
      );
      const attempts = Array.isArray(attemptList?.attempts)
        ? attemptList.attempts
        : [];

      if (attempts.length === 0) {
        setSpeakerBundles([]);
        return;
      }

      // 4. Tải chi tiết đánh giá & audio cho từng attempt
      const bundles = await Promise.all(
        attempts.map(async (attempt): Promise<SpeakerAttemptBundle> => {
          const matchedMember =
            members.find(
              (m) =>
                isSameId(m.id, attempt.memberId) ||
                isSameId(m.user?.id, attempt.memberId)
            ) || null;

          try {
            const assessmentData = await fetchAttemptAssessmentsWithFallback(
              currentSession.id,
              attempt.id,
              matchedMember?.id || attempt.memberId,
              matchedMember?.user?.id,
              false
            );
            return {
              key: attempt.id,
              member: matchedMember,
              attempt,
              assessmentData,
              error: null,
            };
          } catch (attErr) {
            return {
              key: attempt.id,
              member: matchedMember,
              attempt,
              assessmentData: null,
              error: getApiErrorMessage(
                attErr,
                "Không thể tải chi tiết chấm điểm phát âm cho lượt này."
              ),
            };
          }
        })
      );

      // Đưa người dùng đang xem lên đầu danh sách
      bundles.sort((a, b) => {
        const aIsTarget =
          isSameId(a.member?.user?.id, targetUserId) ||
          isSameId(a.attempt.memberId, targetUserId);
        const bIsTarget =
          isSameId(b.member?.user?.id, targetUserId) ||
          isSameId(b.attempt.memberId, targetUserId);
        if (aIsTarget !== bIsTarget) return aIsTarget ? -1 : 1;
        return (
          new Date(b.attempt.startedAt || 0).getTime() -
          new Date(a.attempt.startedAt || 0).getTime()
        );
      });

      setSpeakerBundles(bundles);
    } catch (err) {
      const status = getHttpStatusCode(err);
      if (status === 401 || status === 403) {
        setPermissionDenied(true);
        setErrorMsg(
          "API chi tiết lượt luyện nói (/api/shadowing-sessions/.../attempts) hiện không cấp quyền xem cho vai trò Admin."
        );
      } else {
        setErrorMsg(
          getApiErrorMessage(
            err,
            "Không thể tải dữ liệu chi tiết của phiên Shadowing."
          )
        );
      }
      setSpeakerBundles([]);
    } finally {
      setIsLoading(false);
    }
  }, [sessionItem.session, targetUserId]);

  useEffect(() => {
    setSelectedSpeakerKey("ALL");
    setSelectedAssessmentIdByBundle({});
    setExpandedDetailIds({});
    loadSessionDetail();
  }, [loadSessionDetail]);

  const toggleDetailExpanded = useCallback((detailKey: string) => {
    setExpandedDetailIds((prev) => ({
      ...prev,
      [detailKey]: !prev[detailKey],
    }));
  }, []);

  const members = useMemo(
    () => (Array.isArray(session.members) ? session.members : []),
    [session.members]
  );

  const bundleByMemberId = useMemo(() => {
    const map = new Map<string, SpeakerAttemptBundle>();
    speakerBundles.forEach((b) => {
      if (b.member?.id) map.set(b.member.id.toLowerCase(), b);
      if (b.attempt.memberId) map.set(b.attempt.memberId.toLowerCase(), b);
      if (b.member?.user?.id) map.set(b.member.user.id.toLowerCase(), b);
    });
    return map;
  }, [speakerBundles]);

  const visibleBundles = useMemo(() => {
    if (selectedSpeakerKey === "ALL") return speakerBundles;
    return speakerBundles.filter((b) => b.key === selectedSpeakerKey);
  }, [speakerBundles, selectedSpeakerKey]);

  const statusInfo = getSessionStatusDisplay(session.status);
  const isPublic = String(session.visibility || "").toLowerCase() === "public";

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      {!hideBackButton && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-[#151f2b] border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{backLabel}</span>
          </button>
        </div>
      )}

      {/* 1. Session Header Card */}
      <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                {session.title ||
                  session.material?.name ||
                  "Phiên luyện nói Shadowing"}
              </h3>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusInfo.className}`}
              >
                {statusInfo.label}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {isPublic ? (
                  <Globe className="w-3 h-3 text-emerald-500" />
                ) : (
                  <Lock className="w-3 h-3 text-amber-500" />
                )}
                {isPublic ? "Công khai" : "Riêng tư"}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              {sessionItem.isHost && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/20 font-semibold">
                  <Crown className="w-3 h-3" />
                  Đã tạo (Host)
                </span>
              )}
              {sessionItem.isJoined && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/20 font-semibold">
                  <UserCheck className="w-3 h-3" />
                  {getJoinTypeLabel(sessionItem.memberRecord?.joinType)}
                </span>
              )}
              <span className="font-mono text-slate-400">
                Session ID: {session.id}
              </span>
            </div>
          </div>

          <div className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#111923] border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 shrink-0">
            Thành viên:{" "}
            <span className="font-mono font-bold text-[#5B8267] dark:text-emerald-400">
              {session.currentMemberNumbers}/{session.maxMemberNumbers}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-slate-50/70 dark:bg-[#111923]/70 rounded-xl p-3.5 border border-slate-100 dark:border-slate-800/80">
          <div className="flex items-start gap-2.5 min-w-0">
            <Film className="w-4 h-4 text-[#5B8267] shrink-0 mt-0.5" />
            <div className="min-w-0 space-y-0.5">
              <span className="text-[11px] text-slate-400 block">
                Học liệu / Video
              </span>
              <p className="font-bold text-slate-800 dark:text-slate-100 truncate">
                {session.material?.name || "Học liệu Shadowing"}
              </p>
              {session.material?.video?.title && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  Video: {session.material.video.title}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Calendar className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <span className="text-[11px] text-slate-400 block">
                Thời gian phiên
              </span>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                Lên lịch:{" "}
                <span className="font-mono font-semibold">
                  {formatAdminDateTime(session.scheduledStartAt)}
                </span>
              </p>
              {session.startedAt && (
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  Bắt đầu:{" "}
                  <span className="font-mono">
                    {formatAdminDateTime(session.startedAt)}
                  </span>
                  {session.endedAt
                    ? ` • Kết thúc: ${formatAdminDateTime(session.endedAt)}`
                    : ""}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2 & 3. Members (Left) & Assessments + Audio (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* 2. Full Members & Character Roles Section (Left) */}
        <div className="lg:col-span-4 min-w-0 bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#5B8267]" />
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Thành viên & Vai nhân vật ({members.length})
              </h4>
            </div>
            <span className="text-[11px] text-slate-400">
              Chủ phòng:{" "}
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                {session.host?.fullName || session.host?.email || session.host?.id}
              </span>
            </span>
          </div>

          {members.length === 0 ? (
            <p className="text-xs text-slate-400 py-3">
              Chưa có thông tin thành viên trong phiên này.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3">
            {members.map((m) => {
              const isTarget = isSameId(m.user?.id, targetUserId);
              const memberBundle =
                bundleByMemberId.get(m.id.toLowerCase()) ||
                (m.user?.id
                  ? bundleByMemberId.get(m.user.id.toLowerCase())
                  : undefined);
              const assessments =
                memberBundle?.assessmentData?.assessments || [];
              const latestAssessment =
                assessments.length > 0
                  ? assessments[assessments.length - 1]
                  : null;
              const overallScore = latestAssessment?.overallScore;
              const scoreTier = getScoreTier(overallScore);
              const attemptStatus = memberBundle
                ? getAttemptStatusBadge(memberBundle.attempt.status)
                : null;
              const displayName =
                m.user?.fullName || m.user?.email || m.user?.id || "Thành viên";

              return (
                <div
                  key={m.id}
                  onClick={() => {
                    if (memberBundle) {
                      setSelectedSpeakerKey((prev) =>
                        prev === memberBundle.key ? "ALL" : memberBundle.key
                      );
                    }
                  }}
                  className={`p-3.5 rounded-2xl border transition-all space-y-2.5 ${
                    memberBundle ? "cursor-pointer" : ""
                  } ${
                    isTarget
                      ? "bg-[#5B8267]/[0.07] dark:bg-[#5B8267]/15 border-[#5B8267]/35"
                      : "bg-slate-50/70 dark:bg-[#111923]/70 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                  } ${
                    memberBundle && selectedSpeakerKey === memberBundle.key
                      ? "ring-2 ring-[#5B8267]/40"
                      : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#5B8267]/20 to-[#2E90D9]/20 text-[#5B8267] dark:text-emerald-400 font-black text-sm flex items-center justify-center border border-slate-200/70 dark:border-slate-700 shrink-0 uppercase">
                        {displayName.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                            {displayName}
                          </p>
                          {isTarget && (
                            <span className="px-1.5 py-0.5 rounded-md bg-[#5B8267] text-white text-[10px] font-bold">
                              Người dùng này
                            </span>
                          )}
                        </div>
                        {m.user?.email && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {m.user.email}
                          </p>
                        )}
                      </div>
                    </div>

                    {typeof overallScore === "number" && (
                      <div className="px-2.5 py-1 rounded-xl bg-white dark:bg-[#151f2b] border border-slate-200 dark:border-slate-700 text-right shrink-0">
                        <span className="text-[10px] text-slate-400 block">
                          Điểm tổng
                        </span>
                        <span
                          className={`text-sm font-black font-mono ${scoreTier.textClass}`}
                        >
                          {round1(overallScore)}/100
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="px-2 py-0.5 rounded-md bg-white dark:bg-[#151f2b] border border-slate-200/80 dark:border-slate-700 font-medium text-slate-700 dark:text-slate-200">
                      {getJoinTypeLabel(m.joinType)}
                    </span>

                    {m.role ? (
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/20 font-semibold">
                        <Mic className="w-3 h-3" />
                        <span>
                          Vai nhân vật: {m.role.speakerName || "Chưa đặt tên"}
                          {m.role.japaneseName
                            ? ` (${m.role.japaneseName})`
                            : ""}
                        </span>
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-400">
                        Chưa chọn vai nhân vật
                      </span>
                    )}

                    {attemptStatus && (
                      <span
                        className={`px-2 py-0.5 rounded-md border font-medium ${attemptStatus.className}`}
                      >
                        {attemptStatus.label}
                      </span>
                    )}
                  </div>

                  <div className="text-[10px] text-slate-400 font-mono">
                    Tham gia lúc: {formatAdminDateTime(m.joinedAt)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Assessments & Speaker Audio Section (Right) */}
      <div className="lg:col-span-8 min-w-0 bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-[#5B8267]" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Điểm đánh giá phát âm & Audio của người nói
            </h4>
          </div>

          {speakerBundles.length > 1 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setSelectedSpeakerKey("ALL")}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer border ${
                  selectedSpeakerKey === "ALL"
                    ? "bg-[#5B8267] text-white border-[#5B8267]"
                    : "bg-slate-50 dark:bg-[#111923] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                }`}
              >
                Tất cả người nói ({speakerBundles.length})
              </button>
              {speakerBundles.map((b) => {
                const label =
                  b.member?.user?.fullName ||
                  b.member?.role?.speakerName ||
                  b.attempt.memberId;
                return (
                  <button
                    key={b.key}
                    type="button"
                    onClick={() => setSelectedSpeakerKey(b.key)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer border ${
                      selectedSpeakerKey === b.key
                        ? "bg-[#5B8267] text-white border-[#5B8267]"
                        : "bg-slate-50 dark:bg-[#111923] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                    }`}
                  >
                    {label}
                    {b.member?.role?.speakerName
                      ? ` (${b.member.role.speakerName})`
                      : ""}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {isLoading ? (
          <div className="py-14 flex flex-col items-center justify-center gap-3 text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin text-[#5B8267]" />
            <span className="text-xs">
              Đang tải điểm đánh giá phát âm và audio ghi âm...
            </span>
          </div>
        ) : permissionDenied ? (
          <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 p-4 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        ) : errorMsg ? (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 p-4 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={loadSessionDetail}
              className="px-3 py-1 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
            >
              Thử lại
            </button>
          </div>
        ) : visibleBundles.length === 0 ? (
          <div className="py-12 text-center space-y-1.5 text-slate-400">
            <Award className="w-7 h-7 mx-auto opacity-50" />
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Chưa có lượt đánh giá phát âm nào trong phiên này
            </p>
            <p className="text-[11px]">
              Phiên có thể chưa bắt đầu hoặc thành viên chưa thu âm câu thoại nào.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {visibleBundles.map(
              ({ key, member, attempt, assessmentData, error }) => {
                const speakerName =
                  member?.user?.fullName ||
                  member?.user?.email ||
                  attempt.memberId;
                const roleName = member?.role?.speakerName || null;
                const isTarget =
                  isSameId(member?.user?.id, targetUserId) ||
                  isSameId(attempt.memberId, targetUserId);
                const statusBadge = getAttemptStatusBadge(attempt.status);

                const assessments = assessmentData?.assessments || [];
                const systemAssessments = assessments.filter(
                  (a) =>
                    String(a.type || "").toLowerCase() !==
                    "curatorreevaluation"
                );
                const curatorAssessments = assessments.filter(
                  (a) =>
                    String(a.type || "").toLowerCase() ===
                    "curatorreevaluation"
                );
                const selectedAssId = selectedAssessmentIdByBundle[key];
                const activeAssessment =
                  (selectedAssId
                    ? assessments.find((a) => isSameId(a.id, selectedAssId))
                    : null) ||
                  (assessments.length > 0
                    ? assessments[assessments.length - 1]
                    : null);
                const attemptDetails = assessmentData?.details?.items || [];
                const detailById = new Map<string, AttemptDetailDto>();
                attemptDetails.forEach((d) => detailById.set(d.id, d));

                const assessmentDetails = activeAssessment?.details || [];

                const handleClickAssessment = (
                  ass: (typeof assessments)[number]
                ) => {
                  setSelectedAssessmentIdByBundle((prev) => ({
                    ...prev,
                    [key]: ass.id,
                  }));
                };

                const renderAssessmentCard = (
                  ass: (typeof assessments)[number]
                ) => {
                  const isActiveAss = activeAssessment
                    ? isSameId(ass.id, activeAssessment.id)
                    : false;
                  const isCurator =
                    String(ass.type || "").toLowerCase() ===
                    "curatorreevaluation";

                  return (
                    <button
                      key={ass.id}
                      type="button"
                      onClick={() => handleClickAssessment(ass)}
                      className={`w-full text-left rounded-xl border p-3 text-xs space-y-1.5 transition-all cursor-pointer ${
                        isActiveAss
                          ? "bg-[#5B8267]/[0.06] dark:bg-[#5B8267]/15 border-[#5B8267] ring-1 ring-[#5B8267]/30"
                          : "bg-white dark:bg-[#151f2b] border-slate-200/80 dark:border-slate-800 hover:border-[#5B8267]/50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 font-bold ${
                            isCurator
                              ? "text-sky-600 dark:text-sky-400"
                              : "text-[#5B8267] dark:text-emerald-400"
                          }`}
                        >
                          {isCurator ? (
                            <UserCheck className="w-3.5 h-3.5" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          {getAssessmentTypeLabel(ass.type)}
                        </span>
                        {typeof ass.overallScore === "number" && (
                          <span
                            className={`font-mono font-bold ${getScoreTier(ass.overallScore).textClass}`}
                          >
                            {round1(ass.overallScore)}/100
                          </span>
                        )}
                      </div>
                      {ass.overallFeedback && (
                        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                          {ass.overallFeedback}
                        </p>
                      )}
                      <p className="text-[10px] font-mono text-slate-400">
                        {formatAdminDateTime(ass.createdAt)}
                      </p>
                    </button>
                  );
                };

                return (
                  <div
                    key={key}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0e161e]/60 p-4 space-y-4"
                  >
                    {/* Speaker Header */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200/70 dark:border-slate-800">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            {speakerName}
                          </span>
                          {isTarget && (
                            <span className="px-1.5 py-0.5 rounded-md bg-[#5B8267] text-white text-[10px] font-bold">
                              Người dùng này
                            </span>
                          )}
                          {roleName && (
                            <span className="px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-700 dark:text-sky-300 text-[11px] font-semibold">
                              Vai: {roleName}
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusBadge.className}`}
                          >
                            {statusBadge.label}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-slate-400">
                          Bắt đầu: {formatAdminDateTime(attempt.startedAt)}
                          {attempt.completedAt
                            ? ` • Hoàn thành: ${formatAdminDateTime(attempt.completedAt)}`
                            : ""}
                        </p>
                      </div>

                      {typeof activeAssessment?.overallScore === "number" && (
                        <div className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#151f2b] border border-slate-200 dark:border-slate-700 text-right">
                          <span className="text-[10px] text-slate-400 block uppercase">
                            Điểm tổng phiên
                          </span>
                          <span
                            className={`text-base font-black font-mono ${getScoreTier(activeAssessment.overallScore).textClass}`}
                          >
                            {round1(activeAssessment.overallScore)}
                            <span className="text-[11px] font-normal text-slate-400">
                              /100
                            </span>
                          </span>
                        </div>
                      )}
                    </div>

                    {error && (
                      <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/40 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
                        {error}
                      </div>
                    )}

                    {/* Split Assessments: System (AI) vs Curator */}
                    {assessments.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {/* Hệ thống đánh giá (AI) */}
                        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white/60 dark:bg-[#111923]/60 p-3 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5B8267] dark:text-emerald-400">
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Hệ thống đánh giá</span>
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">
                              {systemAssessments.length > 0
                                ? `${systemAssessments.length} bản`
                                : "Trống"}
                            </span>
                          </div>
                          {systemAssessments.length > 0 ? (
                            <div className="space-y-2">
                              {systemAssessments.map((ass) =>
                                renderAssessmentCard(ass)
                              )}
                            </div>
                          ) : (
                            <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-4 text-center text-[11px] text-slate-400">
                              Chưa có đánh giá tự động từ hệ thống
                            </div>
                          )}
                        </div>

                        {/* Curator đánh giá */}
                        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white/60 dark:bg-[#111923]/60 p-3 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Curator đánh giá</span>
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">
                              {curatorAssessments.length > 0
                                ? `${curatorAssessments.length} bản`
                                : "Trống"}
                            </span>
                          </div>
                          {curatorAssessments.length > 0 ? (
                            <div className="space-y-2">
                              {curatorAssessments.map((ass) =>
                                renderAssessmentCard(ass)
                              )}
                            </div>
                          ) : (
                            <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-4 text-center text-[11px] text-slate-400">
                              Curator chưa đánh giá lại lượt này
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Line-by-line Scores & Audio */}
                    {assessmentDetails.length > 0 ? (
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Chi tiết từng câu thoại ({assessmentDetails.length})
                          </p>
                          <span className="text-[11px] text-slate-400">
                            Ấn vào câu để xem chi tiết phát âm &amp; cao độ
                          </span>
                        </div>
                        {assessmentDetails.map((ad, idx) => {
                          const attDetail = detailById.get(ad.attemptDetailId);
                          const roleLine = attDetail?.roleLineId
                            ? roleLinesById.get(attDetail.roleLineId)
                            : undefined;
                          const azureMeta = parseAzureMeta(
                            ad.accuracyAssessmentResponse
                          );
                          const scores = getAssessmentDisplayScores(ad);
                          const totalTier = getScoreTier(scores.totalScore);
                          const lineText =
                            roleLine?.text || azureMeta?.DisplayText || "";
                          const detailKey = `${activeAssessment?.id || key}:${
                            ad.id || ad.attemptDetailId || idx
                          }`;
                          const isDetailExpanded = Boolean(
                            expandedDetailIds[detailKey]
                          );

                          return (
                            <div
                              key={detailKey}
                              className={`rounded-xl bg-white dark:bg-[#151f2b] border p-3.5 space-y-2.5 text-xs transition-colors ${
                                isDetailExpanded
                                  ? "border-[#5B8267]/50 ring-1 ring-[#5B8267]/20"
                                  : "border-slate-200/80 dark:border-slate-800"
                              }`}
                            >
                              <div
                                role="button"
                                tabIndex={0}
                                aria-expanded={isDetailExpanded}
                                onClick={() => toggleDetailExpanded(detailKey)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    toggleDetailExpanded(detailKey);
                                  }
                                }}
                                className="flex flex-wrap items-start justify-between gap-2 cursor-pointer group select-none"
                              >
                                <div className="space-y-1 min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-mono font-bold text-slate-700 dark:text-slate-200">
                                      Câu #{roleLine?.sortOrder ?? idx + 1}
                                    </span>
                                    {attDetail?.isSkipped ? (
                                      <span className="inline-flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                                        <SkipForward className="w-3 h-3" />
                                        Đã bỏ qua
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                                        <CheckCircle2 className="w-3 h-3" />
                                        Đã thu âm
                                      </span>
                                    )}
                                  </div>
                                  {lineText && (
                                    <p className="font-japanese text-sm font-medium text-slate-900 dark:text-white group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 transition-colors leading-relaxed">
                                      {lineText}
                                    </p>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center justify-end gap-1.5 font-mono text-[11px] shrink-0">
                                  {scores.totalScore != null && (
                                    <span
                                      className={`px-2 py-0.5 rounded-md font-bold ${totalTier.textClass} bg-slate-50 dark:bg-[#111923] border border-slate-200 dark:border-slate-700`}
                                    >
                                      Tổng: {scores.totalScore}
                                    </span>
                                  )}
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-sans font-semibold bg-slate-50 dark:bg-[#111923] border border-slate-200 dark:border-slate-700 text-[#5B8267] dark:text-emerald-400">
                                    <span>
                                      {isDetailExpanded
                                        ? "Ẩn chi tiết"
                                        : "Chi tiết"}
                                    </span>
                                    {isDetailExpanded ? (
                                      <ChevronUp className="w-3.5 h-3.5" />
                                    ) : (
                                      <ChevronDown className="w-3.5 h-3.5" />
                                    )}
                                  </span>
                                </div>
                              </div>

                              {/* Audio Players (Speaker & Reference if available) */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#111923] border border-slate-200/70 dark:border-slate-800 space-y-1.5">
                                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#5B8267] dark:text-emerald-400">
                                    <Volume2 className="w-3.5 h-3.5" />
                                    <span>Audio người nói ({speakerName})</span>
                                  </span>
                                  {attDetail?.audioUrl ? (
                                    <audio
                                      controls
                                      preload="none"
                                      src={attDetail.audioUrl}
                                      className="h-8 w-full"
                                    />
                                  ) : (
                                    <p className="text-[11px] text-slate-400 italic">
                                      Không có bản thu audio
                                    </p>
                                  )}
                                </div>

                                {roleLine?.audioUrl && (
                                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#111923] border border-slate-200/70 dark:border-slate-800 space-y-1.5">
                                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-sky-600 dark:text-sky-400">
                                      <Volume2 className="w-3.5 h-3.5" />
                                      <span>Audio gốc từ video</span>
                                    </span>
                                    <audio
                                      controls
                                      preload="none"
                                      src={roleLine.audioUrl}
                                      className="h-8 w-full"
                                    />
                                  </div>
                                )}
                              </div>

                              {!isDetailExpanded && ad.feedback && (
                                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                                    Nhận xét:{" "}
                                  </span>
                                  {ad.feedback}
                                </p>
                              )}

                              {isDetailExpanded && (
                                <AssessmentDetailCard ad={ad} />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : attemptDetails.length > 0 ? (
                      <div className="space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Bản thu âm đã nộp ({attemptDetails.length} — chưa có kết quả chấm)
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {attemptDetails.map((d, idx) => {
                            const roleLine = d.roleLineId
                              ? roleLinesById.get(d.roleLineId)
                              : undefined;
                            return (
                              <div
                                key={d.id}
                                className="rounded-xl bg-white dark:bg-[#151f2b] border border-slate-200/80 dark:border-slate-800 p-3 space-y-1.5 text-xs"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-mono font-bold text-slate-700 dark:text-slate-200">
                                    Câu #{roleLine?.sortOrder ?? idx + 1}
                                  </span>
                                  {d.isSkipped && (
                                    <span className="text-[11px] text-amber-500">
                                      Đã bỏ qua
                                    </span>
                                  )}
                                </div>
                                {roleLine?.text && (
                                  <p className="font-japanese text-slate-800 dark:text-slate-100">
                                    {roleLine.text}
                                  </p>
                                )}
                                {d.audioUrl && (
                                  <audio
                                    controls
                                    preload="none"
                                    src={d.audioUrl}
                                    className="h-8 w-full"
                                  />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 italic">
                        Chưa có bản thu âm hoặc chi tiết chấm điểm cho lượt này.
                      </p>
                    )}
                  </div>
                );
              }
            )}
          </div>
        )}
        </div>
      </div>
    </div>
  );
}
