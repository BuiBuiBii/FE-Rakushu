"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Home,
  ChevronRight,
  ChevronLeft,
  ArrowLeft,
  Users2,
  Film,
  Globe,
  Lock,
  Clock,
  CheckCircle2,
  PlayCircle,
  CalendarClock,
  Ban,
  AlertCircle,
  Volume2,
  SkipForward,
  Activity,
  FileAudio,
  AlertTriangle,
  Crown,
  UserCheck,
} from "lucide-react";
import {
  shadowingSessionApi,
  shadowingMemberApi,
  shadowingAttemptApi,
} from "@/api";
import {
  ShadowingSessionDto,
  ShadowingSessionMemberDto,
  SessionOverviewDto,
} from "@/types/shadowing-session";
import {
  AttemptSummaryDto,
  AttemptViewDto,
  AttemptDetailDto,
  MissingRoleLineDto,
} from "@/types/shadowing-attempt";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  getSessionStatusBadge,
  getUserInitials,
} from "@/components/shadowing/lobby/lobby-utils";
import {
  formatDateTime,
  isSameId,
  normalizeState,
} from "@/components/shadowing/room/room-utils";
import { cn } from "@/lib/utils";

type SkippedFilter = "all" | "recorded" | "skipped";
type ActiveTab = "attempts" | "members";

function getAttemptStatusBadge(status?: string | null): {
  label: string;
  className: string;
} {
  const norm = normalizeState(status);
  if (norm === "Assessed") {
    return {
      label: "Đã chấm điểm",
      className:
        "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    };
  }
  if (norm === "Completed") {
    return {
      label: "Đã hoàn thành",
      className:
        "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30",
    };
  }
  if (norm === "InProgress") {
    return {
      label: "Đang thực hành",
      className:
        "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30",
    };
  }
  if (norm === "Cancelled" || norm === "AttemptCancelled") {
    return {
      label: "Đã huỷ",
      className:
        "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30",
    };
  }
  return {
    label: status || "Đang chờ",
    className:
      "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700",
  };
}

function getJoinTypeLabel(joinType?: string | null): string {
  const norm = String(joinType || "").toLowerCase();
  if (norm === "host") return "Chủ phòng";
  if (norm === "invitation") return "Được mời";
  if (norm === "publicjoin") return "Tham gia công khai";
  return joinType || "Thành viên";
}

function formatDurationMs(durationMs?: number | null): string {
  if (durationMs == null || durationMs <= 0) return "—";
  const secs = durationMs / 1000;
  if (secs < 60) return `${secs.toFixed(1)} giây`;
  const mins = Math.floor(secs / 60);
  const rem = (secs % 60).toFixed(0).padStart(2, "0");
  return `${mins}:${rem}`;
}

function renderSessionStatusBadge(status?: string | null) {
  const info = getSessionStatusBadge(status);
  const norm = String(status || "").toLowerCase().trim();

  let badgeClass =
    "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";
  let Icon = Clock;

  if (norm === "inprogress") {
    badgeClass =
      "bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30";
    Icon = PlayCircle;
  } else if (norm === "scheduled") {
    badgeClass =
      "bg-amber-500/10 text-amber-700 border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30";
    Icon = CalendarClock;
  } else if (norm === "completed") {
    badgeClass =
      "bg-blue-500/10 text-blue-700 border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30";
    Icon = CheckCircle2;
  } else if (norm === "cancelled" || norm === "canceled") {
    badgeClass =
      "bg-rose-500/10 text-rose-700 border-rose-500/25 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30";
    Icon = Ban;
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap",
        badgeClass
      )}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{info.label}</span>
    </span>
  );
}

export default function CuratorShadowingDetailPage() {
  const params = useParams();
  const sessionId = String(params?.sessionId || "");

  const [session, setSession] = useState<ShadowingSessionDto | null>(null);
  const [members, setMembers] = useState<ShadowingSessionMemberDto[]>([]);
  const [overview, setOverview] = useState<SessionOverviewDto | null>(null);
  const [attempts, setAttempts] = useState<AttemptSummaryDto[]>([]);

  const [isLoadingSession, setIsLoadingSession] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [attemptsError, setAttemptsError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>("attempts");
  const [attemptStatusFilter, setAttemptStatusFilter] = useState<string>("all");

  // Selected attempt detail state
  const [selectedAttemptId, setSelectedAttemptId] = useState<string | null>(null);
  const [attemptView, setAttemptView] = useState<AttemptViewDto | null>(null);
  const [isLoadingAttemptView, setIsLoadingAttemptView] = useState(false);
  const [attemptViewError, setAttemptViewError] = useState<string | null>(null);
  const [skippedFilter, setSkippedFilter] = useState<SkippedFilter>("all");
  const [detailPage, setDetailPage] = useState(1);
  const detailPageSize = 15;

  const fetchSessionAndAttempts = useCallback(
    async (silent = false) => {
      if (!sessionId) return;
      try {
        if (!silent) setIsLoadingSession(true);
        setErrorMsg(null);
        setAttemptsError(null);

        const [sessionRes, membersRes, attemptsRes] = await Promise.allSettled([
          shadowingSessionApi.getShadowingSessionById(sessionId),
          shadowingMemberApi.getShadowingSessionMembers(sessionId),
          shadowingAttemptApi.getShadowingAttempts(sessionId),
        ]);

        if (sessionRes.status === "rejected") {
          throw sessionRes.reason;
        }

        const sessionData = sessionRes.value;
        setSession(sessionData);

        const sessionMembers = sessionData.members || [];
        if (membersRes.status === "fulfilled" && Array.isArray(membersRes.value) && membersRes.value.length > 0) {
          const normalizedMembers: ShadowingSessionMemberDto[] = membersRes.value.map((m) => {
            const raw = m as unknown as Partial<ShadowingSessionMemberDto>;
            const matched = sessionMembers.find(
              (sm) =>
                isSameId(sm.id, m.id) ||
                isSameId(sm.user?.id, m.memberId) ||
                isSameId(sm.user?.id, raw.user?.id)
            );
            return {
              id: m.id,
              user: raw.user ?? matched?.user ?? {
                id: m.memberId || m.id,
                fullName: null,
                email: null,
              },
              joinType:
                m.joinType ||
                matched?.joinType ||
                (m.isHost ? "Host" : "PublicJoin"),
              shadowingRoleId:
                raw.shadowingRoleId ?? m.roleId ?? matched?.shadowingRoleId ?? null,
              joinedAt: m.joinedAt || matched?.joinedAt || "",
              role: raw.role ?? matched?.role ?? null,
            };
          });
          setMembers(normalizedMembers);
        } else {
          setMembers(sessionMembers);
        }

        if (attemptsRes.status === "fulfilled") {
          const listDto = attemptsRes.value;
          setOverview(listDto.overview || null);
          const nextAttempts = listDto.attempts || [];
          setAttempts(nextAttempts);

          setSelectedAttemptId((prev) => {
            if (prev && nextAttempts.some((a) => isSameId(a.id, prev))) {
              return prev;
            }
            return nextAttempts[0]?.id || null;
          });
        } else {
          setOverview(null);
          setAttempts([]);
          setSelectedAttemptId(null);
          const status = (attemptsRes.reason as { response?: { status?: number } })
            ?.response?.status;
          if (status !== 404) {
            setAttemptsError(
              getApiErrorMessage(
                attemptsRes.reason,
                "Không thể tải danh sách Attempt của phòng này."
              )
            );
          }
        }
      } catch (err) {
        setErrorMsg(
          getApiErrorMessage(
            err,
            "Không thể tải thông tin phòng Shadowing. Vui lòng thử lại."
          )
        );
      } finally {
        setIsLoadingSession(false);
      }
    },
    [sessionId]
  );

  useEffect(() => {
    fetchSessionAndAttempts(false);
  }, [fetchSessionAndAttempts]);

  const fetchAttemptDetail = useCallback(async () => {
    if (!sessionId || !selectedAttemptId) {
      setAttemptView(null);
      return;
    }

    try {
      setIsLoadingAttemptView(true);
      setAttemptViewError(null);

      const isSkippedParam =
        skippedFilter === "skipped"
          ? true
          : skippedFilter === "recorded"
            ? false
            : undefined;

      const data = await shadowingAttemptApi.getShadowingAttempt(
        sessionId,
        selectedAttemptId,
        {
          pageNumber: detailPage,
          pageSize: detailPageSize,
          isSkipped: isSkippedParam,
        }
      );
      setAttemptView(data);
    } catch (err) {
      setAttemptView(null);
      setAttemptViewError(
        getApiErrorMessage(
          err,
          "Không thể tải chi tiết lượt thử (Attempt). Vui lòng thử lại."
        )
      );
    } finally {
      setIsLoadingAttemptView(false);
    }
  }, [sessionId, selectedAttemptId, skippedFilter, detailPage]);

  useEffect(() => {
    fetchAttemptDetail();
  }, [fetchAttemptDetail]);

  const resolveMemberForAttempt = useCallback(
    (attempt: AttemptSummaryDto): ShadowingSessionMemberDto | undefined => {
      return members.find(
        (m) =>
          isSameId(m.id, attempt.memberId) ||
          isSameId(m.user?.id, attempt.memberId)
      );
    },
    [members]
  );

  const resolveRoleTotalLines = useCallback(
    (roleId?: string | null): number | null => {
      if (!roleId || !overview?.material?.roles) return null;
      const found = overview.material.roles.find((r) => isSameId(r.roleId, roleId));
      return found ? found.totalLines : null;
    },
    [overview]
  );

  const filteredAttempts = useMemo(() => {
    if (attemptStatusFilter === "all") return attempts;
    return attempts.filter(
      (a) =>
        normalizeState(a.status).toLowerCase() ===
        attemptStatusFilter.toLowerCase()
    );
  }, [attempts, attemptStatusFilter]);

  const selectedAttemptSummary = useMemo(
    () =>
      attempts.find((a) => isSameId(a.id, selectedAttemptId)) ||
      attemptView?.attempt ||
      null,
    [attempts, selectedAttemptId, attemptView]
  );

  const selectedMember = selectedAttemptSummary
    ? resolveMemberForAttempt(selectedAttemptSummary)
    : undefined;

  if (isLoadingSession) {
    return (
      <div className="space-y-6 animate-pulse pb-10">
        <div className="h-6 w-64 bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="h-44 bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="h-80 bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800" />
          <div className="lg:col-span-2 h-80 bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800" />
        </div>
      </div>
    );
  }

  if (errorMsg || !session) {
    return (
      <div className="space-y-4 pb-10">
        <Link
          href="/curator/shadowing"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#5B8267]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại danh sách phòng luyện nói</span>
        </Link>

        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 p-6 flex items-start gap-3 text-rose-700 dark:text-rose-300">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-2">
            <p className="font-bold text-sm">
              {errorMsg || "Không tìm thấy thông tin phòng Shadowing."}
            </p>
            <button
              type="button"
              onClick={() => fetchSessionAndAttempts(false)}
              className="px-3.5 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
            >
              Thử tải lại
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isPrivate =
    String(session.visibility || "").toLowerCase().trim() === "private";
  const sessionTitle =
    session.title?.trim() ||
    session.material?.name?.trim() ||
    "Phòng Shadowing";
  const detailItems: AttemptDetailDto[] = attemptView?.details?.items || [];
  const missingLines: MissingRoleLineDto[] = attemptView?.missingLines || [];

  return (
    <div className="space-y-4 pb-10">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pb-1"
      >
        <Link
          href="/curator/videos"
          className="inline-flex items-center gap-1.5 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors"
        >
          <Home className="w-3.5 h-3.5" />
          <span>Curator Portal</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5 opacity-60" />
        <Link
          href="/curator/shadowing"
          className="hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors"
        >
          Quản lý phòng luyện nói
        </Link>
        <ChevronRight className="w-3.5 h-3.5 opacity-60" />
        <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[260px]">
          {sessionTitle}
        </span>
      </nav>

      {/* Session Header Card */}
      <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs">
        <div className="space-y-2.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {renderSessionStatusBadge(session.status)}

            <span
              className={cn(
                "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap",
                isPrivate
                  ? "bg-purple-500/10 text-purple-700 border-purple-500/25 dark:bg-purple-500/15 dark:text-purple-300"
                  : "bg-sky-500/10 text-sky-700 border-sky-500/25 dark:bg-sky-500/15 dark:text-sky-300"
              )}
            >
              {isPrivate ? (
                <Lock className="w-3 h-3" />
              ) : (
                <Globe className="w-3 h-3" />
              )}
              <span>{isPrivate ? "Riêng tư" : "Công khai"}</span>
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {sessionTitle}
          </h1>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Film className="w-3.5 h-3.5 text-[#5B8267]" />
              <strong className="text-slate-700 dark:text-slate-200">
                {session.material?.name || "Trích đoạn"}
              </strong>
              {session.material?.video?.title && (
                <span>• Video: {session.material.video.title}</span>
              )}
            </span>

            <span className="inline-flex items-center gap-1.5">
              <Crown className="w-3.5 h-3.5 text-amber-500" />
              <span>
                Chủ phòng:{" "}
                <strong className="text-slate-700 dark:text-slate-200">
                  {session.host?.fullName || session.host?.email || "—"}
                </strong>
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("attempts")}
          className={cn(
            "inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
            activeTab === "attempts"
              ? "bg-[#5B8267] text-white shadow-sm"
              : "bg-white dark:bg-[#151f28] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-[#5B8267]/50"
          )}
        >
          <FileAudio className="w-4 h-4" />
          <span>Quản lý Attempt ({attempts.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("members")}
          className={cn(
            "inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
            activeTab === "members"
              ? "bg-[#5B8267] text-white shadow-sm"
              : "bg-white dark:bg-[#151f28] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-[#5B8267]/50"
          )}
        >
          <Users2 className="w-4 h-4" />
          <span>Thành viên &amp; Vai diễn ({members.length})</span>
        </button>
      </div>

      {/* Tab 1: Attempts Management */}
      {activeTab === "attempts" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left: Attempt List */}
          <div className="xl:col-span-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Danh sách Attempt
                </h2>
                <span className="text-[11px] font-semibold text-slate-400">
                  {filteredAttempts.length}/{attempts.length} lượt
                </span>
              </div>

              {/* Filter by Attempt Status */}
              <div className="flex flex-wrap gap-1.5">
                {[
                  { value: "all", label: "Tất cả" },
                  { value: "InProgress", label: "Đang làm" },
                  { value: "Completed", label: "Hoàn thành" },
                  { value: "Assessed", label: "Đã chấm" },
                  { value: "Cancelled", label: "Đã huỷ" },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setAttemptStatusFilter(opt.value)}
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer border",
                      attemptStatusFilter === opt.value
                        ? "bg-[#5B8267] text-white border-[#5B8267]"
                        : "bg-slate-50 dark:bg-[#0e161e] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/50"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {attemptsError ? (
              <div className="p-5 text-xs text-rose-600 dark:text-rose-400 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{attemptsError}</span>
              </div>
            ) : filteredAttempts.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <Activity className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Chưa có Attempt nào
                </p>
                <p className="text-[11px] text-slate-400">
                  Attempt chỉ được tạo sau khi phòng bắt đầu luyện tập (InProgress).
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[680px] overflow-y-auto">
                {filteredAttempts.map((attempt) => {
                  const member = resolveMemberForAttempt(attempt);
                  const badge = getAttemptStatusBadge(attempt.status);
                  const isSelected = isSameId(attempt.id, selectedAttemptId);
                  const roleTotalLines = resolveRoleTotalLines(
                    attempt.roleId || member?.shadowingRoleId || member?.role?.id
                  );

                  return (
                    <button
                      key={attempt.id}
                      type="button"
                      onClick={() => {
                        setSelectedAttemptId(attempt.id);
                        setDetailPage(1);
                      }}
                      className={cn(
                        "w-full text-left p-4 transition-colors cursor-pointer space-y-2.5",
                        isSelected
                          ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/15 border-l-4 border-l-[#5B8267]"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 font-bold text-[11px] flex items-center justify-center shrink-0">
                            {getUserInitials(member?.user?.fullName)}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-xs text-slate-900 dark:text-white truncate">
                              {member?.user?.fullName || "Thành viên"}
                            </div>
                            {member?.user?.email && (
                              <div className="text-[11px] text-slate-400 truncate">
                                {member.user.email}
                              </div>
                            )}
                          </div>
                        </div>

                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap shrink-0",
                            badge.className
                          )}
                        >
                          {badge.label}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        {member?.role && (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{
                                backgroundColor:
                                  member.role.themeColor || "#5B8267",
                              }}
                            />
                            <span>
                              {member.role.speakerName ||
                                member.role.japaneseName ||
                                "Vai diễn"}
                            </span>
                            {roleTotalLines != null && (
                              <span className="text-slate-400 font-normal">
                                ({roleTotalLines} câu)
                              </span>
                            )}
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2">
                        <span>Bắt đầu: {formatDateTime(attempt.startedAt)}</span>
                        {attempt.completedAt && (
                          <span>Xong: {formatDateTime(attempt.completedAt)}</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Selected Attempt Details & Missing Lines */}
          <div className="xl:col-span-8 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            {!selectedAttemptSummary ? (
              <div className="p-12 text-center space-y-2">
                <FileAudio className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  Chọn một Attempt để xem chi tiết
                </p>
                <p className="text-xs text-slate-400">
                  Danh sách các câu đã thu âm, câu đã bỏ qua và câu bị thiếu (nếu Attempt bị hủy) sẽ hiển thị tại đây.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {/* Attempt Detail Header */}
                <div className="p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                          Chi tiết Attempt —{" "}
                          {selectedMember?.user?.fullName || "Thành viên"}
                        </h3>
                        <span
                          className={cn(
                            "px-2.5 py-0.5 rounded-full text-[11px] font-bold border",
                            getAttemptStatusBadge(selectedAttemptSummary.status)
                              .className
                          )}
                        >
                          {
                            getAttemptStatusBadge(selectedAttemptSummary.status)
                              .label
                          }
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 flex flex-wrap gap-x-4 gap-y-1">
                        <span>
                          Bắt đầu:{" "}
                          {formatDateTime(selectedAttemptSummary.startedAt)}
                        </span>
                        {selectedAttemptSummary.completedAt && (
                          <span>
                            Hoàn thành:{" "}
                            {formatDateTime(selectedAttemptSummary.completedAt)}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* isSkipped Filter */}
                    <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-[#0e161e] p-1 rounded-xl shrink-0">
                      {(
                        [
                          { value: "all", label: "Tất cả" },
                          { value: "recorded", label: "Đã thu âm" },
                          { value: "skipped", label: "Đã bỏ qua" },
                        ] as { value: SkippedFilter; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setSkippedFilter(opt.value);
                            setDetailPage(1);
                          }}
                          className={cn(
                            "px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                            skippedFilter === opt.value
                              ? "bg-white dark:bg-[#151f28] text-[#5B8267] dark:text-[#7ba989] shadow-2xs"
                              : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Attempt Details Body */}
                <div className="p-5 space-y-5">
                  {isLoadingAttemptView ? (
                    <div className="space-y-3 animate-pulse">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <div
                          key={i}
                          className="h-20 rounded-xl bg-slate-100 dark:bg-slate-800/70"
                        />
                      ))}
                    </div>
                  ) : attemptViewError ? (
                    <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 p-4 flex items-center gap-2.5 text-xs text-rose-700 dark:text-rose-300">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{attemptViewError}</span>
                    </div>
                  ) : (
                    <>
                      {/* Missing Lines Warning (when attempt cancelled) */}
                      {missingLines.length > 0 && (
                        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900/50 p-4 space-y-3">
                          <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
                            <AlertTriangle className="w-4 h-4 shrink-0" />
                            <h4 className="text-xs font-bold">
                              Các câu thoại chưa hoàn tất do hủy Attempt (
                              {missingLines.length} câu)
                            </h4>
                          </div>

                          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                            {missingLines.map((line) => (
                              <div
                                key={line.roleLineId}
                                className="rounded-lg bg-white/80 dark:bg-[#0e161e] border border-amber-200/70 dark:border-amber-900/40 p-2.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                              >
                                <div className="space-y-0.5 min-w-0">
                                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                                    #{line.sortOrder}{" "}
                                    {line.text || "(Không có nội dung thoại)"}
                                  </div>
                                </div>
                                <span className="text-[11px] font-mono text-amber-700 dark:text-amber-300 whitespace-nowrap shrink-0">
                                  {line.startTime} → {line.endTime}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Attempt Details List */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Chi tiết từng câu (
                            {attemptView?.details?.totalCount ??
                              detailItems.length}
                            )
                          </h4>
                        </div>

                        {detailItems.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-8 text-center text-xs text-slate-400">
                            Không có câu ghi âm hoặc câu bỏ qua nào khớp bộ lọc.
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {detailItems.map((detail, idx) => {
                              const itemIndex =
                                (detailPage - 1) * detailPageSize + idx + 1;
                              return (
                                <div
                                  key={detail.id}
                                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0e161e] p-4 space-y-3"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                      <span className="w-6 h-6 rounded-lg bg-[#5B8267]/15 text-[#3d654a] dark:text-[#7ba989] text-xs font-bold flex items-center justify-center">
                                        {itemIndex}
                                      </span>
                                      {detail.isSkipped ? (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                                          <SkipForward className="w-3 h-3" />
                                          <span>Đã bỏ qua</span>
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                                          <Volume2 className="w-3 h-3" />
                                          <span>Đã thu âm</span>
                                        </span>
                                      )}
                                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                        Thời lượng:{" "}
                                        <strong className="text-slate-700 dark:text-slate-200">
                                          {formatDurationMs(detail.durationMs)}
                                        </strong>
                                      </span>
                                    </div>

                                    <span className="text-[11px] text-slate-400">
                                      Nộp lúc:{" "}
                                      {formatDateTime(detail.submittedAt)}
                                    </span>
                                  </div>

                                  {!detail.isSkipped && detail.audioUrl ? (
                                    <audio
                                      controls
                                      preload="none"
                                      src={detail.audioUrl}
                                      className="w-full h-9"
                                    />
                                  ) : !detail.isSkipped ? (
                                    <div className="text-[11px] text-slate-400 italic">
                                      Không có URL phát âm thanh cho bản thu này.
                                    </div>
                                  ) : null}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Details Pagination */}
                      {attemptView?.details &&
                        attemptView.details.totalPages > 1 && (
                          <div className="pt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                            <span>
                              Trang{" "}
                              <strong>{attemptView.details.pageNumber}</strong>{" "}
                              /{" "}
                              <strong>{attemptView.details.totalPages}</strong>
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={!attemptView.details.hasPreviousPage}
                                onClick={() =>
                                  setDetailPage((p) => Math.max(1, p - 1))
                                }
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] font-semibold disabled:opacity-40 cursor-pointer"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" />
                                <span>Trước</span>
                              </button>
                              <button
                                type="button"
                                disabled={!attemptView.details.hasNextPage}
                                onClick={() => setDetailPage((p) => p + 1)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] font-semibold disabled:opacity-40 cursor-pointer"
                              >
                                <span>Sau</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Members & Roles */}
      {activeTab === "members" && (
        <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Thành viên trong phòng ({members.length})
            </h2>
          </div>

          {members.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              Chưa có thành viên nào trong phòng này.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0e161e]/60 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4">Thành viên</th>
                    <th className="py-3 px-4">Hình thức tham gia</th>
                    <th className="py-3 px-4">Vai diễn đã chọn</th>
                    <th className="py-3 px-4">Trạng thái Attempt</th>
                    <th className="py-3 px-4">Thời gian vào phòng</th>
                    <th className="py-3 px-4 text-right">Xem Attempt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                  {members.map((member) => {
                    const memberAttempt = attempts.find(
                      (a) =>
                        isSameId(a.memberId, member.id) ||
                        isSameId(a.memberId, member.user?.id)
                    );
                    const attemptBadge = memberAttempt
                      ? getAttemptStatusBadge(memberAttempt.status)
                      : null;

                    return (
                      <tr
                        key={member.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 font-bold text-[11px] flex items-center justify-center shrink-0">
                              {getUserInitials(member.user?.fullName)}
                            </div>
                            <div>
                              <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                <span>
                                  {member.user?.fullName || "Thành viên"}
                                </span>
                                {String(member.joinType || "").toLowerCase() ===
                                  "host" && (
                                  <Crown className="w-3.5 h-3.5 text-amber-500" />
                                )}
                              </div>
                              {member.user?.email && (
                                <div className="text-[11px] text-slate-400">
                                  {member.user.email}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            <UserCheck className="w-3 h-3" />
                            <span>{getJoinTypeLabel(member.joinType)}</span>
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          {member.role ? (
                            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{
                                  backgroundColor:
                                    member.role.themeColor || "#5B8267",
                                }}
                              />
                              <span className="font-semibold text-slate-800 dark:text-slate-200">
                                {member.role.speakerName ||
                                  member.role.japaneseName ||
                                  "Vai diễn"}
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">
                              Chưa chọn vai
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          {attemptBadge ? (
                            <span
                              className={cn(
                                "px-2.5 py-0.5 rounded-full text-[11px] font-bold border",
                                attemptBadge.className
                              )}
                            >
                              {attemptBadge.label}
                            </span>
                          ) : (
                            <span className="text-slate-400">Chưa có Attempt</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {formatDateTime(member.joinedAt)}
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          {memberAttempt ? (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedAttemptId(memberAttempt.id);
                                setDetailPage(1);
                                setActiveTab("attempts");
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#5B8267]/10 text-[#3d654a] dark:bg-[#5B8267]/20 dark:text-[#7ba989] border border-[#5B8267]/25 hover:bg-[#5B8267] hover:text-white transition-colors cursor-pointer"
                            >
                              <FileAudio className="w-3.5 h-3.5" />
                              <span>Xem Attempt</span>
                            </button>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
