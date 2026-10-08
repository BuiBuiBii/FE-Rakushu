"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  MOCK_SMART_QUIZ_QUESTIONS,
  calculateSM2NextReview,
} from "@/services/srs-quiz-data";
import { SrsQuizQuestion, QuizSessionResult } from "@/types/srs";
import { QuizHeader } from "@/components/srs/quiz/quiz-header";
import { QuizOriginCard } from "@/components/srs/quiz/quiz-origin-card";
import { EmbeddedVideoClip } from "@/components/srs/quiz/embedded-video-clip";
import { QuizQuestionCard } from "@/components/srs/quiz/quiz-question-card";
import { QuizSummary } from "@/components/srs/quiz/quiz-summary";
import { ArrowRight, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

function SrsQuizContent() {
  const searchParams = useSearchParams();
  const wordsParam = searchParams.get("words");

  // State: Questions in current session
  const [questions, setQuestions] = useState<SrsQuizQuestion[]>(() => {
    if (!wordsParam) return MOCK_SMART_QUIZ_QUESTIONS;
    const requestedIds = wordsParam.split(",");
    const filtered = MOCK_SMART_QUIZ_QUESTIONS.filter((q: SrsQuizQuestion) =>
      requestedIds.includes(q.id)
    );
    return filtered.length > 0 ? filtered : MOCK_SMART_QUIZ_QUESTIONS;
  });

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [history, setHistory] = useState<QuizSessionResult["updatedQuestions"]>([]);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);

  const currentQuestion = questions[currentIndex];
  const isLastQuestion = currentIndex === questions.length - 1;

  // Handle Option Click during test taking (select without revealing answer)
  const handleSelectOption = (optionId: string) => {
    setSelectedOptionId(optionId);
  };

  // Confirm Answer and Move to Next Question
  const handleConfirmAndNext = () => {
    if (!selectedOptionId || !currentQuestion) return;

    const isCorrect = selectedOptionId === currentQuestion.correctOptionId;
    const previousRetention = currentQuestion.sm2State.retentionScore;

    // SM-2 calculation: 5 for correct, 1 for wrong
    const sm2Result = calculateSM2NextReview(currentQuestion.sm2State, isCorrect ? 5 : 1);

    const updatedSm2 = {
      repetitions: sm2Result.repetition,
      easeFactor: sm2Result.easeFactor,
      intervalDays: sm2Result.intervalDays,
      retentionScore: sm2Result.retentionScore,
      lastReviewedDate: new Date().toISOString().split("T")[0],
    };

    const updatedQuestion: SrsQuizQuestion = {
      ...currentQuestion,
      sm2State: updatedSm2,
    };

    // Update in questions state
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === currentIndex ? updatedQuestion : q))
    );

    // Save to session history for Summary review
    const newHistoryItem = {
      question: updatedQuestion,
      userSelectedId: selectedOptionId,
      isCorrect,
      previousRetention,
      newRetention: sm2Result.retentionScore,
      newIntervalDays: sm2Result.intervalDays,
    };

    setHistory((prev) => [...prev, newHistoryItem]);

    // Advance or Finish
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOptionId(null);
    } else {
      setIsCompleted(true);
    }
  };

  // Keyboard shortcut: Press Enter to advance when option selected
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter" && selectedOptionId && !isCompleted) {
        handleConfirmAndNext();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedOptionId, isCompleted, currentIndex]);

  // Restart Quiz
  const handleRestart = () => {
    setCurrentIndex(0);
    setSelectedOptionId(null);
    setHistory([]);
    setIsCompleted(false);
    setQuestions(MOCK_SMART_QUIZ_QUESTIONS);
  };

  // Calculate final results for Summary
  const correctCount = history.filter((h) => h.isCorrect).length;
  const accuracyRate = Math.round((correctCount / questions.length) * 100) || 0;
  const xpEarned = correctCount * 25 + 20;
  const solidifiedCount = history.filter((h) => h.newRetention >= 90).length;

  const sessionResult: QuizSessionResult = {
    totalQuestions: questions.length,
    correctCount,
    accuracyRate,
    xpEarned,
    solidifiedCount,
    updatedQuestions: history,
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-20 pt-2 animate-in fade-in duration-300">
      {/* 1. Top Header Navigation (Only during active quiz) */}
      {!isCompleted && currentQuestion && (
        <QuizHeader
          currentIndex={currentIndex}
          totalQuestions={questions.length}
          currentRetention={currentQuestion.sm2State.retentionScore}
        />
      )}

      {/* 2. Main Quiz Taking Experience: 2-Column Side-by-Side */}
      {!isCompleted && currentQuestion ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* CỘT TRÁI (Left Column): Ngữ cảnh video & player clip */}
          <div className="lg:col-span-7 xl:col-span-7 space-y-4">
            <QuizOriginCard
              originType={currentQuestion.originType}
              context={currentQuestion.originContext}
            />

            <div id="quiz-embedded-video" className="scroll-mt-6">
              <EmbeddedVideoClip
                key={currentQuestion.id}
                context={currentQuestion.originContext}
                targetWord={currentQuestion.kanjiWord}
              />
            </div>
          </div>

          {/* CỘT PHẢI (Right Column): Câu hỏi, 4 lựa chọn & Nút tiếp theo */}
          <div className="lg:col-span-5 xl:col-span-5 space-y-4">
            {/* Question Progress Tracker Pills */}
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Tiến độ câu hỏi:
                </span>
                <span className="text-xs font-black text-[#5B8267] dark:text-emerald-400">
                  {currentIndex + 1} / {questions.length}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {questions.map((_, qIdx) => (
                  <div
                    key={qIdx}
                    className={cn(
                      "w-6 h-6 rounded-lg text-[11px] font-black flex items-center justify-center transition-all",
                      qIdx === currentIndex
                        ? "bg-[#5B8267] text-white shadow-xs"
                        : qIdx < history.length
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500"
                    )}
                  >
                    {qIdx + 1}
                  </div>
                ))}
              </div>
            </div>

            {/* Question Card */}
            <QuizQuestionCard
              question={currentQuestion}
              selectedOptionId={selectedOptionId}
              isAnswered={false}
              onSelectOption={handleSelectOption}
            />

            {/* Action Bar: Next Question / Submit */}
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 shadow-2xs flex items-center justify-between gap-3">
              <div className="text-xs text-slate-500">
                {selectedOptionId ? (
                  <span className="text-[#5B8267] dark:text-emerald-400 font-bold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#5B8267] animate-pulse" />
                    Đã chọn đáp án
                  </span>
                ) : (
                  <span>Chọn 1 đáp án để tiếp tục</span>
                )}
              </div>

              <button
                type="button"
                disabled={!selectedOptionId}
                onClick={handleConfirmAndNext}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-white bg-[#5B8267] hover:bg-[#4a6b54] shadow-md shadow-[#5B8267]/25 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none transition-all cursor-pointer"
              >
                <span>{isLastQuestion ? "Hoàn thành & Xem kết quả" : "Câu tiếp theo"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* 3. Quiz Summary with 2-Column Interactive Review */
        <QuizSummary result={sessionResult} onRestart={handleRestart} />
      )}
    </div>
  );
}

export default function SrsQuizPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
          <div className="w-8 h-8 rounded-full border-2 border-[#5B8267] border-t-transparent animate-spin" />
        </div>
      }
    >
      <SrsQuizContent />
    </Suspense>
  );
}
