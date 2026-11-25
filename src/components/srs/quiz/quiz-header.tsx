"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Ban, CheckCircle2, ClipboardCheck, GraduationCap, Loader2 } from "lucide-react";

interface QuizHeaderProps {
  currentIndex?: number;
  totalQuestions?: number;
  currentRetention?: number;
  title?: string;
  statusKey?: string;
  wordsParam?: string;
  mode?: "exam" | "practice";
  feedback?: "instant" | "end";
  remainingSeconds?: number;
  onExit?: () => void;
  onRequestCancel?: () => void;
  onRequestSubmit?: () => void;
  isSubmitting?: boolean;
  answeredCount?: number;
}

export function QuizHeader({
  title,
  statusKey,
  wordsParam,
  totalQuestions,
  mode = "exam",
  feedback = "end",
  remainingSeconds,
  onExit,
  onRequestCancel,
  onRequestSubmit,
  isSubmitting = false,
  answeredCount,
}: QuizHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-4">
      {/* Back Link & Active Badge */}
      <div className="flex items-center gap-2 sm:gap-3 flex-wrap min-w-0">
        <Link
          href="/srs"
          onClick={(e) => {
            if (onRequestCancel) {
              e.preventDefault();
              onRequestCancel();
            } else if (onExit) {
              onExit();
            }
          }}
          className="inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs sm:text-sm font-bold bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 shadow-2xs hover:border-slate-300 transition-all cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-500" />
          <span className="hidden sm:inline">Về Trung tâm SRS</span>
          <span className="sm:hidden">SRS Hub</span>
        </Link>

        {title && (
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-bold max-w-full truncate ${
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
            <span className="inline-flex items-center gap-1.5 truncate">
              {mode === "practice" ? (
                <GraduationCap className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate">
                {mode === "practice" ? "Ôn Quiz" : "Làm Quiz"}: {title}{" "}
                {totalQuestions ? `(${totalQuestions} câu)` : ""}
              </span>
            </span>
            {mode === "practice" && (
              <span className="hidden md:inline text-[10px] font-normal opacity-85 border-l border-current/30 pl-1.5 ml-0.5 whitespace-nowrap">
                Xem đáp án khi nộp bài
              </span>
            )}
          </span>
        )}
      </div>

      {/* Right Actions: Nộp bài thi (đồng bộ với Flashcard) & Hủy bài */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto sm:ml-0">
        {onRequestSubmit && (
          <button
            type="button"
            onClick={onRequestSubmit}
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold shadow-xs transition-all cursor-pointer active:scale-95 bg-[#5B8267] hover:bg-[#4A6B54] text-white disabled:opacity-50"
            title="Nộp bài thi và lưu kết quả ôn tập"
          >
            {isSubmitting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            )}
            <span>
              {isSubmitting
                ? "Đang nộp..."
                : answeredCount !== undefined && totalQuestions
                ? `Nộp bài (${answeredCount}/${totalQuestions})`
                : "Nộp bài thi"}
            </span>
          </button>
        )}

        {onRequestCancel && (
          <button
            type="button"
            onClick={onRequestCancel}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold text-rose-600 dark:text-rose-400 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/70 border border-rose-200/90 dark:border-rose-800 shadow-2xs transition-colors cursor-pointer select-none"
            title="Hủy bài thi đang làm dở dang để giải phóng phiên làm bài"
          >
            <Ban className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-500 shrink-0" />
            <span className="hidden sm:inline">Hủy bài</span>
            <span className="sm:hidden">Hủy</span>
          </button>
        )}
      </div>
    </div>
  );
}