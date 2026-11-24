"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import { CuratorReportDetailDto } from "@/types/curation";
import { CuratorReportPreviewPane } from "./curator-report-preview-pane";

interface CuratorQuickDrawerProps {
  open: boolean;
  reportId: string | null;
  detail: CuratorReportDetailDto | null;
  isLoading: boolean;
  error: string | null;
  isClaiming: boolean;
  onClaimInReview: (reportId: string) => void;
  onRetryDetail: () => void;
  onClose: () => void;
}

export function CuratorQuickDrawer({
  open,
  reportId,
  detail,
  isLoading,
  error,
  isClaiming,
  onClaimInReview,
  onRetryDetail,
  onClose,
}: CuratorQuickDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open || !reportId) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Xem nhanh báo cáo giám tuyển"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
      />

      {/* Drawer Content */}
      <div className="relative z-10 w-full max-w-2xl lg:max-w-3xl h-full bg-slate-50 dark:bg-[#0e161e] border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
        <div className="px-5 py-3.5 bg-white dark:bg-[#151f28] border-b border-slate-200/90 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Xem nhanh ngữ cảnh &amp; phản hồi học viên
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng khung xem nhanh"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <CuratorReportPreviewPane
            detail={detail}
            selectedId={reportId}
            isLoading={isLoading}
            error={error}
            isClaiming={isClaiming}
            onClaimInReview={onClaimInReview}
            onRetryDetail={onRetryDetail}
          />
        </div>
      </div>
    </div>
  );
}
