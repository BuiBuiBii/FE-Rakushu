"use client";

import React, { useState } from "react";
import { Flag, X, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";
import {
  loadReportsFromStorage,
  saveReportsToStorage,
} from "@/services/curator-reports-mock-data";
import { SubtitleReport } from "@/types/curator";

export interface LearnerReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetType?: "video" | "learning_unit";
  videoId?: string;
  videoTitle?: string;
  currentTime?: number;
  timestampStr?: string;
  learningUnit?: {
    id?: string;
    expression?: string;
    meaning?: string;
  };
  onSubmitSuccess?: () => void;
}

export const LEARNER_REPORT_ISSUES = [
  {
    code: "IncorrectMatching",
    category: "wrong_unit_matching",
    label: "Gán nhầm từ vựng hoặc sai ngữ cảnh",
  },
  {
    code: "OutOfVocabulary",
    category: "missing_learning_unit",
    label: "Chưa nhận diện hoặc còn thiếu từ mới",
  },
  {
    code: "CutoffContext",
    category: "timing_mismatch",
    label: "Lệch mốc thời gian hoặc câu bị cắt cụt",
  },
  {
    code: "TypoOrFormatError",
    category: "mistranslation",
    label: "Lời thoại hoặc bản dịch phụ đề chưa chính xác",
  },
];

function formatDisplayTimestamp(sec?: number, str?: string): string {
  if (str && str.trim()) {
    // Nếu str đã có định dạng "00:01:25" hoặc "01:25"
    const parts = str.trim().split(":");
    if (parts.length === 2) return `00:${str.trim()}`;
    return str.trim();
  }
  if (typeof sec === "number" && !isNaN(sec) && sec >= 0) {
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return "00:01:25";
}

export function LearnerReportModal({
  isOpen,
  onClose,
  targetType = "learning_unit",
  videoId,
  videoTitle,
  currentTime,
  timestampStr,
  learningUnit,
  onSubmitSuccess,
}: LearnerReportModalProps) {
  const [selectedIssueCode, setSelectedIssueCode] = useState<string>("IncorrectMatching");
  const [detailText, setDetailText] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);

  if (!isOpen) return null;

  const displayTimestamp = formatDisplayTimestamp(currentTime, timestampStr);
  const displayExpression = learningUnit?.expression || "システム開発";
  const displayMeaning = learningUnit?.meaning || "Phát triển hệ thống";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const selectedIssue =
        LEARNER_REPORT_ISSUES.find((i) => i.code === selectedIssueCode) ||
        LEARNER_REPORT_ISSUES[0];

      const newReport: SubtitleReport = {
        id: `rep-${Date.now()}`,
        videoId: videoId || "v1",
        videoTitle: videoTitle || "Video bài học",
        videoThumbnail:
          "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=60",
        videoDurationFormatted: "05:00",
        videoTimestamp: currentTime || 85,
        timestampFormatted: displayTimestamp,
        targetToken: displayExpression,
        originalSubtitleJp: displayExpression,
        originalSubtitleVn: displayMeaning,
        suggestedCorrectionVn: detailText.trim() || selectedIssue.label,
        reportedReason: detailText.trim() || selectedIssue.label,
        reportCategory: selectedIssue.category as any,
        priority: "medium",
        status: "pending",
        reporterName: "Học viên",
        reporterLevel: "Học viên",
        reporterAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Learner",
        upvotesCount: 1,
        createdAt: new Date().toISOString(),
      };

      const existingReports = loadReportsFromStorage();
      saveReportsToStorage([newReport, ...existingReports]);
    } catch (saveErr) {
      console.warn("Không thể lưu báo cáo vào bộ nhớ:", saveErr);
    }

    setTimeout(() => {
      setIsSubmitting(false);
      setIsSubmitted(true);
      toast.success("Báo cáo của bạn đã được gửi thành công tới ban kiểm định!", {
        duration: 3500,
      });
      setTimeout(() => {
        setIsSubmitted(false);
        setDetailText("");
        onClose();
        onSubmitSuccess?.();
      }, 1000);
    }, 400);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200 select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-[#121920] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28]">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <Flag className="w-4 h-4 fill-current" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
              Báo cáo nội dung bài học
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="Đóng (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        {isSubmitted ? (
          <div className="p-8 text-center flex flex-col items-center justify-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Gửi báo cáo thành công
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed">
                Cảm ơn bạn đã phản hồi. Đội ngũ kiểm định sẽ rà soát và điều chỉnh nội dung sớm nhất.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
            {/* Target Information Box (Đối tượng & Cụm từ) */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#16212b] border border-slate-200/90 dark:border-slate-800 space-y-1.5 text-xs">
              <div className="text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                <span className="text-slate-500 dark:text-slate-400 font-semibold">Đối tượng: </span>
                <span>Câu {displayTimestamp}</span>
              </div>
              <div className="text-slate-800 dark:text-slate-200 leading-relaxed">
                <span className="text-slate-500 dark:text-slate-400 font-semibold">Cụm từ: </span>
                <span className="font-japanese font-bold text-slate-900 dark:text-white">
                  「{displayExpression}」
                </span>
                {displayMeaning && (
                  <span className="text-slate-600 dark:text-slate-400 ml-1.5">
                    ({displayMeaning})
                  </span>
                )}
              </div>
            </div>

            {/* Question & Radio Options */}
            <div className="space-y-2.5">
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                Bạn đang gặp vấn đề gì?
              </label>
              <div className="space-y-2">
                {LEARNER_REPORT_ISSUES.map((issue) => {
                  const isChecked = selectedIssueCode === issue.code;
                  return (
                    <label
                      key={issue.code}
                      onClick={() => setSelectedIssueCode(issue.code)}
                      className={cn(
                        "flex items-center gap-3 px-3.5 py-2.5 rounded-xl border transition-all cursor-pointer select-none",
                        isChecked
                          ? "border-rose-400/80 bg-rose-50/40 dark:bg-rose-950/20 text-slate-900 dark:text-slate-100 shadow-2xs"
                          : "border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300"
                      )}
                    >
                      {/* Custom Radio Circle (•) */}
                      <div
                        className={cn(
                          "w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all",
                          isChecked
                            ? "border-rose-600 bg-rose-600"
                            : "border-slate-400 dark:border-slate-500 bg-transparent"
                        )}
                      >
                        {isChecked && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </div>
                      <span className="text-xs font-medium leading-relaxed">
                        {issue.label}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Detailed Description */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                Mô tả chi tiết (tuỳ chọn):
              </label>
              <textarea
                rows={3}
                value={detailText}
                onChange={(e) => setDetailText(e.target.value)}
                placeholder="Cụm từ này bị bôi đen lẹm sang chữ kế bên ở giây thứ 26..."
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15 resize-none leading-relaxed transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
                maxLength={500}
              />
              <div className="flex justify-end text-[10px] text-slate-400">
                {detailText.length}/500 ký tự
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Huỷ
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 active:scale-[0.98] text-white shadow-xs transition-all cursor-pointer disabled:opacity-60"
              >
                <span>{isSubmitting ? "Đang gửi..." : "Gửi báo cáo"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
