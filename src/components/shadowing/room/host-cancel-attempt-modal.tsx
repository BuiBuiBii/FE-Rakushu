"use client";

import React from "react";
import { createPortal } from "react-dom";
import { Ban, Loader2 } from "lucide-react";
import { ShadowingSessionMemberDto } from "@/types/shadowing-session";
import { MemberSkipTrackingInfo } from "./room-utils";

interface HostCancelAttemptModalProps {
  member: ShadowingSessionMemberDto | null;
  skipStats?: MemberSkipTrackingInfo | null;
  isLoading: boolean;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export function HostCancelAttemptModal({
  member,
  skipStats,
  isLoading,
  onConfirm,
  onClose,
}: HostCancelAttemptModalProps) {
  if (!member || typeof document === "undefined") return null;

  const memberName =
    member.user?.fullName ||
    member.user?.email ||
    member.role?.speakerName ||
    "thành viên này";
  const skippedLines = skipStats?.skippedLines ?? 0;
  const totalLines = skipStats?.totalLines ?? 0;
  const skipPercent = skipStats?.skipPercent ?? 0;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      data-role-select-portal="true"
      onClick={() => {
        if (!isLoading) onClose();
      }}
      className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px] animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 text-center space-y-5 animate-in zoom-in-95 duration-150"
      >
        <div className="w-12 h-12 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 mx-auto flex items-center justify-center">
          <Ban className="w-5 h-5" />
        </div>

        <div className="space-y-1.5">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Huỷ lượt luyện tập của thành viên?
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            <strong className="text-slate-800 dark:text-slate-200">{memberName}</strong>{" "}
            đã bỏ qua{" "}
            <strong className="text-rose-600 dark:text-rose-400">
              {skippedLines}/{totalLines} câu ({skipPercent}%)
            </strong>{" "}
            — đạt ngưỡng ≥ 50% tổng số câu của vai diễn. Khi huỷ lượt, các câu còn lại của thành viên này sẽ chuyển sang phát âm thanh mẫu.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            disabled={isLoading}
            onClick={onClose}
            className="w-full px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
          >
            Giữ lại lượt
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={onConfirm}
            className="w-full px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 transition-colors shadow-sm cursor-pointer inline-flex items-center justify-center gap-1.5"
          >
            {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{isLoading ? "Đang huỷ..." : "Xác nhận huỷ lượt"}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
