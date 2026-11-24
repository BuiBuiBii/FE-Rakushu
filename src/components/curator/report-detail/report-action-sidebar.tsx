"use client";

import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { CuratorReportDetailDto } from "@/types/curation";
import { formatDateTimeVi } from "./report-detail-helpers";

interface ReportActionSidebarProps {
  report: CuratorReportDetailDto;
  ticketCode: string;
  targetLabel: string;
  categoryLabel: string;
  curatorNotes: string;
  onCuratorNotesChange: (val: string) => void;
  noteError: string | null;
  onClearNoteError: () => void;
  isActionLoading: boolean;
  isRejectConfirming: boolean;
  onSetRejectConfirming: (val: boolean) => void;
  onClaimInReview: () => void;
  onResolve: () => void;
  onConfirmReject: () => void;
  onRejectInitialClick: () => void;
  resolveBlockedReason?: string | null;
  dismissBlockedReason?: string | null;
}

export function ReportActionSidebar({
  report,
  ticketCode,
  targetLabel,
  categoryLabel,
  curatorNotes,
  onCuratorNotesChange,
  noteError,
  onClearNoteError,
  isActionLoading,
  isRejectConfirming,
  onSetRejectConfirming,
  onClaimInReview,
  onResolve,
  onConfirmReject,
  onRejectInitialClick,
  resolveBlockedReason = null,
  dismissBlockedReason = null,
}: ReportActionSidebarProps) {
  const isShadowingAttempt = report.targetType === "ShadowingAttempt";
  const feedbackList = report.feedbacks || [];
  const feedbackDates = feedbackList
    .map((f) => new Date(f.createdAt).getTime())
    .filter((ms) => !isNaN(ms))
    .sort((a, b) => a - b);

  const earliestFeedbackAt =
    feedbackDates.length > 0
      ? new Date(feedbackDates[0]).toISOString()
      : null;
  const latestFeedbackAt =
    feedbackDates.length > 1
      ? new Date(feedbackDates[feedbackDates.length - 1]).toISOString()
      : null;

  const createdMs = new Date(report.createdAt).getTime();
  const showLatestFeedbackAt = Boolean(
    latestFeedbackAt &&
      (isNaN(createdMs) ||
        Math.abs(new Date(latestFeedbackAt).getTime() - createdMs) > 60_000)
  );

  const isReportClosed =
    report.status === "Resolved" || report.status === "Dismissed";

  return (
    <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-4">
      {/* HỘP ĐIỀU KHIỂN TÁC VỤ (ACTION CONSOLE) */}
      <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-xs">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-sm font-bold text-[#2D3436] dark:text-slate-100 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#5B8267] dark:text-[#7ba989]" />
            <span>Bảng Thẩm Định &amp; Xử Lý</span>
          </h2>
        </div>

        {/* 1. KHI VÉ LÀ PENDING */}
        {report.status === "Pending" && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/80 space-y-2.5 text-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                Quy trình kiểm định
              </span>
              <ol className="space-y-2 text-slate-600 dark:text-slate-300">
                <li className="flex items-start gap-2 font-semibold text-[#2D3436] dark:text-slate-100">
                  <span className="w-4 h-4 rounded-full bg-[#5B8267] text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>Tiếp nhận thẩm định để nhận xử lý vé báo cáo</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>
                    {isShadowingAttempt
                      ? "Mở Trang chấm lại Shadowing, nghe audio & gửi CuratorReevaluation"
                      : "Đối chiếu và cập nhật học liệu gốc (nếu có lỗi)"}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <span>
                    {isShadowingAttempt
                      ? "Quay lại báo cáo, nhập ghi chú phản hồi & chốt Đã xử lý hoặc Bác bỏ"
                      : "Ghi giải trình và chốt Đã sửa lỗi hoặc Bác bỏ"}
                  </span>
                </li>
              </ol>
            </div>

            <button
              type="button"
              onClick={onClaimInReview}
              disabled={isActionLoading}
              className="w-full py-2.5 px-3 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-60 text-center"
            >
              {isActionLoading ? "Đang xử lý..." : "Tiếp nhận thẩm định"}
            </button>
          </div>
        )}

        {/* 2. KHI VÉ LÀ IN_REVIEW */}
        {report.status === "InReview" && (
          <div className="space-y-3.5">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="curator-notes-input"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300 block"
                >
                  Ghi chú giải trình / phản hồi:{" "}
                  <span className="text-rose-500">*</span>
                </label>
                {noteError && (
                  <span className="text-[11px] font-semibold text-rose-500">
                    Bắt buộc nhập
                  </span>
                )}
              </div>
              <textarea
                id="curator-notes-input"
                value={curatorNotes}
                onChange={(e) => {
                  onCuratorNotesChange(e.target.value);
                  if (noteError && e.target.value.trim()) {
                    onClearNoteError();
                  }
                }}
                disabled={isActionLoading}
                placeholder="Nhập phương án đã sửa đổi hoặc lý do bác bỏ..."
                rows={4}
                className={`w-full p-3 rounded-xl border text-xs text-[#2D3436] dark:text-slate-100 placeholder:text-slate-400 focus:outline-none transition-all resize-none ${
                  noteError
                    ? "border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/20 dark:bg-rose-950/20"
                    : "border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#18232e] focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267]"
                }`}
              />
              {noteError ? (
                <div className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 font-semibold animate-in fade-in">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{noteError}</span>
                </div>
              ) : (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Ghi chú này là bắt buộc và sẽ hiển thị cho học viên trong lịch sử phản ánh.
                </p>
              )}
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              {resolveBlockedReason && (
                <div className="p-2.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200/90 dark:border-amber-800/70 flex items-start gap-2 text-[11.5px] text-amber-800 dark:text-amber-300 leading-relaxed">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{resolveBlockedReason}</span>
                </div>
              )}

              <button
                type="button"
                onClick={onResolve}
                disabled={isActionLoading || Boolean(resolveBlockedReason)}
                title={resolveBlockedReason ?? undefined}
                className="w-full py-2.5 px-3 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed text-center"
              >
                {isActionLoading
                  ? "Đang xử lý..."
                  : isShadowingAttempt
                  ? "Xác nhận đã đánh giá lại & Hoàn tất"
                  : "Tiếp thu & Đã sửa lỗi"}
              </button>

              {!isRejectConfirming || Boolean(dismissBlockedReason) ? (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={onRejectInitialClick}
                    disabled={isActionLoading || Boolean(dismissBlockedReason)}
                    title={dismissBlockedReason ?? undefined}
                    className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/20 text-xs font-semibold text-slate-600 dark:text-slate-300 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-slate-200 disabled:hover:bg-transparent disabled:hover:text-slate-600 dark:disabled:hover:border-slate-700 dark:disabled:hover:bg-transparent dark:disabled:hover:text-slate-300"
                  >
                    Bác bỏ báo cáo
                  </button>
                  {dismissBlockedReason && (
                    <div className="p-2.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200/90 dark:border-amber-800/70 flex items-start gap-2 text-[11.5px] text-amber-800 dark:text-amber-300 leading-relaxed">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{dismissBlockedReason}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-3 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 space-y-2.5 animate-in fade-in">
                  <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                    Xác nhận bác bỏ báo cáo này?
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSetRejectConfirming(false)}
                      className="flex-1 py-1.5 px-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-700 dark:text-slate-300 font-medium cursor-pointer"
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      onClick={onConfirmReject}
                      disabled={isActionLoading}
                      className="flex-1 py-1.5 px-2 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-xs cursor-pointer"
                    >
                      Xác nhận
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. KHI VÉ ĐÃ ĐÓNG (RESOLVED / DISMISSED) */}
        {report.status === "Resolved" && (
          <div className="space-y-3">
            {curatorNotes && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/80 space-y-1 text-xs">
                <span className="font-bold text-slate-600 dark:text-slate-300 block">
                  Ghi chú giải trình:
                </span>
                <p className="text-[#2D3436] dark:text-slate-200 leading-relaxed whitespace-pre-line">
                  {curatorNotes}
                </p>
              </div>
            )}
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 text-xs text-emerald-700 dark:text-emerald-400 font-semibold text-center space-y-1">
              <CheckCircle2 className="w-5 h-5 mx-auto text-emerald-600 dark:text-emerald-400" />
              <p>Báo cáo này đã được xử lý hoàn tất</p>
            </div>
          </div>
        )}

        {report.status === "Dismissed" && (
          <div className="space-y-3">
            {curatorNotes && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/80 space-y-1 text-xs">
                <span className="font-bold text-slate-600 dark:text-slate-300 block">
                  Lý do bác bỏ:
                </span>
                <p className="text-[#2D3436] dark:text-slate-200 leading-relaxed whitespace-pre-line">
                  {curatorNotes}
                </p>
              </div>
            )}
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/60 text-xs text-rose-700 dark:text-rose-400 font-semibold text-center space-y-1">
              <XCircle className="w-5 h-5 mx-auto text-rose-600 dark:text-rose-400" />
              <p>Báo cáo này đã bị bác bỏ và đóng vé</p>
            </div>
          </div>
        )}
      </div>

      {/* THÔNG TIN CHI TIẾT VÉ BÁO CÁO */}
      <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 space-y-2 shadow-xs text-xs">
        <h3 className="font-bold text-slate-700 dark:text-slate-300 text-xs uppercase tracking-wider pb-2 border-b border-slate-100 dark:border-slate-800">
          Thông tin vé báo cáo
        </h3>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          <div className="flex items-center justify-between py-2 gap-2">
            <span className="text-slate-500 dark:text-slate-400">Mã vé:</span>
            <span className="font-mono font-bold text-[#2D3436] dark:text-slate-200">
              {ticketCode}
            </span>
          </div>

          <div className="flex items-center justify-between py-2 gap-2">
            <span className="text-slate-500 dark:text-slate-400">Đối tượng:</span>
            <span className="font-semibold text-[#2D3436] dark:text-slate-200 text-right">
              {targetLabel}
            </span>
          </div>

          <div className="flex items-center justify-between py-2 gap-2">
            <span className="text-slate-500 dark:text-slate-400 shrink-0">Loại lỗi:</span>
            <span className="font-semibold text-[#2D3436] dark:text-slate-200 text-right">
              {categoryLabel}
            </span>
          </div>

          <div className="flex items-center justify-between py-2 gap-2">
            <span className="text-slate-500 dark:text-slate-400">Số lượt phản hồi:</span>
            <span className="font-bold text-[#5B8267] dark:text-[#7ba989]">
              {feedbackList.length || report.reportCount} lượt
            </span>
          </div>

          {earliestFeedbackAt && (
            <div className="flex items-center justify-between py-2 gap-2">
              <span className="text-slate-500 dark:text-slate-400">Phản hồi đầu tiên:</span>
              <span className="font-mono font-medium text-[#2D3436] dark:text-slate-200">
                {formatDateTimeVi(earliestFeedbackAt)}
              </span>
            </div>
          )}

          {showLatestFeedbackAt && latestFeedbackAt && (
            <div className="flex items-center justify-between py-2 gap-2">
              <span className="text-slate-500 dark:text-slate-400">Phản hồi gần nhất:</span>
              <span className="font-mono font-medium text-[#2D3436] dark:text-slate-200">
                {formatDateTimeVi(latestFeedbackAt)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between py-2 gap-2">
            <span className="text-slate-500 dark:text-slate-400">Kích hoạt vé:</span>
            <span className="font-mono font-semibold text-[#2D3436] dark:text-slate-200">
              {formatDateTimeVi(report.createdAt)}
            </span>
          </div>

          {isReportClosed && report.resolvedAt && (
            <div className="flex items-center justify-between py-2 gap-2">
              <span className="text-slate-500 dark:text-slate-400">Hoàn tất xử lý:</span>
              <span className="font-mono font-semibold text-[#5B8267] dark:text-[#7ba989]">
                {formatDateTimeVi(report.resolvedAt)}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
