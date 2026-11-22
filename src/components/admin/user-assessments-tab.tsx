"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Award,
  RefreshCw,
  Loader2,
  AlertCircle,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  Volume2,
  SkipForward,
  CheckCircle2,
  Clock,
  Sparkles,
} from "lucide-react";
import { shadowingAttemptApi } from "@/api/shadowing-attempt.api";
import { ShadowingSessionDto } from "@/types/shadowing-session";
import {
  AttemptSummaryDto,
  AttemptDetailDto,
  AttemptWithAssessmentsDto,
} from "@/types/shadowing-attempt";
import {
  fetchAttemptAssessmentsWithFallback,
  getAssessmentDisplayScores,
  getAttemptStatusBadge,
  getAssessmentTypeLabel,
  getScoreTier,
  round1,
} from "@/components/shadowing/room/room-assessments";
import { isSameId, normalizeState } from "@/components/shadowing/room/room-utils";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  fetchUserShadowingSessions,
  formatAdminDateTime,
  getHttpStatusCode,
} from "./user-shadowing-helpers";

interface UserAssessmentsTabProps {
  userId: string;
  userName?: string;
}

interface UserAttemptAssessmentItem {
  session: ShadowingSessionDto;
  roleName?: string | null;
  attempt: AttemptSummaryDto;
  assessmentData: AttemptWithAssessmentsDto | null;
  fetchError?: string | null;
}

export function UserAssessmentsTab({
  userId,
  userName,
}: UserAssessmentsTabProps) {
  const [items, setItems] = useState<UserAttemptAssessmentItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [expandedAttemptId, setExpandedAttemptId] = useState<string | null>(
    null
  );

  const loadAssessments = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    setPermissionDenied(false);
    setErrorMsg(null);

    try {
      const sessionRes = await fetchUserShadowingSessions(userId);
      if (sessionRes.permissionDenied) {
        setPermissionDenied(true);
        setErrorMsg(sessionRes.errorMessage);
        setItems([]);
        return;
      }
      if (sessionRes.errorMessage) {
        setErrorMsg(sessionRes.errorMessage);
        setItems([]);
        return;
      }

      const participated = sessionRes.sessions.filter(
        (s) => s.memberRecord || s.isHost
      );
      if (participated.length === 0) {
        setItems([]);
        return;
      }

      const collected: UserAttemptAssessmentItem[] = [];
      let deniedCount = 0;

      await Promise.all(
        participated.map(async ({ session, memberRecord }) => {
          try {
            const attemptList = await shadowingAttemptApi.getShadowingAttempts(
              session.id
            );
            const allAttempts = Array.isArray(attemptList?.attempts)
              ? attemptList.attempts
              : [];

            const userAttempts = allAttempts.filter(
              (att) =>
                (memberRecord?.id &&
                  isSameId(att.memberId, memberRecord.id)) ||
                isSameId(att.memberId, userId)
            );

            await Promise.all(
              userAttempts.map(async (attempt) => {
                try {
                  const data = await fetchAttemptAssessmentsWithFallback(
                    session.id,
                    attempt.id,
                    memberRecord?.id || attempt.memberId || userId,
                    userId,
                    false
                  );
                  collected.push({
                    session,
                    roleName: memberRecord?.role?.speakerName || null,
                    attempt,
                    assessmentData: data,
                  });
                } catch (attErr) {
                  const code = getHttpStatusCode(attErr);
                  if (code === 401 || code === 403) {
                    deniedCount += 1;
                  }
                  collected.push({
                    session,
                    roleName: memberRecord?.role?.speakerName || null,
                    attempt,
                    assessmentData: null,
                    fetchError: getApiErrorMessage(
                      attErr,
                      "Không thể tải chi tiết chấm điểm."
                    ),
                  });
                }
              })
            );
          } catch (sessErr) {
            const code = getHttpStatusCode(sessErr);
            if (code === 401 || code === 403) {
              deniedCount += 1;
            }
          }
        })
      );

      collected.sort((a, b) => {
        const ta = new Date(a.attempt.startedAt || 0).getTime();
        const tb = new Date(b.attempt.startedAt || 0).getTime();
        return tb - ta;
      });

      if (collected.length === 0 && deniedCount > 0) {
        setPermissionDenied(true);
        setErrorMsg(
          "API đánh giá luyện nói (/api/shadowing-sessions/.../attempts) hiện không cấp quyền xem cho vai trò Admin."
        );
      }

      setItems(collected);
    } catch (err) {
      setErrorMsg(
        getApiErrorMessage(err, "Không thể tải dữ liệu đánh giá của người dùng.")
      );
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadAssessments();
  }, [loadAssessments]);

  const filteredItems = useMemo(() => {
    if (statusFilter === "ALL") return items;
    return items.filter(
      (it) => normalizeState(it.attempt.status) === statusFilter
    );
  }, [items, statusFilter]);

  const stats = useMemo(() => {
    let assessedCount = 0;
    const overallScores: number[] = [];
    items.forEach((it) => {
      const assessments = it.assessmentData?.assessments || [];
      if (assessments.length > 0) {
        assessedCount += 1;
        const latest = assessments[assessments.length - 1];
        if (typeof latest?.overallScore === "number") {
          overallScores.push(latest.overallScore);
        }
      }
    });
    const avgScore =
      overallScores.length > 0
        ? round1(
            overallScores.reduce((sum, s) => sum + s, 0) / overallScores.length
          )
        : null;
    return { total: items.length, assessedCount, avgScore };
  }, [items]);

  return (
    <div className="space-y-4">
      {/* Header Summary & Filters */}
      <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold">
            Tổng lượt làm:{" "}
            <span className="font-mono font-bold">{stats.total}</span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-semibold">
            Đã có kết quả chấm:{" "}
            <span className="font-mono font-bold">{stats.assessedCount}</span>
          </div>
          {stats.avgScore != null && (
            <div className="px-3 py-1.5 rounded-xl bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 font-semibold">
              Điểm trung bình:{" "}
              <span className="font-mono font-bold">{stats.avgScore}/100</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#111923] border border-slate-200 dark:border-slate-700/80 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30"
          >
            <option value="ALL">Mọi trạng thái</option>
            <option value="Assessed">Đã chấm điểm</option>
            <option value="Completed">Đã hoàn thành (chờ chấm)</option>
            <option value="InProgress">Đang thực hiện</option>
            <option value="Cancelled">Đã hủy</option>
          </select>

          <button
            type="button"
            onClick={loadAssessments}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`}
            />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {/* Body */}
      {isLoading ? (
        <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 py-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-[#5B8267]" />
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Đang tổng hợp kết quả Assessment của {userName || "người dùng"}...
          </p>
        </div>
      ) : permissionDenied ? (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-2xl p-5 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">Không đủ quyền truy cập dữ liệu Assessment</p>
            <p>{errorMsg}</p>
          </div>
        </div>
      ) : errorMsg ? (
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-2xl p-5 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={loadAssessments}
            className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer shrink-0"
          >
            Thử lại
          </button>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 py-16 text-center space-y-2">
          <Award className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            Chưa có bài đánh giá (Assessment) nào
          </p>
          <p className="text-xs text-slate-400">
            {items.length === 0
              ? "Người dùng này chưa có lượt luyện nói / chấm điểm phát âm nào trong các phiên."
              : "Không có lượt đánh giá nào khớp bộ lọc trạng thái."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map(
            ({ session, roleName, attempt, assessmentData, fetchError }) => {
              const statusBadge = getAttemptStatusBadge(attempt.status);
              const assessments = assessmentData?.assessments || [];
              const latestAssessment =
                assessments.length > 0
                  ? assessments[assessments.length - 1]
                  : null;
              const attemptDetails = assessmentData?.details?.items || [];
              const detailById = new Map<string, AttemptDetailDto>();
              attemptDetails.forEach((d) => detailById.set(d.id, d));

              const isExpanded = expandedAttemptId === attempt.id;
              const overallScore = latestAssessment?.overallScore;
              const scoreTier = getScoreTier(overallScore);

              return (
                <div
                  key={attempt.id}
                  className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          {session.title ||
                            session.material?.name ||
                            "Phiên Shadowing"}
                        </h4>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusBadge.className}`}
                        >
                          {statusBadge.label}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        {session.material?.video?.title && (
                          <span>Video: {session.material.video.title}</span>
                        )}
                        {roleName && (
                          <span className="px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-700 dark:text-sky-300 font-medium">
                            Vai: {roleName}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Clock className="w-3 h-3" />
                          {formatAdminDateTime(attempt.startedAt)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      {typeof overallScore === "number" && (
                        <div className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#111923] border border-slate-200 dark:border-slate-700 text-right">
                          <span className="text-[10px] text-slate-400 block uppercase">
                            Điểm tổng
                          </span>
                          <span
                            className={`text-base font-black font-mono ${scoreTier.textClass}`}
                          >
                            {round1(overallScore)}
                            <span className="text-[11px] font-normal text-slate-400">
                              /100
                            </span>
                          </span>
                        </div>
                      )}

                      {latestAssessment && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedAttemptId(isExpanded ? null : attempt.id)
                          }
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                        >
                          <span>
                            {isExpanded
                              ? "Thu gọn"
                              : `Chi tiết (${latestAssessment.details?.length || 0} câu)`}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {fetchError && (
                    <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/40 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
                      {fetchError}
                    </div>
                  )}

                  {/* Assessment Summary Overview */}
                  {assessments.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {assessments.map((ass) => (
                        <div
                          key={ass.id}
                          className="rounded-xl bg-slate-50/80 dark:bg-[#111923]/80 border border-slate-200/70 dark:border-slate-800 p-3 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 font-bold text-[#5B8267] dark:text-emerald-400">
                              <Sparkles className="w-3.5 h-3.5" />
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
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Expanded Per-Line Details */}
                  {isExpanded && latestAssessment && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Chi tiết chấm điểm từng câu ({latestAssessment.details?.length || 0})
                      </p>

                      {(latestAssessment.details || []).length === 0 ? (
                        <p className="text-xs text-slate-400">
                          Chưa có dữ liệu chi tiết từng câu.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {(latestAssessment.details || []).map((ad, idx) => {
                            const attDetail = detailById.get(ad.attemptDetailId);
                            const scores = getAssessmentDisplayScores(ad);
                            const totalTier = getScoreTier(scores.totalScore);

                            return (
                              <div
                                key={ad.id}
                                className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0e161e]/60 p-3 space-y-2 text-xs"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    <span className="px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800 font-mono font-bold text-slate-700 dark:text-slate-200">
                                      Câu #{idx + 1}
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

                                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                                    {scores.accuracyScore != null && (
                                      <span className="px-2 py-0.5 rounded-md bg-white dark:bg-[#151f2b] border border-slate-200 dark:border-slate-700">
                                        Phát âm: <b>{scores.accuracyScore}</b>
                                      </span>
                                    )}
                                    {scores.pitchScore != null && (
                                      <span className="px-2 py-0.5 rounded-md bg-white dark:bg-[#151f2b] border border-slate-200 dark:border-slate-700">
                                        Ngữ điệu: <b>{scores.pitchScore}</b>
                                      </span>
                                    )}
                                    {scores.totalScore != null && (
                                      <span
                                        className={`px-2 py-0.5 rounded-md font-bold ${totalTier.textClass} bg-white dark:bg-[#151f2b] border border-slate-200 dark:border-slate-700`}
                                      >
                                        Tổng: {scores.totalScore}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {attDetail?.audioUrl && (
                                  <div className="flex items-center gap-2">
                                    <Volume2 className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
                                    <audio
                                      controls
                                      preload="none"
                                      src={attDetail.audioUrl}
                                      className="h-8 w-full max-w-sm"
                                    />
                                  </div>
                                )}

                                {ad.feedback && (
                                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                                      Nhận xét:{" "}
                                    </span>
                                    {ad.feedback}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            }
          )}
        </div>
      )}
    </div>
  );
}
