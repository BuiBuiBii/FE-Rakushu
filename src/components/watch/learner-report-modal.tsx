"use client";

import React, { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import { Flag, X, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";
import { curationApi } from "@/api/curation.api";
import { TargetType } from "@/types/curation";
import { getApiErrorMessage } from "@/lib/api-error";

export interface ReportReasonOption {
  id: string; // Category code gửi lên Backend
  label: string; // Tên lỗi hiển thị tiếng Việt
  targetType: TargetType;
}

/**
 * 1. Lỗi cấp độ Câu thoại & Phụ đề (TranscriptSegment)
 * Dành cho khi bấm báo cáo tại dòng phụ đề (không có từ vựng cụ thể)
 */
export const SEGMENT_REPORT_REASONS: ReportReasonOption[] = [
  {
    id: "AudioVideoSync",
    label: "Lệch âm thanh và phụ đề / video",
    targetType: "TranscriptSegment",
  },
  {
    id: "CutoffContext",
    label: "Lệch mốc thời gian / bị cắt cụt câu",
    targetType: "TranscriptSegment",
  },
  {
    id: "GrammarOrTranscriptError",
    label: "Lỗi ngữ pháp / nghe nhầm lời thoại gốc",
    targetType: "TranscriptSegment",
  },
  {
    id: "SubtitleTranslationError",
    label: "Bản dịch tiếng Việt sai nghĩa / phụ đề lỗi",
    targetType: "TranscriptSegment",
  },
];

/**
 * 2. Lỗi cấp độ Từ vựng / Đơn vị học tập (LearningUnit)
 * Dành cho khi người học click vào 1 từ vựng cụ thể (ở phụ đề hoặc tab Ghi chú)
 */
export const LEARNING_UNIT_REPORT_REASONS: ReportReasonOption[] = [
  {
    id: "IncorrectMatching",
    label: "Gán nhầm từ vựng / highlight sai",
    targetType: "LearningUnit",
  },
  {
    id: "SubtitleTranslationError",
    label: "Bản dịch tiếng Việt sai nghĩa / phụ đề lỗi",
    targetType: "TranscriptSegment",
  },
  {
    id: "GrammarOrTranscriptError",
    label: "Lỗi ngữ pháp / nghe nhầm lời thoại gốc",
    targetType: "TranscriptSegment",
  },
  {
    id: "AudioVideoSync",
    label: "Lệch âm thanh và phụ đề / video",
    targetType: "TranscriptSegment",
  },
  {
    id: "CutoffContext",
    label: "Lệch mốc thời gian / bị cắt cụt câu",
    targetType: "TranscriptSegment",
  },
];

// Giữ lại alias để tương thích ngược với các file import VIDEO_REPORT_REASONS
export const VIDEO_REPORT_REASONS = SEGMENT_REPORT_REASONS;

/**
 * 3. Lỗi bài Quiz SRS (BankQuestion) theo đúng đặc tả hệ thống
 */
export const QUIZ_REPORT_REASONS: ReportReasonOption[] = [
  {
    id: "WrongAnswerKey",
    label: "Chấm sai đáp án đúng",
    targetType: "BankQuestion",
  },
  {
    id: "WrongExplanation",
    label: "Giải thích đáp án sai",
    targetType: "BankQuestion",
  },
  {
    id: "DuplicateOptions",
    label: "Lựa chọn trắc nghiệm bị trùng lặp",
    targetType: "BankQuestion",
  },
  {
    id: "TypoOrFormatError",
    label: "Sai chính tả câu hỏi hoặc đáp án",
    targetType: "BankQuestion",
  },
  {
    id: "TypingEvaluationError",
    label: "Lỗi chấm bài tự luận gõ chữ",
    targetType: "BankQuestion",
  },
];

export interface LearnerReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetType: "video" | "learning_unit" | "quiz";
  videoId?: string;
  videoTitle?: string;
  segmentId?: string;
  sentenceJp?: string;
  subtitleVn?: string;
  currentTime?: number;
  timestampStr?: string;
  learningUnit?: {
    id?: string;
    segmentId?: string;
    expression?: string;
    reading?: string;
    meaning?: string;
  };
  quizQuestion?: {
    bankQuestionId?: string;
    title?: string;
    question?: string;
    correctAnswer?: string;
  };
  onSubmitReport?: (payload: {
    category: string;
    targetType: string;
    feedbackText: string;
    reasonLabel: string;
  }) => void;
  onSubmitSuccess?: () => void;
}

export function LearnerReportModal({
  isOpen,
  onClose,
  targetType,
  videoId,
  videoTitle,
  segmentId,
  sentenceJp,
  subtitleVn,
  currentTime,
  timestampStr,
  learningUnit,
  quizQuestion,
  onSubmitReport,
  onSubmitSuccess,
}: LearnerReportModalProps) {
  const reasonList = useMemo(() => {
    if (targetType === "quiz") return QUIZ_REPORT_REASONS;
    if (targetType === "learning_unit") return LEARNING_UNIT_REPORT_REASONS;
    return SEGMENT_REPORT_REASONS;
  }, [targetType]);

  const [selectedReason, setSelectedReason] = useState<string>(
    reasonList[0]?.id || "AudioVideoSync"
  );
  const [feedbackText, setFeedbackText] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [isMounted, setIsMounted] = useState<boolean>(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (reasonList.length > 0) {
      setSelectedReason(reasonList[0].id);
    }
  }, [targetType, reasonList]);

  if (!isOpen || !isMounted || typeof document === "undefined") return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const currentOption = reasonList.find((r) => r.id === selectedReason);
    const chosenTargetType: TargetType =
      currentOption?.targetType ||
      (targetType === "quiz" ? "BankQuestion" : "TranscriptSegment");

    const reasonLabel = currentOption?.label || "Báo cáo nội dung";

    // Xác định targetId tương ứng với TargetType
    let targetId = "";
    if (chosenTargetType === "BankQuestion") {
      targetId = quizQuestion?.bankQuestionId || "";
    } else if (chosenTargetType === "TranscriptSegment") {
      targetId = segmentId || learningUnit?.segmentId || "";
    } else if (chosenTargetType === "LearningUnit") {
      targetId = learningUnit?.id || "";
    }

    if (!targetId) {
      if (chosenTargetType === "BankQuestion") {
        toast.error("Không tìm thấy mã câu hỏi gốc trong Ngân hàng câu hỏi để gửi báo cáo.");
      } else if (chosenTargetType === "LearningUnit") {
        toast.error("Vui lòng chọn một từ vựng / cụm từ cụ thể để báo cáo lỗi gán từ.");
      } else if (chosenTargetType === "TranscriptSegment") {
        toast.error("Không tìm thấy mã định danh câu thoại (Transcript Segment) tương ứng.");
      } else {
        toast.error("Không tìm thấy mã định danh của nội dung cần báo cáo.");
      }
      setIsSubmitting(false);
      return;
    }

    try {
      await curationApi.submitIssue({
        targetType: chosenTargetType,
        targetId,
        category: selectedReason,
        learnerFeedback: feedbackText.trim() || undefined,
      });

      setIsSubmitting(false);
      setIsSubmitted(true);
      toast.success("Báo cáo của bạn đã được gửi thành công tới ban kiểm định!", {
        duration: 3500,
      });

      setTimeout(() => {
        setIsSubmitted(false);
        setFeedbackText("");
        onClose();
        onSubmitReport?.({
          category: selectedReason,
          targetType: chosenTargetType,
          feedbackText,
          reasonLabel,
        });
        onSubmitSuccess?.();
      }, 1000);
    } catch (err: unknown) {
      setIsSubmitting(false);
      const msg = getApiErrorMessage(err);
      if (
        msg &&
        (msg.toLowerCase().includes("already reported") ||
          msg.toLowerCase().includes("đã có") ||
          msg.toLowerCase().includes("trùng"))
      ) {
        toast.error("Bạn đã có một báo cáo đang chờ xử lý cho nội dung này rồi!");
      } else {
        toast.error(msg || "Gửi báo cáo thất bại. Vui lòng thử lại sau.");
      }
    }
  };

  const modalTitle =
    targetType === "quiz"
      ? "Báo cáo sự cố Câu hỏi Quiz"
      : targetType === "learning_unit"
      ? "Báo cáo sự cố Từ vựng"
      : "Báo cáo sự cố Câu thoại & Phụ đề";

  return createPortal(
    <div
      className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200 select-none overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[92vh] flex flex-col bg-white dark:bg-[#121920] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#151f28] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <Flag className="w-4 h-4 fill-current" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-tight">
                {modalTitle}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Góp ý giúp cải thiện chất lượng nội dung học tập
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        {isSubmitted ? (
          <div className="p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Cảm ơn bạn đã đóng góp!
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
                Nội dung phản ánh đã được chuyển đến ban kiểm định ngôn ngữ để rà soát.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 text-xs">
            {/* Scrollable Content Area */}
            <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
              {/* Target Context Summary Box */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <span>
                    {targetType === "quiz"
                      ? "CÂU HỎI SRS MỤC TIÊU"
                      : targetType === "learning_unit"
                      ? "TỪ VỰNG MỤC TIÊU"
                      : "CÂU THOẠI & PHỤ ĐỀ MỤC TIÊU"}
                  </span>
                  {timestampStr && (
                    <span className="font-mono text-slate-600 dark:text-slate-300">
                      MỐC: {timestampStr}
                    </span>
                  )}
                </div>

                {targetType === "quiz" && quizQuestion ? (
                  <div className="space-y-1">
                    <span className="font-japanese font-medium text-slate-900 dark:text-white line-clamp-2">
                      {quizQuestion.question || quizQuestion.title}
                    </span>
                    {quizQuestion.correctAnswer && (
                      <span className="text-[10.5px] text-emerald-600 dark:text-emerald-400 font-medium block">
                        Đáp án đúng: {quizQuestion.correctAnswer}
                      </span>
                    )}
                  </div>
                ) : targetType === "learning_unit" && learningUnit ? (
                  <div className="space-y-1.5">
                    <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5">
                      <span className="font-japanese text-sm font-bold text-slate-900 dark:text-white">
                        {learningUnit.expression}
                      </span>
                      {learningUnit.reading && learningUnit.reading !== learningUnit.expression && (
                        <span className="text-xs text-[#5B8267] font-medium">
                          【{learningUnit.reading}】
                        </span>
                      )}
                      {learningUnit.meaning && (
                        <span className="text-xs text-slate-600 dark:text-slate-400">
                          — {learningUnit.meaning}
                        </span>
                      )}
                    </div>
                    {sentenceJp && (
                      <div className="pt-1.5 border-t border-slate-200/60 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                        <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 mr-1.5">
                          Ngữ cảnh:
                        </span>
                        <span className="font-japanese text-slate-800 dark:text-slate-200 font-medium">
                          {sentenceJp}
                        </span>
                      </div>
                    )}
                  </div>
                ) : sentenceJp ? (
                  <div className="space-y-1">
                    <div className="font-japanese text-xs font-semibold text-slate-900 dark:text-white leading-snug">
                      {sentenceJp}
                    </div>
                    {subtitleVn && (
                      <div className="text-[11.5px] text-[#2E90D9] dark:text-[#58a6ff] leading-normal font-medium">
                        {subtitleVn}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="font-medium text-slate-800 dark:text-slate-200 line-clamp-1">
                    {videoTitle || "Video bài học hiện tại"}
                  </div>
                )}
              </div>

              {/* Select Reason */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 dark:text-slate-300 block text-[11px]">
                  Chọn loại vấn đề:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {reasonList.map((r) => {
                    const isSelected = selectedReason === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setSelectedReason(r.id)}
                        className={cn(
                          "w-full text-left px-3 py-2 rounded-xl border text-[11.5px] font-medium transition-all flex items-center justify-between gap-1.5 cursor-pointer",
                          isSelected
                            ? "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/40 font-semibold shadow-2xs"
                            : "bg-white dark:bg-[#151f28] hover:bg-slate-50 dark:hover:bg-slate-800/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                        )}
                      >
                        <span className="truncate">{r.label}</span>
                        {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Description / Suggested Correction */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300 block text-[11px]">
                  Chi tiết phản ánh / Đề xuất sửa đổi (tùy chọn):
                </label>
                <textarea
                  rows={2}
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
            </div>

            {/* Sticky Action Footer */}
            <div className="shrink-0 px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-[#151f28]/95 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-all cursor-pointer disabled:opacity-60 active:scale-95"
              >
                <span>{isSubmitting ? "Đang gửi..." : "Gửi báo cáo"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
