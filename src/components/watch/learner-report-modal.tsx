"use client";

import React, { useState } from "react";
import { Flag, X, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";

export interface LearnerReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetType: "video" | "learning_unit";
  videoId?: string;
  videoTitle?: string;
  currentTime?: number;
  timestampStr?: string;
  learningUnit?: {
    id?: string;
    expression?: string;
    meaning?: string;
  };
}

const REPORT_REASONS = [
  { id: "wrong_unit_matching", label: "Đơn vị học tập gán sai nghĩa hoặc vị trí" },
  { id: "missing_learning_unit", label: "Cần bổ sung thêm từ vựng hoặc đơn vị học tập mới" },
  { id: "wrong_timing", label: "Sai mốc thời gian câu thoại" },
  { id: "wrong_content", label: "Sai nội dung câu tiếng Nhật hoặc bản dịch tiếng Việt" },
  { id: "other", label: "Vấn đề khác" },
];

export function LearnerReportModal({
  isOpen,
  onClose,
  targetType,
  videoTitle,
  timestampStr,
  learningUnit,
}: LearnerReportModalProps) {
  const [selectedReason, setSelectedReason] = useState<string>("wrong_unit_matching");
  const [feedbackText, setFeedbackText] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    setTimeout(() => {
      setIsSubmitting(false);
      setIsSubmitted(true);
      toast.success("Báo cáo của bạn đã được gửi thành công tới ban kiểm định!", {
        duration: 3500,
      });
      setTimeout(() => {
        setIsSubmitted(false);
        setFeedbackText("");
        onClose();
      }, 1400);
    }, 600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200 select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-[#121920] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#151f28]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <Flag className="w-4 h-4 fill-current" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                {targetType === "learning_unit"
                  ? "Báo cáo Đơn vị Học tập"
                  : "Báo cáo Nội dung Bài học"}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Góp ý giúp cải thiện chất lượng nội dung học tập
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="Đóng (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        {isSubmitted ? (
          <div className="p-8 text-center flex flex-col items-center justify-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Gửi báo cáo thành công!
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                Cảm ơn bạn đã phản hồi. Đội ngũ Curator sẽ kiểm định và điều chỉnh nội dung sớm nhất.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
            {/* Target Context Summary Box */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#18232f] border border-slate-200/80 dark:border-slate-800 space-y-1.5">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                <span>Nội dung phản ánh</span>
                {timestampStr && (
                  <span className="font-mono text-slate-500 font-semibold">
                    Mốc: {timestampStr}
                  </span>
                )}
              </div>
              {targetType === "learning_unit" && learningUnit ? (
                <div>
                  <span className="font-japanese text-sm font-bold text-slate-900 dark:text-white">
                    {learningUnit.expression}
                  </span>
                  {learningUnit.meaning && (
                    <span className="text-slate-500 dark:text-slate-400 ml-2">
                      · {learningUnit.meaning}
                    </span>
                  )}
                </div>
              ) : (
                <div className="font-medium text-slate-800 dark:text-slate-200 line-clamp-1">
                  {videoTitle || "Video bài học hiện tại"}
                </div>
              )}
            </div>

            {/* Select Reason */}
            <div className="space-y-2">
              <label className="font-bold text-slate-700 dark:text-slate-300 block text-[11px]">
                Chọn loại vấn đề:
              </label>
              <div className="space-y-1.5">
                {REPORT_REASONS.map((r) => {
                  const isSelected = selectedReason === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setSelectedReason(r.id)}
                      className={cn(
                        "w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-all flex items-center justify-between cursor-pointer",
                        isSelected
                          ? "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/40 font-semibold shadow-2xs"
                          : "bg-white dark:bg-[#151f28] hover:bg-slate-50 dark:hover:bg-slate-800/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                      )}
                    >
                      <span>{r.label}</span>
                      {isSelected && <div className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Description / Suggested Correction */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 dark:text-slate-300 block text-[11px]">
                Chi tiết phản ánh / Đề xuất sửa đổi (tùy chọn):
              </label>
              <textarea
                rows={3}
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder="Mô tả cụ thể vấn đề hoặc gợi ý bản dịch / cách giải thích đúng hơn..."
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15 resize-none leading-relaxed"
                maxLength={500}
              />
              <div className="text-[10px] text-slate-400 text-right">
                {feedbackText.length}/500 ký tự
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-60"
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
