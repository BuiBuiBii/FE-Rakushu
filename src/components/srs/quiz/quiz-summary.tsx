"use client";

import React from "react";
import Link from "next/link";
import {
  Trophy,
  Award,
  Sparkles,
  RotateCcw,
  Layers,
  ArrowRight,
  Brain,
  CheckCircle2,
  Calendar,
} from "lucide-react";
import { QuizSessionResult } from "@/types/srs";

interface QuizSummaryProps {
  result: QuizSessionResult;
  onRestart: () => void;
}

export function QuizSummary({ result, onRestart }: QuizSummaryProps) {
  const {
    totalQuestions,
    correctCount,
    accuracyRate,
    updatedQuestions,
  } = result;

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in zoom-in-95 duration-300">
      {/* 1. Trophy & Overall Score Header */}
      <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 text-center shadow-sm relative overflow-hidden">
        {/* Subtle Decorative Background Gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#5B8267]/10 via-transparent to-transparent pointer-events-none" />

        <div className="relative flex flex-col items-center">
          <div className="w-16 h-16 rounded-3xl bg-[#5B8267] text-white flex items-center justify-center shadow-xl shadow-[#5B8267]/30 mb-4 animate-bounce duration-1000">
            <Trophy className="w-8 h-8" />
          </div>

          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Hoàn thành xuất sắc bài Quiz!
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md">
            Thuật toán SM-2 đã cập nhật độ vững bền trí nhớ cho toàn bộ các cụm từ bạn vừa ôn luyện.
          </p>

          {/* Quick Metrics: Accuracy */}
          <div className="w-full max-w-xs mt-6 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-center">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Độ chính xác</div>
            <div className="text-3xl font-black text-[#5B8267] dark:text-emerald-400 mt-1">
              {accuracyRate}%
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {correctCount}/{totalQuestions} câu trả lời đúng
            </div>
          </div>
        </div>
      </div>

      {/* 2. Breakdown of Reviewed Items & SM-2 Status */}
      <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Brain className="w-4 h-4 text-[#5B8267]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Cập nhật Thuật toán SM-2 theo từng câu
            </h3>
          </div>
          <span className="text-xs text-slate-400">
            {updatedQuestions.length} cụm từ
          </span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
          {updatedQuestions.map(({ question, isCorrect, previousRetention, newRetention, newIntervalDays }) => (
            <div key={question.id} className="py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                    isCorrect
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                      : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </div>
                <div className="truncate">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                    {question.kanjiWord || question.title}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {question.originContext.videoTitle}
                  </div>
                </div>
              </div>

              {/* Retention Change & Next Schedule */}
              <div className="flex items-center gap-3 shrink-0 text-right">
                <div className="flex flex-col items-end">
                  <span className="text-xs font-bold text-[#5B8267] dark:text-emerald-400">
                    {newRetention}%
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    +{newIntervalDays} ngày
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Action Buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={onRestart}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-sm"
        >
          <RotateCcw className="w-4 h-4 text-slate-400" />
          <span>Làm lại bài Quiz</span>
        </button>

        <Link
          href="/video_library"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-2xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold shadow-lg shadow-[#5B8267]/25 transition-all hover:-translate-y-0.5"
        >
          <Layers className="w-4 h-4" />
          <span>Tiếp tục học qua Video</span>
        </Link>
      </div>
    </div>
  );
}

