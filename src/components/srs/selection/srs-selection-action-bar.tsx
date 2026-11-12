"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { BookOpen, BrainCircuit, ArrowRight, Layers, CheckCircle2 } from "lucide-react";
import {
  savePendingFlashcardLaunch,
  savePendingQuizLaunch,
} from "@/lib/srs-launch";

interface SrsSelectionActionBarProps {
  selectedWordIds: string[];
  totalWordsCount: number;
}

export const SrsSelectionActionBar: React.FC<SrsSelectionActionBarProps> = ({
  selectedWordIds,
  totalWordsCount,
}) => {
  const router = useRouter();
  const count = selectedWordIds.length;
  const isReady = count > 0;

  const handleLaunchFlashcards = () => {
    if (!isReady) return;
    savePendingFlashcardLaunch({ itemIds: selectedWordIds });
    router.push("/srs/flashcards");
  };

  const handleLaunchQuiz = () => {
    if (!isReady) return;
    savePendingQuizLaunch({ itemIds: selectedWordIds, mode: "exam" });
    router.push("/srs/quiz");
  };

  return (
    <div className="fixed bottom-0 left-0 sm:left-20 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 shadow-2xl py-3.5 px-4 sm:px-6 lg:px-8 transition-all duration-300">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Left: Selection Counter & Info */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#5B8267]/15 dark:bg-emerald-500/20 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center font-bold text-sm">
              {count}
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                Đã chọn {count} / {totalWordsCount} từ vựng
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isReady
                  ? "Chọn phương thức bạn muốn ôn tập ngay bây giờ:"
                  : "Tích chọn ít nhất 1 từ vựng ở trên để bắt đầu"}
              </p>
            </div>
          </div>
        </div>

        {/* Right: The 2 Study Options */}
        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
          {/* Option 1: Flashcard Immersion */}
          <button
            type="button"
            disabled={!isReady}
            onClick={handleLaunchFlashcards}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-white bg-[#5B8267] hover:bg-[#4a6b54] shadow-md shadow-[#5B8267]/25 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none transition-all cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>Học bằng Flashcard</span>
            <ArrowRight className="w-3.5 h-3.5 opacity-70" />
          </button>

          {/* Option 2: SM-2 Quiz */}
          <button
            type="button"
            disabled={!isReady}
            onClick={handleLaunchQuiz}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-white bg-gradient-to-r from-emerald-600 to-[#5B8267] hover:from-emerald-500 hover:to-[#4a6b54] shadow-md shadow-emerald-600/25 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none transition-all cursor-pointer"
          >
            <BrainCircuit className="w-4 h-4" />
            <span>Luyện Trắc nghiệm Quiz</span>
            <ArrowRight className="w-3.5 h-3.5 opacity-70" />
          </button>
        </div>
      </div>
    </div>
  );
};
