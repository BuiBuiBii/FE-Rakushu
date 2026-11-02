"use client";

import React, { useState, useEffect } from "react";
import { CheckCircle2, XCircle, Keyboard, Eraser, Flag } from "lucide-react";
import { SrsQuizQuestion } from "@/types/srs";
import { cn } from "@/lib/utils";
import { LearnerReportModal } from "@/components/watch/learner-report-modal";

interface QuizQuestionCardProps {
  question: SrsQuizQuestion;
  selectedOptionId: string | null;
  isAnswered: boolean;
  onSelectOption: (optionId: string) => void;
}

export function QuizQuestionCard({
  question,
  selectedOptionId,
  isAnswered,
  onSelectOption,
}: QuizQuestionCardProps) {
  const [isReportOpen, setIsReportOpen] = useState(false);

  // Tự động đóng modal khi chuyển sang câu hỏi khác
  useEffect(() => {
    setIsReportOpen(false);
  }, [question.id]);

  const rawType = (question.questionType || "").toUpperCase();
  const isTypeReading = rawType.includes("TYPE_READING");
  const isTypeMeaning = rawType.includes("TYPE_MEANING");
  const isTypingQuestion =
    isTypeReading ||
    isTypeMeaning ||
    !question.options ||
    question.options.length === 0 ||
    /typing|writing|input|fill|text/i.test(question.questionType || "");

  const questionTypeBadgeLabel = isTypeReading
    ? "Gõ chữ: Cách đọc Hiragana (TYPE_READING)"
    : isTypeMeaning
    ? "Gõ chữ: Nghĩa tiếng Việt (TYPE_MEANING)"
    : isTypingQuestion
    ? "Câu hỏi gõ chữ (Writing)"
    : rawType.includes("FURIGANA_READING")
    ? "Trắc nghiệm: Cách đọc Furigana"
    : rawType.includes("MEANING_TO_WORD")
    ? "Trắc nghiệm: Nghĩa → Từ tiếng Nhật"
    : rawType.includes("WORD_TO_MEANING")
    ? "Trắc nghiệm: Từ tiếng Nhật → Nghĩa"
    : null;

  // Support keyboard shortcuts (1, 2, 3, 4 / A, B, C, D) only for Multiple Choice questions
  useEffect(() => {
    if (isTypingQuestion) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isAnswered) return;
      if (typeof document !== "undefined" && Boolean(document.querySelector('[role="dialog"]'))) {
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

  const letterLabels = ["A", "B", "C", "D"];

  return (
    <div className="rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 lg:p-6 shadow-sm space-y-3.5 sm:space-y-4 flex-1 min-h-[410px] sm:min-h-[430px] lg:min-h-[445px] flex flex-col justify-between">
      <div className="space-y-2.5 sm:space-y-3">
        {/* Category Title & Kanji Focus */}
        <div className="flex items-center justify-between gap-2.5 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold uppercase tracking-wider text-[#5B8267] dark:text-emerald-400 bg-[#5B8267]/10 dark:bg-emerald-950/40 px-3 py-1 rounded-full border border-[#5B8267]/15">
              {question.title}
            </span>
            {questionTypeBadgeLabel && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border",
                  isTypingQuestion
                    ? "bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                )}
              >
                {isTypingQuestion && <Keyboard className="w-3 h-3" />}
                <span>{questionTypeBadgeLabel}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {question.kanjiWord && (
              <div className="flex items-baseline gap-1.5 text-xs text-slate-400">
                <span>Từ khóa:</span>
                <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100 font-japanese">
                  {question.kanjiWord}
                </span>
                {question.reading && !question.kanjiWord.includes(question.reading) && (
                  <span className="text-xs text-slate-500 font-normal font-japanese">
                    ({question.reading})
                  </span>
                )}
              </div>
            )}

            {/* Nút cờ Báo cáo sự cố câu hỏi Quiz */}
            <button
              type="button"
              onClick={() => setIsReportOpen(true)}
              className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer group/flag"
              title="Báo cáo sự cố câu hỏi Quiz này"
              aria-label="Báo cáo sự cố câu hỏi Quiz này"
            >
              <Flag className="w-4 h-4 transition-transform group-hover/flag:scale-110" />
            </button>
          </div>
        </div>

        {/* Main Question Text */}
        <div className="text-base sm:text-[17px] font-bold text-slate-900 dark:text-white leading-relaxed">
          {question.question}
        </div>
      </div>

      {/* Answer Area: Writing Input OR Multiple-Choice Options */}
      {isTypingQuestion ? (
        <div className="space-y-3 pt-2 my-auto">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {isTypeReading
              ? "Nhập cách đọc Hiragana / Furigana của từ vựng:"
              : isTypeMeaning
              ? "Nhập ý nghĩa tiếng Việt của từ vựng:"
              : "Nhập câu trả lời của bạn (Tiếng Nhật hoặc Tiếng Việt):"}
          </label>
          <div className="relative">
            <input
              type="text"
              disabled={isAnswered}
              value={selectedOptionId || ""}
              onChange={(e) => onSelectOption(e.target.value)}
              placeholder={
                isTypeReading
                  ? "Gõ cách đọc (ví dụ: たべる) rồi nhấn Enter..."
                  : isTypeMeaning
                  ? "Gõ nghĩa tiếng Việt tại đây rồi nhấn Enter..."
                  : "Gõ đáp án tại đây rồi nhấn Enter..."
              }
              autoFocus
              className={cn(
                "w-full px-4 py-3.5 pr-11 rounded-2xl border text-base font-bold font-japanese transition-all focus:outline-none",
                selectedOptionId && selectedOptionId.trim().length > 0
                  ? "border-[#5B8267] bg-[#5B8267]/5 dark:bg-[#5B8267]/10 text-slate-900 dark:text-white ring-2 ring-[#5B8267]/20"
                  : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-800 dark:text-slate-100 focus:border-[#5B8267] focus:bg-white dark:focus:bg-slate-900"
              )}
            />
            {selectedOptionId && !isAnswered && (
              <button
                type="button"
                onClick={() => onSelectOption("")}
                title="Xóa nội dung đã gõ"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <Eraser className="w-4 h-4" />
              </button>
            )}
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500">
            Mẹo: Nhập chính xác từ vựng tiếng Nhật (Kanji/Hiragana) hoặc nghĩa tiếng Việt theo yêu cầu đề bài, sau đó nhấn <strong className="text-slate-600 dark:text-slate-300">Enter ↵</strong> để chuyển câu.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:gap-3 pt-1">
          {question.options.map((option, idx) => {
            const isSelected = selectedOptionId === option.id;
            const isCorrect = option.id === question.correctOptionId;

            let optionStyle =
              "border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:bg-slate-100/80 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 hover:border-[#5B8267]/50";

            if (isAnswered) {
              if (isCorrect) {
                optionStyle =
                  "border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 font-bold ring-2 ring-emerald-500/20";
              } else if (isSelected && !isCorrect) {
                optionStyle =
                  "border-rose-400 bg-rose-50/80 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200 ring-2 ring-rose-400/20";
              } else {
                optionStyle =
                  "border-slate-200 dark:border-slate-800/60 opacity-50 bg-slate-50 dark:bg-slate-900 text-slate-400";
              }
            } else if (isSelected) {
              optionStyle =
                "border-[#5B8267] bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-300 font-semibold ring-2 ring-[#5B8267]/20";
            }

            return (
              <button
                key={option.id}
                type="button"
                disabled={isAnswered}
                onClick={() => onSelectOption(option.id)}
                className={cn(
                  "w-full text-left p-3 sm:p-3.5 rounded-xl sm:rounded-2xl border transition-all duration-200 flex items-start gap-3 group relative cursor-pointer select-none",
                  optionStyle
                )}
              >
                {/* Option Index / Letter Badge */}
                <div
                  className={cn(
                    "w-7 h-7 sm:w-7.5 sm:h-7.5 rounded-xl flex items-center justify-center text-xs sm:text-sm font-black shrink-0 transition-colors mt-0.5",
                    isAnswered && isCorrect
                      ? "bg-emerald-500 text-white"
                      : isAnswered && isSelected && !isCorrect
                      ? "bg-rose-500 text-white"
                      : isSelected
                      ? "bg-[#5B8267] text-white"
                      : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 group-hover:border-[#5B8267] group-hover:text-[#5B8267]"
                  )}
                >
                  {letterLabels[idx] || option.id}
                </div>

                {/* Option Text & Subtext */}
                <div className="flex-1 min-w-0 pt-0.5">
                  <div className="text-sm sm:text-[15px] font-bold leading-snug">
                    {option.text}
                  </div>
                  {option.subText && (
                    <div className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 leading-normal">
                      {option.subText}
                    </div>
                  )}
                </div>

                {/* Status Icon */}
                {isAnswered && (
                  <div className="shrink-0 self-center">
                    {isCorrect ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    ) : isSelected ? (
                      <XCircle className="w-5 h-5 text-rose-500" />
                    ) : null}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Modal Báo cáo sự cố câu hỏi Quiz đồng bộ hệ thống */}
      <LearnerReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        targetType="quiz"
        videoId={question.originContext?.videoId || question.originContext?.videoSrc}
        videoTitle={question.originContext?.videoTitle}
        timestampStr={question.originContext?.timestamp}
        quizQuestion={{
          id: question.id,
          title: question.title,
          question: question.question,
          correctAnswer:
            question.options?.find((o) => o.id === question.correctOptionId)?.text ||
            question.reading ||
            question.kanjiWord ||
            undefined,
        }}
      />
    </div>
  );
}
