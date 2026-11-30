"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Clock,
  Headphones,
  Keyboard,
  Languages,
  Lightbulb,
  ListChecks,
  Loader2,
  PenLine,
  Quote,
  RotateCcw,
  Sparkles,
  Subtitles,
  TextCursorInput,
  Type,
  XCircle,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { RichTextViewer } from "@/components/ui/rich-text-viewer";
import type {
  QuestionMediaMetadataDto,
  QuizAttemptDto,
  QuizAttemptResultDto,
  QuizAttemptSummaryDto,
  QuizChoiceDto,
} from "@/types/srs-api";
import type { SrsQuizQuestion } from "@/types/srs";
import {
  CLOZE_BLANK_SPLIT_REGEX,
  CLOZE_BLANK_TEST_REGEX,
  CanonicalQuizQuestionType,
  QuestionBadgeTone,
  getQuestionTypeMeta,
  parseQuizPrompt,
} from "@/components/srs/quiz/quiz-question-meta";
import { getCompactStatusVisual } from "./srs-history-session-list";
import { SrsResultRing, getScoreRingTone } from "./srs-result-ring";

export interface MergedQuizReviewItem {
  key: string;
  sequence: number;
  itemId: string;
  bankQuestionId?: string | null;
  savedItemId?: string | null;
  question?: string | null;
  questionType?: string | null;
  questionTypeName?: string | null;
  answerMode?: "MultipleChoice" | "Typing" | null;
  choices?: QuizChoiceDto[] | null;
  selectedAnswer?: string | null;
  correctAnswer?: string | null;
  isCorrect: boolean;
  timeSpentMs?: number | null;
  quality?: number | null;
  feedback?: string | null;
  explanation?: string | null;
  mediaType?: string | null;
  mediaUrl?: string | null;
  mediaMetadata?: QuestionMediaMetadataDto | null;
  isUnanswered: boolean;
}

type QuestionResultFilter = "all" | "wrong" | "correct" | "unanswered";

const TYPE_ICONS: Record<
  CanonicalQuizQuestionType,
  React.ComponentType<{ className?: string }>
> = {
  WORD_TO_MEANING: Languages,
  KANJI_TO_READING: BookOpen,
  READING_TO_KANJI: Type,
  TYPE_READING: Keyboard,
  TEXT_CLOZE: TextCursorInput,
  VIDEO_CLOZE: Clapperboard,
  AUDIO_DICTATION: Headphones,
  TYPE_MEANING: PenLine,
  GENERIC_TYPING: Keyboard,
  GENERIC_MC: ListChecks,
};

const BADGE_TONE_CLASSES: Record<QuestionBadgeTone, string> = {
  sage: "bg-[#5B8267]/10 text-[#35533F] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] border-[#5B8267]/25 dark:border-[#7da78c]/45",
  indigo:
    "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-800/60",
  violet:
    "bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300 border-violet-200/80 dark:border-violet-800/60",
  amber:
    "bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60",
  teal: "bg-teal-50 text-teal-800 dark:bg-teal-950/50 dark:text-teal-300 border-teal-200/80 dark:border-teal-800/60",
  sky: "bg-sky-50 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300 border-sky-200/80 dark:border-sky-800/60",
  slate:
    "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700",
};

function resolveChoiceLabel(
  value?: string | null,
  choices?: QuizChoiceDto[] | null
): string {
  if (!value) return "(Chưa trả lời)";
  if (choices && choices.length > 0) {
    const matched = choices.find((c) => c.id === value);
    if (matched?.text) return matched.text;
  }
  return value;
}

function formatTimeSpentSeconds(ms?: number | null): string | null {
  if (typeof ms !== "number" || Number.isNaN(ms) || ms < 0) return null;
  if (ms < 1000) return "<1s";
  return `${(ms / 1000).toFixed(1)}s`;
}

function getQualityBadge(q: number) {
  if (q >= 5) {
    return {
      label: "Phản xạ xuất sắc",
      className:
        "bg-[#f3f7f4] text-[#35533F] border-[#c7dccd] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border-[#7da78c]/50",
    };
  }
  if (q === 4) {
    return {
      label: "Nhớ tốt",
      className:
        "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/70",
    };
  }
  if (q === 3) {
    return {
      label: "Nhớ chậm",
      className:
        "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70",
    };
  }
  return {
    label: "Chưa nhớ",
    className:
      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70",
  };
}

function HighlightedTokenInline({
  text,
  japaneseBase = false,
}: {
  text: string;
  japaneseBase?: boolean;
}) {
  const parts = text.split(/(「[^」]+」)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith("「") && part.endsWith("」") && part.length > 2) {
          return (
            <span
              key={idx}
              className="inline-flex items-baseline font-japanese font-extrabold px-1.5 py-0.5 mx-0.5 rounded-md bg-[#5B8267]/15 dark:bg-[#5B8267]/30 text-[#2E523A] dark:text-[#b5dec0] ring-1 ring-[#5B8267]/25 dark:ring-[#7da78c]/40"
            >
              {part.slice(1, -1)}
            </span>
          );
        }
        return (
          <span key={idx} className={japaneseBase ? "font-japanese" : undefined}>
            {part}
          </span>
        );
      })}
    </>
  );
}

function FilledClozeLine({
  sentence,
  correctText,
}: {
  sentence: string;
  correctText?: string | null;
}) {
  const parts = sentence.split(CLOZE_BLANK_SPLIT_REGEX);
  return (
    <span className="font-japanese leading-relaxed">
      {parts.map((part, idx) => {
        if (CLOZE_BLANK_TEST_REGEX.test(part)) {
          return (
            <span
              key={idx}
              className="inline-flex items-center mx-1 px-2 py-0.5 rounded-md font-japanese font-black bg-[#5B8267]/15 dark:bg-[#5B8267]/30 text-[#2E523A] dark:text-[#b5dec0] border border-[#5B8267]/35 dark:border-[#7da78c]/55"
            >
              {correctText || "?"}
            </span>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </span>
  );
}

function ReviewPromptBlock({
  item,
  correctText,
  mediaNode,
}: {
  item: {
    question?: string | null;
    questionType?: string | null;
    questionTypeName?: string | null;
    answerMode?: "MultipleChoice" | "Typing" | null;
    mediaType?: string | null;
    choices?: QuizChoiceDto[] | null;
    mediaMetadata?: QuestionMediaMetadataDto | null;
  };
  correctText?: string | null;
  mediaNode?: React.ReactNode;
}) {
  const pseudoQuestion = {
    question: item.question || "",
    questionType: item.questionType || undefined,
    questionTypeName: item.questionTypeName ?? null,
    answerMode: item.answerMode ?? null,
    mediaType: item.mediaType || undefined,
    options: (item.choices || []).map((c) => ({ id: c.id, text: c.text })),
    mediaMetadata: item.mediaMetadata,
    kanjiWord: item.mediaMetadata?.targetWord || undefined,
  } as SrsQuizQuestion;

  const meta = getQuestionTypeMeta(pseudoQuestion);
  const parsed = parseQuizPrompt(pseudoQuestion, meta.code);

  // 1. AUDIO_DICTATION
  if (meta.code === "AUDIO_DICTATION") {
    return (
      <div className="space-y-2">
        {mediaNode && <div>{mediaNode}</div>}
        <div className="rounded-xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5 space-y-1.5">
          {parsed.dialogueTranslationVi && (
            <p className="text-xs text-slate-500 dark:text-slate-400 italic">
              “{parsed.dialogueTranslationVi}”
            </p>
          )}
          {parsed.meaningHintVi ? (
            <div className="flex items-center gap-1.5 text-xs sm:text-[13px] font-bold text-slate-900 dark:text-slate-100">
              <Lightbulb className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>Nghĩa từ cần nghe: {parsed.meaningHintVi}</span>
            </div>
          ) : (
            <p className="text-xs sm:text-[13px] font-semibold text-slate-800 dark:text-slate-100">
              {item.question || "(Không có nội dung câu hỏi)"}
            </p>
          )}
        </div>
      </div>
    );
  }

  // 2. VIDEO_CLOZE
  if (meta.code === "VIDEO_CLOZE") {
    return (
      <div className="space-y-2">
        {mediaNode && <div>{mediaNode}</div>}
        {parsed.clozeSentenceJp && (
          <div className="rounded-xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5 space-y-1">
            <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              <Subtitles className="w-3 h-3 text-[#5B8267] dark:text-[#a3c4ad]" />
              <span>Phụ đề câu thoại</span>
            </div>
            <p className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-white">
              <FilledClozeLine
                sentence={parsed.clozeSentenceJp}
                correctText={correctText}
              />
            </p>
            {item.mediaMetadata?.vietnameseSub && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {item.mediaMetadata.vietnameseSub}
              </p>
            )}
          </div>
        )}
      </div>
    );
  }

  // 3. TEXT_CLOZE
  if (meta.code === "TEXT_CLOZE") {
    return (
      <div className="space-y-2">
        {parsed.scenarioIntro && (
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {parsed.scenarioIntro}
          </p>
        )}
        {parsed.dialogueTurns ? (
          <div className="rounded-xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 p-3 space-y-1.5">
            {parsed.dialogueTurns.map((turn, idx) => (
              <div key={idx} className="flex items-start gap-2 text-sm">
                <span className="w-5 h-5 rounded-md bg-slate-200/90 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10.5px] font-black flex items-center justify-center shrink-0 mt-0.5">
                  {turn.speaker}
                </span>
                <div className="font-bold text-slate-900 dark:text-slate-100 leading-relaxed">
                  {turn.hasBlank ? (
                    <FilledClozeLine
                      sentence={turn.text}
                      correctText={correctText}
                    />
                  ) : (
                    <span className="font-japanese">{turn.text}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          parsed.clozeSentenceJp && (
            <div className="rounded-xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5 text-sm sm:text-[15px] font-bold text-slate-900 dark:text-white">
              <FilledClozeLine
                sentence={parsed.clozeSentenceJp}
                correctText={correctText}
              />
            </div>
          )
        )}
        {mediaNode && <div>{mediaNode}</div>}
      </div>
    );
  }

  // 4. WORD_TO_MEANING / KANJI_TO_READING / READING_TO_KANJI / TYPE_READING / GENERIC
  return (
    <div className="space-y-2">
      {parsed.contextQuoteJp ? (
        <div className="rounded-xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5 space-y-1">
          {parsed.scenarioIntro && (
            <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
              <Quote className="w-3 h-3 text-[#5B8267] dark:text-[#a3c4ad] shrink-0" />
              <span>{parsed.scenarioIntro}</span>
            </div>
          )}
          <p className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-white leading-relaxed">
            <HighlightedTokenInline text={parsed.contextQuoteJp} japaneseBase />
          </p>
        </div>
      ) : null}

      {parsed.trailingQuestion ? (
        <p className="text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-slate-200">
          <HighlightedTokenInline text={parsed.trailingQuestion} />
        </p>
      ) : !parsed.contextQuoteJp ? (
        <p className="text-xs sm:text-[13.5px] font-bold text-slate-900 dark:text-slate-100 leading-relaxed">
          <HighlightedTokenInline
            text={parsed.directPrompt || item.question || "(Không có nội dung câu hỏi)"}
          />
        </p>
      ) : null}

      {mediaNode && <div>{mediaNode}</div>}
    </div>
  );
}

interface QuizResultDetailBodyProps {
  quizDetail: QuizAttemptResultDto | null;
  quizSessionDetail: QuizAttemptDto | null;
  quizSummaryFallback: QuizAttemptSummaryDto | null;
  mergedQuestions: MergedQuizReviewItem[];
  quizEvalTimedOut: boolean;
  isRefreshingQuizEval: boolean;
  onRefreshQuizEval: () => void;
  onPauseAllMedia: () => void;
  resolveWordHref: (item: {
    itemId?: string | null;
    savedItemId?: string | null;
    question?: string | null;
    explanation?: string | null;
    feedback?: string | null;
    mediaMetadata?: QuestionMediaMetadataDto | null;
  }) => string | null;
  renderMedia: (item: {
    mediaType?: string | null;
    mediaUrl?: string | null;
    mediaMetadata?: QuestionMediaMetadataDto | null;
    savedItemId?: string | null;
    question?: string | null;
  }) => React.ReactNode;
  formatFullDateTime: (iso?: string | null) => string;
}

export function QuizResultDetailBody({
  quizDetail,
  quizSessionDetail,
  quizSummaryFallback,
  mergedQuestions,
  quizEvalTimedOut,
  isRefreshingQuizEval,
  onRefreshQuizEval,
  onPauseAllMedia,
  resolveWordHref,
  renderMedia,
  formatFullDateTime,
}: QuizResultDetailBodyProps) {
  const [filter, setFilter] = useState<QuestionResultFilter>("all");
  const [showExplanations, setShowExplanations] = useState(true);
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Thống kê phụ cho Quiz đã chấm (tốc độ TB + phân bố phản xạ SM-2)
  const gradedStats = useMemo(() => {
    const total = mergedQuestions.length;
    let correct = 0;
    let wrong = 0;
    let unanswered = 0;
    let speedSum = 0;
    let speedCount = 0;
    let q5 = 0;
    let q4 = 0;
    let q3 = 0;
    let qLow = 0;

    for (const q of mergedQuestions) {
      if (q.isUnanswered) {
        unanswered++;
        continue;
      }
      if (q.isCorrect) correct++;
      else wrong++;

      if (typeof q.timeSpentMs === "number" && q.timeSpentMs > 0) {
        speedSum += q.timeSpentMs;
        speedCount++;
      }
      if (typeof q.quality === "number") {
        if (q.quality >= 5) q5++;
        else if (q.quality === 4) q4++;
        else if (q.quality === 3) q3++;
        else qLow++;
      }
    }

    const avgMs = speedCount > 0 ? speedSum / speedCount : null;
    const totalQuality = q5 + q4 + q3 + qLow;

    return {
      total,
      correct,
      wrong,
      unanswered,
      avgSpeedLabel: avgMs != null ? formatTimeSpentSeconds(avgMs) : null,
      q5,
      q4,
      q3,
      qLow,
      totalQuality,
    };
  }, [mergedQuestions]);

  const filteredQuestions = useMemo(() => {
    if (filter === "all") return mergedQuestions;
    if (filter === "wrong") {
      return mergedQuestions.filter((q) => !q.isUnanswered && !q.isCorrect);
    }
    if (filter === "correct") {
      return mergedQuestions.filter((q) => !q.isUnanswered && q.isCorrect);
    }
    return mergedQuestions.filter((q) => q.isUnanswered);
  }, [mergedQuestions, filter]);

  const scrollToQuestion = (q: MergedQuizReviewItem) => {
    const matchesCurrent =
      filter === "all" ||
      (filter === "wrong" && !q.isUnanswered && !q.isCorrect) ||
      (filter === "correct" && !q.isUnanswered && q.isCorrect) ||
      (filter === "unanswered" && q.isUnanswered);

    if (!matchesCurrent) {
      setFilter("all");
      requestAnimationFrame(() => {
        itemRefs.current[q.key]?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
      return;
    }

    itemRefs.current[q.key]?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // CASE A: QUIZ ĐÃ CHẤM (Completed / Expired có kết quả)
  // ═══════════════════════════════════════════════════════════════════════════
  if (quizDetail) {
    const statusVisual = getCompactStatusVisual(quizDetail.status || "Completed");
    const isPracticeOnly =
      quizDetail.mode === "PracticeAll" || quizDetail.mode === "Cramming";
    const roundedScore = Math.round(quizDetail.score);
    const ringTone = getScoreRingTone(roundedScore);

    return (
      <div className="space-y-4">
        {/* 1. HERO SCORE & SM-2 REFLECTION DASHBOARD */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/35 p-4 sm:p-5 flex flex-col sm:flex-row items-center sm:items-stretch gap-4 sm:gap-5">
          {/* Score Ring */}
          <div className="flex flex-col items-center justify-center shrink-0">
            <SrsResultRing
              percentage={roundedScore}
              primaryLabel={`${roundedScore}%`}
              secondaryLabel="Điểm số"
              tone={ringTone}
              size={96}
              strokeWidth={8}
            />
          </div>

          {/* Right Metrics & SM-2 Quality Bar */}
          <div className="flex-1 min-w-0 w-full flex flex-col justify-between gap-3">
            {/* Top Status & Mode Row */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border",
                    statusVisual.badgeClass
                  )}
                >
                  <span
                    className={cn("w-1.5 h-1.5 rounded-full", statusVisual.dotClass)}
                  />
                  <span>{statusVisual.label}</span>
                </span>

                <span
                  className={cn(
                    "px-2.5 py-0.5 rounded-full text-[11px] font-semibold border",
                    isPracticeOnly
                      ? "bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/60"
                      : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200/90 dark:border-slate-700"
                  )}
                >
                  {isPracticeOnly ? "Ôn tập tự do" : "Kiểm tra · Cập nhật SM-2"}
                </span>
              </div>

              {/* AI Evaluation Status */}
              <div className="text-[11px] font-bold">
                {quizDetail.status === "Expired" ||
                quizDetail.status === "Canceled" ? (
                  <span className="text-slate-400 dark:text-slate-500">
                    Không có nhận xét AI
                  </span>
                ) : quizDetail.isEvaluated ? (
                  <span className="inline-flex items-center gap-1 text-[#5B8267] dark:text-[#b5dec0]">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>AI đã nhận xét</span>
                  </span>
                ) : quizEvalTimedOut ? (
                  <button
                    type="button"
                    disabled={isRefreshingQuizEval}
                    onClick={onRefreshQuizEval}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    {isRefreshingQuizEval ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <RotateCcw className="w-3 h-3" />
                    )}
                    <span>Kiểm tra lại AI</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>AI đang chấm...</span>
                  </span>
                )}
              </div>
            </div>

            {/* 3 Crisp Inline Metrics */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 px-3 py-2">
                <span className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                  Câu đúng
                </span>
                <span className="text-sm sm:text-base font-black font-mono tabular-nums text-slate-900 dark:text-white">
                  {quizDetail.correctItems}
                  <span className="text-xs font-semibold text-slate-400">
                    /{quizDetail.totalItems}
                  </span>
                </span>
              </div>

              <div className="rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 px-3 py-2">
                <span className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                  Đã trả lời
                </span>
                <span className="text-sm sm:text-base font-black font-mono tabular-nums text-slate-900 dark:text-white">
                  {quizDetail.answeredItems}
                  <span className="text-xs font-semibold text-slate-400">
                    /{quizDetail.totalItems}
                  </span>
                </span>
              </div>

              <div className="rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 px-3 py-2">
                <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                  <Zap className="w-3 h-3 text-[#5B8267] dark:text-[#a3c4ad]" />
                  <span>Tốc độ TB</span>
                </span>
                <span className="block text-sm sm:text-base font-black font-mono tabular-nums text-slate-900 dark:text-white">
                  {gradedStats.avgSpeedLabel || "—"}
                </span>
              </div>
            </div>

            {/* SM-2 Quality Reflection Bar */}
            {gradedStats.totalQuality > 0 && (
              <div className="space-y-1.5">
                <div className="w-full h-2 rounded-full overflow-hidden bg-slate-200/80 dark:bg-slate-800 flex gap-0.5">
                  {gradedStats.q5 > 0 && (
                    <div
                      className="h-full bg-[#5B8267] dark:bg-[#84b291]"
                      style={{
                        width: `${(gradedStats.q5 / gradedStats.totalQuality) * 100}%`,
                      }}
                      title={`Phản xạ xuất sắc: ${gradedStats.q5}`}
                    />
                  )}
                  {gradedStats.q4 > 0 && (
                    <div
                      className="h-full bg-sky-500"
                      style={{
                        width: `${(gradedStats.q4 / gradedStats.totalQuality) * 100}%`,
                      }}
                      title={`Nhớ tốt: ${gradedStats.q4}`}
                    />
                  )}
                  {gradedStats.q3 > 0 && (
                    <div
                      className="h-full bg-amber-500"
                      style={{
                        width: `${(gradedStats.q3 / gradedStats.totalQuality) * 100}%`,
                      }}
                      title={`Nhớ chậm: ${gradedStats.q3}`}
                    />
                  )}
                  {gradedStats.qLow > 0 && (
                    <div
                      className="h-full bg-rose-500"
                      style={{
                        width: `${(gradedStats.qLow / gradedStats.totalQuality) * 100}%`,
                      }}
                      title={`Chưa nhớ: ${gradedStats.qLow}`}
                    />
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                  {gradedStats.q5 > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#5B8267] dark:bg-[#84b291]" />
                      Xuất sắc {gradedStats.q5}
                    </span>
                  )}
                  {gradedStats.q4 > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                      Nhớ tốt {gradedStats.q4}
                    </span>
                  )}
                  {gradedStats.q3 > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      Nhớ chậm {gradedStats.q3}
                    </span>
                  )}
                  {gradedStats.qLow > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                      Chưa nhớ {gradedStats.qLow}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 2. STICKY FILTER BAR & QUESTION JUMP STRIP */}
        {mergedQuestions.length > 0 && (
          <div className="sticky -top-4 sm:-top-5 z-20 -mx-3.5 sm:-mx-5 px-3.5 sm:px-5 py-2.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-y border-slate-100 dark:border-slate-800/90 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "all", label: "Tất cả", count: gradedStats.total },
                    { id: "wrong", label: "Sai", count: gradedStats.wrong },
                    { id: "correct", label: "Đúng", count: gradedStats.correct },
                    ...(gradedStats.unanswered > 0
                      ? [
                          {
                            id: "unanswered" as const,
                            label: "Chưa làm",
                            count: gradedStats.unanswered,
                          },
                        ]
                      : []),
                  ] as Array<{
                    id: QuestionResultFilter;
                    label: string;
                    count: number;
                  }>
                ).map((tab) => {
                  const isActive = filter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFilter(tab.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border transition-colors cursor-pointer",
                        isActive
                          ? tab.id === "wrong"
                            ? "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800"
                            : "bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#35533F] dark:text-[#b5dec0] border-[#5B8267]/35 dark:border-[#7da78c]/55"
                          : "bg-transparent text-slate-600 dark:text-slate-400 border-transparent hover:bg-slate-100 dark:hover:bg-slate-800"
                      )}
                    >
                      <span>{tab.label}</span>
                      <span className="font-mono text-[11px] opacity-80">
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setShowExplanations((prev) => !prev)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span>
                  {showExplanations ? "Thu gọn giải thích" : "Hiện giải thích"}
                </span>
                {showExplanations ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            {/* Question Quick-Jump Strip */}
            {mergedQuestions.length > 1 && (
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5 scrollbar-thin">
                {mergedQuestions.map((q, idx) => {
                  const isVisible =
                    filter === "all" ||
                    (filter === "wrong" && !q.isUnanswered && !q.isCorrect) ||
                    (filter === "correct" && !q.isUnanswered && q.isCorrect) ||
                    (filter === "unanswered" && q.isUnanswered);

                  return (
                    <button
                      key={q.key || idx}
                      type="button"
                      onClick={() => scrollToQuestion(q)}
                      title={`Câu ${q.sequence || idx + 1}: ${
                        q.isUnanswered
                          ? "Chưa trả lời"
                          : q.isCorrect
                          ? "Đúng"
                          : "Sai"
                      }`}
                      className={cn(
                        "w-7 h-7 rounded-lg text-[11px] font-black font-mono flex items-center justify-center border shrink-0 transition-all cursor-pointer",
                        q.isUnanswered
                          ? "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-slate-400"
                          : q.isCorrect
                          ? "bg-[#f3f7f4] dark:bg-[#5B8267]/20 text-[#35533F] dark:text-[#b5dec0] border-[#c7dccd] dark:border-[#7da78c]/45 hover:border-[#5B8267]"
                          : "bg-rose-50 dark:bg-rose-950/45 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/70 hover:border-rose-500",
                        !isVisible && "opacity-35"
                      )}
                    >
                      {q.sequence || idx + 1}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 3. QUESTION REVIEW CARDS (7-TYPE AWARE) */}
        {filteredQuestions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/20 py-10 px-4 text-center space-y-2">
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              Không có câu hỏi nào khớp bộ lọc hiện tại
            </p>
            <button
              type="button"
              onClick={() => setFilter("all")}
              className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#5B8267] cursor-pointer transition-colors"
            >
              Xem tất cả câu hỏi
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredQuestions.map((ans, idx) => {
              const spentLabel = formatTimeSpentSeconds(ans.timeSpentMs);
              const hasChoices =
                Array.isArray(ans.choices) && ans.choices.length > 0;
              const pseudoQ = {
                question: ans.question || "",
                questionType: ans.questionType || undefined,
                questionTypeName: ans.questionTypeName ?? null,
                answerMode: ans.answerMode ?? null,
                mediaType: ans.mediaType || undefined,
                options: (ans.choices || []).map((c) => ({
                  id: c.id,
                  text: c.text,
                })),
              } as SrsQuizQuestion;
              const qMeta = getQuestionTypeMeta(pseudoQ);
              const TypeIcon = TYPE_ICONS[qMeta.code];

              const maxChoiceLen = (ans.choices || []).reduce(
                (max, c) => Math.max(max, (c.text || "").trim().length),
                0
              );
              const useTwoColChoices =
                qMeta.isJapaneseOptions &&
                (ans.choices?.length ?? 0) === 4 &&
                maxChoiceLen <= 28;

              const resolvedCorrectText = ans.correctAnswer
                ? resolveChoiceLabel(ans.correctAnswer, ans.choices)
                : null;
              const resolvedUserText = resolveChoiceLabel(
                ans.selectedAnswer,
                ans.choices
              );

              const detailHref = resolveWordHref(ans);
              const mediaNode = renderMedia(ans);

              const accentBarClass = ans.isUnanswered
                ? "before:bg-slate-300 dark:before:bg-slate-600"
                : ans.isCorrect
                ? "before:bg-[#5B8267] dark:before:bg-[#84b291]"
                : "before:bg-rose-500";

              return (
                <div
                  key={ans.key || idx}
                  ref={(el) => {
                    itemRefs.current[ans.key] = el;
                  }}
                  className={cn(
                    "relative scroll-mt-24 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-4 pl-5 space-y-3 overflow-hidden before:absolute before:inset-y-0 before:left-0 before:w-1",
                    accentBarClass
                  )}
                >
                  {/* Header Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <span className="text-xs font-black text-slate-800 dark:text-slate-100">
                        Câu {ans.sequence || idx + 1}
                      </span>

                      <span
                        className={cn(
                          "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-bold border",
                          BADGE_TONE_CLASSES[qMeta.tone]
                        )}
                      >
                        <TypeIcon className="w-3 h-3 shrink-0" />
                        <span>{qMeta.label}</span>
                      </span>

                      {spentLabel && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-bold font-mono bg-slate-100/90 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {spentLabel}
                        </span>
                      )}

                      {!ans.isUnanswered &&
                        typeof ans.quality === "number" && (() => {
                          const qb = getQualityBadge(ans.quality);
                          return (
                            <span
                              className={cn(
                                "px-2 py-0.5 rounded-md text-[10.5px] font-bold border",
                                qb.className
                              )}
                            >
                              {qb.label}
                            </span>
                          );
                        })()}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {detailHref && (
                        <Link
                          href={detailHref}
                          onClick={onPauseAllMedia}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#5B8267]/10 dark:bg-[#5B8267]/25 hover:bg-[#5B8267] text-[#35533F] hover:text-white dark:text-[#b5dec0] dark:hover:text-white border border-[#5B8267]/25 dark:border-[#7da78c]/45 transition-colors cursor-pointer"
                          title="Xem biểu đồ và lịch sử ghi nhớ của từ vựng này"
                        >
                          <Activity className="w-3 h-3" />
                          <span>Lịch sử từ</span>
                        </Link>
                      )}

                      {ans.isUnanswered ? (
                        <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                          Chưa làm
                        </span>
                      ) : ans.isCorrect ? (
                        <CheckCircle2 className="w-5 h-5 text-[#5B8267] dark:text-[#a3c4ad]" />
                      ) : (
                        <XCircle className="w-5 h-5 text-rose-500" />
                      )}
                    </div>
                  </div>

                  {/* Parsed 7-Type Prompt & Media */}
                  <ReviewPromptBlock
                    item={ans}
                    correctText={resolvedCorrectText}
                    mediaNode={mediaNode}
                  />

                  {/* Choices or Typing Comparison */}
                  {hasChoices ? (
                    <div
                      className={cn(
                        "grid gap-2",
                        useTwoColChoices
                          ? "grid-cols-1 sm:grid-cols-2"
                          : "grid-cols-1"
                      )}
                    >
                      {(ans.choices ?? []).map((choice, cIdx) => {
                        const isCorrectOption =
                          Boolean(ans.correctAnswer) &&
                          (choice.id === ans.correctAnswer ||
                            choice.text === ans.correctAnswer);
                        const isUserChoice =
                          Boolean(ans.selectedAnswer) &&
                          (choice.id === ans.selectedAnswer ||
                            choice.text === ans.selectedAnswer);
                        const letter = ["A", "B", "C", "D"][cIdx] || choice.id;

                        let choiceStyle =
                          "bg-slate-50/70 dark:bg-slate-800/35 border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300";
                        if (isCorrectOption) {
                          choiceStyle =
                            "bg-[#f3f7f4] dark:bg-[#5B8267]/25 border-[#5B8267] dark:border-[#7da78c] text-[#27372e] dark:text-[#e2ede5]";
                        } else if (isUserChoice && !ans.isCorrect) {
                          choiceStyle =
                            "bg-rose-50/90 dark:bg-rose-950/40 border-rose-400 dark:border-rose-700 text-rose-900 dark:text-rose-200";
                        }

                        return (
                          <div
                            key={choice.id}
                            className={cn(
                              "rounded-xl border px-3 py-2 flex items-start justify-between gap-2.5 text-xs sm:text-[13px]",
                              choiceStyle
                            )}
                          >
                            <div className="flex items-start gap-2 min-w-0 flex-1">
                              <span
                                className={cn(
                                  "w-5 h-5 rounded-md text-[10.5px] font-black flex items-center justify-center shrink-0 mt-0.5",
                                  isCorrectOption
                                    ? "bg-[#5B8267] text-white"
                                    : isUserChoice && !ans.isCorrect
                                    ? "bg-rose-500 text-white"
                                    : "bg-white dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700"
                                )}
                              >
                                {letter}
                              </span>
                              <span
                                className={cn(
                                  "leading-snug break-words",
                                  qMeta.isJapaneseOptions
                                    ? "font-japanese font-bold text-sm"
                                    : "font-semibold"
                                )}
                              >
                                {choice.text}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0 mt-0.5">
                              {isUserChoice && (
                                <span
                                  className={cn(
                                    "px-1.5 py-0.5 rounded text-[10px] font-bold whitespace-nowrap",
                                    isCorrectOption
                                      ? "bg-[#5B8267]/15 dark:bg-[#5B8267]/40 text-[#2E523A] dark:text-[#e2ede5]"
                                      : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                  )}
                                >
                                  Bạn chọn
                                </span>
                              )}
                              {isCorrectOption && (
                                <CheckCircle2 className="w-4 h-4 text-[#5B8267] dark:text-[#a3c4ad]" />
                              )}
                              {isUserChoice && !isCorrectOption && (
                                <XCircle className="w-4 h-4 text-rose-500" />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    /* Typing Comparison Side-by-Side */
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div
                        className={cn(
                          "rounded-xl border px-3.5 py-2.5 space-y-0.5",
                          ans.isUnanswered
                            ? "bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700"
                            : ans.isCorrect
                            ? "bg-[#f3f7f4] dark:bg-[#5B8267]/20 border-[#c7dccd] dark:border-[#7da78c]/50"
                            : "bg-rose-50/80 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800/70"
                        )}
                      >
                        <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                          Bạn đã nhập
                        </span>
                        <span
                          className={cn(
                            "block font-japanese text-sm sm:text-base font-black",
                            ans.isUnanswered
                              ? "text-slate-400 font-sans font-semibold text-xs"
                              : ans.isCorrect
                              ? "text-[#27372e] dark:text-[#e2ede5]"
                              : "text-rose-700 dark:text-rose-300"
                          )}
                        >
                          {resolvedUserText}
                        </span>
                      </div>

                      {resolvedCorrectText && (
                        <div className="rounded-xl border border-[#c7dccd] dark:border-[#7da78c]/50 bg-[#f3f7f4] dark:bg-[#5B8267]/20 px-3.5 py-2.5 space-y-0.5">
                          <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#35533F] dark:text-[#b5dec0] block">
                            Đáp án chuẩn
                          </span>
                          <span className="block font-japanese text-sm sm:text-base font-black text-[#27372e] dark:text-[#e2ede5]">
                            {resolvedCorrectText}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Collapsible AI Feedback & Explanation */}
                  {showExplanations &&
                    (ans.feedback ||
                      ans.explanation ||
                      ans.mediaMetadata?.reading) && (
                      <div className="space-y-2 pt-0.5">
                        {ans.feedback && (
                          <div className="rounded-xl bg-[#5B8267]/[0.08] dark:bg-[#5B8267]/20 border border-[#5B8267]/20 dark:border-[#7da78c]/40 px-3.5 py-2.5 text-xs space-y-1">
                            <span className="inline-flex items-center gap-1.5 font-bold text-[#35533F] dark:text-[#b5dec0]">
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Nhận xét AI</span>
                            </span>
                            <RichTextViewer
                              content={ans.feedback}
                              compact
                              stripLinks
                              className="text-slate-700 dark:text-slate-200 leading-relaxed"
                            />
                          </div>
                        )}

                        {(ans.explanation || ans.mediaMetadata?.reading) && (
                          <div className="rounded-xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 px-3.5 py-2.5 text-xs space-y-1.5">
                            {ans.mediaMetadata?.reading && (
                              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                                <span className="font-bold text-slate-500 dark:text-slate-400">
                                  Cách đọc:
                                </span>
                                <span className="font-japanese font-bold text-slate-900 dark:text-slate-100">
                                  {ans.mediaMetadata.reading}
                                </span>
                              </div>
                            )}
                            {ans.explanation && (
                              <div className="space-y-1 text-slate-700 dark:text-slate-300 leading-relaxed">
                                <span className="block font-bold text-slate-900 dark:text-slate-100">
                                  Giải thích:
                                </span>
                                <RichTextViewer
                                  content={ans.explanation}
                                  compact
                                  stripLinks
                                  className="text-slate-700 dark:text-slate-300 leading-relaxed"
                                />
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // CASE B: QUIZ HỦY / HẾT HẠN KHÔNG CÓ BẢNG ĐIỂM
  // ═══════════════════════════════════════════════════════════════════════════
  const status =
    quizSessionDetail?.status || quizSummaryFallback?.status || "Canceled";
  const statusVisual = getCompactStatusVisual(status);
  const mode = quizSessionDetail?.mode || quizSummaryFallback?.mode;
  const isPracticeOnly = mode === "PracticeAll" || mode === "Cramming";
  const totalItems =
    quizSessionDetail?.totalItems ?? quizSummaryFallback?.totalItems ?? 0;
  const answeredItems =
    quizSessionDetail?.answeredItems ?? quizSummaryFallback?.answeredItems ?? 0;
  const expiresAt =
    quizSessionDetail?.expiresAt || quizSummaryFallback?.expiresAt;
  const canceledAt =
    status === "Canceled"
      ? quizSessionDetail?.completedAt || quizSummaryFallback?.completedAt || null
      : null;
  const questions = quizSessionDetail?.questions ?? [];
  const pct = totalItems > 0 ? Math.round((answeredItems / totalItems) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/35 p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-4">
        <SrsResultRing
          percentage={pct}
          primaryLabel={`${answeredItems}/${totalItems}`}
          secondaryLabel="Đã chọn"
          tone={status === "Expired" ? "amber" : "slate"}
          size={88}
          strokeWidth={8}
        />

        <div className="flex-1 min-w-0 w-full space-y-2.5 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border",
                statusVisual.badgeClass
              )}
            >
              <span
                className={cn("w-1.5 h-1.5 rounded-full", statusVisual.dotClass)}
              />
              <span>{statusVisual.label}</span>
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300">
              {isPracticeOnly ? "Ôn tập" : "Kiểm tra"}
            </span>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300">
            Lịch ôn SM-2 của các từ chưa nộp được bảo toàn nguyên vẹn.
          </p>
          {status === "Expired" && expiresAt ? (
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              Hết hạn lúc: {formatFullDateTime(expiresAt)}
            </p>
          ) : status === "Canceled" && canceledAt ? (
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              Đã hủy lúc: {formatFullDateTime(canceledAt)}
            </p>
          ) : status === "InProgress" && expiresAt ? (
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              Hạn làm bài đến: {formatFullDateTime(expiresAt)}
            </p>
          ) : null}
        </div>
      </div>

      {questions.length > 0 ? (
        <div className="space-y-2.5">
          <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Câu hỏi trong phiên ({questions.length})
          </h3>
          {questions.map((q, idx) => {
            const detailHref = resolveWordHref(q);
            const mediaNode = renderMedia(q);
            return (
              <div
                key={q.itemId || idx}
                className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-slate-700 dark:text-slate-200">
                    Câu {q.sequence || idx + 1}
                  </span>
                  {detailHref && (
                    <Link
                      href={detailHref}
                      onClick={onPauseAllMedia}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-[#5B8267]/10 dark:bg-[#5B8267]/25 hover:bg-[#5B8267] text-[#35533F] hover:text-white dark:text-[#b5dec0] dark:hover:text-white border border-[#5B8267]/25 transition-colors"
                    >
                      <Activity className="w-3 h-3" />
                      <span>Lịch sử từ</span>
                    </Link>
                  )}
                </div>

                <ReviewPromptBlock item={q} mediaNode={mediaNode} />

                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 px-3 py-2 text-xs flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">
                    Đã chọn:
                  </span>
                  <span className="font-japanese font-bold text-slate-800 dark:text-slate-200">
                    {resolveChoiceLabel(q.selectedAnswer, q.choices)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/25 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
          Lượt Quiz này chưa được nộp nên không có bảng điểm chấm và không lưu danh sách câu hỏi chi tiết.
        </div>
      )}
    </div>
  );
}
