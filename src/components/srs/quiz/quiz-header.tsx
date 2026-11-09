"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Clock, Ban } from "lucide-react";
import { cn } from "@/lib/utils";

function formatTimer(totalSecs: number): string {
  const m = Math.floor(Math.max(0, totalSecs) / 60);
  const s = Math.max(0, totalSecs) % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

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
}: QuizHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      {/* Back Link & Active Badge */}
      <div className="flex items-center gap-3">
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
          className="inline-flex items-center gap-2 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs sm:text-sm font-bold bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 shadow-2xs hover:border-slate-300 transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-slate-500" />
          <span>Về Trung tâm SRS</span>
        </Link>

        {title && (
          <span className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold ${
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

      {/* Right Action: Countdown Timer & Flashcard Link */}
      <div className="flex items-center gap-2.5">
        {remainingSeconds !== undefined && (
          <div
            className={cn(
              "inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl border text-xs sm:text-sm font-mono font-bold transition-all shadow-2xs select-none",
              remainingSeconds <= 60
                ? "bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border-rose-300 dark:border-rose-800 animate-pulse"
                : remainingSeconds <= 300
                ? "bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border-amber-300 dark:border-amber-800"
                : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200/90 dark:border-slate-800"
            )}
            title={
              remainingSeconds <= 300
                ? "Sắp hết thời gian làm bài (dưới 5 phút)!"
                : "Thời gian còn lại của bài thi (tối đa 60 phút)"
            }
          >
            <Clock
              className={cn(
                "w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0",
                remainingSeconds <= 60
                  ? "text-rose-600 animate-spin"
                  : remainingSeconds <= 300
                  ? "text-amber-600"
                  : "text-[#5B8267]"
              )}
            />
            <span>{formatTimer(remainingSeconds)}</span>
          </div>
        )}

        {onRequestCancel && (
          <button
            type="button"
            onClick={onRequestCancel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold text-rose-600 dark:text-rose-400 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/70 border border-rose-200/90 dark:border-rose-800 shadow-2xs transition-colors cursor-pointer select-none"
            title="Hủy bài thi đang làm dở dang để giải phóng phiên làm bài"
          >
            <Ban className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-500 shrink-0" />
            <span className="hidden sm:inline">Hủy bài</span>
            <span className="sm:hidden">Hủy</span>
          </button>
        )}

        <Link
          href="/srs/quiz/demo"
          className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold text-amber-800 dark:text-amber-300 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-700/60 shadow-2xs transition-all cursor-pointer"
          title="Xem trực tiếp giao diện kết quả tổng kết Quiz với 18 câu hỏi mẫu"
        >
          <span>🧪 Test kết quả</span>
        </Link>

        <Link
          href={
            wordsParam
              ? `/srs/flashcards?words=${wordsParam}${statusKey ? `&status=${statusKey}` : ""}${title ? `&title=${encodeURIComponent(title)}` : ""}`
              : "/srs/flashcards"
          }
          onClick={(e) => {
            if (onRequestCancel) {
              e.preventDefault();
              onRequestCancel();
            }
          }}
          className="hidden sm:inline-flex items-center gap-2 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs sm:text-sm font-bold text-[#5B8267] dark:text-emerald-300 bg-[#5B8267]/12 hover:bg-[#5B8267]/20 border border-[#5B8267]/25 shadow-2xs hover:scale-[1.01] active:scale-[0.98] transition-all cursor-pointer"
        >
          <span>Chuyển sang Flashcard →</span>
        </Link>
      </div>
    </div>
  );
}