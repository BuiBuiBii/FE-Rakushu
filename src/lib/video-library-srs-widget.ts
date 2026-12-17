import type { SavedSrsWord } from "@/types/srs";
import type { SrsDashboardMetricsDto } from "@/types/srs-api";

export type SrsWidgetWordTone = "overdue" | "due_today" | "mastered" | "learning";

export interface SrsWidgetSummary {
  overdueCount: number;
  dueTodayCount: number;
  totalDueCount: number;
  totalActiveWords: number;
  masteryRate: number;
}

export interface SrsWidgetWordItem {
  id: string;
  expression: string;
  reading: string;
  meaning: string;
  tone: SrsWidgetWordTone;
  badgeLabel: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function isWordAvailableForWidget(word: SavedSrsWord): boolean {
  if (word.isRevoked) return false;
  if (word.isKnowledgeUnitActive === false) return false;
  return true;
}

function classifyWordForWidget(
  word: SavedSrsWord,
  nowMs: number
): { tone: SrsWidgetWordTone; badgeLabel: string; priority: number; dueMs: number } {
  const now = new Date(nowMs);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime();

  const parsedDue = word.dueAt ? new Date(word.dueAt).getTime() : Number.NaN;
  const dueMs = Number.isFinite(parsedDue) ? parsedDue : Number.MAX_SAFE_INTEGER;

  if (Number.isFinite(parsedDue) && parsedDue < startOfToday) {
    const d = new Date(parsedDue);
    const dueDayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const days = Math.max(1, Math.round((startOfToday - dueDayStart) / DAY_MS));
    return { tone: "overdue", badgeLabel: `Quá hạn ${days}d`, priority: 0, dueMs };
  }

  if (word.dueStatus === "overdue") {
    return {
      tone: "overdue",
      badgeLabel: word.dueText?.startsWith("Quá hạn") ? word.dueText : "Quá hạn",
      priority: 0,
      dueMs,
    };
  }

  if ((Number.isFinite(parsedDue) && parsedDue <= endOfToday) || word.isDue || word.dueStatus === "due_today") {
    return { tone: "due_today", badgeLabel: "Hôm nay", priority: 1, dueMs };
  }

  const intervalDays = word.sm2State?.intervalDays ?? 1;
  if (intervalDays >= 21) {
    return { tone: "mastered", badgeLabel: `${intervalDays}d`, priority: 3, dueMs };
  }

  const daysLeft = Number.isFinite(parsedDue) && parsedDue > endOfToday
    ? Math.max(1, Math.ceil((parsedDue - endOfToday) / DAY_MS))
    : intervalDays;
  return { tone: "learning", badgeLabel: `Còn ${daysLeft}d`, priority: 2, dueMs };
}

export function buildSrsWidgetSummary(
  metrics: SrsDashboardMetricsDto | null,
  words: SavedSrsWord[],
  now: Date = new Date()
): SrsWidgetSummary {
  if (metrics) {
    const overdueCount = Math.max(0, metrics.overdueCount ?? 0);
    const dueTodayCount = Math.max(0, metrics.dueTodayCount ?? 0);
    const totalDueCount = Math.max(overdueCount + dueTodayCount, metrics.totalDueCount ?? 0);
    return {
      overdueCount,
      dueTodayCount,
      totalDueCount,
      totalActiveWords: Math.max(0, metrics.totalActiveWords ?? 0),
      masteryRate: Math.max(0, Math.round(metrics.masteryRate ?? 0)),
    };
  }

  const activeWords = words.filter(isWordAvailableForWidget);
  const nowMs = now.getTime();
  let overdueCount = 0;
  let dueTodayCount = 0;
  let masteredCount = 0;

  for (const word of activeWords) {
    const classified = classifyWordForWidget(word, nowMs);
    if (classified.tone === "overdue") overdueCount++;
    else if (classified.tone === "due_today") dueTodayCount++;
    else if (classified.tone === "mastered") masteredCount++;
  }

  const totalActiveWords = activeWords.length;
  return {
    overdueCount,
    dueTodayCount,
    totalDueCount: overdueCount + dueTodayCount,
    totalActiveWords,
    masteryRate: totalActiveWords > 0 ? Math.round((masteredCount / totalActiveWords) * 100) : 0,
  };
}

export function selectSrsWidgetWords(
  words: SavedSrsWord[],
  limit = 4,
  now: Date = new Date()
): SrsWidgetWordItem[] {
  const nowMs = now.getTime();

  return words
    .filter(isWordAvailableForWidget)
    .map((word) => {
      const classified = classifyWordForWidget(word, nowMs);
      return { word, ...classified };
    })
    .sort((a, b) => a.priority - b.priority || a.dueMs - b.dueMs)
    .slice(0, Math.max(0, limit))
    .map(({ word, tone, badgeLabel }) => ({
      id: word.id,
      expression: word.word,
      reading: word.reading,
      meaning: word.meaning,
      tone,
      badgeLabel,
    }));
}
