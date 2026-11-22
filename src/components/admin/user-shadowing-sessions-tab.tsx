"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Mic,
  Search,
  AlertCircle,
  Loader2,
  Users,
  Calendar,
  Globe,
  Lock,
  Crown,
  UserCheck,
  ChevronRight,
  Film,
  ShieldAlert,
} from "lucide-react";
import {
  UserRelatedSession,
  fetchUserShadowingSessions,
  formatAdminDateTime,
  getSessionStatusDisplay,
  getJoinTypeLabel,
} from "./user-shadowing-helpers";
import { UserShadowingSessionDetail } from "./user-shadowing-session-detail";

interface UserShadowingSessionsTabProps {
  userId: string;
  userName?: string;
}

type SessionRelationFilter = "all" | "joined" | "created";

export function UserShadowingSessionsTab({
  userId,
  userName,
}: UserShadowingSessionsTabProps) {
  const [items, setItems] = useState<UserRelatedSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [relationFilter, setRelationFilter] =
    useState<SessionRelationFilter>("all");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSessionItem, setSelectedSessionItem] =
    useState<UserRelatedSession | null>(null);

  const loadSessions = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    const result = await fetchUserShadowingSessions(userId);
    setItems(result.sessions);
    setPermissionDenied(result.permissionDenied);
    setErrorMsg(result.errorMessage);
    setIsLoading(false);
  }, [userId]);

  useEffect(() => {
    setSelectedSessionItem(null);
    loadSessions();
  }, [loadSessions]);

  const counts = useMemo(() => {
    const created = items.filter((it) => it.isHost).length;
    const joined = items.filter((it) => it.isJoined).length;
    return { total: items.length, created, joined };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter(({ session, isHost, isJoined }) => {
      if (relationFilter === "created" && !isHost) return false;
      if (relationFilter === "joined" && !isJoined) return false;

      if (
        statusFilter !== "ALL" &&
        String(session.status || "").toLowerCase() !==
          statusFilter.toLowerCase()
      ) {
        return false;
      }

      if (!q) return true;
      return (
        (session.title && session.title.toLowerCase().includes(q)) ||
        (session.material?.name &&
          session.material.name.toLowerCase().includes(q)) ||
        (session.material?.video?.title &&
          session.material.video.title.toLowerCase().includes(q)) ||
        session.id.toLowerCase().includes(q)
      );
    });
  }, [items, relationFilter, statusFilter, searchQuery]);

  if (selectedSessionItem) {
    return (
      <UserShadowingSessionDetail
        sessionItem={selectedSessionItem}
        targetUserId={userId}
        onBack={() => setSelectedSessionItem(null)}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Filter Controls */}
      <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Sub-tabs: All / Joined / Created */}
          <div className="flex items-center bg-slate-100 dark:bg-[#111923] p-1 rounded-xl border border-slate-200/80 dark:border-slate-800 w-fit overflow-x-auto">
            {[
              { id: "all" as const, label: `Tất cả (${counts.total})` },
              {
                id: "joined" as const,
                label: `Đã tham gia (${counts.joined})`,
              },
              {
                id: "created" as const,
                label: `Đã tạo / Host (${counts.created})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRelationFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                  relationFilter === tab.id
                    ? "bg-white dark:bg-[#1e2a3b] text-[#5B8267] dark:text-emerald-400 font-bold shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 flex-1 lg:justify-end">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tên phiên, học liệu hoặc video..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-[#111923] border border-slate-200 dark:border-slate-700/80 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#111923] border border-slate-200 dark:border-slate-700/80 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30"
            >
              <option value="ALL">Mọi trạng thái</option>
              <option value="Scheduled">Đã lên lịch</option>
              <option value="InProgress">Đang diễn ra</option>
              <option value="Completed">Hoàn thành</option>
              <option value="Cancelled">Đã hủy</option>
            </select>
          </div>
        </div>
      </div>

      {/* Body */}
      {isLoading ? (
        <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 py-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-[#5B8267]" />
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Đang tải danh sách phiên luyện nói của {userName || "người dùng"}...
          </p>
        </div>
      ) : permissionDenied ? (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-2xl p-5 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">Không đủ quyền truy cập dữ liệu phiên</p>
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
            onClick={loadSessions}
            className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer shrink-0"
          >
            Thử lại
          </button>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 py-16 text-center space-y-2">
          <Mic className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            Không có phiên Shadowing phù hợp
          </p>
          <p className="text-xs text-slate-400">
            {items.length === 0
              ? "Người dùng này chưa tạo hoặc tham gia phiên luyện nói nào."
              : "Thử thay đổi tab lọc hoặc từ khóa tìm kiếm."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => {
            const { session, isHost, isJoined, memberRecord } = item;
            const statusInfo = getSessionStatusDisplay(session.status);
            const isPublic =
              String(session.visibility || "").toLowerCase() === "public";

            return (
              <button
                key={session.id}
                type="button"
                onClick={() => setSelectedSessionItem(item)}
                className="w-full text-left bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-[#5B8267]/60 dark:hover:border-[#5B8267]/60 p-4 shadow-sm space-y-3 transition-all cursor-pointer group"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 transition-colors">
                        {session.title ||
                          session.material?.name ||
                          "Phiên luyện nói Shadowing"}
                      </h4>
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

                    {/* User Role & Participation Badges */}
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      {isHost && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/20 font-semibold">
                          <Crown className="w-3 h-3" />
                          Đã tạo (Host)
                        </span>
                      )}
                      {isJoined && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/20 font-semibold">
                          <UserCheck className="w-3 h-3" />
                          {getJoinTypeLabel(memberRecord?.joinType)}
                        </span>
                      )}
                      {memberRecord?.role?.speakerName && (
                        <span className="px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-700 dark:text-sky-300 font-medium">
                          Vai nhân vật: {memberRecord.role.speakerName}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#111923] border border-slate-200 dark:border-slate-700/80 group-hover:border-[#5B8267]/50 text-xs font-semibold text-slate-700 dark:text-slate-200 shrink-0 self-start transition-colors">
                    <Users className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span>
                      {session.currentMemberNumbers}/{session.maxMemberNumbers}{" "}
                      thành viên
                    </span>
                    <span className="text-[#5B8267] dark:text-emerald-400 inline-flex items-center gap-0.5">
                      <span>Chi tiết</span>
                      <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </div>

                {/* Material & Time info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs text-slate-600 dark:text-slate-300 bg-slate-50/70 dark:bg-[#111923]/70 rounded-xl p-3 border border-slate-100 dark:border-slate-800/80">
                  <div className="flex items-start gap-2 min-w-0">
                    <Film className="w-4 h-4 text-[#5B8267] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <span className="text-[11px] text-slate-400 block">
                        Học liệu / Video
                      </span>
                      <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {session.material?.name || "Học liệu Shadowing"}
                      </p>
                      {session.material?.video?.title && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          Video: {session.material.video.title}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <Calendar className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <span className="text-[11px] text-slate-400 block">
                        Thời gian
                      </span>
                      <p className="text-[11px]">
                        Lên lịch:{" "}
                        <span className="font-mono font-semibold">
                          {formatAdminDateTime(session.scheduledStartAt)}
                        </span>
                      </p>
                      {session.startedAt && (
                        <p className="text-[11px]">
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
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
