"use client";

import React from "react";
import { FolderHeart, Clock, Video, Film, ArrowRight, ShieldCheck, Loader2 } from "lucide-react";
import { ShadowingSessionDto } from "@/types/shadowing-session";
import { formatSessionDateTime, getSessionStatusBadge } from "./lobby-utils";
import { cn } from "@/lib/utils";

interface MySessionsCardProps {
  sessions: ShadowingSessionDto[];
  isLoading: boolean;
  currentUserId?: string | null;
  onEnter: (sessionId: string) => void;
}

export function MySessionsCard({
  sessions,
  isLoading,
  currentUserId,
  onEnter,
}: MySessionsCardProps) {
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-5 sm:p-6 flex flex-col h-full">
      {/* Card Header */}
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800/80 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center font-bold">
            <FolderHeart className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Phòng của tôi
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Các phòng bạn đang tham gia hoặc do bạn chủ trì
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
            <span className="text-xs">Đang tải danh sách...</span>
          </div>
        ) : sessions.length === 0 ? (
          <div className="py-14 px-4 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            <FolderHeart className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Bạn chưa tham gia phòng nào
            </p>
            <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
              Hãy tham gia một phòng công khai ở cột bên cạnh hoặc nhận lời mời từ bạn bè để bắt đầu.
            </p>
          </div>
        ) : (
          sessions.map((session) => {
            const isHost = session.host?.id === currentUserId;
            const badge = getSessionStatusBadge(session.status);

            const badgeStyles = {
              success: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
              warning: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
              danger: "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20",
              muted: "bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700",
              default: "bg-slate-100 dark:bg-slate-800 text-slate-600 border-slate-200 dark:border-slate-700",
            }[badge.variant];

            return (
              <div
                key={session.id}
                className="group relative p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-xs transition-all flex flex-col justify-between gap-3"
              >
                {/* Title & Status */}
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 transition-colors line-clamp-1">
                      {session.title || "Phòng luyện tập"}
                    </h3>
                    <span
                      className={cn(
                        "text-[11px] font-semibold px-2 py-0.5 rounded-full border shrink-0",
                        badgeStyles
                      )}
                    >
                      {badge.label}
                    </span>
                  </div>

                  {/* Video & Material */}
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
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                      <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="truncate">
                        {formatSessionDateTime(session.scheduledStartAt)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {isHost ? (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/20">
                          <ShieldCheck className="w-2.5 h-2.5" />
                          <span>Chủ phòng</span>
                        </span>
                      ) : (
                        <span className="text-slate-500 dark:text-slate-400 text-[11px]">
                          Thành viên
                        </span>
                      )}
                      <span className="text-slate-400 text-[11px]">
                        • {(session.members || []).length} người
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onEnter(session.id)}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#5B8267] hover:bg-[#476952] text-white transition-all inline-flex items-center gap-1 shadow-xs shrink-0"
                  >
                    <span>Vào phòng</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

