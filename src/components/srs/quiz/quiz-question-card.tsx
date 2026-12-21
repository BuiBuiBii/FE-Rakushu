"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  CheckCircle2,
  XCircle,
  Keyboard,
  Eraser,
  Flag,
  Languages,
  BookOpen,
  Type,
  TextCursorInput,
  Clapperboard,
  Headphones,
  PenLine,
  ListChecks,
  Check,
} from "lucide-react";
import { SrsQuizQuestion } from "@/types/srs";
import { cn } from "@/lib/utils";
import { LearnerReportModal } from "@/components/watch/learner-report-modal";
import { QuizMediaViewer } from "./quiz-media-viewer";
import {
  CanonicalQuizQuestionType,
  QuestionBadgeTone,
  getQuestionTypeMeta,
  parseQuizPrompt,
} from "./quiz-question-meta";
import { QuizPromptStage } from "./quiz-prompt-stage";

interface QuizQuestionCardProps {
  question: SrsQuizQuestion;
  selectedOptionId: string | null;
  isAnswered: boolean;
  onSelectOption: (optionId: string) => void;
}

const TYPE_ICONS: Record<
  CanonicalQuizQuestionType,
  React.ComponentType<{ className?: string }>
> = {
  WORD_TO_MEANING: Languages,
  KANJI_TO_READING: BookOpen,
  READING_TO_KANJI: Type,
  TYPE_READING: Keyboard,
  TEXT_CLOZE: TextCursorInput,
  VIDEO_CLOZE: Clapperboard,
  AUDIO_DICTATION: Headphones,
  TYPE_MEANING: PenLine,
  GENERIC_TYPING: Keyboard,
  GENERIC_MC: ListChecks,
};

const BADGE_TONE_CLASSES: Record<QuestionBadgeTone, string> = {
  sage: "bg-[#5B8267]/10 text-[#3B5E46] dark:bg-emerald-950/50 dark:text-emerald-300 border-[#5B8267]/25 dark:border-emerald-800/60",
  indigo:
    "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-800/60",
  violet:
    "bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300 border-violet-200/80 dark:border-violet-800/60",
  amber:
    "bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60",
  teal: "bg-teal-50 text-teal-800 dark:bg-teal-950/50 dark:text-teal-300 border-teal-200/80 dark:border-teal-800/60",
  sky: "bg-sky-50 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300 border-sky-200/80 dark:border-sky-800/60",
  slate:
    "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700",
};

export function QuizQuestionCard({
  question,
  selectedOptionId,
  isAnswered,
  onSelectOption,
}: QuizQuestionCardProps) {
  const [isReportOpen, setIsReportOpen] = useState(false);
  const cardScrollRef = React.useRef<HTMLDivElement | null>(null);

  // Tự động đóng modal và cuộn về đầu khi chuyển sang câu hỏi khác
  useEffect(() => {
    setIsReportOpen(false);
    if (cardScrollRef.current) {
      cardScrollRef.current.scrollTop = 0;
    }
  }, [question.id]);

  const typeMeta = useMemo(() => getQuestionTypeMeta(question), [question]);
  const canonicalType = typeMeta.code;
  const isTypingQuestion = typeMeta.isTyping;
  const TypeIcon = TYPE_ICONS[canonicalType];

  const parsedPrompt = useMemo(
    () => parseQuizPrompt(question, canonicalType),
    [question, canonicalType]
  );

  // Văn bản phương án đang chọn để hiển thị thử trực tiếp trong chỗ trống Cloze
  const activeClozePreviewText = useMemo(() => {
    if (!typeMeta.isCloze) return null;
    const lookupId = isAnswered
      ? question.correctOptionId || selectedOptionId
      : selectedOptionId;
    if (!lookupId) return null;
    return question.options.find((opt) => opt.id === lookupId)?.text || null;
  }, [typeMeta.isCloze, isAnswered, question.correctOptionId, question.options, selectedOptionId]);

  // Chọn bố cục 2x2 cho các đáp án tiếng Nhật ngắn gọn; 1 cột cho câu giải nghĩa dài
  const useTwoColumnOptions = useMemo(() => {
    if (isTypingQuestion || !typeMeta.isJapaneseOptions) return false;
    if (question.options.length !== 4) return false;
    const maxLen = question.options.reduce(
      (max, opt) => Math.max(max, (opt.text || "").trim().length),
      0
    );
    return maxLen <= 28;
  }, [isTypingQuestion, typeMeta.isJapaneseOptions, question.options]);

  // Phím tắt 1~4 / A~D cho câu hỏi trắc nghiệm nhiều lựa chọn
  useEffect(() => {
    if (isTypingQuestion) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isAnswered) return;
      if (
        typeof document !== "undefined" &&
        Boolean(document.querySelector('[role="dialog"]'))
      ) {
        return;
      }
      const target = e.target as HTMLElement | null;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable
      ) {
        return;
      }

      const keyMap: Record<string, number> = {
        "1": 0,
        "2": 1,
        "3": 2,
        "4": 3,
        a: 0,
        b: 1,
        c: 2,
        d: 3,
        A: 0,
        B: 1,
        C: 2,
        D: 3,
      };

      if (keyMap[e.key] !== undefined) {
        const option = question.options[keyMap[e.key]];
        if (option) {
          onSelectOption(option.id);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAnswered, isTypingQuestion, onSelectOption, question.options]);

  const hasRenderableMedia = Boolean(
    question.videoUrl ||
      question.audioUrl ||
      question.imageUrl ||
      (question.mediaType === "VIDEO" && question.originContext?.videoSrc)
  );

  // Tuyệt đối không truyền nghĩa tiếng Việt (từ ngoặc 「...」 của AUDIO_DICTATION) vào TTS tiếng Nhật
  const safeAudioFallbackText =
    canonicalType === "AUDIO_DICTATION"
      ? isAnswered
        ? question.kanjiWord || question.reading || undefined
        : undefined
      : parsedPrompt.focusToken || question.kanjiWord || question.originContext?.savedText;

  const mediaElement = hasRenderableMedia ? (
    <QuizMediaViewer
      key={question.id}
      type={question.mediaType || question.questionType}
      audioUrl={question.audioUrl}
      audioText={safeAudioFallbackText}
      imageUrl={question.imageUrl}
      imageCaption={
        question.mediaMetadata?.videoTitle ||
        question.originContext?.videoTitle ||
        parsedPrompt.focusToken ||
        undefined
      }
      videoId={
        question.mediaMetadata?.videoId ||
        (question.mediaMetadata as any)?.video_id ||
        question.originContext?.videoId
      }
      videoUrl={question.videoUrl || question.originContext?.videoSrc}
      videoThumbnail={question.originContext?.videoThumbnail}
      videoTitle={
        question.mediaMetadata?.videoTitle ||
        (question.mediaMetadata as any)?.video_title ||
        question.originContext?.videoTitle ||
        (question.mediaType === "AUDIO"
          ? "Audio hội thoại bài học"
          : "Video ngữ cảnh bài học")
      }
      timestamp={question.originContext?.timestamp}
      startTime={
        question.startTimeSeconds ??
        question.mediaMetadata?.startTime ??
        (question.mediaMetadata as any)?.start_time ??
        question.originContext?.startTimeSeconds
      }
      endTime={
        question.endTimeSeconds ??
        question.mediaMetadata?.endTime ??
        (question.mediaMetadata as any)?.end_time ??
        question.originContext?.endTimeSeconds
      }
      seamless={canonicalType === "VIDEO_CLOZE"}
    />
  ) : null;

  const letterLabels = ["A", "B", "C", "D"];

  // Cấu hình nhãn và placeholder cho 3 dạng gõ chữ
  const typingMeta = useMemo(() => {
    if (canonicalType === "TYPE_READING") {
      return {
        label: "Nhập cách đọc Hiragana",
        modeChip: "Hiragana / かな",
        placeholder: "Gõ cách đọc Hiragana (ví dụ: ばあいによっては)...",
        hint: "Hỗ trợ bộ gõ tiếng Nhật (IME) · Nhấn Enter sau khi chốt chữ để tiếp tục",
        useJapaneseFont: true,
      };
    }
    if (canonicalType === "AUDIO_DICTATION") {
      return {
        label: "Gõ lại từ tiếng Nhật bạn nghe được",
        modeChip: "Kanji / Hiragana",
        placeholder: "Gõ từ vựng nghe được (Kanji hoặc Hiragana)...",
        hint: "Có thể bật tốc độ 0.75x hoặc bấm nghe lại nếu chưa nghe rõ âm cuối",
        useJapaneseFont: true,
      };
    }
    if (canonicalType === "TYPE_MEANING") {
      return {
        label: "Nhập nghĩa tiếng Việt của từ vựng",
        modeChip: "Tiếng Việt",
        placeholder: "Gõ nghĩa tiếng Việt tại đây...",
        hint: "Nhập ngắn gọn, rõ ý rồi nhấn Enter để tiếp tục",
        useJapaneseFont: false,
      };
    }
    return {
      label: "Nhập câu trả lời chính xác",
      modeChip: "Gõ đáp án",
      placeholder: "Gõ đáp án của bạn tại đây...",
      hint: "Hỗ trợ bộ gõ tiếng Nhật (IME) và tiếng Việt · Nhấn Enter để tiếp tục",
      useJapaneseFont: true,
    };
  }, [canonicalType]);

  return (
    <div className="relative rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex-1 min-h-[460px] lg:min-h-0 lg:h-full flex flex-col overflow-hidden">
      {/* Header Bar cố định: Số câu + Dạng câu hỏi rõ ràng + Nút báo lỗi */}
      <div className="shrink-0 w-full px-4 py-3 sm:px-5 sm:py-3.5 border-b border-slate-100 dark:border-slate-800/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs z-10">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#5B8267] dark:text-[#b5dec0] bg-[#5B8267]/10 dark:bg-[#5B8267]/25 border border-[#5B8267]/20 dark:border-[#7da78c]/45 shrink-0">
              {question.title}
            </span>

            <span
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold border min-w-0",
                BADGE_TONE_CLASSES[typeMeta.tone]
              )}
              title={typeMeta.actionHint}
            >
              <TypeIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{typeMeta.label}</span>
            </span>
          </div>

          {question.bankQuestionId && (
            <button
              type="button"
              onClick={() => setIsReportOpen(true)}
              className="p-2 rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/50"
              title="Báo cáo sự cố câu hỏi Quiz này"
              aria-label="Báo cáo sự cố câu hỏi Quiz này"
            >
              <Flag className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Khu vực nội dung cuộn mượt: Prompt Stage + Answer Area */}
      <div className="flex-1 min-h-0 p-1 sm:p-1.5 pr-1.5 sm:pr-2">
        <div
          ref={cardScrollRef}
          className="h-full overflow-y-auto overflow-x-hidden px-3.5 sm:px-5 py-4 sm:py-5 scrollbar-thin"
        >
          <div className="min-h-full w-full max-w-2xl mx-auto flex flex-col justify-center gap-4 sm:gap-5">
            {/* 1. VÙNG ĐỀ BÀI & NGỮ CẢNH THEO TỪNG DẠNG */}
            <QuizPromptStage
              parsed={parsedPrompt}
              selectedChoiceText={activeClozePreviewText}
              isAnswered={isAnswered}
              revealedReading={isAnswered ? question.reading : null}
              mediaNode={mediaElement}
            />

            {/* 2. VÙNG TRẢ LỜI: GÕ CHỮ HOẶC TRẮC NGHIỆM */}
            {isTypingQuestion ? (
              <div className="w-full pt-1 pb-1 space-y-2.5">
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <label
                    htmlFor={`quiz-typing-input-${question.id}`}
                    className="text-xs font-bold text-slate-600 dark:text-slate-300"
                  >
                    {typingMeta.label}
                  </label>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                    <Keyboard className="w-3 h-3 text-[#5B8267] dark:text-[#a3c4ad]" />
                    <span>{typingMeta.modeChip}</span>
                  </span>
                </div>

                <div className="relative">
                  <input
                    id={`quiz-typing-input-${question.id}`}
                    type="text"
                    disabled={isAnswered}
                    value={selectedOptionId || ""}
                    onChange={(e) => onSelectOption(e.target.value)}
                    placeholder={typingMeta.placeholder}
                    autoFocus
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    className={cn(
                      "w-full min-h-[54px] px-4 py-3 pr-11 rounded-2xl border-2 transition-colors duration-200 focus:outline-none text-center shadow-2xs",
                      typingMeta.useJapaneseFont
                        ? "font-japanese text-lg sm:text-xl font-bold tracking-wide"
                        : "text-sm sm:text-base font-bold",
                      selectedOptionId && selectedOptionId.trim().length > 0
                        ? "border-[#5B8267] bg-[#5B8267]/[0.05] dark:bg-[#5B8267]/10 text-slate-900 dark:text-white ring-2 ring-[#5B8267]/15"
                        : "border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:font-sans placeholder:text-sm placeholder:font-medium focus:border-[#5B8267] focus:bg-white dark:focus:bg-slate-900"
                    )}
                  />
                  {selectedOptionId && !isAnswered && (
                    <button
                      type="button"
                      onClick={() => onSelectOption("")}
                      title="Xóa nội dung đã gõ"
                      aria-label="Xóa nội dung đã gõ"
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      <Eraser className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 text-center">
                  {typingMeta.hint}
                </p>
              </div>
            ) : (
              <div className="space-y-2 pt-0.5">
                <div
                  className={cn(
                    "grid gap-2.5",
                    useTwoColumnOptions
                      ? "grid-cols-1 sm:grid-cols-2 sm:gap-3"
                      : "grid-cols-1"
                  )}
                >
                  {question.options.map((option, idx) => {
                    const isSelected = selectedOptionId === option.id;
                    const isCorrect = option.id === question.correctOptionId;

                    let optionStyle =
                      "border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800/80 text-slate-800 dark:text-slate-100 hover:border-[#5B8267]/60";

                    if (isAnswered) {
                      if (isCorrect) {
                        optionStyle =
                          "border-[#5B8267] dark:border-[#7da78c] bg-[#f3f7f4]/85 dark:bg-[#5B8267]/25 text-[#27372e] dark:text-[#e2ede5] ring-2 ring-[#5B8267]/20 dark:ring-[#a3c4ad]/30";
                      } else if (isSelected && !isCorrect) {
                        optionStyle =
                          "border-rose-400 bg-rose-50/85 dark:bg-rose-950/50 text-rose-950 dark:text-rose-100 ring-2 ring-rose-400/20";
                      } else {
                        optionStyle =
                          "border-slate-200 dark:border-slate-800/60 opacity-50 bg-slate-50 dark:bg-slate-900 text-slate-400";
                      }
                    } else if (isSelected) {
                      optionStyle =
                        "border-[#5B8267] dark:border-[#7da78c] bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#27372e] dark:text-[#b5dec0] ring-2 ring-[#5B8267]/20 dark:ring-[#a3c4ad]/30";
                    }

                    return (
                      <button
                        key={`${question.id}-${option.id}`}
                        type="button"
                        disabled={isAnswered}
                        onClick={() => onSelectOption(option.id)}
                        className={cn(
                          "w-full text-left rounded-xl sm:rounded-2xl border transition-colors duration-200 flex gap-3 group relative cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B8267]/60",
                          useTwoColumnOptions
                            ? "px-3.5 py-3.5 sm:px-4 sm:py-4 items-center min-h-[58px]"
                            : "px-3.5 py-3 sm:px-4 sm:py-3.5 items-start min-h-[52px]",
                          optionStyle
                        )}
                      >
                        {/* Letter Keycap */}
                        <div
                          className={cn(
                            "w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center text-xs sm:text-sm font-black shrink-0 transition-colors",
                            !useTwoColumnOptions && "mt-0.5",
                            isAnswered && isCorrect
                              ? "bg-[#5B8267] text-white"
                              : isAnswered && isSelected && !isCorrect
                              ? "bg-rose-500 text-white"
                              : isSelected
                              ? "bg-[#5B8267] text-white"
                              : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/90 dark:border-slate-700 group-hover:border-[#5B8267] group-hover:text-[#5B8267] dark:group-hover:text-[#b5dec0]"
                          )}
                        >
                          {letterLabels[idx] || option.id}
                        </div>

                        {/* Option Content */}
                        <div className="flex-1 min-w-0">
                          <div
                            className={cn(
                              "leading-snug break-words",
                              typeMeta.isJapaneseOptions
                                ? "font-japanese text-base sm:text-[17px] font-bold tracking-wide"
                                : "text-sm sm:text-[15px] font-semibold"
                            )}
                          >
                            {option.text}
                          </div>
                          {option.subText && (
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-normal">
                              {option.subText}
                            </div>
                          )}
                        </div>

                        {/* Selection / Result Indicator */}
                        {isAnswered ? (
                          <div className="shrink-0 self-center">
                            {isCorrect ? (
                              <CheckCircle2 className="w-5 h-5 text-[#5B8267] dark:text-[#a3c4ad]" />
                            ) : isSelected ? (
                              <XCircle className="w-5 h-5 text-rose-500" />
                            ) : null}
                          </div>
                        ) : isSelected ? (
                          <div className="shrink-0 self-center w-5 h-5 rounded-full bg-[#5B8267] text-white flex items-center justify-center">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </div>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal Báo cáo sự cố câu hỏi Quiz đồng bộ hệ thống */}
      {question.bankQuestionId && (
        <LearnerReportModal
          isOpen={isReportOpen}
          onClose={() => setIsReportOpen(false)}
          targetType="quiz"
          videoId={question.originContext?.videoId || question.originContext?.videoSrc}
          videoTitle={question.originContext?.videoTitle}
          timestampStr={question.originContext?.timestamp}
          quizQuestion={{
            bankQuestionId: question.bankQuestionId,
            title: question.title,
            question: question.question,
            correctAnswer:
              question.options?.find((o) => o.id === question.correctOptionId)?.text ||
              (isAnswered ? question.reading || question.kanjiWord : undefined) ||
              undefined,
          }}
        />
      )}
    </div>
  );
}
