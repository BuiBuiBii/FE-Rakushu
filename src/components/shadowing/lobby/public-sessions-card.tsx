"use client";

import React from "react";
import { Users, Clock, Video, Film, LogIn, ArrowRight, Loader2 } from "lucide-react";
import { ShadowingSessionDto } from "@/types/shadowing-session";
import { formatSessionDateTime, getUserInitials } from "./lobby-utils";
import { cn } from "@/lib/utils";

interface PublicSessionsCardProps {
  sessions: ShadowingSessionDto[];
  isLoading: boolean;
  currentUserId?: string | null;
  onJoin: (sessionId: string) => void;
  onEnter: (sessionId: string) => void;
  joiningId?: string | null;
}

export function PublicSessionsCard({
  sessions,
  isLoading,
  currentUserId,
  onJoin,
  onEnter,
  joiningId,
}: PublicSessionsCardProps) {
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-5 sm:p-6 flex flex-col h-full">
      {/* Card Header */}
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800/80 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-500/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Phòng công khai
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Các phòng đang mở, sẵn sàng nhận thêm người tham gia
            </p>
          </div>
        </div>

        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
          {sessions.length} phòng
        </span>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto max-h-[520px] pr-1 space-y-3">
        {isLoading ? (
          <div className="py-16 flex flex-col items-center justify-center text-slate-400 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-[#5B8267]" />
            <span className="text-xs">Đang tải danh sách phòng...</span>
          </div>
        ) : sessions.length === 0 ? (
          <div className="py-14 px-4 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            <Users className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Chưa có phòng công khai nào sắp diễn ra
            </p>
            <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
              Bạn có thể tự tạo một phòng mới từ video bài học để cùng luyện tập với các học viên khác.
            </p>
          </div>
        ) : (
          sessions.map((session) => {
            const isMember = (session.members || []).some(
              (m) => m.user?.id === currentUserId
            );
            const isJoining = joiningId === session.id;
            const currentMembers = session.members?.length || session.currentMemberNumbers || 0;
            const maxMembers = session.maxMemberNumbers || 2;
            const isFull = currentMembers >= maxMembers;

            return (
              <div
                key={session.id}
                className="group relative p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-xs transition-all flex flex-col justify-between gap-3"
              >
                {/* Top Info */}
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 transition-colors line-clamp-1">
                      {session.title || "Phòng luyện nói"}
                    </h3>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 shrink-0">
                      Sắp bắt đầu
                    </span>
                  </div>

                  {/* Video & Material summary */}
                  <div className="space-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-1.5 truncate">
                      <Film className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">
                        {session.material?.video?.title || "Video bài học"}
                      </span>
                    </div>
                    {session.material?.name && (
                      <div className="flex items-center gap-1.5 truncate text-slate-600 dark:text-slate-300 font-medium">
                        <Video className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{session.material.name}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Meta & Action */}
                <div className="pt-2.5 border-t border-slate-200/60 dark:border-slate-750 flex items-center justify-between gap-2 text-xs">
                  {/* Host & Schedule */}
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                      <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="truncate">
                        {formatSessionDateTime(session.scheduledStartAt)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                      <span className="w-4 h-4 rounded-full bg-slate-200 dark:bg-slate-700 text-[9px] font-bold flex items-center justify-center text-slate-700 dark:text-slate-200 shrink-0">
                        {getUserInitials(session.host?.fullName)}
                      </span>
                      <span className="truncate">
                        Chủ phòng: {session.host?.fullName || "Ẩn danh"}
                      </span>
                    </div>
                  </div>

                  {/* Member slots & CTA */}
                  <div className="flex items-center gap-2 shrink-0">
                    <div
                      className={cn(
                        "text-xs px-2 py-0.5 rounded-md font-medium",
                        isFull
                          ? "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                          : "bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300"
                      )}
                    >
                      {currentMembers}/{maxMembers} người
                    </div>

                    {isMember ? (
                      <button
                        type="button"
                        onClick={() => onEnter(session.id)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#5B8267] hover:bg-[#476952] text-white transition-all inline-flex items-center gap-1 shadow-xs"
                      >
                        <span>Vào phòng</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onJoin(session.id)}
                        disabled={isJoining || isFull}
                        className={cn(
                          "px-3 py-1.5 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1 shadow-xs",
                          isFull
                            ? "bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed"
                            : "bg-[#5B8267] hover:bg-[#476952] text-white"
                        )}
                      >
                        {isJoining ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Đang vào...</span>
                          </>
                        ) : (
                          <>
                            <LogIn className="w-3.5 h-3.5" />
                            <span>{isFull ? "Đã đủ" : "Tham gia"}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

