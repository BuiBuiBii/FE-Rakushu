"use client";

import React, { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import { Flag, X, CheckCircle2, Info, User } from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";
import { curationApi } from "@/api/curation.api";
import { TargetType } from "@/types/curation";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  CharRangeValue,
  OovCharRangeSelector,
} from "./oov-char-range-selector";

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
    id: "Oov",
    label: "Thiếu từ vựng / Từ mới (OOV)",
    targetType: "TranscriptSegment",
  },
  {
    id: "WrongSpeaker",
    label: "Gắn sai nhân vật",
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
    id: "Oov",
    label: "Thiếu từ vựng / Từ mới (OOV)",
    targetType: "TranscriptSegment",
  },
  {
    id: "WrongSpeaker",
    label: "Gắn sai nhân vật",
    targetType: "TranscriptSegment",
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

/**
 * 4. Yêu cầu đánh giá lại bài luyện Shadowing (ShadowingAttempt)
 */
export const SHADOWING_REPORT_REASONS: ReportReasonOption[] = [
  {
    id: "ShadowingReevaluation",
    label: "Yêu cầu Curator đánh giá lại phát âm & ngữ điệu",
    targetType: "ShadowingAttempt",
  },
];

const SHADOWING_QUICK_NOTES = [
  "AI nhận diện sai phát âm của một số câu",
  "Điểm ngữ điệu (Pitch) chưa phản ánh đúng thực tế",
  "Ghi âm rõ nhưng hệ thống chấm điểm thấp bất thường",
];

export interface ReportModalSpeakerInfo {
  id?: string | null;
  speakerLabel?: string | null;
  name?: string | null;
  japaneseName?: string | null;
  themeColor?: string | null;
  avatarUrl?: string | null;
}

export interface ReportModalSpeakerOption {
  id?: string | null;
  name?: string | null;
  japaneseName?: string | null;
  themeColor?: string | null;
  avatarUrl?: string | null;
}

export interface LearnerReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetType: "video" | "learning_unit" | "quiz" | "shadowing_attempt";
  defaultCategory?: string;
  videoId?: string;
  videoTitle?: string;
  isCurated?: boolean;
  segmentId?: string;
  sentenceJp?: string;
  subtitleVn?: string;
  currentTime?: number;
  timestampStr?: string;
  speaker?: ReportModalSpeakerInfo | null;
  availableSpeakers?: ReportModalSpeakerOption[];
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
  shadowingAttempt?: {
    attemptId: string;
    sessionId?: string;
    materialName?: string;
    roleName?: string | null;
    overallScore?: number | null;
    accuracyScore?: number | null;
    pitchScore?: number | null;
  };
  onSubmitReport?: (payload: {
    category: string;
    targetType: string;
    feedbackText: string;
    reasonLabel: string;
    startCharIndex?: number;
    endCharIndex?: number;
  }) => void;
  onSubmitSuccess?: () => void;
}

export function LearnerReportModal({
  isOpen,
  onClose,
  targetType,
  defaultCategory,
  videoId,
  videoTitle,
  isCurated,
  segmentId,
  sentenceJp,
  subtitleVn,
  currentTime,
  timestampStr,
  speaker,
  availableSpeakers,
  learningUnit,
  quizQuestion,
  shadowingAttempt,
  onSubmitReport,
  onSubmitSuccess,
}: LearnerReportModalProps) {
  const canReportOov = Boolean(
    sentenceJp && sentenceJp.trim().length > 0 && (segmentId || learningUnit?.segmentId)
  );

  const reasonList = useMemo(() => {
    if (targetType === "quiz") return QUIZ_REPORT_REASONS;
    if (targetType === "shadowing_attempt") return SHADOWING_REPORT_REASONS;
    const baseList =
      targetType === "learning_unit"
        ? LEARNING_UNIT_REPORT_REASONS
        : SEGMENT_REPORT_REASONS;
    return canReportOov ? baseList : baseList.filter((r) => r.id !== "Oov");
  }, [targetType, canReportOov]);

  const resolveInitialReason = () => {
    if (defaultCategory && reasonList.some((r) => r.id === defaultCategory)) {
      return defaultCategory;
    }
    return reasonList[0]?.id || "AudioVideoSync";
  };

  const [selectedReason, setSelectedReason] = useState<string>(
    resolveInitialReason
  );
  const [oovRange, setOovRange] = useState<CharRangeValue | null>(null);
  const [feedbackText, setFeedbackText] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [isMounted, setIsMounted] = useState<boolean>(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (reasonList.length > 0) {
      if (defaultCategory && reasonList.some((r) => r.id === defaultCategory)) {
        setSelectedReason(defaultCategory);
      } else {
        setSelectedReason(reasonList[0].id);
      }
    }
    setOovRange(null);
  }, [targetType, reasonList, defaultCategory, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setOovRange(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (selectedReason !== "Oov") {
      setOovRange(null);
    }
  }, [selectedReason]);

  if (!isOpen || !isMounted || typeof document === "undefined") return null;

  const isOovSelected = selectedReason === "Oov";
  const isWrongSpeakerSelected = selectedReason === "WrongSpeaker";

  const speakerRawName = speaker?.name?.trim() || "";
  const speakerIsUnassigned =
    !speakerRawName ||
    speakerRawName.toLowerCase() === "chưa gán vai" ||
    speakerRawName.toLowerCase().startsWith("spk_");
  const speakerDisplayLabel = speakerIsUnassigned
    ? speaker?.speakerLabel?.trim()
      ? `Chưa gán vai (${speaker.speakerLabel.trim()})`
      : "Chưa gán vai"
    : speakerRawName;
  const speakerColor = speakerIsUnassigned
    ? "#94a3b8"
    : speaker?.themeColor?.trim() || "#5B8267";

  const suggestedSpeakers = (availableSpeakers || []).filter((sp) => {
    const nm = sp.name?.trim();
    if (!nm || nm.toLowerCase() === "chưa gán vai" || nm.toLowerCase().startsWith("spk_")) {
      return false;
    }
    if (speaker?.id && sp.id && sp.id.toLowerCase() === speaker.id.toLowerCase()) {
      return false;
    }
    if (!speakerIsUnassigned && nm.toLowerCase() === speakerRawName.toLowerCase()) {
      return false;
    }
    return true;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const currentOption = reasonList.find((r) => r.id === selectedReason);
    const chosenTargetType: TargetType =
      currentOption?.targetType ||
      (targetType === "quiz"
        ? "BankQuestion"
        : targetType === "shadowing_attempt"
        ? "ShadowingAttempt"
        : "TranscriptSegment");

    const reasonLabel = currentOption?.label || "Báo cáo nội dung";

    // Xác định targetId tương ứng với TargetType
    let targetId = "";
    if (chosenTargetType === "BankQuestion") {
      targetId = quizQuestion?.bankQuestionId || "";
    } else if (chosenTargetType === "TranscriptSegment") {
      targetId = segmentId || learningUnit?.segmentId || "";
    } else if (chosenTargetType === "LearningUnit") {
      targetId = learningUnit?.id || "";
    } else if (chosenTargetType === "ShadowingAttempt") {
      targetId = shadowingAttempt?.attemptId || "";
    }

    if (!targetId) {
      if (chosenTargetType === "BankQuestion") {
        toast.error("Không tìm thấy mã câu hỏi gốc trong Ngân hàng câu hỏi để gửi báo cáo.");
      } else if (chosenTargetType === "LearningUnit") {
        toast.error("Vui lòng chọn một từ vựng / cụm từ cụ thể để báo cáo lỗi gán từ.");
      } else if (chosenTargetType === "TranscriptSegment") {
        toast.error("Không tìm thấy mã định danh câu thoại (Transcript Segment) tương ứng.");
      } else if (chosenTargetType === "ShadowingAttempt") {
        toast.error("Không tìm thấy mã lượt luyện Shadowing tương ứng.");
      } else {
        toast.error("Không tìm thấy mã định danh của nội dung cần báo cáo.");
      }
      setIsSubmitting(false);
      return;
    }

    if (isOovSelected) {
      const rawSentence = sentenceJp || "";
      if (
        !oovRange ||
        oovRange.startCharIndex < 0 ||
        oovRange.endCharIndex <= oovRange.startCharIndex ||
        oovRange.endCharIndex > rawSentence.length ||
        rawSentence
          .slice(oovRange.startCharIndex, oovRange.endCharIndex)
          .trim().length === 0
      ) {
        toast.error(
          "Vui lòng kéo chọn khoảng ký tự chứa từ mới (OOV) trong câu tiếng Nhật trước khi gửi."
        );
        setIsSubmitting(false);
        return;
      }
    }

    try {
      await curationApi.submitIssue({
        targetType: chosenTargetType,
        targetId,
        category: selectedReason,
        learnerFeedback: feedbackText.trim() || undefined,
        startCharIndex: isOovSelected ? oovRange?.startCharIndex : undefined,
        endCharIndex: isOovSelected ? oovRange?.endCharIndex : undefined,
      });

      setIsSubmitting(false);
      setIsSubmitted(true);
      toast.success("Báo cáo của bạn đã được gửi thành công tới ban kiểm định!", {
        duration: 3500,
      });

      const submittedRange = isOovSelected ? oovRange : null;

      setTimeout(() => {
        setIsSubmitted(false);
        setFeedbackText("");
        setOovRange(null);
        onClose();
        onSubmitReport?.({
          category: selectedReason,
          targetType: chosenTargetType,
          feedbackText,
          reasonLabel,
          startCharIndex: submittedRange?.startCharIndex,
          endCharIndex: submittedRange?.endCharIndex,
        });
        onSubmitSuccess?.();
      }, 1000);
    } catch (err: unknown) {
      setIsSubmitting(false);
      const msg = getApiErrorMessage(err);
      if (
        msg &&
        (msg.toLowerCase().includes("already submitted") ||
          msg.toLowerCase().includes("already been re-evaluated"))
      ) {
        toast.error(
          "Lượt Shadowing này đã được gửi yêu cầu hoặc đã có đánh giá của Curator rồi."
        );
      } else if (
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

  const isShadowingMode = targetType === "shadowing_attempt";

  const modalTitle =
    targetType === "quiz"
      ? "Báo cáo sự cố Câu hỏi Quiz"
      : targetType === "learning_unit"
      ? "Báo cáo sự cố Từ vựng"
      : isShadowingMode
      ? "Yêu cầu Curator đánh giá lại Shadowing"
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
                      : isShadowingMode
                      ? "BÀI LUYỆN SHADOWING MỤC TIÊU"
                      : "CÂU THOẠI & PHỤ ĐỀ MỤC TIÊU"}
                  </span>
                  {timestampStr && (
                    <span className="font-mono text-slate-600 dark:text-slate-300">
                      MỐC: {timestampStr}
                    </span>
                  )}
                </div>

                {isShadowingMode && shadowingAttempt ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-bold text-slate-900 dark:text-white text-xs line-clamp-1">
                        {shadowingAttempt.materialName || "Bài luyện Shadowing"}
                      </span>
                      {shadowingAttempt.roleName && (
                        <span className="px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-[#5B8267]/12 text-[#476852] dark:text-[#84b291] border border-[#5B8267]/25">
                          Vai: {shadowingAttempt.roleName}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-2 tabular-nums">
                      <div className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#121920] border border-slate-200/80 dark:border-slate-800 text-center">
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">Tổng điểm AI</div>
                        <div className="text-xs font-extrabold text-[#5B8267] dark:text-emerald-400">
                          {typeof shadowingAttempt.overallScore === "number"
                            ? `${shadowingAttempt.overallScore.toFixed(1)}đ`
                            : "—"}
                        </div>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#121920] border border-slate-200/80 dark:border-slate-800 text-center">
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">Phát âm</div>
                        <div className="text-xs font-extrabold text-sky-600 dark:text-sky-400">
                          {typeof shadowingAttempt.accuracyScore === "number"
                            ? `${shadowingAttempt.accuracyScore.toFixed(1)}đ`
                            : "—"}
                        </div>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#121920] border border-slate-200/80 dark:border-slate-800 text-center">
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">Ngữ điệu</div>
                        <div className="text-xs font-extrabold text-amber-600 dark:text-amber-400">
                          {typeof shadowingAttempt.pitchScore === "number"
                            ? `${shadowingAttempt.pitchScore.toFixed(1)}đ`
                            : "—"}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : targetType === "quiz" && quizQuestion ? (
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
                  <div className="space-y-1.5">
                    {(speaker !== undefined || isWrongSpeakerSelected) && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                          Nhân vật hiện tại:
                        </span>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10.5px] font-semibold border",
                            speakerIsUnassigned
                              ? "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                              : ""
                          )}
                          style={
                            speakerIsUnassigned
                              ? undefined
                              : {
                                  backgroundColor: `${speakerColor}15`,
                                  color: speakerColor,
                                  borderColor: `${speakerColor}40`,
                                }
                          }
                        >
                          {speaker?.avatarUrl && !speakerIsUnassigned ? (
                            <img
                              src={speaker.avatarUrl}
                              alt={speakerDisplayLabel}
                              className="w-3.5 h-3.5 rounded-full object-cover shrink-0"
                            />
                          ) : (
                            <User className="w-3 h-3 shrink-0" />
                          )}
                          <span>{speakerDisplayLabel}</span>
                          {!speakerIsUnassigned && speaker?.japaneseName && (
                            <span className="font-japanese opacity-80">
                              ({speaker.japaneseName})
                            </span>
                          )}
                        </span>
                      </div>
                    )}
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
              {isShadowingMode ? (
                <div className="space-y-2">
                  <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-sky-50/70 dark:bg-sky-950/25 border border-sky-200/80 dark:border-sky-800/60 text-[11px] text-sky-800 dark:text-sky-200 leading-relaxed">
                    <Info className="w-3.5 h-3.5 text-[#2E90D9] shrink-0 mt-0.5" />
                    <span>
                      Yêu cầu sẽ được gửi trực tiếp tới <strong>Curator</strong> để nghe lại bản ghi âm và thẩm định lại điểm. Mỗi lượt Shadowing chỉ gửi yêu cầu đánh giá lại <strong>tối đa 1 lần</strong>.
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SHADOWING_QUICK_NOTES.map((note) => (
                      <button
                        key={note}
                        type="button"
                        onClick={() =>
                          setFeedbackText((prev) =>
                            prev.trim()
                              ? `${prev.trim()}. ${note}`.slice(0, 500)
                              : note
                          )
                        }
                        className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                      >
                        + {note}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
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
              )}

              {/* Interactive Character-Index Selector when reporting OOV */}
              {isOovSelected && (
                <div className="space-y-2">
                  <OovCharRangeSelector
                    sentenceJp={sentenceJp || ""}
                    value={oovRange}
                    onChange={setOovRange}
                  />
                  {isCurated === false && (
                    <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                      <Info className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#84b291] shrink-0 mt-0.5" />
                      <span>
                        Đây là <strong>video cá nhân</strong>: báo cáo OOV sẽ gửi trực tiếp cho ban biên tập xử lý (không tính vào bảng thống kê ưu tiên OOV chung của video tuyển chọn).
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Quick character suggestion chips when reporting WrongSpeaker */}
              {isWrongSpeakerSelected && (
                <div className="space-y-2 p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/60">
                  <div className="flex items-start gap-2 text-[11px] text-amber-800 dark:text-amber-200 leading-relaxed">
                    <Info className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      Chọn nhanh nhân vật bạn nghĩ là đúng (hoặc mô tả thêm ở ô bên dưới) để Curator kiểm tra và gán lại cho câu thoại này.
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestedSpeakers.map((sp) => {
                      const spName = sp.name?.trim() || "";
                      const note = `Nhân vật đúng phải là: ${spName}${
                        sp.japaneseName ? ` (${sp.japaneseName})` : ""
                      }`;
                      const spColor = sp.themeColor?.trim() || "#5B8267";
                      return (
                        <button
                          key={sp.id || spName}
                          type="button"
                          onClick={() =>
                            setFeedbackText((prev) =>
                              prev.trim()
                                ? `${prev.trim()}. ${note}`.slice(0, 500)
                                : note
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer bg-white dark:bg-[#151f28] hover:bg-amber-100/60 dark:hover:bg-amber-900/30 text-slate-700 dark:text-slate-200 border-amber-200/90 dark:border-amber-800/70"
                        >
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: spColor }}
                          />
                          <span>+ {spName}</span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => {
                        const note = "Cùng 1 người nói nhưng câu này bị tách sang nhân vật khác";
                        setFeedbackText((prev) =>
                          prev.trim()
                            ? `${prev.trim()}. ${note}`.slice(0, 500)
                            : note
                        );
                      }}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-white dark:bg-[#151f28] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                    >
                      + Cùng 1 người nói nhưng bị tách vai
                    </button>
                  </div>
                </div>
              )}

              {/* Description / Suggested Correction */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300 block text-[11px]">
                  {isOovSelected
                    ? "Gợi ý cách đọc / nghĩa của từ mới (tùy chọn):"
                    : isWrongSpeakerSelected
                    ? "Gợi ý nhân vật đúng cho câu thoại này (tùy chọn):"
                    : isShadowingMode
                    ? "Ghi chú cho Curator (câu nào cần nghe kỹ, lý do muốn chấm lại):"
                    : "Chi tiết phản ánh / Đề xuất sửa đổi (tùy chọn):"}
                </label>
                <textarea
                  rows={isShadowingMode ? 3 : 2}
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder={
                    isOovSelected
                      ? "Gợi ý cách đọc (hiragana), nghĩa tiếng Việt hoặc ngữ cảnh dùng của từ mới này..."
                      : isWrongSpeakerSelected
                      ? "Ví dụ: Câu này vẫn là giọng của nhân vật An đang nói tiếp câu trước, không phải Hoàn..."
                      : isShadowingMode
                      ? "Ví dụ: Câu 2 và câu 4 mình đọc rõ nhưng AI chấm dưới 50 điểm, nhờ Curator nghe giúp..."
                      : "Mô tả cụ thể vấn đề hoặc gợi ý bản dịch / cách giải thích đúng hơn..."
                  }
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
