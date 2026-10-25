"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Trophy,
  RotateCcw,
  Layers,
  Brain,
  CheckCircle2,
  XCircle,
  X,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import { QuizSessionResult } from "@/types/srs";
import { cn } from "@/lib/utils";
import { AdaptiveFeedbackPanel } from "./adaptive-feedback-panel";

interface QuizSummaryProps {
  result: QuizSessionResult;
  onRestart: () => void;
  onRetryMistakes?: () => void;
}

export function QuizSummary({ result, onRestart, onRetryMistakes }: QuizSummaryProps) {
  const {
    totalQuestions,
    correctCount,
    accuracyRate,
    updatedQuestions,
  } = result;

  // Selected question to display (null = viewing all numbered boxes)
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const currentItem = selectedIndex !== null ? updatedQuestions[selectedIndex] : null;

  // Animated score and progress bar states
  const [animatedPercent, setAnimatedPercent] = useState<number>(0);
  const [barPercent, setBarPercent] = useState<number>(0);

  useEffect(() => {
    // 1. Trigger the progress bar width expansion
    const barTimer = setTimeout(() => {
      setBarPercent(accuracyRate);
    }, 120);

    // 2. Animate the number counter from 0 to accuracyRate smoothly
    const duration = 1200; // 1.2s
    const startTime = performance.now();

    const animateNumber = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const currentVal = Math.round(easeOut * accuracyRate);

      setAnimatedPercent(currentVal);

      if (progress < 1) {
        requestAnimationFrame(animateNumber);
      } else {
        setAnimatedPercent(accuracyRate);
      }
    };

    const animFrame = requestAnimationFrame(animateNumber);

    return () => {
      clearTimeout(barTimer);
      cancelAnimationFrame(animFrame);
    };
  }, [accuracyRate]);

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
          <div className="flex flex-wrap items-center gap-2.5 shrink-0 w-full md:w-auto justify-center md:justify-end">
            {totalQuestions - correctCount > 0 && onRetryMistakes && (
              <button
                type="button"
                onClick={onRetryMistakes}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs font-bold text-amber-700 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors shadow-2xs cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-amber-500" />
                <span>Luyện lại {totalQuestions - correctCount} câu sai</span>
              </button>
            )}

            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-colors shadow-2xs cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
              <span>{totalQuestions - correctCount > 0 ? "Làm lại toàn bộ" : "Làm lại Quiz"}</span>
            </button>

            <Link
              href={`/srs?quiz_completed=true&due_reviewed=${result.dueReviewedCount ?? 0}&reviewed=${result.totalQuestions}&correct=${result.correctCount}&accuracy=${result.accuracyRate}&solidified=${result.solidifiedCount || 0}`}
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

        {/* Score Metric: Độ chính xác & Thanh Progress Bar kéo dài toàn bộ chiều rộng */}
        <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-baseline gap-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Độ chính xác:
              </span>
              <span className="text-3xl sm:text-4xl font-black text-[#5B8267] dark:text-emerald-400 tracking-tight font-mono">
                {animatedPercent}%
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center px-3.5 py-1 rounded-full text-xs font-bold bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/20">
                {correctCount} / {totalQuestions} câu đúng
              </span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 hidden sm:inline">
                {accuracyRate >= 80 ? "Xuất sắc! 🎉" : accuracyRate >= 50 ? "Khá tốt! 👏" : "Cần ôn tập thêm 💪"}
              </span>
            </div>
          </div>

          {/* Thanh progress bar kéo dài toàn bộ chiều rộng banner */}
          <div className="space-y-1.5">
            <div className="h-3 w-full bg-slate-100 dark:bg-slate-800/80 rounded-full overflow-hidden p-0.5">
              <div
                className="h-full bg-gradient-to-r from-[#5B8267] via-emerald-500 to-teal-400 rounded-full transition-all duration-1000 ease-out shadow-xs"
                style={{ width: `${Math.max(barPercent > 0 ? 3 : 0, barPercent)}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] font-semibold text-slate-400 px-0.5">
              <span>0%</span>
              <span>50%</span>
              <span>100%</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Main Review Section: 2-Column Split (Cột trái: Các ô số câu hỏi; Cột phải: Đáp án & Phân tích) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ========================================================================= */}
        {/* CỘT TRÁI (Left Column): Danh sách ô câu hỏi / Chi tiết câu đang chọn       */}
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
              {selectedIndex === null
                ? "Nhấn ô số để xem chi tiết"
                : "Đang xem chi tiết câu"}
            </span>
          </div>

          {/* TRƯỜNG HỢP 1: Chưa chọn câu nào -> Hiện các ô số như lúc làm quiz (xanh đúng / đỏ sai) */}
          {selectedIndex === null ? (
            <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Kết quả từng câu
                </span>
                <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-400">
                  <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    {correctCount} đúng
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    {totalQuestions - correctCount} sai
                  </span>
                </div>
              </div>

              {/* Các ô số vuông vắn như lúc làm quiz */}
              <div className="grid grid-cols-5 gap-2.5">
                {updatedQuestions.map((item, idx) => (
                  <button
                    key={item.question.id}
                    type="button"
                    onClick={() => setSelectedIndex(idx)}
                    className={cn(
                      "h-16 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all duration-200 cursor-pointer shadow-2xs hover:scale-105 active:scale-95 group",
                      item.isCorrect
                        ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-2 border-emerald-500/80 hover:bg-emerald-100 hover:border-emerald-600 shadow-emerald-500/10"
                        : "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-2 border-rose-500/80 hover:bg-rose-100 hover:border-rose-600 shadow-rose-500/10"
                    )}
                    title={`Câu ${idx + 1}: ${item.isCorrect ? "Đúng" : "Chưa đúng"} - Nhấn để xem chi tiết`}
                  >
                    <span className="text-base sm:text-lg font-black leading-none">{idx + 1}</span>
                    <span className="text-[10px] font-extrabold flex items-center gap-0.5">
                      {item.isCorrect ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                          <span>Đúng</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3 h-3 text-rose-600 dark:text-rose-400" />
                          <span>Sai</span>
                        </>
                      )}
                    </span>
                  </button>
                ))}
              </div>

              <p className="text-[11px] text-slate-400 text-center pt-1">
                Nhấn vào một ô số để xem câu hỏi và câu trả lời bạn đã chọn.
              </p>
            </div>
          ) : (
            /* TRƯỜNG HỢP 2: Đã chọn 1 câu -> Các ô còn lại bị ẩn đi, hiện câu hỏi & câu trả lời đã chọn + nút tắt */
            <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-4 animate-in fade-in duration-200">
              {/* Header: Ô số + tiêu đề câu + nút tắt */}
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  {/* Ô vuông số như lúc làm quiz */}
                  <div
                    className={cn(
                      "w-12 h-12 rounded-2xl flex flex-col items-center justify-center font-black text-sm shrink-0 border-2 shadow-xs",
                      currentItem?.isCorrect
                        ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-500"
                        : "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-500"
                    )}
                  >
                    <span>{selectedIndex + 1}</span>
                    <span className="text-[9px] font-bold leading-none">
                      {currentItem?.isCorrect ? "Đúng" : "Sai"}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Câu {selectedIndex + 1}
                      </span>
                      <span
                        className={cn(
                          "text-[10px] font-extrabold px-2 py-0.5 rounded-full",
                          currentItem?.isCorrect
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/50"
                            : "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200/50"
                        )}
                      >
                        {currentItem?.isCorrect ? "Đúng" : "Chưa đúng"}
                      </span>
                    </div>
                    <h4 className="text-sm font-extrabold text-slate-900 dark:text-white mt-0.5">
                      {currentItem?.question.kanjiWord || currentItem?.question.title}
                    </h4>
                  </div>
                </div>

                {/* Góc trên cùng bên phải: Nút Tắt và bên dưới là 2 nút arrow Câu trước / Câu sau */}
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedIndex(null)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors shadow-2xs cursor-pointer"
                    title="Tắt câu này để hiện lại danh sách tất cả các ô câu hỏi"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Tắt</span>
                  </button>

                  {/* Nút arrow câu trước và câu sau nằm ngay dưới nút Tắt góc trên cùng bên phải */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={selectedIndex === 0}
                      onClick={() =>
                        setSelectedIndex((prev) => (prev !== null ? Math.max(0, prev - 1) : 0))
                      }
                      className="px-2 py-1 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-colors shadow-2xs flex items-center gap-1 cursor-pointer"
                      title="Câu trước"
                    >
                      <ArrowLeft className="w-3 h-3" />
                      <span>Câu trước</span>
                    </button>

                    <button
                      type="button"
                      disabled={selectedIndex === updatedQuestions.length - 1}
                      onClick={() =>
                        setSelectedIndex((prev) =>
                          prev !== null ? Math.min(updatedQuestions.length - 1, prev + 1) : 0
                        )
                      }
                      className="px-2 py-1 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-colors shadow-2xs flex items-center gap-1 cursor-pointer"
                      title="Câu sau"
                    >
                      <span>Câu sau</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Nội dung câu hỏi */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Câu hỏi:
                </div>
                <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 leading-relaxed bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                  {currentItem?.question.question}
                </p>
              </div>

              {/* 4 Câu trả lời giống như lúc làm quiz */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <span>4 lựa chọn câu trả lời:</span>
                  <span>
                    {currentItem?.isCorrect ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Bạn đã chọn đúng
                      </span>
                    ) : (
                      <span className="text-rose-600 dark:text-rose-400 font-bold flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" />
                        Bạn đã chọn chưa đúng
                      </span>
                    )}
                  </span>
                </div>

                <div className="space-y-2">
                  {currentItem?.question.options.map((option, optIdx) => {
                    const isSelected = option.id === currentItem.userSelectedId;
                    const isCorrect = option.id === currentItem.question.correctOptionId;

                    return (
                      <div
                        key={option.id}
                        className={cn(
                          "p-3 rounded-2xl border transition-all text-xs sm:text-sm flex items-start gap-3 relative",
                          isCorrect
                            ? "border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold ring-2 ring-emerald-500/20 shadow-xs"
                            : isSelected && !isCorrect
                              ? "border-rose-400 bg-rose-50/80 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 ring-2 ring-rose-400/20 shadow-xs"
                              : "border-slate-200 dark:border-slate-800/80 opacity-60 bg-slate-50/60 dark:bg-slate-900/40 text-slate-600 dark:text-slate-400"
                        )}
                      >
                        {/* A, B, C, D Badge */}
                        <div
                          className={cn(
                            "w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black shrink-0 transition-colors",
                            isCorrect
                              ? "bg-emerald-500 text-white"
                              : isSelected && !isCorrect
                                ? "bg-rose-500 text-white"
                                : "bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700"
                          )}
                        >
                          {["A", "B", "C", "D"][optIdx]}
                        </div>

                        {/* Option Text & Subtext */}
                        <div className="flex-1 min-w-0">
                          <div className="leading-snug font-medium">
                            {option.text}
                          </div>
                          {option.subText && (
                            <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 font-normal">
                              {option.subText}
                            </div>
                          )}
                        </div>

                        {/* Status Label / Badge */}
                        <div className="shrink-0 flex items-center gap-1 self-center">
                          {isCorrect && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100/90 dark:bg-emerald-900/70 px-2 py-0.5 rounded-full border border-emerald-300/50">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                              {isSelected ? "Bạn đã chọn (Đúng)" : "Đáp án đúng"}
                            </span>
                          )}
                          {isSelected && !isCorrect && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 dark:text-rose-300 bg-rose-100/90 dark:bg-rose-900/70 px-2 py-0.5 rounded-full border border-rose-300/50">
                              <XCircle className="w-3 h-3 text-rose-600 dark:text-rose-400" />
                              Bạn đã chọn
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Nút tắt câu ở cuối để bấm tiện lợi */}
              <button
                type="button"
                onClick={() => setSelectedIndex(null)}
                className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Tắt câu này để hiện lại danh sách ô câu hỏi</span>
              </button>
            </div>
          )}
        </div>

        {/* ========================================================================= */}
        {/* CỘT PHẢI (Right Column): Mục hiển thị đáp án, phân tích & Flashcard       */}
        {/* ========================================================================= */}
        <div className="lg:col-span-7 xl:col-span-7 lg:sticky lg:top-4 space-y-4">
          {currentItem && selectedIndex !== null ? (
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
                  ? () => setSelectedIndex((prev) => (prev !== null ? prev + 1 : 0))
                  : undefined
              }
              nextButtonLabel="Xem câu tiếp theo"
              isLastQuestion={selectedIndex === updatedQuestions.length - 1}
            />
          ) : (
            <div className="rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 p-8 sm:p-12 text-center space-y-4 bg-white/50 dark:bg-slate-900/50">
              <div className="w-14 h-14 rounded-2xl bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center mx-auto">
                <Brain className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Chọn một câu hỏi để xem chi tiết
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                  Nhấn vào bất kỳ ô số câu hỏi màu xanh (đúng) hoặc màu đỏ (sai) ở bên trái để xem câu hỏi, đáp án đã chọn, giải thích AI và Flashcard.
                </p>
              </div>
              <div className="flex items-center justify-center gap-3 pt-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/60">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {correctCount} câu đúng
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200/60">
                  <XCircle className="w-3.5 h-3.5" />
                  {totalQuestions - correctCount} câu cần củng cố
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
