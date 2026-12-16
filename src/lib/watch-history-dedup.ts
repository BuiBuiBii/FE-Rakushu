export interface WatchHistoryOccurrenceItem {
  learningUnitId: string;
  startTime: number;
  endTime: number;
  cueText: string;
  isEncountered: boolean;
  encounterCount: number;
  rawPlaybackCount: number;
}

export interface WatchHistoryUnitLike {
  id: string;
  knowledgeMeaningId?: string;
  savedItemId?: string;
  expression: string;
  reading?: string;
  meaningVi: string;
  jlptLevel?: string;
  pos?: string;
  startTime: number;
  endTime: number;
  cueText: string;
  isEncountered: boolean;
  encounterCount?: number;
  rawPlaybackCount?: number;
  isSavedToFlashcard?: boolean;
  occurrenceCount?: number;
  encounteredOccurrenceCount?: number;
  occurrences?: WatchHistoryOccurrenceItem[];
}

const EMPTY_GUID = "00000000-0000-0000-0000-000000000000";

function getGroupKey(unit: WatchHistoryUnitLike): string {
  const kmId = unit.knowledgeMeaningId?.trim();
  if (kmId && kmId !== EMPTY_GUID) {
    return `km:${kmId.toLowerCase()}`;
  }
  return `expr:${(unit.expression || "").trim()}::${(unit.reading || "").trim()}::${(unit.meaningVi || "").trim()}`;
}

function dedupAndSortOccurrences(
  occurrences: WatchHistoryOccurrenceItem[]
): WatchHistoryOccurrenceItem[] {
  const byOccKey = new Map<string, WatchHistoryOccurrenceItem>();
  for (const occ of occurrences) {
    const key = `${occ.learningUnitId}::${occ.startTime}::${occ.endTime}`;
    const existing = byOccKey.get(key);
    if (!existing) {
      byOccKey.set(key, { ...occ });
    } else {
      byOccKey.set(key, {
        ...existing,
        isEncountered: existing.isEncountered || occ.isEncountered,
        encounterCount: Math.max(existing.encounterCount, occ.encounterCount),
        rawPlaybackCount: Math.max(
          existing.rawPlaybackCount,
          occ.rawPlaybackCount
        ),
      });
    }
  }
  return Array.from(byOccKey.values()).sort(
    (a, b) => a.startTime - b.startTime || a.endTime - b.endTime
  );
}

export function groupWatchHistoryLearningUnits<T extends WatchHistoryUnitLike>(
  units: T[]
): Array<
  T & {
    occurrenceCount: number;
    encounteredOccurrenceCount: number;
    occurrences: WatchHistoryOccurrenceItem[];
  }
> {
  if (!units || units.length === 0) return [];

  const groups = new Map<
    string,
    {
      items: T[];
      occurrences: WatchHistoryOccurrenceItem[];
    }
  >();

  for (const unit of units) {
    const key = getGroupKey(unit);
    let bucket = groups.get(key);
    if (!bucket) {
      bucket = { items: [], occurrences: [] };
      groups.set(key, bucket);
    }
    bucket.items.push(unit);

    if (Array.isArray(unit.occurrences) && unit.occurrences.length > 0) {
      for (const occ of unit.occurrences) {
        bucket.occurrences.push({
          learningUnitId: occ.learningUnitId,
          startTime: occ.startTime,
          endTime: occ.endTime,
          cueText: occ.cueText || "",
          isEncountered: Boolean(occ.isEncountered),
          encounterCount: occ.encounterCount ?? (occ.isEncountered ? 1 : 0),
          rawPlaybackCount:
            occ.rawPlaybackCount ??
            occ.encounterCount ??
            (occ.isEncountered ? 1 : 0),
        });
      }
    } else {
      const encCount = unit.encounterCount ?? (unit.isEncountered ? 1 : 0);
      const rawCount = unit.rawPlaybackCount ?? encCount;
      bucket.occurrences.push({
        learningUnitId: unit.id,
        startTime: unit.startTime,
        endTime: unit.endTime,
        cueText: unit.cueText || "",
        isEncountered: Boolean(unit.isEncountered),
        encounterCount: encCount,
        rawPlaybackCount: rawCount,
      });
    }
  }

  const result = Array.from(groups.values()).map(({ items, occurrences }) => {
    const sortedOccurrences = dedupAndSortOccurrences(occurrences);
    const earliestItem =
      [...items].sort(
        (a, b) => a.startTime - b.startTime || a.endTime - b.endTime
      )[0] || items[0];
    const firstOcc = sortedOccurrences[0];

    const isSingleAlreadyGrouped =
      items.length === 1 &&
      Array.isArray(items[0].occurrences) &&
      items[0].occurrences.length > 0;

    const isEncountered = sortedOccurrences.some((o) => o.isEncountered);
    const encounteredOccurrenceCount = sortedOccurrences.filter(
      (o) => o.isEncountered
    ).length;
    const totalEncounterCount = isSingleAlreadyGrouped
      ? items[0].encounterCount ??
        sortedOccurrences.reduce((acc, o) => acc + o.encounterCount, 0)
      : sortedOccurrences.reduce((acc, o) => acc + o.encounterCount, 0);
    const totalRawPlaybackCount = isSingleAlreadyGrouped
      ? items[0].rawPlaybackCount ??
        sortedOccurrences.reduce((acc, o) => acc + o.rawPlaybackCount, 0)
      : sortedOccurrences.reduce((acc, o) => acc + o.rawPlaybackCount, 0);

    const savedItem = items.find((i) => i.isSavedToFlashcard);
    const occurrenceCount = isSingleAlreadyGrouped
      ? Math.max(
          items[0].occurrenceCount ?? sortedOccurrences.length,
          sortedOccurrences.length
        )
      : sortedOccurrences.length;

    return {
      ...earliestItem,
      id: firstOcc?.learningUnitId || earliestItem.id,
      startTime: firstOcc?.startTime ?? earliestItem.startTime,
      endTime: firstOcc?.endTime ?? earliestItem.endTime,
      cueText: firstOcc?.cueText ?? earliestItem.cueText,
      isEncountered,
      encounterCount: totalEncounterCount,
      rawPlaybackCount: totalRawPlaybackCount,
      isSavedToFlashcard: Boolean(savedItem),
      savedItemId: savedItem?.savedItemId ?? earliestItem.savedItemId,
      occurrenceCount,
      encounteredOccurrenceCount: isSingleAlreadyGrouped
        ? items[0].encounteredOccurrenceCount ?? encounteredOccurrenceCount
        : encounteredOccurrenceCount,
      occurrences: sortedOccurrences,
    };
  });

  result.sort((a, b) => a.startTime - b.startTime || a.endTime - b.endTime);
  return result;
}

export function matchesHistoryUnitSearch(
  unit: WatchHistoryUnitLike,
  searchQuery: string
): boolean {
  const q = searchQuery.toLowerCase().trim();
  if (!q) return true;

  if (unit.expression.toLowerCase().includes(q)) return true;
  if (unit.reading?.toLowerCase().includes(q)) return true;
  if (unit.meaningVi.toLowerCase().includes(q)) return true;
  if (unit.cueText?.toLowerCase().includes(q)) return true;

  if (Array.isArray(unit.occurrences)) {
    return unit.occurrences.some((occ) =>
      occ.cueText?.toLowerCase().includes(q)
    );
  }

  return false;
}
