"use client";

import React, { useState } from "react";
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
  XCircle,
  Calendar,
  BookOpen,
  ChevronRight,
  Tv,
} from "lucide-react";
import { QuizSessionResult } from "@/types/srs";
import { cn } from "@/lib/utils";
import { EmbeddedVideoClip } from "./embedded-video-clip";
import { AdaptiveFeedbackPanel } from "./adaptive-feedback-panel";

interface QuizSummaryProps {
  result: QuizSessionResult;
  onRestart: () => void;
}

export function QuizSummary({ result, onRestart }: QuizSummaryProps) {
  const {
    totalQuestions,
    correctCount,
    accuracyRate,
    xpEarned,
    solidifiedCount,
    updatedQuestions,
  } = result;

  // Selected question to display in the right column
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const currentItem = updatedQuestions[selectedIndex] || updatedQuestions[0];

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-300">
      {/* 1. Trophy & Overall Score Header Banner */}
      <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm relative overflow-hidden">
        {/* Subtle Decorative Background Gradient */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#5B8267]/10 via-transparent to-emerald-500/10 pointer-events-none" />

        <div className="relative flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4 sm:gap-5 text-center md:text-left">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-[#5B8267] text-white flex items-center justify-center shadow-xl shadow-[#5B8267]/30 shrink-0">
              <Trophy className="w-8 h-8 sm:w-10 sm:h-10" />
            </div>

            <div className="space-y-1">
              <span className="text-xs font-black uppercase tracking-wider text-[#5B8267] dark:text-emerald-400 bg-[#5B8267]/10 dark:bg-emerald-950/40 px-3 py-1 rounded-full">
                Tổng kết phiên ôn tập SRS
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                Hoàn thành bài Quiz!
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-xl">
                Thuật toán SM-2 đã cập nhật độ vững bền trí nhớ cho toàn bộ các cụm từ bạn vừa ôn luyện. Hãy xem lại chi tiết từng câu bên dưới.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5 shrink-0 w-full md:w-auto justify-center md:justify-end">
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-colors shadow-2xs cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
              <span>Làm lại Quiz</span>
            </button>

            <Link
              href="/srs"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-colors shadow-2xs"
            >
              <Brain className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Trung tâm SRS</span>
            </Link>

            <Link
              href="/video_library"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold shadow-md shadow-[#5B8267]/25 transition-all hover:-translate-y-0.5"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Kho Video</span>
            </Link>
          </div>
        </div>

        {/* 4 Score Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mt-6 pt-6 border-t border-slate-100 dark:border-slate-800">
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-center">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Độ chính xác</div>
            <div className="text-2xl sm:text-3xl font-black text-[#5B8267] dark:text-emerald-400 mt-0.5">
              {accuracyRate}%
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {correctCount} / {totalQuestions} câu đúng
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-center">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Điểm kinh nghiệm</div>
            <div className="text-2xl sm:text-3xl font-black text-amber-500 mt-0.5">
              +{xpEarned} XP
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Thưởng phiên ôn tập
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-center">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Trí nhớ dài hạn</div>
            <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
              {solidifiedCount}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Từ đạt độ nhớ &gt;90%
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-center">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Số câu cần ôn lại</div>
            <div className="text-2xl sm:text-3xl font-black text-rose-500 mt-0.5">
              {totalQuestions - correctCount}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Câu trả lời chưa đúng
            </div>
          </div>
        </div>
      </div>

      {/* 2. Main Review Section: 2-Column Split (Cột trái: Danh sách câu; Cột phải: Đáp án & Phân tích) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ========================================================================= */}
        {/* CỘT TRÁI (Left Column): Danh sách các câu hỏi đã trả lời                   */}
        {/* ========================================================================= */}
        <div className="lg:col-span-5 xl:col-span-5 space-y-3">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <Brain className="w-4 h-4 text-[#5B8267]" />
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Danh sách câu hỏi ({updatedQuestions.length})
              </h3>
            </div>
            <span className="text-[11px] text-slate-400">
              Nhấn câu để xem giải thích bên phải
            </span>
          </div>

          <div className="space-y-2.5">
            {updatedQuestions.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              const userOption = item.question.options.find(
                (o) => o.id === item.userSelectedId
              );

              return (
                <div
                  key={item.question.id}
                  onClick={() => setSelectedIndex(idx)}
                  className={cn(
                    "p-4 rounded-2xl border transition-all duration-200 cursor-pointer space-y-2 relative text-left",
                    isSelected
                      ? "border-[#5B8267] bg-white dark:bg-slate-900 shadow-md ring-2 ring-[#5B8267]/20"
                      : "border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 hover:bg-white dark:hover:bg-slate-900 hover:border-[#5B8267]/40 shadow-2xs"
                  )}
                >
                  {/* Top: Status Badge + Question Title */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={cn(
                          "w-6 h-6 rounded-lg flex items-center justify-center shrink-0",
                          item.isCorrect
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                        )}
                      >
                        {item.isCorrect ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                      </div>

                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        Câu {idx + 1}: {item.question.kanjiWord || item.question.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={cn(
                          "text-[10px] font-extrabold px-2 py-0.5 rounded-full",
                          item.isCorrect
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/50"
                            : "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200/50"
                        )}
                      >
                        {item.isCorrect ? "Đúng" : "Chưa đúng"}
                      </span>
                      <ChevronRight
                        className={cn(
                          "w-4 h-4 transition-transform",
                          isSelected
                            ? "text-[#5B8267] translate-x-0.5"
                            : "text-slate-300 dark:text-slate-600"
                        )}
                      />
                    </div>
                  </div>

                  {/* Question Short Text */}
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-1">
                    {item.question.question}
                  </p>

                  {/* Footer: User's Choice & SM-2 Retention Score */}
                  <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-slate-100 dark:border-slate-800/80">
                    <span className="text-slate-400 truncate max-w-[220px]">
                      Bạn chọn:{" "}
                      <strong
                        className={
                          item.isCorrect
                            ? "text-emerald-600 dark:text-emerald-400 font-semibold"
                            : "text-rose-600 dark:text-rose-400 font-semibold"
                        }
                      >
                        {userOption?.text || "—"}
                      </strong>
                    </span>

                    <span className="font-mono text-[10px] text-slate-400 shrink-0">
                      Độ nhớ: <strong className="text-[#5B8267] dark:text-emerald-400">{item.newRetention}%</strong>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* CỘT PHẢI (Right Column): Mục hiển thị đáp án, phân tích & Flashcard       */}
        {/* ========================================================================= */}
        <div className="lg:col-span-7 xl:col-span-7 lg:sticky lg:top-4 space-y-4">
          {currentItem && (
            <>
              {/* Question Context Header Badge */}
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 shadow-2xs flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-xl bg-[#5B8267]/15 text-[#5B8267] font-black text-xs flex items-center justify-center">
                    {selectedIndex + 1}
                  </span>
                  <div>
                    <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                      Chi tiết câu {selectedIndex + 1}: {currentItem.question.kanjiWord || currentItem.question.title}
                    </h4>
                    <p className="text-[11px] text-slate-400 truncate">
                      {currentItem.question.originContext.videoTitle} ({currentItem.question.originContext.timestamp})
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={selectedIndex === 0}
                    onClick={() => setSelectedIndex((prev) => Math.max(0, prev - 1))}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-700 disabled:opacity-30 disabled:pointer-events-none hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    ← Câu trước
                  </button>
                  <button
                    type="button"
                    disabled={selectedIndex === updatedQuestions.length - 1}
                    onClick={() =>
                      setSelectedIndex((prev) =>
                        Math.min(updatedQuestions.length - 1, prev + 1)
                      )
                    }
                    className="px-2.5 py-1 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-700 disabled:opacity-30 disabled:pointer-events-none hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    Câu sau →
                  </button>
                </div>
              </div>

              {/* Embedded Video Clip of that item */}
              <div id="summary-embedded-video" className="scroll-mt-6">
                <EmbeddedVideoClip
                  key={currentItem.question.id}
                  context={currentItem.question.originContext}
                  targetWord={currentItem.question.kanjiWord}
                />
              </div>

              {/* Adaptive Feedback Panel (Adaptive Feedback + Flashcard Tabs) */}
              <AdaptiveFeedbackPanel
                key={`feedback-${currentItem.question.id}`}
                question={currentItem.question}
                isCorrect={currentItem.isCorrect}
                previousRetention={currentItem.previousRetention}
                newRetention={currentItem.newRetention}
                newIntervalDays={currentItem.newIntervalDays}
                userSelectedOptionId={currentItem.userSelectedId}
                onNextQuestion={
                  selectedIndex + 1 < updatedQuestions.length
                    ? () => setSelectedIndex((prev) => prev + 1)
                    : undefined
                }
                nextButtonLabel="Xem câu tiếp theo →"
                isLastQuestion={selectedIndex === updatedQuestions.length - 1}
                onReplayVideo={() => {
                  const el = document.getElementById("summary-embedded-video");
                  if (el) {
                    el.scrollIntoView({ behavior: "smooth", block: "center" });
                  }
                }}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
