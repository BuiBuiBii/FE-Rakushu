"use client";

import React from "react";
import { Mail, Clock, Check, X, Loader2, AlertCircle } from "lucide-react";
import { ShadowingSessionInvitationDto } from "@/types/shadowing-invitation";
import { formatSessionDateTime } from "./lobby-utils";

interface PendingInvitationsCardProps {
  invitations: ShadowingSessionInvitationDto[];
  isLoading: boolean;
  onAccept: (invitationId: string, sessionId: string) => void;
  onDecline: (invitationId: string) => void;
  processingId?: string | null;
}

export function PendingInvitationsCard({
  invitations,
  isLoading,
  onAccept,
  onDecline,
  processingId,
}: PendingInvitationsCardProps) {
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-5 sm:p-6 flex flex-col h-full">
      {/* Card Header */}
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800/80 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-purple-500/10 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
            <Mail className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Lời mời nhận được
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Lời mời tham gia phòng luyện nói từ các học viên khác
            </p>
          </div>
        </div>

        {invitations.length > 0 && (
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-700 dark:text-purple-400">
            {invitations.length} lời mời
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto max-h-[520px] pr-1 space-y-3">
        {isLoading ? (
          <div className="py-16 flex flex-col items-center justify-center text-slate-400 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-[#5B8267]" />
            <span className="text-xs">Đang tải lời mời...</span>
          </div>
        ) : invitations.length === 0 ? (
          <div className="py-14 px-4 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            <Mail className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Không có lời mời nào đang chờ
            </p>
            <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
              Khi bạn bè mời bạn vào một buổi luyện nói, lời mời sẽ hiển thị tại đây để bạn phản hồi.
            </p>
          </div>
        ) : (
          invitations.map((invitation) => {
            const isProcessing = processingId === invitation.id;

            return (
              <div
                key={invitation.id}
                className="group p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-xs transition-all flex flex-col justify-between gap-3"
              >
                {/* Title & Info */}
                <div className="space-y-1.5">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 transition-colors line-clamp-1">
                    {invitation.sessionTitle || "Phòng luyện tập"}
                  </h3>

                  <div className="space-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>
                        Bắt đầu lúc: {formatSessionDateTime(invitation.sessionScheduledStartAt)}
                      </span>
                    </div>

                    {invitation.expiredAt && (
                      <div className="flex items-center gap-1.5 text-slate-400 text-[11px]">
                        <AlertCircle className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>Hạn phản hồi: {formatSessionDateTime(invitation.expiredAt)}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-2.5 border-t border-slate-200/60 dark:border-slate-750 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => onDecline(invitation.id)}
                    disabled={isProcessing}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-750 disabled:opacity-40 transition-all inline-flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Từ chối</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onAccept(invitation.id, invitation.sessionId)}
                    disabled={isProcessing}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#5B8267] hover:bg-[#476952] text-white disabled:opacity-40 transition-all inline-flex items-center gap-1 shadow-xs"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Đang xử lý...</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Chấp nhận & Vào phòng</span>
                      </>
                    )}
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

