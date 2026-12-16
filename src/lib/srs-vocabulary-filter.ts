export const UNCLASSIFIED_FILTER_VALUE = "UNCLASSIFIED" as const;

export const KNOWLEDGE_TYPE_LABELS: Record<string, string> = {
  WORD: "Từ vựng",
  VOCABULARY: "Từ vựng",
  COLLOCATION: "Cụm từ cố định",
  GRAMMAR: "Ngữ pháp",
  TERMINOLOGY: "Thuật ngữ",
  PROPERNOUN: "Danh từ riêng",
  PROPER_NOUN: "Danh từ riêng",
  IDIOM: "Thành ngữ",
  PHRASE: "Cụm từ",
  EXPRESSION: "Cách diễn đạt",
  PATTERN: "Mẫu câu",
  SLANG: "Tiếng lóng",
  KANJI: "Hán tự",
};

const CANONICAL_KNOWLEDGE_TYPE_ORDER = [
  "WORD",
  "VOCABULARY",
  "COLLOCATION",
  "GRAMMAR",
  "TERMINOLOGY",
  "PROPERNOUN",
  "PROPER_NOUN",
  "IDIOM",
  "PHRASE",
  "EXPRESSION",
  "PATTERN",
  "SLANG",
  "KANJI",
];

const JLPT_ORDER = ["N5", "N4", "N3", "N2", "N1"];

export interface FilterableSrsWord {
  id: string;
  word?: string;
  reading?: string;
  kanji?: string;
  kana?: string;
  meaning?: string;
  japaneseMeaning?: string;
  jlptLevel?: string | null;
  knowledgeType?: string | null;
  knowledgeCollectionId?: string | null;
  knowledgeCollectionCode?: string | null;
  knowledgeCollectionName?: string | null;
}

export interface CollectionOptionInput {
  id: string;
  code?: string | null;
  name?: string | null;
}

export interface FacetOption {
  value: string;
  label: string;
  code?: string | null;
  count: number;
}

export interface SrsWordFilterCriteria {
  collectionId?: string;
  knowledgeType?: string;
  jlptLevel?: string;
  searchQuery?: string;
}

export interface BuildCollectionFacetsOptions {
  includeEmptyCollections?: boolean;
}

export function formatKnowledgeTypeLabel(type?: string | null): string {
  const normalized = type?.trim().toUpperCase();
  if (!normalized || normalized === UNCLASSIFIED_FILTER_VALUE) {
    return "Chưa phân loại";
  }
  return KNOWLEDGE_TYPE_LABELS[normalized] ?? type!.trim();
}

export function buildCollectionFacets(
  words: readonly FilterableSrsWord[],
  collections: readonly CollectionOptionInput[] = [],
  options: BuildCollectionFacetsOptions = {}
): FacetOption[] {
  const collectionCatalog = new Map<string, CollectionOptionInput>();
  for (const col of collections) {
    const id = col.id?.trim();
    if (id) {
      collectionCatalog.set(id, { ...col, id });
    }
  }

  const counts = new Map<string, { code: string | null; label: string; count: number }>();
  let unclassifiedCount = 0;

  for (const word of words) {
    const colId = word.knowledgeCollectionId?.trim();
    if (!colId) {
      unclassifiedCount += 1;
      continue;
    }

    const catalogEntry = collectionCatalog.get(colId);
    const code = catalogEntry?.code ?? word.knowledgeCollectionCode ?? null;
    const label =
      catalogEntry?.name?.trim() ||
      word.knowledgeCollectionName?.trim() ||
      code?.trim() ||
      colId;

    const existing = counts.get(colId);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(colId, { code, label, count: 1 });
    }
  }

  const facets: FacetOption[] = Array.from(counts.entries())
    .sort((a, b) => {
      if (b[1].count !== a[1].count) return b[1].count - a[1].count;
      return a[1].label.localeCompare(b[1].label, "vi");
    })
    .map(([value, entry]) => ({
      value,
      code: entry.code,
      label: entry.label,
      count: entry.count,
    }));

  if (unclassifiedCount > 0) {
    facets.push({
      value: UNCLASSIFIED_FILTER_VALUE,
      code: null,
      label: "Chưa gán collection",
      count: unclassifiedCount,
    });
  }

  if (options.includeEmptyCollections) {
    const emptyFacets: FacetOption[] = Array.from(collectionCatalog.entries())
      .filter(([id]) => !counts.has(id))
      .map(([value, entry]) => ({
        value,
        code: entry.code ?? null,
        label: entry.name?.trim() || entry.code?.trim() || value,
        count: 0,
      }))
      .sort((a, b) => a.label.localeCompare(b.label, "vi"));
    facets.push(...emptyFacets);
  }

  return facets;
}

export function buildKnowledgeTypeFacets(
  words: readonly FilterableSrsWord[]
): FacetOption[] {
  const counts = new Map<string, number>();
  let unclassifiedCount = 0;

  for (const word of words) {
    const normalized = word.knowledgeType?.trim().toUpperCase();
    if (!normalized) {
      unclassifiedCount += 1;
      continue;
    }
    counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
  }

  const facets: FacetOption[] = Array.from(counts.entries())
    .sort((a, b) => {
      const idxA = CANONICAL_KNOWLEDGE_TYPE_ORDER.indexOf(a[0]);
      const idxB = CANONICAL_KNOWLEDGE_TYPE_ORDER.indexOf(b[0]);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a[0].localeCompare(b[0]);
    })
    .map(([value, count]) => ({
      value,
      label: formatKnowledgeTypeLabel(value),
      count,
    }));

  if (unclassifiedCount > 0) {
    facets.push({
      value: UNCLASSIFIED_FILTER_VALUE,
      label: "Chưa phân loại",
      count: unclassifiedCount,
    });
  }

  return facets;
}

export function buildJlptFacets(
  words: readonly FilterableSrsWord[]
): FacetOption[] {
  const counts = new Map<string, number>();
  let unclassifiedCount = 0;

  for (const word of words) {
    const normalized = word.jlptLevel?.trim().toUpperCase();
    if (!normalized) {
      unclassifiedCount += 1;
      continue;
    }
    counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
  }

  const facets: FacetOption[] = Array.from(counts.entries())
    .sort((a, b) => {
      const idxA = JLPT_ORDER.indexOf(a[0]);
      const idxB = JLPT_ORDER.indexOf(b[0]);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a[0].localeCompare(b[0]);
    })
    .map(([value, count]) => ({
      value,
      label: value,
      count,
    }));

  if (unclassifiedCount > 0) {
    facets.push({
      value: UNCLASSIFIED_FILTER_VALUE,
      label: "Chưa gắn JLPT",
      count: unclassifiedCount,
    });
  }

  return facets;
}

function matchesFacetValue(
  rawValue: string | null | undefined,
  selectedValue: string | undefined,
  caseSensitive = false
): boolean {
  if (!selectedValue || selectedValue === "ALL") return true;
  const trimmed = rawValue?.trim() ?? "";
  if (selectedValue === UNCLASSIFIED_FILTER_VALUE) {
    return trimmed.length === 0;
  }
  if (!trimmed) return false;
  if (caseSensitive) {
    return trimmed === selectedValue;
  }
  return trimmed.toUpperCase() === selectedValue.trim().toUpperCase();
}

export function filterSavedSrsWords<T extends FilterableSrsWord>(
  words: readonly T[],
  criteria: SrsWordFilterCriteria
): T[] {
  const q = criteria.searchQuery?.trim().toLowerCase() ?? "";

  return words.filter((word) => {
    if (!matchesFacetValue(word.knowledgeCollectionId, criteria.collectionId, true)) {
      return false;
    }
    if (!matchesFacetValue(word.knowledgeType, criteria.knowledgeType, false)) {
      return false;
    }
    if (!matchesFacetValue(word.jlptLevel, criteria.jlptLevel, false)) {
      return false;
    }
    if (q) {
      const haystacks = [
        word.word,
        word.reading,
        word.kanji,
        word.kana,
        word.meaning,
        word.japaneseMeaning,
        word.knowledgeCollectionName,
        word.knowledgeCollectionCode,
      ];
      const matchesQuery = haystacks.some((h) => h?.toLowerCase().includes(q));
      if (!matchesQuery) return false;
    }
    return true;
  });
}
