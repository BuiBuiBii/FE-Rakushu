"use client";

import React from "react";
import {
  Quote,
  Subtitles,
  HelpCircle,
  MessageSquare,
  Lightbulb,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  CLOZE_BLANK_SPLIT_REGEX,
  CLOZE_BLANK_TEST_REGEX,
  ParsedQuizPrompt,
} from "./quiz-question-meta";

interface QuizPromptStageProps {
  parsed: ParsedQuizPrompt;
  /** Currently selected option text (for live preview in TEXT_CLOZE / VIDEO_CLOZE blanks) */
  selectedChoiceText?: string | null;
  /** Whether the question is already graded/reviewed */
  isAnswered?: boolean;
  /** Optional reading revealed ONLY when isAnswered === true */
  revealedReading?: string | null;
  /** Optional media viewer rendered cleanly in-stage for VIDEO_CLOZE and AUDIO_DICTATION */
  mediaNode?: React.ReactNode;
}

/**
 * Renders text where `「...」` segments are styled as crisp highlighted Japanese tokens.
 */
function HighlightedBracketText({
  text,
  japaneseBase = false,
  highlightTone = "sage",
}: {
  text: string;
  japaneseBase?: boolean;
  highlightTone?: "sage" | "indigo" | "violet" | "amber";
}) {
  const parts = text.split(/(「[^」]+」)/g);

  const chipClasses: Record<typeof highlightTone, string> = {
    sage: "bg-[#5B8267]/15 dark:bg-emerald-500/20 text-[#2E523A] dark:text-emerald-200 ring-1 ring-[#5B8267]/30 dark:ring-emerald-400/35",
    indigo:
      "bg-indigo-100/90 dark:bg-indigo-500/20 text-indigo-900 dark:text-indigo-200 ring-1 ring-indigo-300/80 dark:ring-indigo-400/35",
    violet:
      "bg-violet-100/90 dark:bg-violet-500/20 text-violet-900 dark:text-violet-200 ring-1 ring-violet-300/80 dark:ring-violet-400/35",
    amber:
      "bg-amber-100/90 dark:bg-amber-500/20 text-amber-950 dark:text-amber-200 ring-1 ring-amber-300/80 dark:ring-amber-400/35",
  };

  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith("「") && part.endsWith("」") && part.length > 2) {
          const inner = part.slice(1, -1);
          return (
            <span
              key={idx}
              className={cn(
                "inline-flex items-baseline font-japanese font-extrabold px-1.5 py-0.5 mx-0.5 rounded-lg align-baseline",
                chipClasses[highlightTone]
              )}
            >
              {inner}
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

/**
 * Renders a Japanese cloze sentence where `( ? )` or `____` becomes an interactive live blank pill.
 */
function ClozeSentenceText({
  sentence,
  filledText,
  variant = "card",
}: {
  sentence: string;
  filledText?: string | null;
  variant?: "card" | "subtitle";
}) {
  const parts = sentence.split(CLOZE_BLANK_SPLIT_REGEX);

  return (
    <span className="font-japanese leading-loose">
      {parts.map((part, idx) => {
        if (CLOZE_BLANK_TEST_REGEX.test(part)) {
          if (filledText) {
            return (
              <span
                key={idx}
                className={cn(
                  "inline-flex items-center justify-center mx-1 px-2.5 py-0.5 rounded-lg font-japanese font-black transition-all duration-200 align-baseline",
                  variant === "subtitle"
                    ? "bg-emerald-500/25 text-emerald-200 border border-emerald-400/60 shadow-2xs"
                    : "bg-[#5B8267]/15 dark:bg-emerald-500/20 text-[#2E523A] dark:text-emerald-200 border border-[#5B8267]/45 dark:border-emerald-400/50 shadow-2xs"
                )}
              >
                {filledText}
              </span>
            );
          }

          return (
            <span
              key={idx}
              aria-label="Chỗ trống cần điền"
              className={cn(
                "inline-flex items-center justify-center mx-1 min-w-[68px] px-2.5 py-0.5 rounded-lg border-2 border-dashed text-xs sm:text-sm font-sans font-bold tracking-wider align-baseline",
                variant === "subtitle"
                  ? "border-emerald-400/70 bg-emerald-500/10 text-emerald-300"
                  : "border-[#5B8267]/50 dark:border-emerald-500/50 bg-[#5B8267]/5 dark:bg-emerald-950/40 text-[#5B8267] dark:text-emerald-300"
              )}
            >
              ?
            </span>
          );
        }

        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </span>
  );
}

export function QuizPromptStage({
  parsed,
  selectedChoiceText,
  isAnswered = false,
  revealedReading,
  mediaNode,
}: QuizPromptStageProps) {
  const { canonicalType } = parsed;

  // ── 1. VIDEO_CLOZE: Video player docked directly above subtitle cloze strip ──
  if (canonicalType === "VIDEO_CLOZE") {
    return (
      <div className="w-full max-w-[480px] mx-auto space-y-2.5">
        {parsed.scenarioIntro && (
          <p className="text-xs sm:text-[13px] font-semibold text-slate-600 dark:text-slate-300 text-center">
            {parsed.scenarioIntro}
          </p>
        )}

        <div className="w-full rounded-2xl overflow-hidden border border-slate-200/90 dark:border-slate-800 bg-slate-950 shadow-sm">
          {mediaNode && <div className="w-full">{mediaNode}</div>}

          {/* Docked Subtitle Cloze Strip */}
          {parsed.clozeSentenceJp && (
            <div className="px-4 py-3 sm:px-5 sm:py-3.5 bg-slate-900/95 border-t border-slate-800/90 flex flex-col items-center text-center gap-1">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400/90">
                <Subtitles className="w-3.5 h-3.5" />
                <span>Phụ đề câu thoại</span>
              </div>
              <div className="text-[15px] sm:text-[17px] font-bold text-white tracking-wide">
                <ClozeSentenceText
                  sentence={parsed.clozeSentenceJp}
                  filledText={selectedChoiceText}
                  variant="subtitle"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── 2. AUDIO_DICTATION: Listening Studio Player + Vietnamese Meaning Clue ────
  if (canonicalType === "AUDIO_DICTATION") {
    return (
      <div className="w-full space-y-3">
        {mediaNode && <div className="w-full">{mediaNode}</div>}

        {parsed.dialogueTranslationVi && (
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/85 dark:bg-slate-800/45 px-4 py-2.5 sm:px-4.5 sm:py-3 flex items-start gap-2">
            <Quote className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
              <span className="font-bold text-slate-500 dark:text-slate-400 mr-1.5">
                Ngữ cảnh câu thoại:
              </span>
              <span className="italic font-medium text-slate-800 dark:text-slate-100">
                “{parsed.dialogueTranslationVi}”
              </span>
            </div>
          </div>
        )}

        {parsed.meaningHintVi ? (
          <div className="rounded-2xl border border-amber-200/80 dark:border-amber-800/50 bg-amber-50/70 dark:bg-amber-950/25 px-4 py-3.5 sm:px-5 sm:py-4 text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Nghĩa của từ cần nghe</span>
            </div>
            <p className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
              {parsed.meaningHintVi}
            </p>
            <div className="flex items-center justify-center gap-2 flex-wrap pt-0.5">
              {parsed.startingCharHint && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/90 dark:bg-slate-900/80 border border-amber-300/70 dark:border-amber-700/60 text-amber-800 dark:text-amber-200">
                  <span>Bắt đầu bằng</span>
                  <span className="font-japanese font-black text-xs">
                    {parsed.startingCharHint}
                  </span>
                </span>
              )}
              {parsed.formatNote && (
                <span className="text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
                  {parsed.formatNote}
                </span>
              )}
            </div>
          </div>
        ) : (
          parsed.directPrompt && (
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/90 dark:bg-slate-800/50 px-4 py-3.5 text-center">
              <p className="text-sm sm:text-[15px] font-semibold text-slate-800 dark:text-slate-100 leading-relaxed">
                {parsed.directPrompt}
              </p>
            </div>
          )
        )}
      </div>
    );
  }

  // ── 3. TEXT_CLOZE: Dialogue A/B Bubbles OR Editorial Single Cloze Card ───────
  if (canonicalType === "TEXT_CLOZE") {
    return (
      <div className="space-y-3">
        {parsed.scenarioIntro && (
          <div className="flex items-center gap-2 text-xs sm:text-[13px] font-semibold text-slate-600 dark:text-slate-300">
            <MessageSquare className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
            <span>{parsed.scenarioIntro}</span>
          </div>
        )}

        {parsed.dialogueTurns ? (
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 p-3.5 sm:p-4 space-y-2.5">
            {parsed.dialogueTurns.map((turn, idx) => (
              <div
                key={idx}
                className={cn(
                  "flex items-start gap-2.5 sm:gap-3 rounded-xl px-3 py-2.5 border transition-colors",
                  turn.hasBlank
                    ? "bg-white dark:bg-slate-900/90 border-teal-200/80 dark:border-teal-800/60 shadow-2xs"
                    : "bg-white/60 dark:bg-slate-900/40 border-slate-200/60 dark:border-slate-800/70"
                )}
              >
                <span
                  className={cn(
                    "w-6 h-6 rounded-lg text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5",
                    turn.hasBlank
                      ? "bg-[#5B8267] text-white"
                      : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
                  )}
                >
                  {turn.speaker}
                </span>
                <div className="text-base sm:text-[17px] font-bold text-slate-900 dark:text-slate-100 leading-relaxed flex-1">
                  {turn.hasBlank ? (
                    <ClozeSentenceText
                      sentence={turn.text}
                      filledText={selectedChoiceText}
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
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-800/45 px-4 py-4 sm:px-5 sm:py-5 text-center shadow-2xs">
              <div className="text-lg sm:text-[20px] font-bold text-slate-900 dark:text-white tracking-wide">
                <ClozeSentenceText
                  sentence={parsed.clozeSentenceJp}
                  filledText={selectedChoiceText}
                />
              </div>
            </div>
          )
        )}

        {parsed.trailingQuestion && (
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            {parsed.trailingQuestion}
          </p>
        )}

        {mediaNode && <div className="pt-1">{mediaNode}</div>}
      </div>
    );
  }

  // ── 4. KANJI_TO_READING / READING_TO_KANJI / TYPE_READING (Hero Token Focus) ─
  if (
    canonicalType === "KANJI_TO_READING" ||
    canonicalType === "READING_TO_KANJI" ||
    canonicalType === "TYPE_READING"
  ) {
    const isReadingToKanji = canonicalType === "READING_TO_KANJI";
    const isTypeReading = canonicalType === "TYPE_READING";

    const eyebrowText = isReadingToKanji
      ? "Âm đọc cần tìm mặt chữ"
      : isTypeReading
      ? "Từ vựng cần nhập cách đọc Hiragana"
      : "Từ vựng / Hán tự cần chọn cách đọc";

    const highlightTone = isReadingToKanji
      ? "violet"
      : isTypeReading
      ? "amber"
      : "indigo";

    const heroCardStyles = isReadingToKanji
      ? "border-violet-200/80 dark:border-violet-800/50 bg-violet-50/55 dark:bg-violet-950/20"
      : isTypeReading
      ? "border-amber-200/80 dark:border-amber-800/50 bg-amber-50/55 dark:bg-amber-950/20"
      : "border-indigo-200/80 dark:border-indigo-800/50 bg-indigo-50/55 dark:bg-indigo-950/20";

    const eyebrowColor = isReadingToKanji
      ? "text-violet-700 dark:text-violet-300"
      : isTypeReading
      ? "text-amber-700 dark:text-amber-300"
      : "text-indigo-700 dark:text-indigo-300";

    return (
      <div className="space-y-3">
        {/* Hero Token Spotlight */}
        {parsed.focusToken && (
          <div
            className={cn(
              "rounded-2xl border px-4 py-3.5 sm:px-6 sm:py-4 text-center flex flex-col items-center justify-center gap-1",
              heroCardStyles
            )}
          >
            <span
              className={cn(
                "text-[11px] font-bold uppercase tracking-wider",
                eyebrowColor
              )}
            >
              {eyebrowText}
            </span>
            <h2
              className={cn(
                "font-japanese font-black text-slate-900 dark:text-white leading-tight break-words max-w-full",
                isReadingToKanji
                  ? "text-2xl sm:text-3xl tracking-widest"
                  : "text-2xl sm:text-[32px] tracking-wide"
              )}
            >
              {parsed.focusToken}
            </h2>
            {isAnswered &&
              revealedReading &&
              !parsed.focusToken.includes(revealedReading) && (
                <span className="text-xs sm:text-sm font-japanese font-semibold text-slate-500 dark:text-slate-400">
                  （{revealedReading}）
                </span>
              )}
          </div>
        )}

        {/* Context Quote Sentence (Pattern A) */}
        {parsed.contextQuoteJp && (
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/85 dark:bg-slate-800/45 px-4 py-3 sm:px-4.5 sm:py-3.5 space-y-1.5">
            {parsed.scenarioIntro && (
              <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-500 dark:text-slate-400">
                <Quote className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400 shrink-0" />
                <span>{parsed.scenarioIntro}</span>
              </div>
            )}
            <p className="text-[15px] sm:text-base font-bold text-slate-800 dark:text-slate-100 leading-relaxed">
              <HighlightedBracketText
                text={parsed.contextQuoteJp}
                japaneseBase
                highlightTone={highlightTone}
              />
            </p>
          </div>
        )}

        {/* Direct Analytical Hint / Prompt (Pattern B) */}
        {!parsed.contextQuoteJp && parsed.directPrompt && (
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/85 dark:bg-slate-800/45 px-4 py-3 sm:px-4.5 sm:py-3.5 flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-[#5B8267] dark:text-emerald-400 shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 leading-relaxed">
              <HighlightedBracketText
                text={parsed.directPrompt}
                highlightTone={highlightTone}
              />
            </p>
          </div>
        )}

        {/* Trailing Question Line (only when informative and not redundant with typing label) */}
        {parsed.trailingQuestion && !isTypeReading && (
          <div className="flex items-start gap-2 pt-0.5">
            <HelpCircle className="w-4 h-4 text-[#5B8267] dark:text-emerald-400 shrink-0 mt-0.5" />
            <p className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-white leading-snug">
              <HighlightedBracketText
                text={parsed.trailingQuestion}
                highlightTone={highlightTone}
              />
            </p>
          </div>
        )}

        {mediaNode && <div className="pt-1">{mediaNode}</div>}
      </div>
    );
  }

  // ── 5. WORD_TO_MEANING / TYPE_MEANING / GENERIC_MC ───────────────────────────
  return (
    <div className="space-y-3">
      {/* Compact Focus Word Pill + Scenario Context Quote */}
      {parsed.contextQuoteJp ? (
        <>
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-800/45 p-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              {parsed.scenarioIntro ? (
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <Quote className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400 shrink-0" />
                  <span>{parsed.scenarioIntro}</span>
                </div>
              ) : (
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Ngữ cảnh câu thoại
                </span>
              )}

              {parsed.focusToken && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#5B8267]/12 dark:bg-emerald-500/15 border border-[#5B8267]/25 dark:border-emerald-400/30 text-sm font-black font-japanese text-[#2E523A] dark:text-emerald-200">
                  {parsed.focusToken}
                  {isAnswered &&
                    revealedReading &&
                    !parsed.focusToken.includes(revealedReading) && (
                      <span className="text-[11px] font-medium opacity-80">
                        ({revealedReading})
                      </span>
                    )}
                </span>
              )}
            </div>

            <p className="text-base sm:text-[17.5px] font-bold text-slate-900 dark:text-white leading-relaxed">
              <HighlightedBracketText
                text={parsed.contextQuoteJp}
                japaneseBase
                highlightTone="sage"
              />
            </p>
          </div>

          {parsed.trailingQuestion && (
            <div className="flex items-start gap-2 pt-0.5">
              <HelpCircle className="w-4 h-4 text-[#5B8267] dark:text-emerald-400 shrink-0 mt-0.5" />
              <p className="text-sm sm:text-[15.5px] font-bold text-slate-900 dark:text-white leading-snug">
                <HighlightedBracketText
                  text={parsed.trailingQuestion}
                  highlightTone="sage"
                />
              </p>
            </div>
          )}
        </>
      ) : (
        /* Direct question without a separate Japanese quote sentence */
        <div className="space-y-2.5">
          {parsed.focusToken && (
            <div className="rounded-2xl border border-[#5B8267]/25 dark:border-emerald-800/50 bg-[#5B8267]/[0.06] dark:bg-emerald-950/25 px-4 py-3 text-center">
              <span className="block text-[10.5px] font-bold uppercase tracking-wider text-[#5B8267] dark:text-emerald-400 mb-0.5">
                Cụm từ mục tiêu
              </span>
              <h2 className="text-2xl sm:text-3xl font-black font-japanese text-slate-900 dark:text-white tracking-wide">
                {parsed.focusToken}
              </h2>
            </div>
          )}

          {parsed.directPrompt && (
            <div className="flex items-start gap-2">
              <HelpCircle className="w-4 h-4 text-[#5B8267] dark:text-emerald-400 shrink-0 mt-1" />
              <p className="text-[15px] sm:text-base font-bold text-slate-900 dark:text-white leading-relaxed">
                <HighlightedBracketText
                  text={parsed.directPrompt}
                  highlightTone="sage"
                />
              </p>
            </div>
          )}
        </div>
      )}

      {mediaNode && <div className="pt-1">{mediaNode}</div>}
    </div>
  );
}
