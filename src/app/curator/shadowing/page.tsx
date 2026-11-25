"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  Home,
  ChevronRight,
  ChevronLeft,
  Users2,
  Search,
  Globe,
  Lock,
  Clock,
  Film,
  Users,
  Eye,
  Filter,
  X,
  AlertCircle,
  CheckCircle2,
  PlayCircle,
  CalendarClock,
  Ban,
} from "lucide-react";
import { shadowingSessionApi } from "@/api";
import { ShadowingSessionDto } from "@/types/shadowing-session";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  formatSessionDateTime,
  getSessionStatusBadge,
  getUserInitials,
} from "@/components/shadowing/lobby/lobby-utils";
import { cn } from "@/lib/utils";

type VisibilityFilter = "all" | "Public" | "Private";
type StatusFilter = "all" | "Scheduled" | "InProgress" | "Completed" | "Cancelled";

const VISIBILITY_OPTIONS: { value: VisibilityFilter; label: string }[] = [
  { value: "all", label: "Tất cả chế độ" },
  { value: "Public", label: "Công khai (Public)" },
  { value: "Private", label: "Riêng tư (Private)" },
];

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Tất cả trạng thái" },
  { value: "InProgress", label: "Đang diễn ra" },
  { value: "Scheduled", label: "Sắp bắt đầu" },
  { value: "Completed", label: "Đã hoàn thành" },
  { value: "Cancelled", label: "Đã hủy" },
];

function renderStatusBadge(status?: string | null) {
  const info = getSessionStatusBadge(status);
  const norm = String(status || "").toLowerCase().trim();

  let badgeClass =
    "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";
  let Icon = Clock;

  if (norm === "inprogress") {
    badgeClass =
      "bg-[#5B8267]/12 text-[#3d654a] border-[#5B8267]/25 dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border-[#7da78c]/50";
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
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap",
        badgeClass
      )}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span>{info.label}</span>
    </span>
  );
}

function renderVisibilityBadge(visibility?: string | null) {
  const isPrivate = String(visibility || "").toLowerCase().trim() === "private";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap",
        isPrivate
          ? "bg-purple-500/10 text-purple-700 border-purple-500/25 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/30"
          : "bg-sky-500/10 text-sky-700 border-sky-500/25 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30"
      )}
    >
      {isPrivate ? (
        <Lock className="w-3 h-3 shrink-0" />
      ) : (
        <Globe className="w-3 h-3 shrink-0" />
      )}
      <span>{isPrivate ? "Riêng tư" : "Công khai"}</span>
    </span>
  );
}

export default function CuratorShadowingSessionsPage() {
  const [sessions, setSessions] = useState<ShadowingSessionDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Backend filter & pagination params (GET /api/shadowing-sessions)
  const [visibilityFilter, setVisibilityFilter] = useState<VisibilityFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [hostFilter, setHostFilter] = useState<{ id: string; label?: string } | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [paginationMeta, setPaginationMeta] = useState({
    totalCount: 0,
    totalPages: 1,
    hasPreviousPage: false,
    hasNextPage: false,
  });

  // Client-side search on current page
  const [searchQuery, setSearchQuery] = useState("");

  const fetchSessions = useCallback(async () => {
    try {
      setIsLoading(true);
      setErrorMsg(null);

      const res = await shadowingSessionApi.getAllShadowingSessions({
        visibility: visibilityFilter === "all" ? undefined : visibilityFilter,
        status: statusFilter === "all" ? undefined : statusFilter,
        hostId: hostFilter?.id || undefined,
        pageNumber,
        pageSize,
      });

      setSessions(res.items || []);
      setPaginationMeta({
        totalCount: res.totalCount ?? (res.items?.length || 0),
        totalPages: Math.max(1, res.totalPages || 1),
        hasPreviousPage: Boolean(res.hasPreviousPage),
        hasNextPage: Boolean(res.hasNextPage),
      });
    } catch (err) {
      const msg = getApiErrorMessage(
        err,
        "Không thể tải danh sách phòng luyện nói. Vui lòng thử lại."
      );
      setErrorMsg(msg);
      setSessions([]);
    } finally {
      setIsLoading(false);
    }
  }, [visibilityFilter, statusFilter, hostFilter, pageNumber, pageSize]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter((s) => {
      const title = (s.title || "").toLowerCase();
      const id = (s.id || "").toLowerCase();
      const hostName = (s.host?.fullName || "").toLowerCase();
      const hostEmail = (s.host?.email || "").toLowerCase();
      const materialName = (s.material?.name || "").toLowerCase();
      const videoTitle = (s.material?.video?.title || "").toLowerCase();
      return (
        title.includes(q) ||
        id.includes(q) ||
        hostName.includes(q) ||
        hostEmail.includes(q) ||
        materialName.includes(q) ||
        videoTitle.includes(q)
      );
    });
  }, [sessions, searchQuery]);

  return (
    <div className="space-y-6 pb-10">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400"
      >
        <Link
          href="/curator/videos"
          className="inline-flex items-center gap-1.5 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors"
        >
          <Home className="w-3.5 h-3.5" />
          <span>Curator Portal</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5 opacity-60" />
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          Quản lý phòng luyện nói
        </span>
      </nav>

      {/* Filter & Search Bar */}
      <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          {/* Search box */}
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm nhanh theo tên phòng, chủ phòng, email, trích đoạn hoặc video..."
              className="w-full h-10 pl-10 pr-9 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 text-xs sm:text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                aria-label="Xóa tìm kiếm"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Visibility select */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Filter className="w-3.5 h-3.5" />
              <span>Bộ lọc:</span>
            </div>

            <select
              value={visibilityFilter}
              onChange={(e) => {
                setVisibilityFilter(e.target.value as VisibilityFilter);
                setPageNumber(1);
              }}
              aria-label="Lọc theo chế độ hiển thị"
              className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30"
            >
              {VISIBILITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as StatusFilter);
                setPageNumber(1);
              }}
              aria-label="Lọc theo trạng thái"
              className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPageNumber(1);
              }}
              aria-label="Số dòng mỗi trang"
              className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30"
            >
              <option value={10}>10 / trang</option>
              <option value={20}>20 / trang</option>
              <option value={50}>50 / trang</option>
            </select>
          </div>
        </div>

        {/* Active Host Filter Chip */}
        {hostFilter && (
          <div className="flex items-center gap-2 pt-1">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Đang lọc theo chủ phòng:
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/30 dark:border-[#7da78c]/45">
              <span>{hostFilter.label || hostFilter.id}</span>
              <button
                type="button"
                onClick={() => {
                  setHostFilter(null);
                  setPageNumber(1);
                }}
                className="hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                aria-label="Bỏ lọc chủ phòng"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          </div>
        )}
      </div>

      {/* Error State */}
      {errorMsg && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 p-4 flex items-start gap-3 text-rose-700 dark:text-rose-300 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">{errorMsg}</p>
          </div>
          <button
            type="button"
            onClick={() => fetchSessions()}
            className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Sessions Table */}
      <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800/70"
              />
            ))}
          </div>
        ) : filteredSessions.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
              <Users2 className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              Không có phòng Shadowing nào phù hợp
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Thử thay đổi bộ lọc trạng thái, chế độ hiển thị hoặc từ khóa tìm kiếm.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0e161e]/60 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-4">Phòng &amp; Trích đoạn</th>
                  <th className="py-3.5 px-4">Chủ phòng (Host)</th>
                  <th className="py-3.5 px-4">Chế độ</th>
                  <th className="py-3.5 px-4">Trạng thái</th>
                  <th className="py-3.5 px-4">Thành viên</th>
                  <th className="py-3.5 px-4">Lịch bắt đầu</th>
                  <th className="py-3.5 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                {filteredSessions.map((session) => {
                  const sessionTitle =
                    session.title?.trim() ||
                    session.material?.name?.trim() ||
                    "Phòng Shadowing";
                  const videoTitle = session.material?.video?.title;
                  const materialName = session.material?.name;

                  return (
                    <tr
                      key={session.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-3.5 px-4 max-w-[320px]">
                        <div className="space-y-1">
                          <Link
                            href={`/curator/shadowing/${session.id}`}
                            className="font-bold text-sm text-slate-900 dark:text-white hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors line-clamp-1"
                          >
                            {sessionTitle}
                          </Link>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                            <Film className="w-3.5 h-3.5 shrink-0 text-[#5B8267]" />
                            <span className="truncate">
                              {materialName || "Trích đoạn"}
                              {videoTitle ? ` • ${videoTitle}` : ""}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5 min-w-[160px]">
                          <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[11px] font-bold flex items-center justify-center shrink-0 border border-emerald-200 dark:border-emerald-800/60">
                            {getUserInitials(session.host?.fullName)}
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => {
                                if (session.host?.id) {
                                  setHostFilter({
                                    id: session.host.id,
                                    label:
                                      session.host.fullName ||
                                      session.host.email ||
                                      "Chủ phòng",
                                  });
                                  setPageNumber(1);
                                }
                              }}
                              title="Lọc các phòng của chủ phòng này"
                              className="font-semibold text-slate-800 dark:text-slate-200 hover:text-[#5B8267] dark:hover:text-[#7ba989] truncate block text-left cursor-pointer"
                            >
                              {session.host?.fullName || "Chưa rõ"}
                            </button>
                            <span className="text-[11px] text-slate-400 truncate block">
                              {session.host?.email || "—"}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {renderVisibilityBadge(session.visibility)}
                      </td>

                      <td className="py-3.5 px-4">
                        {renderStatusBadge(session.status)}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                          <Users className="w-3.5 h-3.5 text-slate-400" />
                          <span>
                            {session.currentMemberNumbers}/{session.maxMemberNumbers}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 dark:text-slate-300">
                        <div>{formatSessionDateTime(session.scheduledStartAt)}</div>
                        {session.startedAt && (
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            Bắt đầu: {formatSessionDateTime(session.startedAt)}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <Link
                          href={`/curator/shadowing/${session.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#5B8267]/10 text-[#3d654a] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45 hover:bg-[#5B8267] hover:text-white dark:hover:bg-[#5B8267] dark:hover:text-white transition-colors whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Chi tiết &amp; Attempt</span>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {!isLoading && paginationMeta.totalCount > 0 && (
          <div className="px-4 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0e161e]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <div>
              Trang <strong className="text-slate-800 dark:text-slate-200">{pageNumber}</strong> /{" "}
              <strong className="text-slate-800 dark:text-slate-200">{paginationMeta.totalPages}</strong>{" "}
              • Tổng cộng{" "}
              <strong className="text-slate-800 dark:text-slate-200">{paginationMeta.totalCount}</strong> phòng
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!paginationMeta.hasPreviousPage || pageNumber <= 1}
                onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-700 dark:text-slate-200 font-semibold hover:border-[#5B8267] disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Trước</span>
              </button>
              <button
                type="button"
                disabled={!paginationMeta.hasNextPage}
                onClick={() => setPageNumber((p) => p + 1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-700 dark:text-slate-200 font-semibold hover:border-[#5B8267] disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
              >
                <span>Sau</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
