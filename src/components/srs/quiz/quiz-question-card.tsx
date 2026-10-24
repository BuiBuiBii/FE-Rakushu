"use client";

import React, { useEffect } from "react";
import { CheckCircle2, XCircle, HelpCircle } from "lucide-react";
import { SrsQuizQuestion, QuizOption } from "@/types/srs";
import { cn } from "@/lib/utils";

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
  // Support keyboard shortcuts (1, 2, 3, 4)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isAnswered) return;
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
  }, [isAnswered, onSelectOption, question.options]);

  const letterLabels = ["A", "B", "C", "D"];

  return (
    <div className="rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 lg:p-6 shadow-sm space-y-3.5 sm:space-y-4 flex-1 min-h-[410px] sm:min-h-[430px] lg:min-h-[445px] flex flex-col justify-between">
      <div className="space-y-2.5 sm:space-y-3">
        {/* Category Title & Kanji Focus */}
        <div className="flex items-center justify-between gap-2.5 flex-wrap">
          <span className="text-xs font-bold uppercase tracking-wider text-[#5B8267] dark:text-emerald-400 bg-[#5B8267]/10 dark:bg-emerald-950/40 px-3 py-1 rounded-full border border-[#5B8267]/15">
            {question.title}
          </span>

          {question.kanjiWord && (
            <div className="flex items-baseline gap-1.5 text-xs text-slate-400">
              <span>Từ khóa:</span>
              <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                {question.kanjiWord}
              </span>
              {question.reading && !question.kanjiWord.includes(question.reading) && (
                <span className="text-xs text-slate-500 font-normal">({question.reading})</span>
              )}
            </div>
          )}
        </div>

        {/* Main Question Text */}
        <div className="text-base sm:text-[17px] font-bold text-slate-900 dark:text-white leading-relaxed">
          {question.question}
        </div>
      </div>

      {/* Options List */}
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
                {letterLabels[idx]}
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
    </div>
  );
}
