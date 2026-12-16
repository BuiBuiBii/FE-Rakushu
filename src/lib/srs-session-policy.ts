export interface SrsPolicyWordLike {
  id: string;
  dueStatus?: string;
  dueAt?: string;
  savedAt?: string;
  isRevoked?: boolean;
  isKnowledgeUnitActive?: boolean;
}

export interface SrsMandatoryOverdueSelection<T extends SrsPolicyWordLike> {
  mandatoryWords: T[];
  mandatoryWordIds: string[];
  totalEligibleOverdueCount: number;
}

export function calculateMandatoryOverdueCount(
  maxItemsPerSession: number,
  totalEligibleOverdueCount: number
): number {
  if (totalEligibleOverdueCount <= 0) {
    return 0;
  }
  if (maxItemsPerSession <= 0) {
    return totalEligibleOverdueCount;
  }
  return Math.min(maxItemsPerSession, totalEligibleOverdueCount);
}

function isWordEligible(word: SrsPolicyWordLike): boolean {
  return !word.isRevoked && word.isKnowledgeUnitActive !== false;
}

function parseDueTimestamp(word: SrsPolicyWordLike): number {
  if (!word.dueAt) return Number.MAX_SAFE_INTEGER;
  const ms = new Date(word.dueAt).getTime();
  return Number.isFinite(ms) ? ms : Number.MAX_SAFE_INTEGER;
}

function parseSavedTimestamp(word: SrsPolicyWordLike): number {
  if (!word.savedAt) return Number.MAX_SAFE_INTEGER;
  const ms = new Date(word.savedAt).getTime();
  return Number.isFinite(ms) ? ms : Number.MAX_SAFE_INTEGER;
}

export function getMandatoryOverdueWords<T extends SrsPolicyWordLike>(
  allWords: readonly T[],
  maxItemsPerSession: number
): SrsMandatoryOverdueSelection<T> {
  const eligibleOverdue = allWords
    .filter((word) => isWordEligible(word) && word.dueStatus === "overdue")
    .sort((a, b) => {
      const dueDiff = parseDueTimestamp(a) - parseDueTimestamp(b);
      if (dueDiff !== 0) return dueDiff;
      const savedDiff = parseSavedTimestamp(a) - parseSavedTimestamp(b);
      if (savedDiff !== 0) return savedDiff;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });

  const mandatoryCount = calculateMandatoryOverdueCount(
    Math.max(0, maxItemsPerSession),
    eligibleOverdue.length
  );
  const mandatoryWords = eligibleOverdue.slice(0, mandatoryCount);

  return {
    mandatoryWords,
    mandatoryWordIds: mandatoryWords.map((word) => word.id),
    totalEligibleOverdueCount: eligibleOverdue.length,
  };
}

export function getSelfSelectedWordIds(
  selectedWordIds: readonly string[],
  mandatoryWordIds: readonly string[]
): string[] {
  const mandatorySet = new Set(mandatoryWordIds);
  const seen = new Set<string>();
  return selectedWordIds.filter((id) => {
    if (mandatorySet.has(id) || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

export function getRemainingSelectionSlots(
  selectedCount: number,
  maxItemsPerSession: number
): number | null {
  if (maxItemsPerSession <= 0) {
    return null;
  }
  return Math.max(0, maxItemsPerSession - Math.max(0, selectedCount));
}
