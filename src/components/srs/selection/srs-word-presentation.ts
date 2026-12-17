import { SavedSrsWord } from "@/types/srs";
import { evaluateWordDueStatus, isSrsWordUnavailable } from "@/lib/srs-mapper";
import { formatKnowledgeTypeLabel } from "@/lib/srs-vocabulary-filter";

export type DueBadgeTone =
  | "unavailable"
  | "overdue"
  | "due_today"
  | "mastered"
  | "learning";

export interface SrsDuePresentation {
  tone: DueBadgeTone;
  label: string;
  badgeClass: string;
  isUnavailable: boolean;
}

export function resolveSrsDuePresentation(word: SavedSrsWord): SrsDuePresentation {
  const isUnavailable = isSrsWordUnavailable(word);
  if (isUnavailable) {
    return {
      tone: "unavailable",
      label: "Đã ngừng kích hoạt",
      badgeClass:
        "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/70",
      isUnavailable: true,
    };
  }

  const dueEval = evaluateWordDueStatus(word);
  if (dueEval.status === "overdue") {
    return {
      tone: "overdue",
      label: dueEval.dueText,
      badgeClass:
        "bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 border-rose-200 dark:border-rose-800/60",
      isUnavailable: false,
    };
  }

  if (dueEval.status === "due_today") {
    return {
      tone: "due_today",
      label: dueEval.dueText,
      badgeClass:
        "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60",
      isUnavailable: false,
    };
  }

  if ((word.sm2State?.intervalDays ?? 0) >= 21) {
    return {
      tone: "mastered",
      label: `Thành thạo · ${word.sm2State.intervalDays}d`,
      badgeClass:
        "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60",
      isUnavailable: false,
    };
  }

  return {
    tone: "learning",
    label: dueEval.dueText,
    badgeClass:
      "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700",
    isUnavailable: false,
  };
}

export function getSrsMetadataBadges(word: SavedSrsWord): {
  typeLabel: string | null;
  jlptLabel: string | null;
  collectionLabel: string | null;
} {
  const typeLabel = word.knowledgeType?.trim()
    ? formatKnowledgeTypeLabel(word.knowledgeType)
    : null;
  const jlptLabel = word.jlptLevel?.trim()
    ? word.jlptLevel.trim().toUpperCase()
    : null;
  const collectionLabel =
    word.knowledgeCollectionName?.trim() ||
    word.knowledgeCollectionCode?.trim() ||
    null;

  return { typeLabel, jlptLabel, collectionLabel };
}

export function speakJapaneseWord(
  wordText: string,
  e?: React.MouseEvent
): void {
  e?.stopPropagation();
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(wordText);
  utterance.lang = "ja-JP";
  utterance.rate = 0.92;
  window.speechSynthesis.speak(utterance);
}
