"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

interface QuizHeaderProps {
  currentIndex?: number;
  totalQuestions?: number;
  currentRetention?: number;
  title?: string;
  statusKey?: string;
  wordsParam?: string;
  mode?: "exam" | "practice";
  feedback?: "instant" | "end";
  onExit?: () => void;
}

export function QuizHeader({
  title,
  statusKey,
  wordsParam,
  totalQuestions,
  mode = "exam",
  feedback = "end",
  onExit,
}: QuizHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      {/* Back Link & Active Badge */}
      <div className="flex items-center gap-3">
        <Link
          href="/srs"
          onClick={onExit}
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Về Trung tâm SRS</span>
        </Link>

        {title && (
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold ${
            statusKey === "overdue"
              ? "bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
              : statusKey === "dueToday"
              ? "bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
              : statusKey === "weak"
              ? "bg-pink-100 dark:bg-pink-950/70 text-pink-700 dark:text-pink-300 border border-pink-200 dark:border-pink-800"
              : statusKey === "learning"
              ? "bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
              : statusKey === "mastered"
              ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
              : "bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800"
          }`}>
            <span>
              {mode === "practice" ? "🎓 Ôn Quiz" : "📝 Làm Quiz"}: {title} {totalQuestions ? `(${totalQuestions} câu)` : ""}
            </span>
            {mode === "practice" && (
              <span className="text-[10px] font-normal opacity-85 border-l border-current/30 pl-1.5 ml-0.5">
                {feedback === "instant" ? "Hiện đáp án ngay" : "Xem đáp án khi xong"}
              </span>
            )}
          </span>
        )}
      </div>

      {/* Right Action */}
      <div className="flex items-center gap-2.5">
        <Link
          href={
            wordsParam
              ? `/srs/flashcards?words=${wordsParam}${statusKey ? `&status=${statusKey}` : ""}${title ? `&title=${encodeURIComponent(title)}` : ""}`
              : "/srs/flashcards"
          }
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold text-[#5B8267] dark:text-emerald-400 bg-[#5B8267]/10 hover:bg-[#5B8267]/20 transition-colors"
        >
          <span>Chuyển sang Flashcard →</span>
        </Link>
      </div>
    </div>
  );
}