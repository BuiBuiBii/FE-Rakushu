"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

interface QuizHeaderProps {
  currentIndex?: number;
  totalQuestions?: number;
  currentRetention?: number;
  onExit?: () => void;
}

export function QuizHeader({
  onExit,
}: QuizHeaderProps) {
  return (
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

      {/* Right Action */}
      <div className="flex items-center gap-2.5">
        <Link
          href="/srs/flashcards"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold text-[#5B8267] dark:text-emerald-400 bg-[#5B8267]/10 hover:bg-[#5B8267]/20 transition-colors"
        >
          <span>Chuyển sang Flashcard →</span>
        </Link>
      </div>
    </div>
  );
}