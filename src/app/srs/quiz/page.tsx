"use client";

import React, { useState, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  MOCK_SMART_QUIZ_QUESTIONS,
  calculateSM2NextReview,
} from "@/services/srs-quiz-data";
import { MOCK_SAVED_SRS_WORDS } from "@/services/srs-data";
import { SrsQuizQuestion, QuizSessionResult } from "@/types/srs";
import { QuizHeader } from "@/components/srs/quiz/quiz-header";
import { QuizOriginCard } from "@/components/srs/quiz/quiz-origin-card";
import { EmbeddedVideoClip } from "@/components/srs/quiz/embedded-video-clip";
import { QuizQuestionCard } from "@/components/srs/quiz/quiz-question-card";
import { AdaptiveFeedbackPanel } from "@/components/srs/quiz/adaptive-feedback-panel";
import { QuizSummary } from "@/components/srs/quiz/quiz-summary";

interface FeedbackState {
  isCorrect: boolean;
  previousRetention: number;
  newRetention: number;
  newIntervalDays: number;
}

interface QuestionHistoryItem {
  question: SrsQuizQuestion;
  userSelectedId: string;
  isCorrect: boolean;
  previousRetention: number;
  newRetention: number;
  newIntervalDays: number;
}

function SrsQuizContent() {
  const searchParams = useSearchParams();
  const wordsParam = searchParams.get("words");

  const initialQuestions = useMemo(() => {
    if (!wordsParam) return MOCK_SMART_QUIZ_QUESTIONS;
    const selectedIds = wordsParam.split(",").map((s) => s.trim());
    const matchedSavedWords = MOCK_SAVED_SRS_WORDS.filter((w) =>
      selectedIds.includes(w.id)
    );
    const matchedQuizIds = matchedSavedWords
      .map((w) => w.quizQuestionId)
      .filter(Boolean);

    const filtered = MOCK_SMART_QUIZ_QUESTIONS.filter(
      (q) =>
        matchedQuizIds.includes(q.id) ||
        matchedSavedWords.some(
          (sw) =>
            sw.word === q.kanjiWord ||
            sw.word === q.originContext.targetWord ||
            q.question.includes(sw.word)
        )
    );

    return filtered.length > 0 ? filtered : MOCK_SMART_QUIZ_QUESTIONS;
  }, [wordsParam]);

  const [questions, setQuestions] = useState<SrsQuizQuestion[]>(initialQuestions);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState<boolean>(false);
  const [feedbackState, setFeedbackState] = useState<FeedbackState | null>(null);
  const [history, setHistory] = useState<QuestionHistoryItem[]>([]);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);

  const currentQuestion = questions[currentIndex];
  const isLastQuestion = currentIndex === questions.length - 1;

  // Handle option selection & SM-2 calculation
  const handleSelectOption = (optionId: string) => {
    if (isAnswered) return;

    const isCorrect = optionId === currentQuestion.correctOptionId;
    const previousRetention = currentQuestion.sm2State.retentionScore;

    // Quality: 5 for correct, 1 for wrong
    const sm2Result = calculateSM2NextReview(currentQuestion.sm2State, isCorrect ? 5 : 1);

    const updatedSm2 = {
      repetitions: sm2Result.repetition,
      easeFactor: sm2Result.easeFactor,
      intervalDays: sm2Result.intervalDays,
      retentionScore: sm2Result.retentionScore,
      lastReviewedDate: new Date().toISOString().split("T")[0],
    };

    // Update current question in state
    const updatedQuestion: SrsQuizQuestion = {
      ...currentQuestion,
      sm2State: updatedSm2,
    };

    setQuestions((prev) =>
      prev.map((q, idx) => (idx === currentIndex ? updatedQuestion : q))
    );

    setSelectedOptionId(optionId);
    setIsAnswered(true);
    setFeedbackState({
      isCorrect,
      previousRetention,
      newRetention: sm2Result.retentionScore,
      newIntervalDays: sm2Result.intervalDays,
    });

    // Record into session history
    setHistory((prev) => [
      ...prev,
      {
        question: updatedQuestion,
        userSelectedId: optionId,
        isCorrect,
        previousRetention,
        newRetention: sm2Result.retentionScore,
        newIntervalDays: sm2Result.intervalDays,
      },
    ]);
  };

  // Next Question or Complete
  const handleNextQuestion = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOptionId(null);
      setIsAnswered(false);
      setFeedbackState(null);
    } else {
      setIsCompleted(true);
    }
  };

  // Restart Quiz
  const handleRestart = () => {
    setCurrentIndex(0);
    setSelectedOptionId(null);
    setIsAnswered(false);
    setFeedbackState(null);
    setHistory([]);
    setIsCompleted(false);
    setQuestions(MOCK_SMART_QUIZ_QUESTIONS);
  };

  // Calculate final results
  const correctCount = history.filter((h) => h.isCorrect).length;
  const accuracyRate = Math.round((correctCount / questions.length) * 100) || 0;
  const xpEarned = correctCount * 25 + 20; // 25 XP per correct + 20 session bonus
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
    <div className="max-w-3xl mx-auto py-5 sm:py-8 px-4 sm:px-6 space-y-6">
      {/* 1. Header with Progress and SM-2 Retention Health */}
      {!isCompleted && (
        <QuizHeader
          currentIndex={currentIndex}
          totalQuestions={questions.length}
          currentRetention={currentQuestion.sm2State.retentionScore}
        />
      )}

      {/* 2. Main Quiz Experience or Completed Summary */}
      {!isCompleted ? (
        <div className="space-y-5 animate-fadeIn">
          {/* Origin Card (Shows Video Clip Context or AI Q&A Source) */}
          <QuizOriginCard
            originType={currentQuestion.originType}
            context={currentQuestion.originContext}
          />

          {/* Embedded Video Clip (Placed in the middle with exact timestamp & highlighted word) */}
          <div id="quiz-embedded-video" className="scroll-mt-6">
            <EmbeddedVideoClip
              key={currentQuestion.id}
              context={currentQuestion.originContext}
              targetWord={currentQuestion.kanjiWord}
            />
          </div>

          {/* Question Card */}
          <QuizQuestionCard
            question={currentQuestion}
            selectedOptionId={selectedOptionId}
            isAnswered={isAnswered}
            onSelectOption={handleSelectOption}
          />

          {/* Adaptive Feedback Panel (Appears after answering) */}
          {isAnswered && feedbackState && (
            <AdaptiveFeedbackPanel
              question={currentQuestion}
              isCorrect={feedbackState.isCorrect}
              previousRetention={feedbackState.previousRetention}
              newRetention={feedbackState.newRetention}
              newIntervalDays={feedbackState.newIntervalDays}
              onNextQuestion={handleNextQuestion}
              onReplayVideo={() => {
                const el = document.getElementById("quiz-embedded-video");
                if (el) {
                  el.scrollIntoView({ behavior: "smooth", block: "center" });
                }
              }}
              isLastQuestion={isLastQuestion}
            />
          )}
        </div>
      ) : (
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

