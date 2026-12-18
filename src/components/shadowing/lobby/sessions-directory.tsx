"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Users,
  FolderHeart,
  Clock,
  Video,
  Film,
  LogIn,
  ArrowRight,
  Loader2,
  ShieldCheck,
  Search,
  Globe,
  Lock,
  Pencil,
  Award,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { ShadowingSessionDto } from "@/types/shadowing-session";
import {
  formatSessionDateTime,
  getSessionStatusBadge,
  getUserInitials,
} from "./lobby-utils";
import {
  getScoreBadgeStyle,
  isCuratorAssessmentType,
  isNum,
  round1,
} from "@/components/shadowing/room/room-assessments";
import { cn } from "@/lib/utils";

export interface LobbySessionScoreInfo {
  overallScore: number;
  accuracyScore?: number | null;
  pitchScore?: number | null;
  assessmentType?: string | null;
}

export type LobbySessionFilter = "public" | "mine";
export type VisibilityFilterOption = "all" | "Public" | "Private";

interface SessionsDirectoryProps {
  mode: LobbySessionFilter;
  sessions: ShadowingSessionDto[];
  isLoading: boolean;
  currentUserId?: string | null;
  activeMemberSession?: ShadowingSessionDto | null;
  sessionScores?: Map<string, LobbySessionScoreInfo>;
  visibilityFilter: VisibilityFilterOption;
  onVisibilityFilterChange: (value: VisibilityFilterOption) => void;
  onJoin: (sessionId: string) => void;
  onEnter: (sessionId: string) => void;
  onEdit?: (session: ShadowingSessionDto) => void;
  joiningId?: string | null;
}

type StatusFilterOption = "all" | "Scheduled" | "InProgress" | "Completed";

const STATUS_FILTER_OPTIONS: { value: StatusFilterOption; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "Scheduled", label: "Sắp bắt đầu" },
  { value: "InProgress", label: "Đang diễn ra" },
  { value: "Completed", label: "Đã hoàn thành" },
];

const VISIBILITY_FILTER_OPTIONS: {
  value: VisibilityFilterOption;
  label: string;
}[] = [
  { value: "all", label: "Tất cả loại" },
  { value: "Public", label: "Công khai" },
  { value: "Private", label: "Riêng tư" },
];

const isSameId = (a?: string | null, b?: string | null) =>
  !!a && !!b && a.toLowerCase() === b.toLowerCase();

const getStatusSortPriority = (status?: string | null): number => {
  const norm = String(status || "").toLowerCase().trim();
  if (norm === "inprogress") return 0;
  if (norm === "scheduled") return 1;
  if (norm === "completed") return 2;
  return 3;
};

const SESSIONS_PER_PAGE = 10;

export function SessionsDirectory({
  mode,
  sessions,
  isLoading,
  currentUserId,
  activeMemberSession,
  sessionScores,
  visibilityFilter,
  onVisibilityFilterChange,
  onJoin,
  onEnter,
  onEdit,
  joiningId,
}: SessionsDirectoryProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilterOption>("all");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setCurrentPage(1);
  }, [mode, visibilityFilter, statusFilter, searchTerm]);

  const filteredSessions = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return sessions
      .filter((s) => {
        if (String(s.status || "").toLowerCase().trim() === "expired") {
          return false;
        }

        if (visibilityFilter !== "all") {
          const vis = String(s.visibility || "Public").toLowerCase().trim();
          if (vis !== visibilityFilter.toLowerCase()) return false;
        }

        if (statusFilter !== "all") {
          const norm = String(s.status || "").toLowerCase();
          if (norm !== statusFilter.toLowerCase()) return false;
        }

        if (!q) return true;
        const title = (s.title || "").toLowerCase();
        const videoTitle = (s.material?.video?.title || "").toLowerCase();
        const materialName = (s.material?.name || "").toLowerCase();
        const hostName = (s.host?.fullName || "").toLowerCase();
        return (
          title.includes(q) ||
          videoTitle.includes(q) ||
          materialName.includes(q) ||
          hostName.includes(q)
        );
      })
      .sort((a, b) => {
        const diff =
          getStatusSortPriority(a.status) - getStatusSortPriority(b.status);
        if (diff !== 0) return diff;
        const timeA = a.scheduledStartAt
          ? new Date(a.scheduledStartAt).getTime()
          : 0;
        const timeB = b.scheduledStartAt
          ? new Date(b.scheduledStartAt).getTime()
          : 0;
        return timeB - timeA;
      });
  }, [sessions, visibilityFilter, statusFilter, searchTerm]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredSessions.length / SESSIONS_PER_PAGE)
  );
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * SESSIONS_PER_PAGE;
  const paginatedSessions = useMemo(
    () =>
      filteredSessions.slice(startIndex, startIndex + SESSIONS_PER_PAGE),
    [filteredSessions, startIndex]
  );

  const pageNumbers = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: (number | "ellipsis-left" | "ellipsis-right")[] = [1];
    const left = Math.max(2, safeCurrentPage - 1);
    const right = Math.min(totalPages - 1, safeCurrentPage + 1);
    if (left > 2) pages.push("ellipsis-left");
    for (let p = left; p <= right; p += 1) pages.push(p);
    if (right < totalPages - 1) pages.push("ellipsis-right");
    pages.push(totalPages);
    return pages;
  }, [totalPages, safeCurrentPage]);

  const isPublic = mode === "public";

  return (
    <div className="w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col">
      {/* Directory Header Bar */}
      <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "w-9 h-9 rounded-xl flex items-center justify-center shrink-0",
              isPublic
                ? "bg-blue-500/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400"
                : "bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#a3c4ad]"
            )}
          >
            {isPublic ? (
              <Users className="w-4.5 h-4.5" />
            ) : (
              <FolderHeart className="w-4.5 h-4.5" />
            )}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                {isPublic ? "Phòng công khai" : "Phòng của tôi"}
              </h1>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {filteredSessions.length} phòng
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isPublic
                ? "Tất cả phòng luyện nói công khai trên hệ thống"
                : "Các phòng luyện nói do bạn làm chủ phòng hoặc phòng riêng tư bạn tham gia"}
            </p>
          </div>
        </div>

        {/* Right: Visibility Filter + Status Filter + Search */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Visibility Filter Pills: Tất cả loại | Công khai | Riêng tư */}
          <div
            role="group"
            aria-label="Lọc theo chế độ phòng"
            className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 gap-0.5 overflow-x-auto"
          >
            {VISIBILITY_FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onVisibilityFilterChange(opt.value)}
                className={cn(
                  "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all whitespace-nowrap",
                  visibilityFilter === opt.value
                    ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-2xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                )}
              >
                {opt.value === "Public" && (
                  <Globe className="w-3 h-3 text-sky-600 dark:text-sky-400 shrink-0" />
                )}
                {opt.value === "Private" && (
                  <Lock className="w-3 h-3 text-violet-600 dark:text-violet-400 shrink-0" />
                )}
                <span>{opt.label}</span>
              </button>
            ))}
          </div>

          {/* Status Filter Pills */}
          <div
            role="group"
            aria-label="Lọc theo trạng thái"
            className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 gap-0.5 overflow-x-auto"
          >
            {STATUS_FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={cn(
                  "px-2.5 py-1 rounded-lg text-xs font-medium transition-all whitespace-nowrap",
                  statusFilter === opt.value
                    ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-2xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-60">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm tên phòng, bài học, chủ phòng..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267] focus:border-transparent transition-all"
            />
          </div>
        </div>
      </div>

      {/* Desktop Column Headers */}
      <div className="hidden md:grid md:grid-cols-12 gap-4 px-5 py-2.5 bg-slate-50/90 dark:bg-slate-800/40 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        <div className="col-span-4">Phòng luyện nói &amp; Video</div>
        <div className="col-span-2">Chủ phòng</div>
        <div className="col-span-2">Thành viên</div>
        <div className="col-span-2">Trạng thái</div>
        <div className="col-span-2 text-right">Thao tác</div>
      </div>

      {/* Session Rows */}
      <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-2.5">
            <Loader2 className="w-7 h-7 animate-spin text-[#5B8267]" />
            <span className="text-sm">Đang tải danh sách phòng...</span>
          </div>
        ) : filteredSessions.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-3 text-slate-400">
              {isPublic ? (
                <Users className="w-6 h-6" />
              ) : (
                <FolderHeart className="w-6 h-6" />
              )}
            </div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              {searchTerm.trim() ||
              statusFilter !== "all" ||
              visibilityFilter !== "all"
                ? "Không tìm thấy phòng phù hợp"
                : isPublic
                ? "Chưa có phòng công khai nào"
                : "Bạn chưa tạo phòng luyện nói nào"}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              {searchTerm.trim() ||
              statusFilter !== "all" ||
              visibilityFilter !== "all"
                ? "Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc chế độ, trạng thái để xem thêm phòng khác."
                : isPublic
                ? "Bạn có thể tạo một phòng mới từ video bài học để mời bạn bè hoặc học viên khác cùng luyện tập."
                : "Hãy tạo phòng luyện nói mới hoặc tham gia các phòng ở mục Phòng công khai."}
            </p>
          </div>
        ) : (
          paginatedSessions.map((session) => {
            const isHost = isSameId(session.host?.id, currentUserId);
            const isMember =
              isHost ||
              (session.members || []).some((m) =>
                isSameId(m.user?.id, currentUserId)
              );
            const isPrivateSession =
              String(session.visibility || "").toLowerCase().trim() === "private";
            const isJoining = joiningId === session.id;
            const currentMembers =
              session.members?.length || session.currentMemberNumbers || 0;
            const maxMembers = session.maxMemberNumbers || 2;
            const isFull = currentMembers >= maxMembers;
            const normStatus = String(session.status || "").toLowerCase().trim();
            const isScheduled = normStatus === "scheduled";
            const isActiveRoom = isScheduled || normStatus === "inprogress";
            const isOtherActiveBlocked = Boolean(
              activeMemberSession && !isSameId(activeMemberSession.id, session.id)
            );
            const activeBlockReason = isOtherActiveBlocked
              ? `Bạn đang là thành viên của phòng "${activeMemberSession?.title || "khác"}". Vui lòng rời hoặc hoàn thành phòng hiện tại trước khi vào phòng khác.`
              : undefined;
            const sessionScore = sessionScores?.get(session.id.toLowerCase());
            const isCompletedAndAssessed =
              (normStatus === "completed" || normStatus === "assessed") &&
              (normStatus === "assessed" ||
                Boolean(sessionScore && isNum(sessionScore.overallScore)));
            const fillPercent = Math.min(
              100,
              Math.round((currentMembers / Math.max(1, maxMembers)) * 100)
            );
            const badge = getSessionStatusBadge(session.status);

            const badgeStyles = {
              success:
                "bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] border-[#5B8267]/25 dark:border-[#7da78c]/50",
              warning:
                "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25",
              danger:
                "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25",
              muted:
                "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700",
              default:
                "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700",
            }[badge.variant];

            const closedLabel =
              normStatus === "completed"
                ? "Đã kết thúc"
                : normStatus === "inprogress"
                ? "Đang diễn ra"
                : normStatus === "cancelled" || normStatus === "canceled"
                ? "Đã hủy"
                : "Đã đóng";

            return (
              <div
                key={session.id}
                className="group grid grid-cols-1 md:grid-cols-12 items-start md:items-center gap-3 md:gap-4 px-5 py-4 hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors"
              >
                {/* Col 1: Session Title, Visibility Badge, Video, Material & Schedule */}
                <div className="md:col-span-4 min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-[#5B8267] dark:group-hover:text-[#a3c4ad] transition-colors truncate max-w-full">
                      {session.title || "Phòng luyện nói"}
                    </h3>

                    <span
                      className={cn(
                        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border shrink-0",
                        isPrivateSession
                          ? "bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/20"
                          : "bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/20"
                      )}
                    >
                      {isPrivateSession ? (
                        <>
                          <Lock className="w-3 h-3 shrink-0" />
                          <span>Riêng tư</span>
                        </>
                      ) : (
                        <>
                          <Globe className="w-3 h-3 shrink-0" />
                          <span>Công khai</span>
                        </>
                      )}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5 min-w-0 max-w-full">
                      <Film className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">
                        {session.material?.video?.title || "Video bài học"}
                      </span>
                    </span>

                    {session.material?.name && (
                      <span className="inline-flex items-center gap-1 min-w-0 max-w-full text-slate-600 dark:text-slate-300 font-medium">
                        <Video className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{session.material.name}</span>
                      </span>
                    )}
                  </div>

                  <div className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                    <span>{formatSessionDateTime(session.scheduledStartAt)}</span>
                  </div>
                </div>

                {/* Col 2: Host */}
                <div className="md:col-span-2 flex items-center gap-2 min-w-0">
                  <span className="w-7 h-7 rounded-full bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] text-[11px] font-bold flex items-center justify-center shrink-0">
                    {getUserInitials(session.host?.fullName)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {session.host?.fullName || "Ẩn danh"}
                    </p>
                    {isHost && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#5B8267] dark:text-[#a3c4ad]">
                        <ShieldCheck className="w-3 h-3 shrink-0" />
                        <span>Chủ phòng</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Col 3: Member Slots (e.g. 2/5) */}
                <div className="md:col-span-2 flex items-center md:block gap-3">
                  <div className="space-y-1.5 w-32 md:w-28">
                    <div className="flex items-center justify-between text-xs">
                      <span
                        className={cn(
                          "font-semibold inline-flex items-center gap-1",
                          isFull
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-slate-700 dark:text-slate-300"
                        )}
                      >
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {currentMembers}/{maxMembers}
                        </span>
                      </span>
                      <span className="text-[11px] text-slate-400">người</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          isFull ? "bg-amber-500" : "bg-[#5B8267]"
                        )}
                        style={{ width: `${fillPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Col 4: Status & Score */}
                <div className="md:col-span-2 flex items-center flex-wrap gap-1.5">
                  <span
                    className={cn(
                      "inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap",
                      badgeStyles
                    )}
                  >
                    {badge.label}
                  </span>
                  {normStatus === "completed" &&
                    sessionScore &&
                    isNum(sessionScore.overallScore) && (
                      <span
                        style={getScoreBadgeStyle(sessionScore.overallScore)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap tabular-nums"
                        title={[
                          isCuratorAssessmentType(sessionScore.assessmentType)
                            ? "Điểm tổng (Curator đánh giá)"
                            : "Điểm tổng đánh giá phát âm",
                          `${round1(sessionScore.overallScore)}/100`,
                          isNum(sessionScore.accuracyScore)
                            ? `Độ chính xác: ${round1(sessionScore.accuracyScore)}`
                            : null,
                          isNum(sessionScore.pitchScore)
                            ? `Cao độ: ${round1(sessionScore.pitchScore)}`
                            : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      >
                        <Award className="w-3.5 h-3.5 shrink-0" />
                        <span>{round1(sessionScore.overallScore)}</span>
                        <span className="text-[10px] font-medium opacity-75">/ 100</span>
                      </span>
                    )}
                </div>

                {/* Col 5: Action Button */}
                <div className="md:col-span-2 flex items-center md:justify-end gap-2">
                  {isHost && isScheduled && onEdit && (
                    <button
                      type="button"
                      onClick={() => onEdit(session)}
                      title="Cập nhật thông tin phòng"
                      aria-label={`Cập nhật ${session.title || "phòng"}`}
                      className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-[#5B8267] hover:border-[#5B8267]/50 hover:bg-[#5B8267]/5 transition-all shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {isMember || !isPublic ? (
                    <button
                      type="button"
                      disabled={isOtherActiveBlocked && isActiveRoom}
                      title={isOtherActiveBlocked && isActiveRoom ? activeBlockReason : undefined}
                      onClick={() => onEnter(session.id)}
                      className={cn(
                        "px-3.5 py-2 rounded-xl text-xs font-semibold transition-all inline-flex items-center gap-1.5 shadow-2xs",
                        isOtherActiveBlocked && isActiveRoom
                          ? "bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed shadow-none"
                          : "bg-[#5B8267] hover:bg-[#476952] text-white cursor-pointer"
                      )}
                    >
                      <span>
                        {isOtherActiveBlocked && isActiveRoom
                          ? "Đang ở phòng khác"
                          : isCompletedAndAssessed
                            ? "Xem kết quả"
                            : "Vào phòng"}
                      </span>
                      {!(isOtherActiveBlocked && isActiveRoom) && (
                        <ArrowRight className="w-3.5 h-3.5" />
                      )}
                    </button>
                  ) : !isScheduled ? (
                    <button
                      type="button"
                      disabled
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed inline-flex items-center gap-1.5"
                    >
                      <span>{closedLabel}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onJoin(session.id)}
                      disabled={isJoining || isFull || isOtherActiveBlocked}
                      title={isOtherActiveBlocked ? activeBlockReason : undefined}
                      className={cn(
                        "px-3.5 py-2 rounded-xl text-xs font-semibold transition-all inline-flex items-center gap-1.5 shadow-2xs",
                        isFull || isOtherActiveBlocked
                          ? "bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed shadow-none"
                          : "bg-[#5B8267] hover:bg-[#476952] text-white cursor-pointer"
                      )}
                    >
                      {isJoining ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Đang vào...</span>
                        </>
                      ) : (
                        <>
                          {!isOtherActiveBlocked && <LogIn className="w-3.5 h-3.5" />}
                          <span>
                            {isOtherActiveBlocked
                              ? "Đang ở phòng khác"
                              : isFull
                                ? "Đã đủ"
                                : "Tham gia"}
                          </span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination Bar (10 phòng / trang) */}
      {!isLoading && filteredSessions.length > 0 && totalPages > 1 && (
        <div className="px-5 py-3.5 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Hiển thị{" "}
            <strong className="text-slate-800 dark:text-slate-200">
              {startIndex + 1} -{" "}
              {Math.min(startIndex + SESSIONS_PER_PAGE, filteredSessions.length)}
            </strong>{" "}
            /{" "}
            <strong className="text-slate-800 dark:text-slate-200">
              {filteredSessions.length}
            </strong>{" "}
            phòng (Trang {safeCurrentPage}/{totalPages})
          </span>

          <div className="flex items-center gap-1.5 flex-wrap justify-center">
            <button
              type="button"
              disabled={safeCurrentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              aria-label="Trang trước"
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Trước</span>
            </button>

            {pageNumbers.map((item) =>
              typeof item === "number" ? (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCurrentPage(item)}
                  aria-current={item === safeCurrentPage ? "page" : undefined}
                  className={cn(
                    "min-w-[32px] h-8 px-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer",
                    item === safeCurrentPage
                      ? "bg-[#5B8267] text-white border-[#5B8267] shadow-2xs"
                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                  )}
                >
                  {item}
                </button>
              ) : (
                <span key={item} className="px-1 text-slate-400 select-none">
                  ...
                </span>
              )
            )}

            <button
              type="button"
              disabled={safeCurrentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Trang sau"
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>Sau</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
