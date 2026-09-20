"use client";

import React from "react";
import {
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  ArrowRight,
  TrendingUp,
  Calendar,
  RotateCcw,
} from "lucide-react";
import { SrsQuizQuestion } from "@/types/srs";

interface AdaptiveFeedbackPanelProps {
  question: SrsQuizQuestion;
  isCorrect: boolean;
  previousRetention: number;
  newRetention: number;
  newIntervalDays: number;
  onNextQuestion: () => void;
  onReplayVideo?: () => void;
  isLastQuestion: boolean;
}

export function AdaptiveFeedbackPanel({
  question,
  isCorrect,
  previousRetention,
  newRetention,
  newIntervalDays,
  onNextQuestion,
  onReplayVideo,
  isLastQuestion,
}: AdaptiveFeedbackPanelProps) {
  const { adaptiveFeedback } = question;
  const retentionDiff = newRetention - previousRetention;

  return (
    <div
      className={`rounded-3xl border p-5 sm:p-6 space-y-5 animate-in fade-in slide-in-from-bottom-3 duration-300 ${
        isCorrect
          ? "border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/40 dark:bg-emerald-950/20"
          : "border-amber-200 dark:border-amber-800/80 bg-amber-50/40 dark:bg-amber-950/20"
      }`}
    >
      {/* 1. Result Title & Adaptive AI Insight */}
      <div className="flex items-start gap-3.5">
        <div
          className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
            isCorrect
              ? "bg-[#5B8267] text-white"
              : "bg-amber-500 text-white"
          }`}
        >
          {isCorrect ? (
            <CheckCircle2 className="w-5 h-5" />
          ) : (
            <AlertCircle className="w-5 h-5" />
          )}
        </div>

        <div className="space-y-1 flex-1">
          <h3
            className={`text-base font-extrabold tracking-tight ${
              isCorrect
                ? "text-emerald-900 dark:text-emerald-300"
                : "text-amber-900 dark:text-amber-300"
            }`}
          >
            {isCorrect ? adaptiveFeedback.correctTitle : "Cần củng cố thêm!"}
          </h3>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-normal">
            {isCorrect
              ? adaptiveFeedback.correctExplanation
              : adaptiveFeedback.wrongExplanation}
          </p>
        </div>
      </div>

      {/* 2. SM-2 Spaced Repetition Memory Score Update */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm">
        <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 mb-2">
          <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
            <TrendingUp className="w-4 h-4 text-[#5B8267]" />
            <span>Thuật toán SM-2: Cập nhật Trí nhớ Dài hạn</span>
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#5B8267] dark:text-emerald-400 bg-[#5B8267]/10 px-2 py-0.5 rounded-full">
            <Calendar className="w-3 h-3" />
            Lần ôn kế tiếp: sau {newIntervalDays} ngày
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Visual Progress Bar */}
          <div className="flex-1 space-y-1">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-500">Độ vững bền ký ức:</span>
              <span className="font-extrabold text-[#5B8267] dark:text-emerald-400">
                {previousRetention}% → {newRetention}% ({retentionDiff >= 0 ? `+${retentionDiff}%` : `${retentionDiff}%`})
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#5B8267] transition-all duration-500"
                style={{ width: `${newRetention}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 3. Native Speaker Pro Tip (Mẹo người bản xứ) */}
      <div className="rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-4 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#5B8267] dark:text-emerald-400">
          <Lightbulb className="w-4 h-4" />
          <span>Mẹo từ người bản xứ (Native Pro-tip)</span>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {adaptiveFeedback.nativeProTip}
        </p>

        {/* Real Example */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs">
          <div className="font-bold text-slate-800 dark:text-slate-200">
            {adaptiveFeedback.usageExampleJp}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {adaptiveFeedback.usageExampleVi}
          </div>
        </div>
      </div>

      {/* 4. Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        {/* Replay Video Segment Button */}
        <button
          type="button"
          onClick={onReplayVideo}
          onClick={() => onReplayVideo?.()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-sm group"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#5B8267] transition-transform group-hover:-rotate-45" />
          <span>Phát lại phân đoạn chứa từ ({question.originContext.timestamp})</span>
        </button>

        {/* Next Question / Finish Button */}
        <button
          type="button"
          onClick={onNextQuestion}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-2xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold shadow-md shadow-[#5B8267]/25 transition-all hover:translate-x-0.5"
        >
          <span>{isLastQuestion ? "Xem tổng kết bài Quiz" : "Câu tiếp theo"}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

