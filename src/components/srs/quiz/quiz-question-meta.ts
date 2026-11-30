import { SrsQuizQuestion } from "@/types/srs";

export type CanonicalQuizQuestionType =
  | "WORD_TO_MEANING"
  | "KANJI_TO_READING"
  | "READING_TO_KANJI"
  | "TYPE_READING"
  | "TEXT_CLOZE"
  | "VIDEO_CLOZE"
  | "AUDIO_DICTATION"
  | "TYPE_MEANING"
  | "GENERIC_TYPING"
  | "GENERIC_MC";

export type QuestionBadgeTone =
  | "sage"
  | "indigo"
  | "violet"
  | "amber"
  | "teal"
  | "sky"
  | "slate";

export interface QuizQuestionTypeMeta {
  code: CanonicalQuizQuestionType;
  label: string;
  shortLabel: string;
  actionHint: string;
  tone: QuestionBadgeTone;
  isTyping: boolean;
  isCloze: boolean;
  isJapaneseOptions: boolean;
}

export const QUIZ_QUESTION_TYPE_META: Record<
  CanonicalQuizQuestionType,
  QuizQuestionTypeMeta
> = {
  WORD_TO_MEANING: {
    code: "WORD_TO_MEANING",
    label: "Từ vựng → Nghĩa",
    shortLabel: "Đọc hiểu nghĩa",
    actionHint: "Chọn ý nghĩa tiếng Việt chính xác nhất trong ngữ cảnh",
    tone: "sage",
    isTyping: false,
    isCloze: false,
    isJapaneseOptions: false,
  },
  KANJI_TO_READING: {
    code: "KANJI_TO_READING",
    label: "Hán tự → Cách đọc",
    shortLabel: "Chọn cách đọc",
    actionHint: "Chọn cách đọc Hiragana / Katakana chuẩn xác",
    tone: "indigo",
    isTyping: false,
    isCloze: false,
    isJapaneseOptions: true,
  },
  READING_TO_KANJI: {
    code: "READING_TO_KANJI",
    label: "Cách đọc → Hán tự",
    shortLabel: "Chọn mặt chữ",
    actionHint: "Chọn cách viết chữ Hán / từ vựng tương ứng với âm đọc",
    tone: "violet",
    isTyping: false,
    isCloze: false,
    isJapaneseOptions: true,
  },
  TYPE_READING: {
    code: "TYPE_READING",
    label: "Gõ cách đọc (Hiragana)",
    shortLabel: "Gõ Hiragana",
    actionHint: "Nhập cách đọc Hiragana chính xác cho cụm từ mục tiêu",
    tone: "amber",
    isTyping: true,
    isCloze: false,
    isJapaneseOptions: false,
  },
  TEXT_CLOZE: {
    code: "TEXT_CLOZE",
    label: "Điền từ vào ngữ cảnh",
    shortLabel: "Điền khuyết",
    actionHint: "Chọn từ/cụm từ tự nhiên nhất để hoàn thành câu thoại",
    tone: "teal",
    isTyping: false,
    isCloze: true,
    isJapaneseOptions: true,
  },
  VIDEO_CLOZE: {
    code: "VIDEO_CLOZE",
    label: "Điền từ qua video",
    shortLabel: "Video đục lỗ",
    actionHint: "Xem phân đoạn video và chọn từ điền vào phụ đề bị khuyết",
    tone: "sky",
    isTyping: false,
    isCloze: true,
    isJapaneseOptions: true,
  },
  AUDIO_DICTATION: {
    code: "AUDIO_DICTATION",
    label: "Nghe & Gõ chính tả",
    shortLabel: "Nghe chép",
    actionHint: "Lắng nghe câu thoại và gõ lại từ tiếng Nhật bạn nghe được",
    tone: "amber",
    isTyping: true,
    isCloze: false,
    isJapaneseOptions: false,
  },
  TYPE_MEANING: {
    code: "TYPE_MEANING",
    label: "Gõ nghĩa tiếng Việt",
    shortLabel: "Gõ nghĩa",
    actionHint: "Nhập ý nghĩa tiếng Việt của từ/ngữ pháp mục tiêu",
    tone: "sage",
    isTyping: true,
    isCloze: false,
    isJapaneseOptions: false,
  },
  GENERIC_TYPING: {
    code: "GENERIC_TYPING",
    label: "Gõ đáp án",
    shortLabel: "Gõ đáp án",
    actionHint: "Nhập trực tiếp đáp án chính xác vào ô trả lời",
    tone: "amber",
    isTyping: true,
    isCloze: false,
    isJapaneseOptions: false,
  },
  GENERIC_MC: {
    code: "GENERIC_MC",
    label: "Trắc nghiệm từ vựng",
    shortLabel: "Trắc nghiệm",
    actionHint: "Chọn một đáp án chính xác nhất",
    tone: "slate",
    isTyping: false,
    isCloze: false,
    isJapaneseOptions: false,
  },
};

export function resolveCanonicalQuestionType(
  question: Pick<SrsQuizQuestion, "questionType" | "mediaType" | "options" | "answerMode">
): CanonicalQuizQuestionType {
  const rawType = (question.questionType || "").toUpperCase().trim();
  const rawMedia = (question.mediaType || "").toUpperCase().trim();
  const hasOptions = Array.isArray(question.options) && question.options.length > 0;
  const explicitMode = question.answerMode;

  if (explicitMode === "Typing") {
    if (rawType === "TYPE_READING" || rawType.includes("TYPE_READING")) {
      return "TYPE_READING";
    }
    if (rawType === "TYPE_MEANING" || rawType.includes("TYPE_MEANING")) {
      return "TYPE_MEANING";
    }
    if (
      rawType === "AUDIO_DICTATION" ||
      rawType.includes("DICTATION") ||
      rawType.includes("AUDIO") ||
      rawMedia === "AUDIO"
    ) {
      return "AUDIO_DICTATION";
    }
    return "GENERIC_TYPING";
  }

  if (explicitMode === "MultipleChoice") {
    if (rawType === "WORD_TO_MEANING") return "WORD_TO_MEANING";
    if (rawType === "KANJI_TO_READING" || rawType.includes("FURIGANA_READING")) {
      return "KANJI_TO_READING";
    }
    if (rawType === "READING_TO_KANJI") return "READING_TO_KANJI";
    if (rawType === "TEXT_CLOZE") return "TEXT_CLOZE";
    if (rawType === "VIDEO_CLOZE") return "VIDEO_CLOZE";
    if (rawType.includes("VIDEO") || rawMedia === "VIDEO") return "VIDEO_CLOZE";
    if (rawType.includes("CLOZE")) return "TEXT_CLOZE";
    return "GENERIC_MC";
  }

  if (rawType === "WORD_TO_MEANING") return "WORD_TO_MEANING";
  if (rawType === "KANJI_TO_READING" || rawType.includes("FURIGANA_READING")) {
    return "KANJI_TO_READING";
  }
  if (rawType === "READING_TO_KANJI") return "READING_TO_KANJI";
  if (rawType === "TYPE_READING" || rawType.includes("TYPE_READING")) {
    return "TYPE_READING";
  }
  if (rawType === "TYPE_MEANING" || rawType.includes("TYPE_MEANING")) {
    return "TYPE_MEANING";
  }
  if (rawType === "TEXT_CLOZE") return "TEXT_CLOZE";
  if (rawType === "VIDEO_CLOZE") return "VIDEO_CLOZE";
  if (rawType === "AUDIO_DICTATION" || rawType.includes("DICTATION")) {
    return "AUDIO_DICTATION";
  }

  if (rawType.includes("VIDEO") || (rawMedia === "VIDEO" && hasOptions)) {
    return "VIDEO_CLOZE";
  }
  if (rawType.includes("AUDIO") || rawMedia === "AUDIO") {
    return "AUDIO_DICTATION";
  }
  if (rawType.includes("CLOZE")) {
    return "TEXT_CLOZE";
  }
  if (!hasOptions || /TYPING|WRITING|INPUT/.test(rawType)) {
    return "GENERIC_TYPING";
  }

  return "GENERIC_MC";
}

export function getQuestionTypeMeta(
  question: Pick<
    SrsQuizQuestion,
    "questionType" | "questionTypeName" | "mediaType" | "options" | "answerMode"
  >
): QuizQuestionTypeMeta {
  const canonical = resolveCanonicalQuestionType(question);
  const base = QUIZ_QUESTION_TYPE_META[canonical];
  const dbName = question.questionTypeName?.trim();
  if (dbName) {
    return {
      ...base,
      label: dbName,
      shortLabel: dbName,
    };
  }
  return base;
}

export interface DialogueTurn {
  speaker: string;
  text: string;
  hasBlank: boolean;
}

export interface ParsedQuizPrompt {
  canonicalType: CanonicalQuizQuestionType;
  /** Focused word/reading inside 「...」 for vocabulary & reading questions */
  focusToken: string | null;
  /** Vietnamese scenario / instruction before a Japanese quote or cloze block */
  scenarioIntro: string | null;
  /** Quoted Japanese context sentence (when present) */
  contextQuoteJp: string | null;
  /** Trailing Vietnamese question after a Japanese context quote */
  trailingQuestion: string | null;
  /** Full prompt text when there is no standalone Japanese quote block (analytic / direct question) */
  directPrompt: string | null;
  /** Single-sentence Japanese cloze text for TEXT_CLOZE / VIDEO_CLOZE */
  clozeSentenceJp: string | null;
  /** Two-turn A/B Japanese dialogue for conversational TEXT_CLOZE */
  dialogueTurns: DialogueTurn[] | null;
  /** Vietnamese meaning hint extracted from 「...」 for AUDIO_DICTATION */
  meaningHintVi: string | null;
  /** Optional Vietnamese translation of the spoken dialogue line in AUDIO_DICTATION */
  dialogueTranslationVi: string | null;
  /** Optional starting kana hint e.g. "ば…" in AUDIO_DICTATION */
  startingCharHint: string | null;
  /** Acceptance / format note e.g. "Chấp nhận Kanji hoặc Hiragana" */
  formatNote: string | null;
}

export const JAPANESE_CHAR_REGEX =
  /[\u3040-\u309F\u30A0-\u30FF\u3400-\u4DBF\u4E00-\u9FFF]/;

export const CLOZE_BLANK_SPLIT_REGEX =
  /(\(\s*\?\s*\)|（\s*[?？]\s*）|_{2,}|＿{2,})/g;

export const CLOZE_BLANK_TEST_REGEX =
  /(\(\s*\?\s*\)|（\s*[?？]\s*）|_{2,}|＿{2,})/;

export function containsJapanese(text?: string | null): boolean {
  return Boolean(text && JAPANESE_CHAR_REGEX.test(text));
}

function cleanLeadingPunctuation(text: string): string {
  const cleaned = text.replace(/^[\s,.;:：—–-]+/, "").trim();
  if (!cleaned) return "";
  return cleaned.charAt(0).toLocaleUpperCase("vi-VN") + cleaned.slice(1);
}

function cleanTrailingColon(text: string): string {
  return text.replace(/[\s:：]+$/, "").trim();
}

function isJapaneseContextSentence(inner: string): boolean {
  const trimmed = inner.trim();
  if (!trimmed || !containsJapanese(trimmed)) return false;
  if (trimmed.includes("「") && trimmed.includes("」")) return true;
  if (trimmed.length >= 8 && /[\u3040-\u309F\u30A0-\u30FF。！？、]/.test(trimmed)) {
    return true;
  }
  return false;
}

function extractCleanFallbackFocus(question: SrsQuizQuestion): string | null {
  const kw = question.kanjiWord?.trim();
  if (
    kw &&
    kw !== question.question?.trim() &&
    !kw.includes("Hãy nhập") &&
    !kw.includes("Từ tiếng Nhật") &&
    containsJapanese(kw)
  ) {
    return kw;
  }
  return null;
}

/**
 * Parses raw backend quiz prompt text into clean typographic parts tailored to each of the 7 question types.
 * Never drops prompt information and never leaks answers on Cloze / Dictation types.
 */
export function parseQuizPrompt(
  question: SrsQuizQuestion,
  overrideType?: CanonicalQuizQuestionType
): ParsedQuizPrompt {
  const canonicalType = overrideType ?? resolveCanonicalQuestionType(question);
  const raw = (question.question || "").trim();

  const base: ParsedQuizPrompt = {
    canonicalType,
    focusToken: null,
    scenarioIntro: null,
    contextQuoteJp: null,
    trailingQuestion: null,
    directPrompt: null,
    clozeSentenceJp: null,
    dialogueTurns: null,
    meaningHintVi: null,
    dialogueTranslationVi: null,
    startingCharHint: null,
    formatNote: null,
  };

  // ── 1. AUDIO_DICTATION ────────────────────────────────────────────────────────
  if (canonicalType === "AUDIO_DICTATION") {
    const dialogueMatch = raw.match(
      /Nghe\s+(?:lại\s+|đoạn\s+)?(?:câu\s+)?thoại(?:\s+mới)?\s*「([^」]+)」/i
    );
    const explicitMeaningMatch = raw.match(
      /(?:mang\s+nghĩa|từ\s+vựng)\s*「([^」]+)」/i
    );
    const startHintMatch = raw.match(/bắt\s+đầu\s+bằng\s*「([^」]+)」/i);
    const fallbackFirstBracket = !dialogueMatch ? raw.match(/「([^」]+)」/) : null;

    const dialogueTranslationVi = dialogueMatch ? dialogueMatch[1].trim() : null;
    const meaningHintVi = explicitMeaningMatch
      ? explicitMeaningMatch[1].trim()
      : fallbackFirstBracket
      ? fallbackFirstBracket[1].trim()
      : null;
    const startingCharHint = startHintMatch ? startHintMatch[1].trim() : null;

    const formatNote = /Kanji\s+hoặc\s+Hiragana/i.test(raw)
      ? "Chấp nhận Kanji hoặc Hiragana"
      : "Chấp nhận Kanji hoặc Hiragana";

    return {
      ...base,
      meaningHintVi,
      dialogueTranslationVi,
      startingCharHint,
      formatNote,
      scenarioIntro: meaningHintVi
        ? "Lắng nghe đoạn hội thoại và gõ lại từ tiếng Nhật có nghĩa bên dưới"
        : null,
      directPrompt: meaningHintVi ? null : raw,
    };
  }

  // ── 2. VIDEO_CLOZE ────────────────────────────────────────────────────────────
  if (canonicalType === "VIDEO_CLOZE") {
    const metaCloze =
      question.mediaMetadata?.clozeSentence ||
      question.mediaMetadata?.cloze_sentence ||
      null;

    const bracketMatch = raw.match(/「([^」]+)」/);
    const quoteMatch = raw.match(/"([^"]+)"/);

    const extractedFromPrompt =
      (bracketMatch && CLOZE_BLANK_TEST_REGEX.test(bracketMatch[1])
        ? bracketMatch[1].trim()
        : null) ||
      (quoteMatch && CLOZE_BLANK_TEST_REGEX.test(quoteMatch[1])
        ? quoteMatch[1].trim()
        : null);

    const clozeSentenceJp =
      (typeof metaCloze === "string" && metaCloze.trim()) ||
      extractedFromPrompt ||
      (bracketMatch ? bracketMatch[1].trim() : null) ||
      raw;

    const introSplitIdx = raw.indexOf(":");
    const scenarioIntro =
      introSplitIdx > 0
        ? cleanTrailingColon(raw.slice(0, introSplitIdx))
        : "Xem phân đoạn video và chọn từ điền vào phụ đề";

    return {
      ...base,
      scenarioIntro,
      clozeSentenceJp,
    };
  }

  // ── 3. TEXT_CLOZE ─────────────────────────────────────────────────────────────
  if (canonicalType === "TEXT_CLOZE") {
    // 3a. Two-turn Dialogue A / B:
    // e.g. `Hoàn thành ...: A: "..." — B: 「... ( ? ) ...」`
    // or   `Điền ...: A: "..." B: "...____..."`
    const dialogRegex =
      /^(.*?)\s*A\s*[:：]\s*(?:"([^"]+)"|「([^」]+)」)\s*(?:—|–|--|-)?\s*B\s*[:：]\s*(?:"([^"]+)"|「([^」]+)」)\s*(.*)$/;
    const dialogMatch = raw.match(dialogRegex);

    if (dialogMatch) {
      const intro = cleanTrailingColon(dialogMatch[1] || "");
      const turnAText = (dialogMatch[2] || dialogMatch[3] || "").trim();
      const turnBText = (dialogMatch[4] || dialogMatch[5] || "").trim();
      const after = cleanLeadingPunctuation(dialogMatch[6] || "");

      return {
        ...base,
        scenarioIntro: intro || "Hoàn thành đoạn hội thoại sau",
        dialogueTurns: [
          {
            speaker: "A",
            text: turnAText,
            hasBlank: CLOZE_BLANK_TEST_REGEX.test(turnAText),
          },
          {
            speaker: "B",
            text: turnBText,
            hasBlank: CLOZE_BLANK_TEST_REGEX.test(turnBText),
          },
        ],
        trailingQuestion: after || null,
      };
    }

    // 3b. Single-sentence double-quoted cloze (check BEFORE 「...」 because some quotes nest 「____...」 inside "...")
    const dqMatches = Array.from(raw.matchAll(/"([^"]+)"/g));
    const clozeDq = dqMatches.find(
      (m) => CLOZE_BLANK_TEST_REGEX.test(m[1]) && containsJapanese(m[1])
    );

    if (clozeDq && clozeDq.index !== undefined) {
      const intro = cleanTrailingColon(raw.slice(0, clozeDq.index));
      const after = cleanLeadingPunctuation(
        raw.slice(clozeDq.index + clozeDq[0].length)
      );
      return {
        ...base,
        scenarioIntro: intro || "Chọn từ thích hợp điền vào chỗ trống",
        clozeSentenceJp: clozeDq[1].trim(),
        trailingQuestion: after || null,
      };
    }

    // 3c. Single-sentence Japanese-bracket cloze: `...: 「... ( ? ) ...」`
    const brMatches = Array.from(raw.matchAll(/「([^」]+)」/g));
    const clozeBr = brMatches.find((m) => CLOZE_BLANK_TEST_REGEX.test(m[1]));

    if (clozeBr && clozeBr.index !== undefined) {
      const intro = cleanTrailingColon(raw.slice(0, clozeBr.index));
      const after = cleanLeadingPunctuation(
        raw.slice(clozeBr.index + clozeBr[0].length)
      );
      return {
        ...base,
        scenarioIntro: intro || "Chọn từ thích hợp điền vào chỗ trống",
        clozeSentenceJp: clozeBr[1].trim(),
        trailingQuestion: after || null,
      };
    }

    // 3d. Fallback
    const metaCloze =
      question.mediaMetadata?.clozeSentence ||
      question.mediaMetadata?.cloze_sentence ||
      null;
    return {
      ...base,
      clozeSentenceJp:
        typeof metaCloze === "string" && metaCloze.trim() ? metaCloze.trim() : raw,
    };
  }

  // ── 4. WORD_TO_MEANING / KANJI_TO_READING / READING_TO_KANJI / TYPE_READING / GENERIC ──
  const firstBracket = raw.match(/「([^」]+)」/);
  const focusToken =
    (firstBracket ? firstBracket[1].trim() : null) ||
    extractCleanFallbackFocus(question);

  // Locate a genuine Japanese context quote `"..."` (excluding single-kanji / Vietnamese quotes)
  const quoteMatches = Array.from(raw.matchAll(/"([^"]+)"/g));
  const jpQuoteMatch = quoteMatches.find((m) => isJapaneseContextSentence(m[1]));

  if (jpQuoteMatch && jpQuoteMatch.index !== undefined) {
    const before = cleanTrailingColon(raw.slice(0, jpQuoteMatch.index));
    const quoteText = jpQuoteMatch[1].trim();
    const afterRaw = raw.slice(jpQuoteMatch.index + jpQuoteMatch[0].length);
    const after = cleanLeadingPunctuation(afterRaw).replace(/[:：]+$/, "").trim();

    // Prefer the token inside 「...」 INSIDE the context sentence if available
    const quoteTokenMatch = quoteText.match(/「([^」]+)」/);
    const resolvedFocus = quoteTokenMatch ? quoteTokenMatch[1].trim() : focusToken;

    return {
      ...base,
      focusToken: resolvedFocus,
      scenarioIntro: before || null,
      contextQuoteJp: quoteText,
      trailingQuestion: after || null,
    };
  }

  // Pattern B: Direct / analytical prompt without a separate Japanese quote sentence
  const cleanedDirect = raw.replace(/[:：]+$/, "").trim();
  return {
    ...base,
    focusToken,
    directPrompt: cleanedDirect || raw,
  };
}
