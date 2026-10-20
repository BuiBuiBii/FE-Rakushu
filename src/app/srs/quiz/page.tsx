"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  MOCK_SMART_QUIZ_QUESTIONS,
  calculateSM2NextReview,
  getQuizQuestionsForWordIds,
} from "@/services/srs-quiz-data";
import { SrsQuizQuestion, QuizSessionResult } from "@/types/srs";
import { QuizHeader } from "@/components/srs/quiz/quiz-header";
import { QuizOriginCard } from "@/components/srs/quiz/quiz-origin-card";
import { QuizQuestionCard } from "@/components/srs/quiz/quiz-question-card";
import { QuizSummary } from "@/components/srs/quiz/quiz-summary";
import { AdaptiveFeedbackPanel } from "@/components/srs/quiz/adaptive-feedback-panel";
import { ArrowRight, Keyboard } from "lucide-react";
import { cn } from "@/lib/utils";

type HistoryItem = QuizSessionResult["updatedQuestions"][number];

function SrsQuizContent() {
  const searchParams = useSearchParams();
  const wordsParam = searchParams.get("words");
  const statusParam = searchParams.get("status");
  const titleParam = searchParams.get("title");
  const modeParam = (searchParams.get("mode") as "exam" | "practice") || "exam";
  const feedbackParam =
    (searchParams.get("feedback") as "instant" | "end") ||
    (modeParam === "exam" ? "end" : "instant");

  const isInstantPractice = modeParam === "practice" && feedbackParam === "instant";

  // State: Questions in current session, resolved with 100% exact matching
  const initialQuestions = React.useMemo(() => {
    if (!wordsParam) return MOCK_SMART_QUIZ_QUESTIONS;
    const requestedIds = wordsParam.split(",").map((s) => s.trim());
    return getQuizQuestionsForWordIds(requestedIds);
  }, [wordsParam]);

  const [questions, setQuestions] = useState<SrsQuizQuestion[]>(initialQuestions);

  // Sync state whenever URL wordsParam changes
  useEffect(() => {
    setQuestions(initialQuestions);
    setCurrentIndex(0);
    setSelectedOptionId(null);
    setAnswers({});
    setHistoryMap({});
    setIsCompleted(false);
  }, [initialQuestions]);

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [historyMap, setHistoryMap] = useState<Record<string, HistoryItem>>({});
  const [isCompleted, setIsCompleted] = useState<boolean>(false);

  const currentQuestion = questions[currentIndex];

  // Number of answered questions
  const answeredCount = Math.max(
    Object.keys(historyMap).length,
    Object.keys(answers).length
  );
  const isAllAnswered = answeredCount === questions.length;
  const isLastQuestion = currentIndex === questions.length - 1;
  const hasFeedback = isInstantPractice && Boolean(currentQuestion && historyMap[currentQuestion.id]);

  // Handle Option Click during test taking
  const handleSelectOption = (optionId: string) => {
    if (!currentQuestion) return;

    if (isInstantPractice) {
      // In Instant Feedback Practice: lock answer and reveal feedback immediately
      if (historyMap[currentQuestion.id]) return;

      const isCorrect = optionId === currentQuestion.correctOptionId;
      const previousRetention = currentQuestion.sm2State.retentionScore;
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

      setQuestions((prev) =>
        prev.map((q, idx) => (idx === currentIndex ? updatedQuestion : q))
      );

      const newHistoryItem: HistoryItem = {
        question: updatedQuestion,
        userSelectedId: optionId,
        isCorrect,
        previousRetention,
        newRetention: sm2Result.retentionScore,
        newIntervalDays: sm2Result.intervalDays,
      };

      setHistoryMap((prev) => ({
        ...prev,
        [currentQuestion.id]: newHistoryItem,
      }));
      setSelectedOptionId(optionId);
      setAnswers((prev) => ({ ...prev, [currentIndex]: optionId }));
    } else {
      // In Exam or End-Feedback Practice: save selection quietly
      setSelectedOptionId(optionId);
      setAnswers((prev) => ({ ...prev, [currentIndex]: optionId }));
    }
  };

  // Freely navigate to ANY question (answered, current, or unanswered)
  const handleNavigateToQuestion = (targetIndex: number) => {
    if (targetIndex < 0 || targetIndex >= questions.length || targetIndex === currentIndex) return;

    setCurrentIndex(targetIndex);
    const targetQ = questions[targetIndex];
    const savedOption =
      answers[targetIndex] ||
      (targetQ ? historyMap[targetQ.id]?.userSelectedId : null) ||
      null;
    setSelectedOptionId(savedOption);
  };

  // Move to Next Question (always clickable whether answered or skipped)
  const handleConfirmAndNext = () => {
    if (!currentQuestion) return;

    let nextHistoryMap = { ...historyMap };

    // If an answer is selected in exam/end-feedback, calculate SM-2 and record history now
    if (!isInstantPractice && selectedOptionId && !nextHistoryMap[currentQuestion.id]) {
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

      const newHistoryItem: HistoryItem = {
        question: updatedQuestion,
        userSelectedId: selectedOptionId,
        isCorrect,
        previousRetention,
        newRetention: sm2Result.retentionScore,
        newIntervalDays: sm2Result.intervalDays,
      };

      nextHistoryMap = {
        ...nextHistoryMap,
        [currentQuestion.id]: newHistoryItem,
      };
      setHistoryMap(nextHistoryMap);
    }

    const completeSession = (histMap: Record<string, HistoryItem>) => {
      const finalMap = { ...histMap };
      if (!isInstantPractice) {
        questions.forEach((q, idx) => {
          const selectedId = answers[idx] || (idx === currentIndex ? selectedOptionId : null);
          if (selectedId && !finalMap[q.id]) {
            const isCorrect = selectedId === q.correctOptionId;
            const previousRetention = q.sm2State.retentionScore;
            const sm2Result = calculateSM2NextReview(q.sm2State, isCorrect ? 5 : 1);
            finalMap[q.id] = {
              question: {
                ...q,
                sm2State: {
                  repetitions: sm2Result.repetition,
                  easeFactor: sm2Result.easeFactor,
                  intervalDays: sm2Result.intervalDays,
                  retentionScore: sm2Result.retentionScore,
                  lastReviewedDate: new Date().toISOString().split("T")[0],
                },
              },
              userSelectedId: selectedId,
              isCorrect,
              previousRetention,
              newRetention: sm2Result.retentionScore,
              newIntervalDays: sm2Result.intervalDays,
            };
          }
        });
      }
      setHistoryMap(finalMap);
      setIsCompleted(true);
    };

    const nextAnsweredCount = Object.keys(nextHistoryMap).length;

    // If all questions are answered and on last question, finish
    if (nextAnsweredCount === questions.length && isLastQuestion) {
      completeSession(nextHistoryMap);
      return;
    }

    // Advance to next question index if within bounds
    if (currentIndex + 1 < questions.length) {
      const nextIndex = currentIndex + 1;
      setCurrentIndex(nextIndex);
      const nextQ = questions[nextIndex];
      const nextSavedOption =
        answers[nextIndex] ||
        (nextQ ? nextHistoryMap[nextQ.id]?.userSelectedId : null) ||
        null;
      setSelectedOptionId(nextSavedOption);
    } else {
      // If at end of questions, jump to the first unanswered question if any remain
      const firstUnansweredIdx = questions.findIndex(
        (q, idx) => !nextHistoryMap[q.id] && answers[idx] === undefined
      );
      if (firstUnansweredIdx !== -1) {
        setCurrentIndex(firstUnansweredIdx);
        const nextQ = questions[firstUnansweredIdx];
        const nextSavedOption =
          answers[firstUnansweredIdx] ||
          (nextQ ? nextHistoryMap[nextQ.id]?.userSelectedId : null) ||
          null;
        setSelectedOptionId(nextSavedOption);
      } else {
        completeSession(nextHistoryMap);
      }
    }
  };

  // Keyboard shortcut: Press Enter to advance (always active)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !isCompleted) {
        handleConfirmAndNext();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedOptionId, isCompleted, currentIndex, historyMap, answers, isLastQuestion]);

  // Restart Quiz
  const handleRestart = () => {
    setCurrentIndex(0);
    setSelectedOptionId(null);
    setAnswers({});
    setHistoryMap({});
    setIsCompleted(false);
    setQuestions(MOCK_SMART_QUIZ_QUESTIONS);
  };

  // Calculate final results for Summary
  const historyList = questions
    .map((q) => historyMap[q.id])
    .filter((item): item is HistoryItem => Boolean(item));

  const correctCount = historyList.filter((h) => h.isCorrect).length;
  const accuracyRate = Math.round((correctCount / questions.length) * 100) || 0;
  const xpEarned = correctCount * 25 + 20;
  const solidifiedCount = historyList.filter((h) => h.newRetention >= 90).length;

  const sessionResult: QuizSessionResult = {
    totalQuestions: questions.length,
    correctCount,
    accuracyRate,
    xpEarned,
    solidifiedCount,
    updatedQuestions: historyList,
  };

  const progressPercent = Math.round((answeredCount / questions.length) * 100);

  return (
    <div className="space-y-2.5 sm:space-y-3 pt-0.5 animate-in fade-in duration-300">
      {/* 1. Top Header Navigation (Only during active quiz) */}
      {!isCompleted && currentQuestion && (
        <QuizHeader
          currentIndex={currentIndex}
          totalQuestions={questions.length}
          title={titleParam || undefined}
          statusKey={statusParam || undefined}
          wordsParam={wordsParam || undefined}
          mode={modeParam}
          feedback={feedbackParam}
        />
      )}

      {/* 2. Main Quiz Taking Experience */}
      {!isCompleted && currentQuestion ? (
        <div className="space-y-3.5">
          <div className={cn(
            "grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5",
            hasFeedback ? "items-start" : "items-stretch"
          )}>
            {/* CỘT TRÁI (Left Column - 5 cols): TIẾN ĐỘ CÂU HỎI & HÀNH ĐỘNG (Sticky, cố định, không bị méo mó khi mở feedback) */}
            <div className={cn(
              "lg:col-span-5 xl:col-span-5 flex flex-col space-y-2.5 sm:space-y-3",
              hasFeedback ? "lg:sticky lg:top-2.5 self-start" : "self-stretch"
            )}>
              {/* Question Progress Tracker Card (Bảng câu hỏi) */}
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-3.5 sm:p-4 shadow-2xs space-y-2.5 shrink-0">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Bảng câu hỏi
                    </h3>
                    <div className="text-lg font-black text-slate-800 dark:text-slate-100 mt-0.5">
                      Câu {currentIndex + 1}{" "}
                      <span className="text-xs font-semibold text-slate-400">
                        / {questions.length} câu
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400">
                      {progressPercent}%
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#5B8267] rounded-full transition-all duration-300"
                    style={{ width: `${Math.max(5, progressPercent)}%` }}
                  />
                </div>

                {/* Numbered Question Grid Table (Các ô nằm gọn hoàn toàn trong thẻ, không tràn viền) */}
                <div className="grid grid-cols-6 gap-1.5 sm:gap-2 p-0.5">
                  {questions.map((q, qIdx) => {
                    const isCurrent = qIdx === currentIndex;
                    const historyItem = historyMap[q.id];
                    const isAnswered = isInstantPractice
                      ? !!historyItem
                      : (answers[qIdx] !== undefined || !!historyItem);
                    const isCorrect = isInstantPractice ? historyItem?.isCorrect : undefined;

                    return (
                      <button
                        key={qIdx}
                        type="button"
                        onClick={() => handleNavigateToQuestion(qIdx)}
                        title={
                          isCurrent
                            ? `Câu ${qIdx + 1} (Đang làm)`
                            : isAnswered
                            ? isInstantPractice
                              ? `Câu ${qIdx + 1} (${isCorrect ? "Đúng" : "Chưa đúng"})`
                              : `Câu ${qIdx + 1} (Đã trả lời)`
                            : `Câu ${qIdx + 1} (Chưa làm)`
                        }
                        className={cn(
                          "h-9 sm:h-10 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center transition-all cursor-pointer active:scale-95 border outline-none focus:outline-none select-none",
                          isCurrent
                            ? "bg-[#5B8267] text-white border-[#5B8267] shadow-sm ring-2 ring-[#5B8267] ring-offset-2 ring-offset-white dark:ring-offset-slate-900 font-black z-10"
                            : isAnswered
                            ? isInstantPractice
                              ? isCorrect
                                ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60"
                                : "bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-900/60"
                              : "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60"
                            : "bg-slate-50 text-slate-600 border border-slate-200/80 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-slate-300"
                        )}
                      >
                        {qIdx + 1}
                      </button>
                    );
                  })}
                </div>

                {/* Legend / Chú thích trạng thái bảng câu hỏi */}
                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-md bg-[#5B8267]" />
                    <span>Đang làm</span>
                  </div>
                  {isInstantPractice ? (
                    <>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-md bg-emerald-500" />
                        <span>Đúng</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-md bg-rose-500" />
                        <span>Sai</span>
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-md bg-emerald-500" />
                      <span>Đã chọn</span>
                    </div>
                  )}
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-md bg-slate-200 dark:bg-slate-700" />
                    <span>Chưa làm</span>
                  </div>
                </div>
              </div>

              {/* Thẻ chuyển sang câu tiếp theo / Hoàn thành (Cột trái sticky không cần cuộn) */}
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-3 sm:p-3.5 shadow-2xs space-y-2 shrink-0">
                <button
                  type="button"
                  onClick={handleConfirmAndNext}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 sm:py-2.5 rounded-xl font-bold text-xs sm:text-sm text-white bg-[#5B8267] hover:bg-[#4a6b54] shadow-md shadow-[#5B8267]/25 hover:scale-[1.01] active:scale-[0.98] transition-all cursor-pointer"
                >
                  <span>
                    {isLastQuestion && isAllAnswered
                      ? "Hoàn thành & Xem kết quả"
                      : "Câu tiếp theo"}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <div className="text-xs text-slate-500 dark:text-slate-400 text-center leading-relaxed">
                  {isInstantPractice ? (
                    historyMap[currentQuestion.id] ? (
                      historyMap[currentQuestion.id].isCorrect ? (
                        <span className="text-[#5B8267] dark:text-emerald-400 font-bold inline-flex items-center gap-1.5 justify-center">
                          <span className="w-2 h-2 rounded-full bg-[#5B8267] animate-pulse shrink-0" />
                          Đã trả lời đúng! Nhấn Enter để tiếp tục
                        </span>
                      ) : (
                        <span className="text-amber-600 dark:text-amber-400 font-bold inline-flex items-center gap-1.5 justify-center">
                          <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
                          Cần củng cố. Nhấn Enter để tiếp tục
                        </span>
                      )
                    ) : (
                      <span className="text-slate-400 dark:text-slate-500">
                        Chưa chọn đáp án (chọn đáp án hoặc bấm để bỏ qua câu)
                      </span>
                    )
                  ) : selectedOptionId ? (
                    <span className="text-[#5B8267] dark:text-emerald-400 font-bold inline-flex items-center gap-1.5 justify-center">
                      <span className="w-2 h-2 rounded-full bg-[#5B8267] animate-pulse shrink-0" />
                      Đã chọn đáp án (Nhấn Enter để tiếp tục)
                    </span>
                  ) : (
                    <span className="text-slate-400 dark:text-slate-500">
                      Chưa chọn đáp án (có thể bấm để bỏ qua câu)
                    </span>
                  )}
                </div>
              </div>

              {/* Phím tắt nhanh hỗ trợ ở cột trái */}
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-3 sm:p-3.5 shadow-2xs flex-1 min-h-[120px] sm:min-h-[135px] flex flex-col justify-between text-xs text-slate-500 dark:text-slate-400">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 pb-2">
                  <span className="font-bold text-slate-700 dark:text-slate-200 text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                    <Keyboard className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span>Phím tắt nhanh:</span>
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                    Thao tác
                  </span>
                </div>

                <div className="space-y-2 py-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-300">Chọn đáp án:</span>
                    <div className="flex items-center gap-1">
                      <kbd className="px-1.5 py-0.5 text-[11px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded border border-slate-200 dark:border-slate-700">
                        1 ~ 4
                      </kbd>
                      <span className="text-[10px] text-slate-400">hoặc</span>
                      <kbd className="px-1.5 py-0.5 text-[11px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded border border-slate-200 dark:border-slate-700">
                        A ~ D
                      </kbd>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-300">Chuyển câu:</span>
                    <kbd className="px-2 py-0.5 text-[11px] font-mono font-bold bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 rounded border border-[#5B8267]/25">
                      Phím Enter ↵
                    </kbd>
                  </div>
                </div>

                <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800/60 text-[10.5px] text-slate-400 dark:text-slate-500 italic">
                  * Bấm phím số hoặc chữ cái để chọn nhanh đáp án
                </div>
              </div>
            </div>

            {/* CỘT PHẢI (Right Column - 7 cols): LÀM / ÔN QUIZ (Ngữ cảnh & Câu hỏi trắc nghiệm) */}
            <div className={cn(
              "lg:col-span-7 xl:col-span-7 flex flex-col space-y-2.5 sm:space-y-3",
              !hasFeedback && "self-stretch"
            )}>
              {/* Origin & Dialogue */}
              <QuizOriginCard
                originType={currentQuestion.originType}
                context={currentQuestion.originContext}
              />

              {/* Quiz Question Card */}
              <QuizQuestionCard
                question={currentQuestion}
                selectedOptionId={selectedOptionId}
                isAnswered={isInstantPractice && !!historyMap[currentQuestion.id]}
                onSelectOption={handleSelectOption}
              />

              {/* Instant Adaptive Feedback Panel (Only in Ôn Quiz with Instant Feedback) */}
              {isInstantPractice && historyMap[currentQuestion.id] && (
                <AdaptiveFeedbackPanel
                  key={`instant-feedback-${currentQuestion.id}`}
                  question={currentQuestion}
                  isCorrect={historyMap[currentQuestion.id].isCorrect}
                  previousRetention={historyMap[currentQuestion.id].previousRetention}
                  newRetention={historyMap[currentQuestion.id].newRetention}
                  newIntervalDays={historyMap[currentQuestion.id].newIntervalDays}
                  userSelectedOptionId={historyMap[currentQuestion.id].userSelectedId}
                  onNextQuestion={handleConfirmAndNext}
                  isLastQuestion={isLastQuestion && isAllAnswered}
                  nextButtonLabel={
                    isLastQuestion && isAllAnswered
                      ? "Hoàn thành & Xem tổng kết →"
                      : "Câu tiếp theo →"
                  }
                />
              )}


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