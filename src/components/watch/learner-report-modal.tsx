"use client";

import React, { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import { Flag, X, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";
import { loadReportsFromStorage, saveReportsToStorage } from "@/services/curator-reports-mock-data";
import { SubtitleReport } from "@/types/curator";

export interface ReportReasonOption {
  id: string; // Category code gửi lên Backend
  label: string; // Tên lỗi hiển thị tiếng Việt
  targetType: "KnowledgeMeaning" | "LearningUnit" | "BankQuestion" | "Video";
}

/**
 * 2. Lỗi thẻ Flashcard theo đúng đặc tả hệ thống
 */
export const FLASHCARD_REPORT_REASONS: ReportReasonOption[] = [
  {
    id: "UnclearMeaning",
    label: "Nghĩa tiếng Việt hoặc phiên âm sai",
    targetType: "KnowledgeMeaning",
  },
  {
    id: "CutoffContext",
    label: "Clip minh họa bị cắt cụt câu",
    targetType: "LearningUnit",
  },
  {
    id: "Other",
    label: "Vấn đề khác",
    targetType: "KnowledgeMeaning",
  },
];

/**
 * 3. Lỗi bài Quiz SRS theo đúng đặc tả hệ thống
 */
export const QUIZ_REPORT_REASONS: ReportReasonOption[] = [
  {
    id: "WrongAnswerKey",
    label: "Chấm sai đáp án đúng",
    targetType: "BankQuestion",
  },
  {
    id: "TypingEvaluationError",
    label: "Lỗi gõ từ (chấm sai quy tắc)",
    targetType: "BankQuestion",
  },
  {
    id: "DuplicateOptions",
    label: "Lựa chọn trắc nghiệm bị trùng lặp",
    targetType: "BankQuestion",
  },
  {
    id: "TypoOrFormatError",
    label: "Sai chính tả câu hỏi/đáp án",
    targetType: "BankQuestion",
  },
  {
    id: "ConfusingUsage",
    label: "Giải thích đáp án sai",
    targetType: "BankQuestion",
  },
  {
    id: "Other",
    label: "Vấn đề khác",
    targetType: "BankQuestion",
  },
];

/**
 * 1. Lỗi trình phát Video
 */
export const VIDEO_REPORT_REASONS: ReportReasonOption[] = [
  {
    id: "IncorrectMatching",
    label: "Gán nhầm từ vựng / matching sai",
    targetType: "LearningUnit",
  },
  {
    id: "OutOfVocabulary",
    label: "Thiếu từ mới / thuật ngữ (OOV)",
    targetType: "LearningUnit",
  },
  {
    id: "CutoffContext",
    label: "Lệch mốc thời gian / cắt lẹm câu",
    targetType: "LearningUnit",
  },
  {
    id: "TypoOrFormatError",
    label: "Lời thoại Nhật hoặc phụ đề dịch sai",
    targetType: "LearningUnit",
  },
  {
    id: "Other",
    label: "Vấn đề khác",
    targetType: "LearningUnit",
  },
];

export interface LearnerReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetType: "video" | "learning_unit" | "flashcard" | "quiz";
  videoId?: string;
  videoTitle?: string;
  currentTime?: number;
  timestampStr?: string;
  learningUnit?: {
    id?: string;
    expression?: string;
    meaning?: string;
  };
  flashcard?: {
    id?: string;
    word?: string;
    reading?: string;
    meaning?: string;
    sentenceJp?: string;
    sentenceVi?: string;
  };
  quizQuestion?: {
    id?: string;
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
}

export function LearnerReportModal({
  isOpen,
  onClose,
  targetType,
  videoId,
  videoTitle,
  currentTime,
  timestampStr,
  learningUnit,
  flashcard,
  quizQuestion,
  onSubmitReport,
}: LearnerReportModalProps) {
  const reasonList = useMemo(() => {
    if (targetType === "flashcard") return FLASHCARD_REPORT_REASONS;
    if (targetType === "quiz") return QUIZ_REPORT_REASONS;
    return VIDEO_REPORT_REASONS;
  }, [targetType]);

  const [selectedReason, setSelectedReason] = useState<string>(
    reasonList[0]?.id || "UnclearMeaning"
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const currentOption = reasonList.find((r) => r.id === selectedReason);
    const chosenTargetType =
      currentOption?.targetType ||
      (targetType === "flashcard"
        ? "KnowledgeMeaning"
        : targetType === "quiz"
        ? "BankQuestion"
        : "LearningUnit");

    onSubmitReport?.({
      category: selectedReason,
      targetType: chosenTargetType,
      feedbackText: feedbackText.trim(),
      reasonLabel: currentOption?.label || selectedReason,
    });

    // Lưu vào mock storage của Curator để xuất hiện đồng bộ trong dashboard /curator/reports
    try {
      const newReport: SubtitleReport = {
        id: `rep-${Date.now()}`,
        videoId: videoId || "srs-review",
        videoTitle: videoTitle || flashcard?.word || quizQuestion?.title || "Báo cáo người học",
        videoThumbnail: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=400&auto=format&fit=crop&q=80",
        videoDurationFormatted: "00:00",
        videoTimestamp: currentTime || 0,
        timestampFormatted: timestampStr || "00:00",
        targetToken: flashcard?.word || learningUnit?.expression || quizQuestion?.question || "Nội dung",
        originalSubtitleJp: flashcard?.sentenceJp || learningUnit?.expression || "",
        originalSubtitleVn: flashcard?.sentenceVi || flashcard?.meaning || learningUnit?.meaning || "",
        suggestedCorrectionVn: "",
        reportedReason: feedbackText.trim() || currentOption?.label || "Báo cáo lỗi người học",
        reportCategory: (selectedReason === "CutoffContext"
          ? "timing_mismatch"
          : selectedReason === "UnclearMeaning" || selectedReason === "WrongAnswerKey"
          ? "mistranslation"
          : "other") as any,
        priority: "medium",
        status: "pending",
        reporterName: "Học viên",
        reporterLevel: "Học viên",
        reporterAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Learner",
        upvotesCount: 1,
        createdAt: new Date().toISOString(),
      };
      const all = loadReportsFromStorage();
      saveReportsToStorage([newReport, ...all]);
    } catch {
      // Safe fallback
    }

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

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[99999] w-screen h-screen flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[90vh] bg-white dark:bg-[#121920] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-150 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#151f28] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <Flag className="w-4 h-4 fill-current" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                {targetType === "flashcard"
                  ? "Báo cáo lỗi Thẻ Flashcard"
                  : targetType === "quiz"
                  ? "Báo cáo sự cố Câu hỏi Quiz"
                  : targetType === "learning_unit"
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
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden text-xs">
            {/* Scrollable Content Area */}
            <div className="flex-1 overflow-y-auto px-5 py-3.5 space-y-3 text-xs scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-700">
              {/* Target Context Summary Box */}
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#18232f] border border-slate-200/80 dark:border-slate-800 space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                  <span>Nội dung phản ánh</span>
                  {timestampStr && (
                    <span className="font-mono text-slate-500 font-semibold">
                      Mốc: {timestampStr}
                    </span>
                  )}
                </div>
                {targetType === "flashcard" && flashcard ? (
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-japanese text-sm font-bold text-slate-900 dark:text-white">
                        {flashcard.word}
                      </span>
                      {flashcard.reading && flashcard.reading !== flashcard.word && (
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          [{flashcard.reading}]
                        </span>
                      )}
                    </div>
                    {flashcard.meaning && (
                      <p className="text-slate-600 dark:text-slate-300 text-xs line-clamp-1 font-medium">
                        {flashcard.meaning}
                      </p>
                    )}
                    {flashcard.sentenceJp && (
                      <p className="text-slate-400 dark:text-slate-500 text-[10.5px] italic line-clamp-1 border-t border-slate-200/60 dark:border-slate-800/60 pt-1 mt-0.5">
                        &ldquo;{flashcard.sentenceJp}&rdquo;
                      </p>
                    )}
                  </div>
                ) : targetType === "quiz" && quizQuestion ? (
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white line-clamp-2">
                      {quizQuestion.question || quizQuestion.title}
                    </span>
                    {quizQuestion.correctAnswer && (
                      <span className="text-[10.5px] text-emerald-600 dark:text-emerald-400 font-medium block">
                        Đáp án đúng: {quizQuestion.correctAnswer}
                      </span>
                    )}
                  </div>
                ) : targetType === "learning_unit" && learningUnit ? (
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
