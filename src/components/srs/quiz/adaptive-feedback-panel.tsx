"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  ArrowRight,
  RotateCcw,
  History,
  Volume2,
  Sparkles,
  Loader2,
} from "lucide-react";
import { SrsQuizQuestion } from "@/types/srs";
import { cn } from "@/lib/utils";
import { RichTextViewer } from "@/components/ui/rich-text-viewer";

interface AdaptiveFeedbackPanelProps {
  question: SrsQuizQuestion;
  isCorrect: boolean;
  previousRetention: number;
  newRetention: number;
  newIntervalDays: number;
  onNextQuestion?: () => void;
  onReplayVideo?: () => void;
  isLastQuestion?: boolean;
  userSelectedOptionId?: string;
  nextButtonLabel?: string;
  className?: string;
}

export function AdaptiveFeedbackPanel({
  question,
  isCorrect,
  previousRetention,
  newRetention,
  newIntervalDays,
  onNextQuestion,
  onReplayVideo,
  isLastQuestion,
  userSelectedOptionId,
  nextButtonLabel,
  className,
}: AdaptiveFeedbackPanelProps) {
  const { adaptiveFeedback } = question;
  const aiFeedbackText = adaptiveFeedback.aiFeedback?.trim() || "";
  const baseExplanationText = adaptiveFeedback.baseExplanation?.trim() || "";
  const hasAiFeedback = aiFeedbackText.length > 0;
  const isPendingAi = Boolean(adaptiveFeedback.isPendingAiEvaluation) && !hasAiFeedback;
  const nativeProTipText = adaptiveFeedback.nativeProTip?.trim() || "";
  const showSeparateExplanation =
    hasAiFeedback && baseExplanationText.length > 0 && baseExplanationText !== aiFeedbackText;
  const showNativeProTip =
    nativeProTipText.length > 0 && nativeProTipText !== baseExplanationText;

  const hasOptions = Array.isArray(question.options) && question.options.length > 0;
  const selectedAnswerDisplay = userSelectedOptionId
    ? hasOptions
      ? question.options.find((o) => o.id === userSelectedOptionId)?.text || userSelectedOptionId
      : userSelectedOptionId
    : "—";
  const correctAnswerDisplay = hasOptions
    ? question.options.find((o) => o.id === question.correctOptionId)?.text ||
      question.correctOptionId ||
      "—"
    : question.correctOptionId || question.reading || question.kanjiWord || "—";

  const primaryExplanationText = hasAiFeedback
    ? aiFeedbackText
    : baseExplanationText ||
      (isCorrect ? adaptiveFeedback.correctExplanation : adaptiveFeedback.wrongExplanation);

  // Lọc sạch nội dung ví dụ thực tế:
  // Nếu usageExampleJp vô tình chứa câu hỏi tiếng Việt (e.g. "Hãy nhập cách đọc...", "Từ tiếng Nhật..."),
  // ưu tiên trích xuất từ trong ngoặc 「...」 hoặc fallback về kanjiWord/flashcard.word
  const rawJp = adaptiveFeedback.usageExampleJp || "";
  const bracketMatch = rawJp.match(/「([^」]+)」/);
  const isVietnamesePrompt =
    rawJp.includes("Hãy") ||
    rawJp.includes("Cách đọc") ||
    rawJp.includes("nghĩa là gì") ||
    rawJp.includes("tiếng Nhật");

  const displayExampleJp = bracketMatch
    ? isVietnamesePrompt
      ? `「${bracketMatch[1]}」`
      : rawJp
    : isVietnamesePrompt
    ? question.kanjiWord
      ? `「${question.kanjiWord}」`
      : ""
    : rawJp || (question.kanjiWord ? `「${question.kanjiWord}」` : "");

  const displayExampleVi =
    adaptiveFeedback.usageExampleVi ||
    (question.reading ? `Cách đọc: ${question.reading}` : "");

  // Past mistake history
  const mistakeHistory = adaptiveFeedback.pastMistakeHistory;

  const [speakingText, setSpeakingText] = useState<string | null>(null);

  // Audio speech synthesis helper - CHỈ ĐỌC TIẾNG NHẬT, LOẠI BỎ TOÀN BỘ TIẾNG VIỆT
  const handlePlayAudio = (text: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      if (speakingText === text && window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
        setSpeakingText(null);
        return;
      }

      window.speechSynthesis.cancel();
      let textToSpeak = text;
      const bMatch = text.match(/「([^」]+)」/);
      if (bMatch) {
        textToSpeak = bMatch[1];
      } else {
        textToSpeak = text.replace(/^(Hãy|Cách đọc|Từ tiếng Nhật|Chọn|Điền).*?[:：]/i, "").trim();
      }
      const utterance = new SpeechSynthesisUtterance(textToSpeak || text);
      utterance.lang = "ja-JP";
      utterance.rate = 0.85;
      utterance.onend = () => setSpeakingText(null);
      utterance.onerror = () => setSpeakingText(null);
      setSpeakingText(text);
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div
      className={cn(
        "rounded-2xl border p-3.5 sm:p-4 shadow-xs transition-colors duration-200 flex flex-col justify-between",
        isCorrect
          ? "border-[#c7dccd] dark:border-[#7da78c]/55 bg-[#f3f7f4]/50 dark:bg-[#5B8267]/15"
          : "border-amber-200 dark:border-amber-800/80 bg-amber-50/40 dark:bg-amber-950/20",
        className
      )}
    >
      {/* 1. Header: Phản hồi thích ứng AI */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-200/80 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div
            className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
              isCorrect ? "bg-[#5B8267] text-white" : "bg-amber-500 text-white"
            }`}
          >
            {isCorrect ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
          </div>
          <div>
            <h4
              className={`text-sm font-black tracking-tight ${
                isCorrect
                  ? "text-[#27372e] dark:text-[#c7dccd]"
                  : "text-amber-900 dark:text-amber-300"
              }`}
            >
              {isCorrect ? "Đáp án chính xác!" : "Chưa chính xác"}
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Phân tích chi tiết và phản hồi thích ứng từ AI.
            </p>
          </div>
        </div>

        {/* Badge Phản hồi AI thích ứng */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-[#5B8267]/20 dark:border-[#7da78c]/50 self-start sm:self-auto shadow-2xs">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Adaptive Feedback</span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* NỘI DUNG: ADAPTIVE FEEDBACK & AI MEMORY PAST MISTAKE RECALL (KHÓA CỐ ĐỊNH) */}
      {/* ========================================================================= */}
      <div className="space-y-3 py-2 flex-1 min-h-0 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
          {/* Choice Comparison (If in Review Mode) */}
          {userSelectedOptionId && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-2xs space-y-2">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-slate-500 font-medium shrink-0">Đáp án bạn đã chọn:</span>
                <span
                  className={`font-bold text-right ${
                    isCorrect
                      ? "text-[#5B8267] dark:text-[#b5dec0]"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {selectedAnswerDisplay}
                </span>
              </div>
              {!isCorrect && (
                <div className="flex items-center justify-between gap-3 text-xs pt-1.5 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500 font-medium shrink-0">Đáp án chính xác:</span>
                  <span className="font-bold text-right text-[#5B8267] dark:text-[#b5dec0]">
                    {correctAnswerDisplay}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Banner trạng thái khi hệ thống đang phân tích phản hồi cá nhân hóa bất đồng bộ */}
          {isPendingAi && (
            <div className="rounded-2xl border border-amber-200/90 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/30 px-4 py-2.5 flex items-center gap-2.5 text-xs text-amber-800 dark:text-amber-200">
              <Loader2 className="w-4 h-4 animate-spin text-amber-600 dark:text-amber-400 shrink-0" />
              <span>
                Hệ thống đang phân tích phản hồi thích ứng cho câu trả lời này. Kết quả và giải thích gốc đã sẵn sàng bên dưới.
              </span>
            </div>
          )}

          {/* 1.1 Result Title & Why Correct/Wrong */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-2.5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                {hasAiFeedback
                  ? "Phản hồi thích ứng"
                  : isCorrect
                  ? "Phân tích vì sao đúng"
                  : "Phân tích & Giải thích"}
              </span>
              <span
                className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full ${
                  isCorrect
                    ? "bg-[#e2ede5] dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] dark:border dark:border-[#7da78c]/45"
                    : "bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300"
                }`}
              >
                {isCorrect ? "✓ Ghi nhớ vững vàng" : "Cần ôn tập lại"}
              </span>
            </div>

            <h3
              className={`text-sm sm:text-base font-extrabold ${
                isCorrect
                  ? "text-[#27372e] dark:text-[#c7dccd]"
                  : "text-amber-900 dark:text-amber-300"
              }`}
            >
              {isCorrect ? adaptiveFeedback.correctTitle : "Cần củng cố thêm!"}
            </h3>

            {primaryExplanationText && (
              <RichTextViewer
                content={primaryExplanationText}
                stripLinks
                className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-normal"
              />
            )}
          </div>

          {/* 1.2 Giải thích đáp án & Ngữ cảnh sử dụng / Native Pro Tip */}
          {(showSeparateExplanation || showNativeProTip || displayExampleJp) && (
            <div className="rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-4 space-y-2.5">
              {showSeparateExplanation && (
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#5B8267] dark:text-[#a3c4ad]">
                    <Lightbulb className="w-4 h-4" />
                    <span>Giải thích chi tiết đáp án</span>
                  </div>
                  <RichTextViewer
                    content={baseExplanationText}
                    stripLinks
                    className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed"
                  />
                </div>
              )}

              {showNativeProTip && (
                <div
                  className={
                    showSeparateExplanation
                      ? "pt-2 border-t border-slate-100 dark:border-slate-800/80 space-y-1"
                      : "space-y-1"
                  }
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-[#5B8267] dark:text-[#a3c4ad]">
                    <Lightbulb className="w-4 h-4" />
                    <span>Mẹo từ người bản xứ (Native Pro-tip)</span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {nativeProTipText}
                  </p>
                </div>
              )}

              {/* Real Example */}
              {displayExampleJp && (
                <div
                  className={
                    showSeparateExplanation || showNativeProTip
                      ? "pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs flex items-center justify-between gap-2"
                      : "text-xs flex items-center justify-between gap-2"
                  }
                >
                  <div className="space-y-0.5">
                    <div className="font-bold text-slate-800 dark:text-slate-200">
                      {displayExampleJp}
                    </div>
                    {displayExampleVi && (
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {displayExampleVi}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handlePlayAudio(displayExampleJp, e)}
                    className={cn(
                      "p-1.5 rounded-lg transition-colors shrink-0 cursor-pointer",
                      speakingText === displayExampleJp
                        ? "text-[#5B8267] bg-[#5B8267]/10 animate-pulse"
                        : "text-slate-400 hover:text-[#5B8267] hover:bg-slate-100 dark:hover:bg-slate-800"
                    )}
                    title={speakingText === displayExampleJp ? "Dừng phát âm" : "Nghe phát âm ví dụ tiếng Nhật"}
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 1.3 LỊCH SỬ SAI TRONG QUÁ KHỨ (Ký ức AI - Nằm dưới cùng) */}
          {mistakeHistory && (
            <div
              className={`rounded-2xl border p-4 sm:p-5 space-y-2 transition-all ${
                isCorrect
                  ? "bg-gradient-to-r from-[#f3f7f4] to-[#e2ede5]/60 dark:from-[#5B8267]/20 dark:to-[#27372e]/30 border-[#c7dccd] dark:border-[#7da78c]/50"
                  : "bg-gradient-to-r from-amber-50 to-orange-50/60 dark:from-amber-950/30 dark:to-orange-950/20 border-amber-200/90 dark:border-amber-800/70"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                      isCorrect
                        ? "bg-[#5B8267] text-white"
                        : "bg-amber-600 text-white"
                    }`}
                  >
                    <History className="w-3.5 h-3.5" />
                  </div>
                  <span
                    className={`text-xs font-black tracking-tight ${
                      isCorrect
                        ? "text-[#27372e] dark:text-[#c7dccd]"
                        : "text-amber-900 dark:text-amber-200"
                    }`}
                  >
                    {isCorrect
                      ? "Ký ức AI: Bạn đã khắc phục được lỗi sai trong quá khứ!"
                      : "Ký ức AI: Hồi xưa bạn cũng từng sai ở câu này nè!"}
                  </span>
                </div>

                <span className="text-[10px] font-mono font-semibold text-slate-400 bg-white/80 dark:bg-slate-800/80 px-2 py-0.5 rounded-full border border-slate-200/60 dark:border-slate-700">
                  Lần làm trước: {mistakeHistory.lastAttemptDate}
                </span>
              </div>

              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium pl-8">
                {isCorrect
                  ? mistakeHistory.successOvercomeNote || mistakeHistory.historyNote
                  : mistakeHistory.historyNote}
              </p>
            </div>
          )}
        </div>

      {/* ========================================================================= */}
      {/* 4. Action Buttons (Replay Video & Next Question)                         */}
      {/* ========================================================================= */}
      {(onReplayVideo || onNextQuestion) && (
        <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-200/80 dark:border-slate-800">
          {/* Replay Video Segment Button */}
          {onReplayVideo ? (
            <button
              type="button"
              onClick={onReplayVideo}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-2xs group cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#5B8267] transition-transform group-hover:-rotate-45" />
              <span>Phát lại phân đoạn chứa từ ({question.originContext.timestamp})</span>
            </button>
          ) : <div />}

          {/* Next Question / Finish Button */}
          {onNextQuestion && (
            <button
              type="button"
              onClick={onNextQuestion}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-2xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs sm:text-sm font-bold shadow-md shadow-[#5B8267]/25 transition-all hover:translate-x-0.5 cursor-pointer"
            >
              <span>{nextButtonLabel || (isLastQuestion ? "Xem tổng kết bài Quiz" : "Câu tiếp theo")}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
