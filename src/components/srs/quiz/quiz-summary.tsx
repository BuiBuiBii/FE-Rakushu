"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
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
  Volume2,
  Video,
  PenLine,
  Loader2,
  Flag,
} from "lucide-react";
import { QuizSessionResult } from "@/types/srs";
import { cn } from "@/lib/utils";
import { clearLastCompletedQuizAttemptId } from "@/lib/srs-launch";
import { AdaptiveFeedbackPanel } from "./adaptive-feedback-panel";
import { QuizMediaViewer } from "./quiz-media-viewer";
import { QuizPromptStage } from "./quiz-prompt-stage";
import { getQuestionTypeMeta, parseQuizPrompt } from "./quiz-question-meta";
import { LearnerReportModal } from "@/components/watch/learner-report-modal";

interface QuizSummaryProps {
  result: QuizSessionResult;
  onRestart: () => void;
  onRefreshEvaluation?: () => void;
  isRefreshingAi?: boolean;
  isRestarting?: boolean;
  headerExtra?: React.ReactNode;
}

export function QuizSummary({
  result,
  onRestart,
  onRefreshEvaluation,
  isRefreshingAi = false,
  isRestarting = false,
  headerExtra,
}: QuizSummaryProps) {
  const {
    totalQuestions,
    correctCount,
    accuracyRate,
    updatedQuestions,
  } = result;

  // Selected question to display in the right column (Mặc định chọn câu 1 để người học thấy ngay phần giải thích)
  const [selectedIndex, setSelectedIndex] = useState<number | null>(
    updatedQuestions && updatedQuestions.length > 0 ? 0 : null
  );
  const currentItem = selectedIndex !== null ? updatedQuestions[selectedIndex] : null;
  const questionCardScrollRef = useRef<HTMLDivElement | null>(null);
  const [isReportOpen, setIsReportOpen] = useState(false);

  // Cuộn mượt về đầu thẻ và đóng modal báo cáo khi chuyển câu hỏi
  useEffect(() => {
    setIsReportOpen(false);
    if (questionCardScrollRef.current) {
      questionCardScrollRef.current.scrollTop = 0;
    }
  }, [selectedIndex]);

  // Animated score and progress bar states
  const [animatedPercent, setAnimatedPercent] = useState<number>(0);
  const [barPercent, setBarPercent] = useState<number>(0);

  // Audio speech synthesis helper - đọc tiếng Nhật cho câu hỏi (hỗ trợ toggle Dừng khi click lại)
  const [speakingText, setSpeakingText] = useState<string | null>(null);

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

  const typeMeta = useMemo(
    () => (currentItem ? getQuestionTypeMeta(currentItem.question) : null),
    [currentItem]
  );
  const canonicalType = typeMeta?.code ?? null;
  const parsedPrompt = useMemo(
    () =>
      currentItem && canonicalType
        ? parseQuizPrompt(currentItem.question, canonicalType)
        : null,
    [currentItem, canonicalType]
  );
  const activeClozeAnswerText = useMemo(() => {
    if (!currentItem || !typeMeta?.isCloze) return null;
    const lookupId =
      currentItem.question.correctOptionId || currentItem.userSelectedId;
    if (!lookupId) return null;
    return (
      currentItem.question.options.find((opt) => opt.id === lookupId)?.text ||
      null
    );
  }, [currentItem, typeMeta]);

  const rawType = (currentItem?.question.questionType || "").toUpperCase();
  const isClozeMc = rawType === "TEXT_CLOZE" || rawType === "VIDEO_CLOZE";
  const hasOptions =
    Array.isArray(currentItem?.question.options) &&
    currentItem.question.options.length > 0;
  const explicitAnswerMode = currentItem?.question.answerMode;
  const isTypingQuestion =
    explicitAnswerMode === "Typing"
      ? true
      : explicitAnswerMode === "MultipleChoice"
      ? false
      : rawType.includes("TYPE_READING") ||
        rawType.includes("TYPE_MEANING") ||
        rawType.includes("DICTATION") ||
        !hasOptions ||
        (!isClozeMc && /typing|writing|input/i.test(rawType));

  // Trích xuất từ vựng trọng tâm tiếng Nhật để hiển thị nổi bật ở trung tâm câu hỏi
  const targetWord = useMemo(() => {
    if (!currentItem) return null;
    const bracketMatch = currentItem.question.question.match(/「([^」]+)」/);
    if (bracketMatch) return bracketMatch[1];
    if (
      currentItem.question.kanjiWord &&
      !currentItem.question.kanjiWord.includes("Hãy nhập") &&
      !currentItem.question.kanjiWord.includes("Từ tiếng Nhật") &&
      currentItem.question.kanjiWord !== currentItem.question.question
    ) {
      return currentItem.question.kanjiWord;
    }
    return null;
  }, [currentItem]);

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
    <div className="w-full h-full lg:h-[calc(100vh-20px)] lg:min-h-[600px] flex flex-col min-h-0 animate-in fade-in duration-300">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 sm:gap-3 items-stretch w-full flex-1 min-h-0">
        {/* ========================================================================= */}
        {/* CỘT TRÁI (Left Column: 5 cols lg/xl):                                      */}
        {/* 1. Trên: Khối thông báo tổng kết & Độ chính xác SIÊU GỌN                  */}
        {/* 2. Giữa: Danh sách câu hỏi đúng/sai - Ô HÌNH VUÔNG NHỎ GỌN                 */}
        {/* 3. Dưới: Chi tiết câu hỏi & các đáp án đã chọn (KÉO DÀI XUỐNG ĐÁY)        */}
        {/* ========================================================================= */}
        <div className="lg:col-span-5 xl:col-span-5 flex flex-col gap-2.5 h-full min-h-0">
          {/* 1. KHỐI THÔNG BÁO TỔNG KẾT & ĐỘ CHÍNH XÁC SIÊU GỌN */}
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 sm:p-3 shadow-xs relative overflow-hidden space-y-2 shrink-0">
            <div className="absolute inset-0 bg-gradient-to-br from-[#5B8267]/10 via-transparent to-[#7da78c]/10 pointer-events-none" />

            {/* Header: Icon cúp nhỏ + Tiêu đề */}
            <div className="relative flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-[#5B8267] text-white flex items-center justify-center shadow-xs shrink-0">
                  <Trophy className="w-3.5 h-3.5" />
                </div>
                <h2 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">
                  Hoàn thành bài Quiz!
                </h2>
              </div>
            </div>

            {/* Độ chính xác & Thanh tiến độ nhỏ gọn (chiếm ưu thế của thẻ) */}
            <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800/80 space-y-1">
              <div className="flex items-baseline justify-between">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Độ chính xác:
                </span>
                <span className="text-lg sm:text-xl font-black text-[#5B8267] dark:text-[#b5dec0] font-mono leading-none">
                  {animatedPercent}%
                </span>
              </div>

              {/* Progress Bar */}
              <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800/80 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#5B8267] via-[#7da78c] to-[#a3c4ad] rounded-full transition-all duration-1000 ease-out"
                  style={{ width: `${Math.max(barPercent > 0 ? 3 : 0, barPercent)}%` }}
                />
              </div>
            </div>
          </div>

          {/* 2. KHỐI DANH SÁCH CÂU HỎI ĐÚNG SAI - Ô HÌNH VUÔNG NHỎ GỌN (TĂNG KÍCH THƯỚC ~170px) */}
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 sm:p-3 shadow-xs flex flex-col justify-between shrink-0 h-[170px]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Brain className="w-3.5 h-3.5 text-[#5B8267]" />
                <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                  Danh sách câu hỏi ({updatedQuestions.length})
                </h3>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-semibold">
                <span className="flex items-center gap-1 text-[#5B8267] dark:text-[#b5dec0]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#5B8267] dark:bg-[#a3c4ad]" />
                  {correctCount} đúng
                </span>
                <span className="text-slate-300 dark:text-slate-700">•</span>
                <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                  {totalQuestions - correctCount} sai
                </span>
              </div>
            </div>

            {/* Grid các ô số câu hỏi: Ô HÌNH VUÔNG NHỎ GỌN, scrollbar siêu mỏng nếu >12 câu */}
            <div className="p-1 overflow-y-auto max-h-[105px] scrollbar-thin flex-1 min-h-0">
              <div className="flex flex-wrap gap-2">
                {updatedQuestions.map((item, idx) => {
                  const isCurrent = selectedIndex === idx;
                  return (
                    <button
                      key={item.question.id}
                      type="button"
                      onClick={() => setSelectedIndex(idx)}
                      className={cn(
                        "w-9.5 h-9.5 sm:w-10 sm:h-10 aspect-square rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all duration-150 cursor-pointer shadow-2xs group relative select-none shrink-0",
                        isCurrent
                          ? item.isCorrect
                            ? "bg-[#e2ede5] dark:bg-[#5B8267]/40 text-[#27372e] dark:text-[#f3f7f4] border-2 border-[#5B8267] dark:border-[#a3c4ad] shadow-xs font-black ring-2 ring-[#5B8267]/25 dark:ring-[#a3c4ad]/30"
                            : "bg-rose-100 dark:bg-rose-900/60 text-rose-900 dark:text-rose-100 border-2 border-rose-600 dark:border-rose-400 shadow-xs font-black ring-2 ring-rose-500/25"
                          : item.isCorrect
                          ? "bg-[#f3f7f4] dark:bg-[#5B8267]/20 text-[#395342] dark:text-[#b5dec0] border border-[#5B8267]/50 dark:border-[#7da78c]/55 hover:bg-[#e2ede5] dark:hover:bg-[#5B8267]/35"
                          : "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-500/60 hover:bg-rose-100 dark:hover:bg-rose-900/60"
                      )}
                      title={`Câu ${idx + 1}: ${item.isCorrect ? "Đúng" : "Chưa đúng"} - Nhấn để xem giải thích`}
                    >
                      <span className="text-xs sm:text-[13px] font-black leading-none">{idx + 1}</span>
                      <span className="text-[7.5px] sm:text-[8px] font-bold leading-none">
                        {item.isCorrect ? "Đúng" : "Sai"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="text-[9px] text-slate-400 text-center">
              Nhấn ô số để xem chi tiết câu hỏi và giải thích AI.
            </p>
          </div>

          {/* 3. THẺ CÂU HỎI & CÁC ĐÁP ÁN ĐÃ CHỌN (HỖ TRỢ CUỘN CHUỘT KHI NHIỀU THÔNG TIN) */}
          {currentItem && selectedIndex !== null && (
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs flex-1 min-h-0 flex flex-col animate-in fade-in duration-150 overflow-hidden">
              {/* Header: Số câu + Trạng thái + Ngữ cảnh video + Nút chuyển câu (Cố định ở đầu thẻ) */}
              <div className="flex items-center justify-between gap-2 p-3 sm:p-3.5 pb-2 border-b border-slate-100 dark:border-slate-800 shrink-0 bg-white/95 dark:bg-slate-900/95 z-10">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className={cn(
                      "w-6 h-6 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center font-black text-xs shrink-0 border",
                      currentItem.isCorrect
                        ? "bg-[#f3f7f4] dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] border-[#5B8267] dark:border-[#7da78c]"
                        : "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-500"
                    )}
                  >
                    <span>{selectedIndex + 1}</span>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Câu {selectedIndex + 1}/{updatedQuestions.length}
                      </span>
                      <span
                        className={cn(
                          "text-[9px] font-extrabold px-1.5 py-0.2 rounded-full",
                          currentItem.isCorrect
                            ? "bg-[#f3f7f4] text-[#395342] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] border border-[#c7dccd] dark:border-[#7da78c]/50"
                            : "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200/50"
                        )}
                      >
                        {currentItem.isCorrect ? "Đúng" : "Chưa đúng"}
                      </span>
                      {/* Video / Audio ngữ cảnh nhỏ gọn */}
                      {currentItem.question.originContext?.videoTitle &&
                        currentItem.question.originContext.videoTitle !== "Video ngữ cảnh" && (
                        <span className="inline-flex items-center gap-1 text-[9.5px] text-slate-500 dark:text-slate-400 bg-slate-100/70 dark:bg-slate-800/60 px-1.5 py-0.2 rounded border border-slate-200/50 dark:border-slate-700/50 max-w-[200px] truncate">
                          <Video className="w-2.5 h-2.5 text-[#5B8267] shrink-0" />
                          <span className="truncate">{currentItem.question.originContext.videoTitle}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Nút báo cáo sự cố + chuyển câu trước / sau */}
                <div className="flex items-center gap-1 shrink-0">
                  {currentItem.question.bankQuestionId && (
                    <button
                      type="button"
                      onClick={() => setIsReportOpen(true)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-transparent hover:border-rose-200 dark:hover:border-rose-900 transition-colors cursor-pointer mr-0.5"
                      title="Báo cáo sự cố câu hỏi này (đáp án sai, giải thích sai...)"
                      aria-label="Báo cáo sự cố câu hỏi này"
                    >
                      <Flag className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={selectedIndex === 0}
                    onClick={() =>
                      setSelectedIndex((prev) => (prev !== null ? Math.max(0, prev - 1) : 0))
                    }
                    className="px-2 py-1 rounded-lg text-[11px] font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-colors shadow-2xs flex items-center gap-0.5 cursor-pointer"
                    title="Câu trước"
                  >
                    <ArrowLeft className="w-3 h-3" />
                    <span className="hidden sm:inline">Trước</span>
                  </button>

                  <button
                    type="button"
                    disabled={selectedIndex === updatedQuestions.length - 1}
                    onClick={() =>
                      setSelectedIndex((prev) =>
                        prev !== null ? Math.min(updatedQuestions.length - 1, prev + 1) : 0
                      )
                    }
                    className="px-2 py-1 rounded-lg text-[11px] font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-colors shadow-2xs flex items-center gap-0.5 cursor-pointer"
                    title="Câu sau"
                  >
                    <span className="hidden sm:inline">Sau</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* KHU VỰC NỘI DUNG CÂU HỎI & CÁC ĐÁP ÁN: CHO PHÉP LĂN CHUỘT KHI NHIỀU THÔNG TIN (MEDIA, TEXT DÀI) */}
              <div
                ref={questionCardScrollRef}
                className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden scrollbar-thin p-3 sm:p-3.5 pt-2.5"
              >
                <div className="min-h-full flex flex-col justify-center gap-4">
                  {/* KHU VỰC CÂU HỎI TRỌNG TÂM - CĂN GIỮA ĐẦY ĐỦ */}
                  {canonicalType === "VIDEO_CLOZE" && parsedPrompt ? (
                    <div className="w-full py-1">
                      <QuizPromptStage
                        parsed={parsedPrompt}
                        selectedChoiceText={activeClozeAnswerText}
                        isAnswered={true}
                        revealedReading={currentItem.question.reading}
                        mediaNode={
                          currentItem.question.videoUrl ||
                          currentItem.question.audioUrl ||
                          currentItem.question.imageUrl ||
                          currentItem.question.originContext?.videoSrc ||
                          currentItem.question.originContext?.videoThumbnail ? (
                            <QuizMediaViewer
                              key={currentItem.question.id}
                              type={
                                currentItem.question.mediaType ||
                                currentItem.question.questionType
                              }
                              audioUrl={currentItem.question.audioUrl}
                              audioText={
                                targetWord ||
                                currentItem.question.kanjiWord ||
                                currentItem.question.reading ||
                                currentItem.question.originContext?.savedText
                              }
                              imageUrl={currentItem.question.imageUrl}
                              imageCaption={
                                currentItem.question.mediaMetadata?.videoTitle ||
                                currentItem.question.originContext?.videoTitle ||
                                parsedPrompt.focusToken ||
                                undefined
                              }
                              videoId={
                                currentItem.question.mediaMetadata?.videoId ||
                                (currentItem.question.mediaMetadata as any)
                                  ?.video_id ||
                                currentItem.question.originContext?.videoId
                              }
                              videoUrl={
                                currentItem.question.videoUrl ||
                                currentItem.question.originContext?.videoSrc
                              }
                              videoThumbnail={
                                currentItem.question.originContext?.videoThumbnail
                              }
                              videoTitle={
                                currentItem.question.mediaMetadata?.videoTitle ||
                                (currentItem.question.mediaMetadata as any)
                                  ?.video_title ||
                                currentItem.question.originContext?.videoTitle ||
                                "Video ngữ cảnh bài học"
                              }
                              timestamp={
                                currentItem.question.originContext?.timestamp
                              }
                              startTime={
                                currentItem.question.startTimeSeconds ??
                                currentItem.question.mediaMetadata?.startTime ??
                                (currentItem.question.mediaMetadata as any)
                                  ?.start_time ??
                                currentItem.question.originContext?.startTimeSeconds
                              }
                              endTime={
                                currentItem.question.endTimeSeconds ??
                                currentItem.question.mediaMetadata?.endTime ??
                                (currentItem.question.mediaMetadata as any)
                                  ?.end_time ??
                                currentItem.question.originContext?.endTimeSeconds
                              }
                              seamless={true}
                            />
                          ) : null
                        }
                      />
                    </div>
                  ) : (
                    <div className="flex flex-col justify-center items-center py-1 sm:py-1.5 space-y-2 w-full">
                {/* 1. MEDIA VIEWER (AUDIO / IMAGE / VIDEO) NẾU CÂU HỎI CÓ ĐA PHƯƠNG TIỆN */}
                {(currentItem.question.imageUrl ||
                  currentItem.question.audioUrl ||
                  currentItem.question.videoUrl ||
                  currentItem.question.questionType?.includes("LISTEN") ||
                  currentItem.question.questionType?.includes("AUDIO") ||
                  (currentItem.question.questionType?.includes("VIDEO") &&
                    currentItem.question.originContext?.videoSrc)) ? (
                  <div className="w-full max-w-lg shrink-0 flex justify-center">
                    <QuizMediaViewer
                      key={currentItem.question.id}
                      type={currentItem.question.mediaType || currentItem.question.questionType}
                      audioUrl={currentItem.question.audioUrl}
                      audioText={
                        targetWord ||
                        currentItem.question.kanjiWord ||
                        currentItem.question.reading ||
                        currentItem.question.originContext?.savedText
                      }
                      imageUrl={currentItem.question.imageUrl}
                      imageCaption={
                        currentItem.question.originContext?.videoTitle ||
                        targetWord ||
                        currentItem.question.kanjiWord
                      }
                      videoId={
                        currentItem.question.mediaMetadata?.videoId ||
                        (currentItem.question.mediaMetadata as any)?.video_id ||
                        currentItem.question.originContext?.videoId
                      }
                      videoUrl={
                        currentItem.question.videoUrl ||
                        currentItem.question.originContext?.videoSrc
                      }
                      videoThumbnail={currentItem.question.originContext?.videoThumbnail}
                      videoTitle={currentItem.question.originContext?.videoTitle}
                      timestamp={currentItem.question.originContext?.timestamp}
                      startTime={
                        currentItem.question.startTimeSeconds ??
                        currentItem.question.originContext?.startTimeSeconds
                      }
                      endTime={
                        currentItem.question.endTimeSeconds ??
                        currentItem.question.originContext?.endTimeSeconds
                      }
                      compact={true}
                    />
                  </div>
                ) : (
                  /* 2. BADGE TỪ VỰNG TIẾNG NHẬT NỔI BẬT (DÀNH CHO CÂU TRẮC NGHIỆM TỪ VỰNG) */
                  targetWord && (
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs">
                      <span className="text-2xl sm:text-3xl font-black font-japanese text-slate-900 dark:text-white tracking-wide">
                        「{targetWord}」
                      </span>
                      <button
                        type="button"
                        onClick={() => handlePlayAudio(targetWord)}
                        className={cn(
                          "p-1.5 rounded-xl shadow-2xs border transition-colors cursor-pointer",
                          speakingText === targetWord
                            ? "bg-[#5B8267]/15 border-[#5B8267] text-[#5B8267] animate-pulse"
                            : "bg-white dark:bg-slate-700 text-slate-400 hover:text-[#5B8267] border-slate-200/60 dark:border-slate-600"
                        )}
                        title={speakingText === targetWord ? "Dừng phát âm" : "Nghe phát âm từ vựng"}
                      >
                        <Volume2 className="w-4 h-4 text-[#5B8267]" />
                      </button>
                    </div>
                  )
                )}

                {/* Đề bài câu hỏi: Rõ ràng, căn giữa trang trọng */}
                <div className="w-full max-w-lg px-3 py-2 sm:py-2.5 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 shadow-2xs">
                  <p className="text-xs sm:text-[13px] font-bold text-slate-800 dark:text-slate-200 leading-relaxed text-center">
                    {currentItem.question.question}
                  </p>
                </div>
              </div>
                  )}

              {/* KHU VỰC DANH SÁCH CÂU TRẢ LỜI CỐ ĐỊNH / THU GỌN GỌN GÀNG THEO YÊU CẦU */}
              <div className="shrink-0 pt-1 pb-1">
                {isTypingQuestion ? (
                  /* DẠNG GÕ CHỮ (Writing / Dictation): 2 cột so sánh câu đã nhập vs đáp án đúng */
                  <div className="grid grid-cols-2 gap-2">
                    {/* Cột 1: Câu bạn đã viết */}
                    <div
                      className={cn(
                        "p-2.5 rounded-xl border flex flex-col justify-between text-xs min-h-[56px]",
                        currentItem.isCorrect
                          ? "border-[#5B8267] dark:border-[#7da78c] bg-[#f3f7f4]/80 dark:bg-[#5B8267]/20 text-[#27372e] dark:text-[#e2ede5]"
                          : "border-rose-400 bg-rose-50/80 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200"
                      )}
                    >
                      <div className="text-[9.5px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                        <span className="flex items-center gap-1">
                          <PenLine className="w-2.5 h-2.5" />
                          Bạn đã viết:
                        </span>
                        <span
                          className={cn(
                            "font-extrabold text-[9px]",
                            currentItem.isCorrect ? "text-[#5B8267] dark:text-[#b5dec0]" : "text-rose-600"
                          )}
                        >
                          {currentItem.isCorrect ? "Chính xác" : "Chưa đúng"}
                        </span>
                      </div>
                      <div className="font-japanese font-bold text-xs sm:text-sm mt-0.5 truncate">
                        {currentItem.userSelectedId || "(Không có nội dung nhập)"}
                      </div>
                    </div>

                    {/* Cột 2: Đáp án chuẩn xác */}
                    <div className="p-2.5 rounded-xl border border-[#5B8267] dark:border-[#7da78c] bg-[#f3f7f4]/80 dark:bg-[#5B8267]/20 text-[#27372e] dark:text-[#e2ede5] flex flex-col justify-between text-xs min-h-[56px]">
                      <div className="text-[9.5px] font-bold text-[#395342] dark:text-[#b5dec0] uppercase tracking-wider flex items-center justify-between">
                        <span>Đáp án chuẩn xác:</span>
                        <span className="font-extrabold text-[9px] text-[#395342] dark:text-[#b5dec0] bg-[#e2ede5] dark:bg-[#5B8267]/35 px-1 py-0.2 rounded border border-[#a3c4ad]/50 dark:border-[#7da78c]/50">
                          Chuẩn
                        </span>
                      </div>
                      <div className="font-japanese font-bold text-xs sm:text-sm mt-0.5 truncate">
                        {currentItem.question.correctOptionId ||
                          currentItem.question.reading ||
                          currentItem.question.kanjiWord}
                      </div>
                    </div>
                  </div>
                ) : (
                  /* DẠNG TRẮC NGHIỆM (Multiple Choice) - Grid 2 cột: A & C bên trái, B & D bên phải */
                  <div className="grid grid-cols-2 gap-1.5">
                    {currentItem.question.options.map((option, optIdx) => {
                      const isSelected = option.id === currentItem.userSelectedId;
                      const isCorrect = option.id === currentItem.question.correctOptionId;

                      return (
                        <div
                          key={option.id}
                          className={cn(
                            "px-2.5 py-1.5 sm:py-2 rounded-xl border transition-all text-xs flex items-center gap-2 relative min-h-[44px]",
                            isCorrect
                              ? "border-[#5B8267] dark:border-[#7da78c] bg-[#f3f7f4]/85 dark:bg-[#5B8267]/25 text-[#27372e] dark:text-[#e2ede5] font-semibold ring-1 ring-[#5B8267]/30 dark:ring-[#a3c4ad]/30 shadow-2xs"
                              : isSelected && !isCorrect
                              ? "border-rose-400 bg-rose-50/85 dark:bg-rose-950/50 text-rose-900 dark:text-rose-100 ring-1 ring-rose-400/30 shadow-2xs"
                              : "border-slate-200 dark:border-slate-800 opacity-60 bg-slate-50/60 dark:bg-slate-900/40 text-slate-600 dark:text-slate-400"
                          )}
                        >
                          <div
                            className={cn(
                              "w-5 h-5 rounded-md flex items-center justify-center text-[10.5px] font-black shrink-0",
                              isCorrect
                                ? "bg-[#5B8267] text-white"
                                : isSelected && !isCorrect
                                ? "bg-rose-500 text-white"
                                : "bg-white dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700"
                            )}
                          >
                            {["A", "B", "C", "D"][optIdx]}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="leading-snug font-medium line-clamp-2 text-[11.5px] sm:text-xs">
                              {option.text}
                            </div>
                            {option.subText && (
                              <div className="text-[9.5px] text-slate-400 dark:text-slate-500 mt-0.5 font-normal truncate">
                                {option.subText}
                              </div>
                            )}
                          </div>

                          {isCorrect && (
                            <span className="shrink-0 text-[8.5px] font-bold text-[#395342] dark:text-[#b5dec0] bg-[#e2ede5] dark:bg-[#5B8267]/35 px-1.5 py-0.5 rounded border border-[#a3c4ad]/60 dark:border-[#7da78c]/55">
                              {isSelected ? "Đúng" : "Đáp án đúng"}
                            </span>
                          )}
                          {isSelected && !isCorrect && (
                            <span className="shrink-0 text-[8.5px] font-bold text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-900/70 px-1.5 py-0.5 rounded border border-rose-300/50">
                              Đã chọn
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ========================================================================= */}
        {/* CỘT PHẢI BỰ (Right Column: 7 cols lg/xl):                                  */}
        {/* 1. Trên: Thanh hành động (Làm lại Quiz, Về SRS, Kho video)                  */}
        {/* 2. Dưới: Khu vực Giải thích Adaptive Feedback (KHÓA CỨNG CHIỀU CAO ĐÁY)    */}
        {/* ========================================================================= */}
        <div className="lg:col-span-7 xl:col-span-7 flex flex-col gap-2.5 min-w-0 h-full min-h-0">
          {/* THANH HÀNH ĐỘNG TRÊN CÙNG CỦA CỘT PHẢI */}
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 sm:p-3 shadow-xs flex flex-wrap items-center justify-between gap-2.5 shrink-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-[#5B8267]/20 dark:border-[#7da78c]/45 shrink-0 whitespace-nowrap">
                {correctCount} / {totalQuestions} câu đúng
                {result.totalAttemptQuestions && result.totalAttemptQuestions > totalQuestions
                  ? ` (làm ${totalQuestions}/${result.totalAttemptQuestions} câu)`
                  : ""}
              </span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 shrink-0 whitespace-nowrap">
                {accuracyRate >= 80 ? "Xuất sắc! 🎉" : accuracyRate >= 50 ? "Khá tốt! 👏" : "Cần ôn tập thêm 💪"}
              </span>
              {!result.isExpired &&
                result.status !== "Expired" &&
                result.status !== "Canceled" &&
                result.isEvaluated === false && (
                result.aiEvalTimedOut && onRefreshEvaluation ? (
                  <button
                    type="button"
                    disabled={isRefreshingAi}
                    onClick={onRefreshEvaluation}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 dark:hover:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 transition-colors cursor-pointer disabled:opacity-60 shrink-0 whitespace-nowrap"
                  >
                    {isRefreshingAi ? (
                      <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                    ) : (
                      <RotateCcw className="w-3 h-3 shrink-0" />
                    )}
                    <span>{isRefreshingAi ? "Đang kiểm tra..." : "Tải phản hồi AI"}</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 shrink-0 whitespace-nowrap">
                    <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                    <span>AI đang chấm...</span>
                  </span>
                )
              )}
              {headerExtra}
            </div>

            {/* Các nút hành động */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={onRestart}
                disabled={isRestarting}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
              >
                {isRestarting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400" />
                ) : (
                  <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
                )}
                <span>{isRestarting ? "Đang tạo lại..." : "Làm lại Quiz"}</span>
              </button>

              <Link
                href={
                  result.totalQuestions > 0
                    ? `/srs?quiz_completed=true&due_reviewed=${result.dueReviewedCount ?? 0}&reviewed=${result.totalQuestions}&correct=${result.correctCount}&accuracy=${result.accuracyRate}&solidified=${result.solidifiedCount || 0}`
                    : "/srs"
                }
                onClick={() => clearLastCompletedQuizAttemptId()}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-colors shadow-2xs"
              >
                <Brain className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Trung tâm SRS</span>
              </Link>

              <Link
                href="/video_library"
                onClick={() => clearLastCompletedQuizAttemptId()}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Kho Video</span>
              </Link>
            </div>
          </div>

          {/* KHU VỰC GIẢI THÍCH ADAPTIVE FEEDBACK (BÊN PHẢI BỰ) - KHÓA CỨNG CHIỀU CAO XUỐNG ĐÁY */}
          <div className="flex-1 min-h-0 flex flex-col">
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
                className="h-full"
              />
            ) : (
              /* Màn hình chờ khi chưa chọn câu hỏi nào */
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-8 sm:p-12 text-center space-y-3 bg-white/60 dark:bg-slate-900/60 h-full flex flex-col items-center justify-center">
                <div className="w-12 h-12 rounded-2xl bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center mx-auto">
                  <Brain className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                    Chọn một câu hỏi để xem chi tiết
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                    Nhấn vào bất kỳ ô số câu hỏi màu xanh (đúng) hoặc màu đỏ (sai) ở bên trái để xem câu hỏi, đáp án đã chọn và giải thích AI.
                  </p>
                </div>
                <div className="flex items-center justify-center gap-3 pt-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#f3f7f4] text-[#395342] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] border border-[#c7dccd] dark:border-[#7da78c]/50">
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

      {/* Modal Báo cáo sự cố câu hỏi Quiz sau khi nộp bài (sử dụng BankQuestionId gốc) */}
      {currentItem?.question.bankQuestionId && (
        <LearnerReportModal
          isOpen={isReportOpen}
          onClose={() => setIsReportOpen(false)}
          targetType="quiz"
          videoId={
            currentItem.question.originContext?.videoId ||
            currentItem.question.originContext?.videoSrc
          }
          videoTitle={currentItem.question.originContext?.videoTitle}
          timestampStr={currentItem.question.originContext?.timestamp}
          quizQuestion={{
            bankQuestionId: currentItem.question.bankQuestionId,
            title: currentItem.question.title,
            question: currentItem.question.question,
            correctAnswer:
              currentItem.question.options?.find(
                (o) => o.id === currentItem.question.correctOptionId
              )?.text ||
              currentItem.question.correctOptionId ||
              undefined,
          }}
        />
      )}
    </div>
  );
}
