"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, BrainCircuit, Sparkles } from "lucide-react";

interface QuizHeaderProps {
  currentIndex: number;
  totalQuestions: number;
  currentRetention: number;
  onExit?: () => void;
}

export function QuizHeader({
  currentIndex,
  totalQuestions,
  currentRetention,
  onExit,
}: QuizHeaderProps) {
  const progressPercent = Math.round(((currentIndex) / totalQuestions) * 100);

  return (
    <div className="space-y-3.5">
      {/* Top Bar Navigation & Stats */}
      <div className="flex items-center justify-between gap-4">
        {/* Back Link */}
        <Link
          href="/video_library"
          onClick={onExit}
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Thoát Quiz</span>
        </Link>
        <div className="flex items-center gap-3">
          <Link
            href="/srs"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Đổi danh sách từ</span>
          </Link>
        </div>

        {/* Badge: SM-2 Retention Score */}
        <div className="flex items-center gap-2.5">
          <Link
            href="/srs/flashcards"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold text-[#5B8267] dark:text-emerald-400 bg-[#5B8267]/10 hover:bg-[#5B8267]/20 transition-colors"
          >
            <span>Chuyển sang Flashcard →</span>
          </Link>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#5B8267]/10 text-[#5B8267] dark:bg-emerald-950/40 dark:text-emerald-400 border border-[#5B8267]/20">
            <BrainCircuit className="w-3.5 h-3.5" />
            <span>SM-2 Retention: <strong className="font-bold">{currentRetention}%</strong></span>
          </div>
        </div>
      </div>

      {/* Progress Bar & Counter */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#5B8267]" />
            <span>Smart SRS Quiz • Câu {currentIndex + 1} / {totalQuestions}</span>
          </span>
          <span className="text-slate-400">{progressPercent}% hoàn thành</span>
        </div>

        {/* Progress Track */}
        <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#5B8267] transition-all duration-300 ease-out"
            style={{ width: `${Math.max(5, progressPercent)}%` }}
          />
        </div>
      </div>
    </div>
  );
}

