"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  ArrowRight,
  RotateCcw,
  RotateCw,
  History,
  Volume2,
  BookOpen,
  Sparkles,
  Layers,
  Film,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";
import { SrsQuizQuestion } from "@/types/srs";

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
}: AdaptiveFeedbackPanelProps) {
  const [activeTab, setActiveTab] = useState<"feedback" | "flashcard">("feedback");
  const [isFlipped, setIsFlipped] = useState<boolean>(false);

  const { adaptiveFeedback } = question;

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

  // Resolved Flashcard data for this item (with fallback)
  const flashcard = question.itemFlashcard || {
    word: question.kanjiWord || question.originContext.targetWord || "Từ vựng",
    reading: question.reading || "",
    romaji: "",
    meaning:
      question.options.find((o) => o.id === question.correctOptionId)?.text || "",
    partOfSpeech: "Cụm từ / Điểm ngữ pháp trọng tâm",
    jlptLevel: "N3",
    tags: ["Hội thoại", "Video trích dẫn"],
    exampleSentenceJp: displayExampleJp,
    exampleSentenceVi: displayExampleVi,
    videoTitle: question.originContext.videoTitle,
    timestamp: question.originContext.timestamp,
    videoThumbnail: question.originContext.videoThumbnail,
  };

  // Past mistake history
  const mistakeHistory = adaptiveFeedback.pastMistakeHistory;

  // Audio speech synthesis helper - CHỈ ĐỌC TIẾNG NHẬT, LOẠI BỎ TOÀN BỘ TIẾNG VIỆT
  const handlePlayAudio = (text: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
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
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div
      className={`rounded-3xl border p-5 sm:p-6 space-y-5 animate-in fade-in slide-in-from-bottom-3 duration-300 shadow-sm ${
        isCorrect
          ? "border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/40 dark:bg-emerald-950/20"
          : "border-amber-200 dark:border-amber-800/80 bg-amber-50/40 dark:bg-amber-950/20"
      }`}
    >
      {/* 1. Header Navigation Switcher: 2 Tabs [Adaptive Feedback] & [Flashcard] */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-slate-800">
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
                  ? "text-emerald-900 dark:text-emerald-300"
                  : "text-amber-900 dark:text-amber-300"
              }`}
            >
              {isCorrect ? "Đáp án Chính Xác! (+25 XP)" : "Chưa Chính Xác — Cần củng cố"}
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Phần giải đáp gồm 2 mục: Phản hồi AI thích ứng &amp; Thẻ Flashcard tương tác.
            </p>
          </div>
        </div>

        {/* 2 Segmented Tabs */}
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 shadow-2xs self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab("feedback")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === "feedback"
                ? "bg-[#5B8267] text-white shadow-xs"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>1. Adaptive Feedback</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("flashcard")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === "flashcard"
                ? "bg-[#5B8267] text-white shadow-xs"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>2. Flashcard của từ</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: ADAPTIVE FEEDBACK & AI MEMORY PAST MISTAKE RECALL                  */}
      {/* ========================================================================= */}
      {activeTab === "feedback" && (
        <div className="space-y-4 animate-in fade-in duration-200">
          {/* Choice Comparison (If in Review Mode) */}
          {userSelectedOptionId && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-2xs space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Đáp án bạn đã chọn:</span>
                <span
                  className={`font-bold ${
                    isCorrect
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {question.options.find((o) => o.id === userSelectedOptionId)?.text || "—"}
                </span>
              </div>
              {!isCorrect && (
                <div className="flex items-center justify-between text-xs pt-1.5 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500 font-medium">Đáp án chính xác:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {question.options.find((o) => o.id === question.correctOptionId)?.text || "—"}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* 1.1 Result Title & Why Correct/Wrong */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-2.5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                {isCorrect ? "Phân tích vì sao đúng" : "Phân tích vì sao sai"}
              </span>
              <span
                className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full ${
                  isCorrect
                    ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                    : "bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300"
                }`}
              >
                {isCorrect ? "✓ Ghi nhớ vững vàng" : "⚠️ Cần chú ý bẫy ngữ pháp"}
              </span>
            </div>

            <h3
              className={`text-sm sm:text-base font-extrabold ${
                isCorrect
                  ? "text-emerald-900 dark:text-emerald-300"
                  : "text-amber-900 dark:text-amber-300"
              }`}
            >
              {isCorrect ? adaptiveFeedback.correctTitle : "Cần củng cố thêm!"}
            </h3>

            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-normal">
              {isCorrect
                ? adaptiveFeedback.correctExplanation
                : adaptiveFeedback.wrongExplanation}
            </p>
          </div>

          {/* 1.2 Native Speaker Pro Tip (Mẹo người bản xứ) */}
          <div className="rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-[#5B8267] dark:text-emerald-400">
                <Lightbulb className="w-4 h-4" />
                <span>Mẹo từ người bản xứ (Native Pro-tip)</span>
              </div>

              {/* Nút gợi ý chuyển xem Flashcard */}
              <button
                type="button"
                onClick={() => setActiveTab("flashcard")}
                className="text-[11px] font-bold text-[#5B8267] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>Xem Flashcard từ này</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {adaptiveFeedback.nativeProTip}
            </p>

            {/* Real Example */}
            {displayExampleJp && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs flex items-center justify-between gap-2">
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
                  className="p-1.5 rounded-lg text-slate-400 hover:text-[#5B8267] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                  title="Nghe phát âm ví dụ tiếng Nhật"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* 1.3 LỊCH SỬ SAI TRONG QUÁ KHỨ (Ký ức AI - Nằm dưới cùng) */}
          {mistakeHistory && (
            <div
              className={`rounded-2xl border p-4 sm:p-5 space-y-2 transition-all ${
                isCorrect
                  ? "bg-gradient-to-r from-emerald-50 to-teal-50/60 dark:from-emerald-950/30 dark:to-teal-950/20 border-emerald-200/80 dark:border-emerald-800/60"
                  : "bg-gradient-to-r from-amber-50 to-orange-50/60 dark:from-amber-950/30 dark:to-orange-950/20 border-amber-200/90 dark:border-amber-800/70"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                      isCorrect
                        ? "bg-emerald-600 text-white"
                        : "bg-amber-600 text-white"
                    }`}
                  >
                    <History className="w-3.5 h-3.5" />
                  </div>
                  <span
                    className={`text-xs font-black tracking-tight ${
                      isCorrect
                        ? "text-emerald-900 dark:text-emerald-200"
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
      )}

      {/* ========================================================================= */}
      {/* TAB 2: FLASHCARD CỦA ITEM ĐÓ (Interactive 2-Sided Flashcard)              */}
      {/* ========================================================================= */}
      {activeTab === "flashcard" && (
        <div className="space-y-3 animate-in fade-in duration-200">
          <div className="flex items-center justify-between text-xs text-slate-500 px-1">
            <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Thẻ Flashcard SRS của từ: <strong>{flashcard.word}</strong></span>
            </span>
            <button
              type="button"
              onClick={() => setIsFlipped((prev) => !prev)}
              className="inline-flex items-center gap-1 text-[#5B8267] hover:text-[#4a6b54] font-bold cursor-pointer transition-colors"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>{isFlipped ? "Quay lại Mặt trước" : "Lật xem Mặt sau"}</span>
            </button>
          </div>

          {/* Interactive Flashcard Card Body */}
          <div
            onClick={() => setIsFlipped((prev) => !prev)}
            className="w-full bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-7 shadow-xs hover:border-[#5B8267] transition-all duration-300 cursor-pointer select-none space-y-4 group relative overflow-hidden"
          >
            {/* Top Row: JLPT Badge + Card Side Indicator */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#5B8267]/15 text-[#5B8267] dark:bg-emerald-500/20 dark:text-emerald-400 border border-[#5B8267]/20">
                  {flashcard.jlptLevel || "JLPT N3"}
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  {flashcard.tags?.join(" • ") || "Ngữ cảnh video"}
                </span>
              </div>

              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 group-hover:text-[#5B8267] transition-colors">
                <RotateCw className="w-3 h-3 group-hover:rotate-180 transition-transform duration-500" />
                <span>{isFlipped ? "Mặt Sau (Nghĩa & Ví dụ)" : "Mặt Trước (Nhấn để lật)"}</span>
              </span>
            </div>

            {/* Front Side: Target Word, Furigana, Romaji, Audio */}
            {!isFlipped ? (
              <div className="py-6 text-center space-y-3">
                {/* Furigana */}
                <p className="text-sm sm:text-base font-bold text-[#5B8267] dark:text-emerald-400 tracking-wider">
                  【{flashcard.reading || flashcard.word}】
                </p>

                {/* Main Kanji */}
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight">
                  {flashcard.word}
                </h2>

                {/* Romaji */}
                {flashcard.romaji && (
                  <p className="text-xs sm:text-sm font-semibold text-slate-400">
                    {flashcard.romaji}
                  </p>
                )}

                {/* Play Audio Button */}
                <div className="pt-2 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={(e) => handlePlayAudio(flashcard.word, e)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-[#5B8267] hover:text-white text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors shadow-2xs"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>Nghe phát âm chuẩn</span>
                  </button>

                  <span className="text-xs text-slate-400">
                    (Nhấp bất kỳ đâu trên thẻ để lật mặt sau)
                  </span>
                </div>
              </div>
            ) : (
              /* Back Side: Full Meaning, Part of Speech, Video Context Sentence */
              <div className="py-2 space-y-4 animate-in fade-in duration-200">
                {/* Vietnamese Meaning & Part of Speech */}
                <div className="space-y-1 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="flex items-baseline justify-between gap-2 flex-wrap">
                    <h3 className="text-lg sm:text-xl font-black text-[#5B8267] dark:text-emerald-400">
                      {flashcard.meaning}
                    </h3>
                    {flashcard.partOfSpeech && (
                      <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {flashcard.partOfSpeech}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 font-mono">
                    {flashcard.word} 【{flashcard.reading}】
                  </p>
                </div>

                {/* Example sentence from video */}
                {flashcard.exampleSentenceJp && (
                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-3.5 space-y-1.5 border border-slate-200/80 dark:border-slate-700/80">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                      <span>Câu ví dụ thực tế trong video:</span>
                      <button
                        type="button"
                        onClick={(e) => handlePlayAudio(flashcard.exampleSentenceJp!, e)}
                        className="p-1 rounded text-slate-400 hover:text-[#5B8267] transition-colors"
                        title="Nghe câu ví dụ"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                      {flashcard.exampleSentenceJp}
                    </p>
                    {flashcard.exampleSentenceVi && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 italic">
                        {flashcard.exampleSentenceVi}
                      </p>
                    )}
                  </div>
                )}

                {/* Video Citation Info */}
                <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                  <div className="flex items-center gap-2 truncate">
                    <Film className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
                    <span className="truncate font-medium">{flashcard.videoTitle}</span>
                    <span className="font-mono text-slate-400 shrink-0">
                      ({flashcard.timestamp})
                    </span>
                  </div>

                  <Link
                    href={`/srs/flashcards?words=${question.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5B8267] hover:underline shrink-0"
                  >
                    <span>Mở Flashcards Studio</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. Action Buttons (Replay Video & Next Question)                         */}
      {/* ========================================================================= */}
      {(onReplayVideo || onNextQuestion) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-200/80 dark:border-slate-800">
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
