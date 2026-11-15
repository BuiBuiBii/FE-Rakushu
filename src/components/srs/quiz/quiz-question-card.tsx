"use client";

import React, { useState, useEffect, useMemo } from "react";
import { CheckCircle2, XCircle, Keyboard, Eraser, Flag, Volume2, HelpCircle } from "lucide-react";
import { SrsQuizQuestion } from "@/types/srs";
import { cn } from "@/lib/utils";
import { LearnerReportModal } from "@/components/watch/learner-report-modal";
import { QuizMediaViewer } from "./quiz-media-viewer";

interface QuizQuestionCardProps {
  question: SrsQuizQuestion;
  selectedOptionId: string | null;
  isAnswered: boolean;
  onSelectOption: (optionId: string) => void;
}

export function QuizQuestionCard({
  question,
  selectedOptionId,
  isAnswered,
  onSelectOption,
}: QuizQuestionCardProps) {
  const [isReportOpen, setIsReportOpen] = useState(false);
  const cardScrollRef = React.useRef<HTMLDivElement | null>(null);

  // Tự động đóng modal và cuộn về đầu khi chuyển sang câu hỏi khác
  useEffect(() => {
    setIsReportOpen(false);
    if (cardScrollRef.current) {
      cardScrollRef.current.scrollTop = 0;
    }
  }, [question.id]);

  const rawType = (question.questionType || "").toUpperCase();
  const isTypeReading = rawType.includes("TYPE_READING");
  const isTypeMeaning = rawType.includes("TYPE_MEANING");
  const isAudioDictation =
    rawType.includes("DICTATION") ||
    rawType.includes("AUDIO") ||
    question.mediaType === "AUDIO";
  const isTypingQuestion =
    isTypeReading ||
    isTypeMeaning ||
    isAudioDictation ||
    !question.options ||
    question.options.length === 0 ||
    /typing|writing|input|fill|text/i.test(question.questionType || "");

  const questionTypeBadgeLabel = isTypeReading
    ? "Gõ chữ: Cách đọc Hiragana (TYPE_READING)"
    : isTypeMeaning
    ? "Gõ chữ: Nghĩa tiếng Việt (TYPE_MEANING)"
    : rawType.includes("LISTENING_DICTATION") || rawType.includes("AUDIO_DICTATION")
    ? "Nghe & Gõ chữ: (Audio Dictation)"
    : rawType.includes("VIDEO_DICTATION")
    ? "Video: Điền từ vào câu thoại"
    : isTypingQuestion
    ? "Câu hỏi gõ chữ (Writing)"
    : rawType.includes("LISTENING") || rawType.includes("AUDIO")
    ? "Trắc nghiệm: Luyện nghe (Listening)"
    : rawType.includes("IMAGE")
    ? "Trắc nghiệm: Ngữ cảnh hình ảnh (Image)"
    : rawType.includes("VIDEO")
    ? "Trắc nghiệm: Video clip ngữ cảnh"
    : rawType.includes("FURIGANA_READING")
    ? "Trắc nghiệm: Cách đọc Furigana"
    : rawType.includes("MEANING_TO_WORD")
    ? "Trắc nghiệm: Nghĩa → Từ tiếng Nhật"
    : rawType.includes("WORD_TO_MEANING")
    ? "Trắc nghiệm: Từ tiếng Nhật → Nghĩa"
    : null;

  // Trích xuất từ khóa trọng tâm (ưu tiên từ nằm trong ngoặc 「...」)
  const targetWord = useMemo(() => {
    const bracketMatch = question.question.match(/「([^」]+)」/);
    if (bracketMatch) return bracketMatch[1];
    if (
      question.kanjiWord &&
      !question.kanjiWord.includes("Hãy nhập") &&
      !question.kanjiWord.includes("Từ tiếng Nhật") &&
      question.kanjiWord !== question.question
    ) {
      return question.kanjiWord;
    }
    return null;
  }, [question.question, question.kanjiWord]);

  // Từ khóa ngắn gọn hiển thị ở góc trên (chỉ dành cho câu hỏi trắc nghiệm)
  const displayKeyword = useMemo(() => {
    if (targetWord) return targetWord;
    if (
      question.kanjiWord &&
      question.kanjiWord !== question.question &&
      !question.kanjiWord.includes("Hãy nhập") &&
      !question.kanjiWord.includes("Từ tiếng Nhật")
    ) {
      return question.kanjiWord;
    }
    return null;
  }, [targetWord, question.kanjiWord, question.question]);

  // Support keyboard shortcuts (1, 2, 3, 4 / A, B, C, D) only for Multiple Choice questions
  useEffect(() => {
    if (isTypingQuestion) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isAnswered) return;
      if (typeof document !== "undefined" && Boolean(document.querySelector('[role="dialog"]'))) {
        return;
      }
      const target = e.target as HTMLElement | null;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable
      ) {
        return;
      }

      const keyMap: Record<string, number> = {
        "1": 0,
        "2": 1,
        "3": 2,
        "4": 3,
        a: 0,
        b: 1,
        c: 2,
        d: 3,
        A: 0,
        B: 1,
        C: 2,
        D: 3,
      };

      if (keyMap[e.key] !== undefined) {
        const option = question.options[keyMap[e.key]];
        if (option) {
          onSelectOption(option.id);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAnswered, isTypingQuestion, onSelectOption, question.options]);

  const letterLabels = ["A", "B", "C", "D"];

  return (
    <div className="relative rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex-1 min-h-[460px] sm:min-h-[500px] lg:min-h-0 lg:h-full flex flex-col overflow-hidden">
      {/* Nút cờ Báo cáo sự cố câu hỏi Quiz (Góc trên bên phải thẻ) */}
      <button
        type="button"
        onClick={() => setIsReportOpen(true)}
        className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 p-2 rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer group/flag z-20"
        title="Báo cáo sự cố câu hỏi Quiz này"
        aria-label="Báo cáo sự cố câu hỏi Quiz này"
      >
        <Flag className="w-4 h-4 transition-transform group-hover/flag:scale-110" />
      </button>

      {/* Header bar: Luôn cố định phía trên cùng của thẻ */}
      <div className="shrink-0 w-full p-3.5 sm:p-4 lg:px-6 pb-2.5 sm:pb-3 border-b border-slate-100 dark:border-slate-800/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs z-10">
        <div className="flex items-center justify-between gap-2.5 flex-wrap pr-10">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold uppercase tracking-wider text-[#5B8267] dark:text-emerald-400 bg-[#5B8267]/10 dark:bg-emerald-950/40 px-3 py-1 rounded-full border border-[#5B8267]/15">
              {question.title}
            </span>
            {questionTypeBadgeLabel && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border",
                  isTypingQuestion
                    ? "bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                )}
              >
                {isTypingQuestion && <Keyboard className="w-3 h-3" />}
                <span>{questionTypeBadgeLabel}</span>
              </span>
            )}
          </div>

          {/* Chỉ hiển thị Từ khóa góc phải với câu hỏi Trắc nghiệm nhiều lựa chọn (Ẩn với câu Cloze/Điền khuyết cho đến khi đã trả lời) */}
          {!isTypingQuestion && (!rawType.includes("CLOZE") || isAnswered) && displayKeyword && (
            <div className="flex items-baseline gap-1.5 text-xs text-slate-400">
              <span>Từ khóa:</span>
              <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100 font-japanese">
                {displayKeyword}
              </span>
              {isAnswered && question.reading && !displayKeyword.includes(question.reading) && (
                <span className="text-xs text-slate-500 font-normal font-japanese">
                  ({question.reading})
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* KHU VỰC CUỘN NỘI DUNG (Đề bài, Media, Đáp án): Scrollbar không nằm sát viền ngoài hay nội dung */}
      <div className="flex-1 min-h-0 p-1 sm:p-1.5 pr-1.5 sm:pr-2.5">
        <div
          ref={cardScrollRef}
          className="h-full overflow-y-auto overflow-x-hidden pr-3 sm:pr-4 pl-3 sm:pl-4 py-3 sm:py-3.5 space-y-3.5 sm:space-y-4 scrollbar-thin"
        >
          {/* Với câu hỏi TRẮC NGHIỆM: Đề bài nằm trên đầu nội dung cuộn */}
          {!isTypingQuestion && (
            <div className="text-base sm:text-[17px] font-bold text-slate-900 dark:text-white leading-relaxed">
              {question.question}
            </div>
          )}

          {/* MEDIA VIEWER: Video clip / Audio hội thoại / Image (Chỉ render khi câu hỏi thực sự có Media từ Backend) */}
          {(question.videoUrl ||
            question.audioUrl ||
            question.imageUrl ||
            (question.mediaType === "VIDEO" && question.originContext?.videoSrc)) && (
            <div className="shrink-0 w-full max-w-xl mx-auto pt-1 pb-1">
              <QuizMediaViewer
                type={question.mediaType || question.questionType}
                audioUrl={question.audioUrl}
                audioText={targetWord || question.kanjiWord || question.originContext?.savedText}
                imageUrl={question.imageUrl}
                imageCaption={question.mediaMetadata?.videoTitle || question.originContext?.videoTitle || targetWord || question.kanjiWord}
                videoUrl={question.videoUrl || question.originContext?.videoSrc}
                videoThumbnail={question.originContext?.videoThumbnail}
                videoTitle={
                  question.mediaMetadata?.videoTitle ||
                  (question.mediaMetadata as any)?.video_title ||
                  question.originContext?.videoTitle ||
                  (question.mediaType === "AUDIO" ? "Audio hội thoại bài học" : "Video ngữ cảnh bài học")
                }
                timestamp={question.originContext?.timestamp}
                startTime={question.startTimeSeconds ?? question.mediaMetadata?.startTime ?? (question.mediaMetadata as any)?.start_time ?? question.originContext?.startTimeSeconds}
                endTime={question.endTimeSeconds ?? question.mediaMetadata?.endTime ?? (question.mediaMetadata as any)?.end_time ?? question.originContext?.endTimeSeconds}
              />
            </div>
          )}

      {/* Answer Area */}
      {isTypingQuestion ? (
        /* DẠNG GÕ NGHĨA / GÕ TỪ / NGHE CHÉP: Ô câu hỏi và ô nhập có khoảng thở trên dưới rõ ràng, cân đối */
        <div className="my-3 sm:my-5 w-full max-w-xl mx-auto space-y-4 sm:space-y-5 text-center flex flex-col justify-center">
          {/* CÂU HỎI & TỪ KHÓA MỤC TIÊU Ở TRÊN */}
          <div className="space-y-2">
            {targetWord && (!isAudioDictation || isAnswered) ? (
              <div className="space-y-2">
                <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#5B8267] dark:text-emerald-400">
                  {isTypeMeaning
                    ? "Hãy nhập ý nghĩa tiếng Việt của từ/ngữ pháp:"
                    : isTypeReading
                    ? "Hãy nhập cách đọc Hiragana của từ/ngữ pháp:"
                    : "Hãy nhập câu trả lời của bạn:"}
                </p>
                <div className="inline-block px-5 py-2.5 rounded-2xl bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs">
                  <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black font-japanese text-slate-900 dark:text-white tracking-wide">
                    「{targetWord}」
                  </h2>
                </div>
                {isAnswered && question.reading && !targetWord.includes(question.reading) && (
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-mono">
                    [{question.reading}]
                  </p>
                )}
              </div>
            ) : isAudioDictation && question.mediaMetadata?.clozeSentence ? (
              <div className="space-y-2">
                <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#5B8267] dark:text-emerald-400">
                  Lắng nghe âm thanh và điền từ thích hợp vào câu thoại:
                </p>
                <div className="inline-block px-5 py-3 rounded-2xl bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs">
                  <p className="text-base sm:text-lg font-bold font-japanese text-slate-900 dark:text-white tracking-wide">
                    {question.mediaMetadata.clozeSentence}
                  </p>
                </div>
              </div>
            ) : (
              /* Ô CÂU HỎI ĐƯỢC ĐÓNG KHUNG CARD RÕ RÀNG VỚI PADDING TRÊN VÀ DƯỚI THOÁNG ĐÃNG */
              <div className="w-full rounded-2xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/90 dark:border-slate-700/70 p-4 sm:p-5 shadow-2xs space-y-2 text-center">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#5B8267]/10 dark:bg-emerald-950/40 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/15">
                  {isAudioDictation ? (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Đề bài nghe chép chính tả (Audio Dictation)</span>
                    </>
                  ) : (
                    <>
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>Nội dung câu hỏi</span>
                    </>
                  )}
                </div>
                <h2 className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100 leading-relaxed pt-0.5">
                  {question.question}
                </h2>
              </div>
            )}
          </div>

          {/* Ô GÕ TRẢ LỜI */}
          <div className="space-y-2.5 text-left">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-center">
              {isTypeReading
                ? "Nhập cách đọc Hiragana / Furigana:"
                : isTypeMeaning
                ? "Nhập ý nghĩa tiếng Việt của từ vựng:"
                : "Nhập câu trả lời của bạn:"}
            </label>
            <div className="relative">
              <input
                type="text"
                disabled={isAnswered}
                value={selectedOptionId || ""}
                onChange={(e) => onSelectOption(e.target.value)}
                placeholder={
                  isTypeReading
                    ? "Gõ cách đọc (ví dụ: えんりょなくきく)..."
                    : isTypeMeaning
                    ? "Gõ nghĩa tiếng Việt tại đây..."
                    : "Gõ đáp án tại đây..."
                }
                autoFocus
                className={cn(
                  "w-full px-4 py-3 sm:py-3.5 pr-11 rounded-2xl border text-sm sm:text-base font-bold transition-all focus:outline-none text-center shadow-xs",
                  selectedOptionId && selectedOptionId.trim().length > 0
                    ? "border-[#5B8267] bg-[#5B8267]/5 dark:bg-[#5B8267]/10 text-slate-900 dark:text-white ring-2 ring-[#5B8267]/20"
                    : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-800 dark:text-slate-100 focus:border-[#5B8267] focus:bg-white dark:focus:bg-slate-900"
                )}
              />
              {selectedOptionId && !isAnswered && (
                <button
                  type="button"
                  onClick={() => onSelectOption("")}
                  title="Xóa nội dung đã gõ"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  <Eraser className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:gap-3 pt-1 flex-1 flex flex-col justify-center">
          {question.options.map((option, idx) => {
            const isSelected = selectedOptionId === option.id;
            const isCorrect = option.id === question.correctOptionId;

            let optionStyle =
              "border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:bg-slate-100/80 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 hover:border-[#5B8267]/50";

            if (isAnswered) {
              if (isCorrect) {
                optionStyle =
                  "border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 font-bold ring-2 ring-emerald-500/20";
              } else if (isSelected && !isCorrect) {
                optionStyle =
                  "border-rose-400 bg-rose-50/80 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200 ring-2 ring-rose-400/20";
              } else {
                optionStyle =
                  "border-slate-200 dark:border-slate-800/60 opacity-50 bg-slate-50 dark:bg-slate-900 text-slate-400";
              }
            } else if (isSelected) {
              optionStyle =
                "border-[#5B8267] bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-300 font-semibold ring-2 ring-[#5B8267]/20";
            }

            return (
              <button
                key={option.id}
                type="button"
                disabled={isAnswered}
                onClick={() => onSelectOption(option.id)}
                className={cn(
                  "w-full text-left p-3 sm:p-3.5 rounded-xl sm:rounded-2xl border transition-all duration-200 flex items-start gap-3 group relative cursor-pointer select-none",
                  optionStyle
                )}
              >
                {/* Option Index / Letter Badge */}
                <div
                  className={cn(
                    "w-7 h-7 sm:w-7.5 sm:h-7.5 rounded-xl flex items-center justify-center text-xs sm:text-sm font-black shrink-0 transition-colors mt-0.5",
                    isAnswered && isCorrect
                      ? "bg-emerald-500 text-white"
                      : isAnswered && isSelected && !isCorrect
                      ? "bg-rose-500 text-white"
                      : isSelected
                      ? "bg-[#5B8267] text-white"
                      : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 group-hover:border-[#5B8267] group-hover:text-[#5B8267]"
                  )}
                >
                  {letterLabels[idx] || option.id}
                </div>

                {/* Option Text & Subtext */}
                <div className="flex-1 min-w-0 pt-0.5">
                  <div className="text-sm sm:text-[15px] font-bold leading-snug">
                    {option.text}
                  </div>
                  {option.subText && (
                    <div className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 leading-normal">
                      {option.subText}
                    </div>
                  )}
                </div>

                {/* Status Icon */}
                {isAnswered && (
                  <div className="shrink-0 self-center">
                    {isCorrect ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    ) : isSelected ? (
                      <XCircle className="w-5 h-5 text-rose-500" />
                    ) : null}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
        </div>
      </div>

      {/* Modal Báo cáo sự cố câu hỏi Quiz đồng bộ hệ thống */}
      <LearnerReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        targetType="quiz"
        videoId={question.originContext?.videoId || question.originContext?.videoSrc}
        videoTitle={question.originContext?.videoTitle}
        timestampStr={question.originContext?.timestamp}
        quizQuestion={{
          id: question.id,
          title: question.title,
          question: question.question,
          correctAnswer:
            question.options?.find((o) => o.id === question.correctOptionId)?.text ||
            (isAnswered ? question.reading : undefined) ||
            question.kanjiWord ||
            undefined,
        }}
      />
    </div>
  );
}
