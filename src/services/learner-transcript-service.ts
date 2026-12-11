import {
  LearnerTranscriptResponse,
  LearnerTranscriptLine,
  LearnerLearningUnit,
  LearnerTranscriptLearningResponse,
  LearnerTranscriptLearningItem,
  ParsedTextChunk,
} from "@/types/learner-transcript";
import { SubtitleItem, WordToken } from "@/types/watch";
import { ProficiencyLevelResponse } from "@/types/proficiency-level";
import { videoApi } from "@/api";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Chuẩn hóa giá trị JLPT (N5–N1) từ object ProficiencyLevel, string hoặc UUID ID.
 * Tuyệt đối không fallback giả sang "N3" khi backend không trả cấp độ.
 */
export function normalizeJlptLevelLabel(
  raw: unknown,
  levels?: ProficiencyLevelResponse[]
): string | undefined {
  if (!raw) return undefined;

  if (typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    const byId =
      typeof obj.id === "string" && levels?.length
        ? levels.find((lv) => lv.id === obj.id)
        : undefined;
    const candidate =
      (typeof obj.code === "string" && obj.code.trim()) ||
      (byId?.code && byId.code.trim()) ||
      (typeof obj.name === "string" && obj.name.trim()) ||
      (byId?.name && byId.name.trim()) ||
      (typeof obj.proficiencyLevelCode === "string" && obj.proficiencyLevelCode.trim()) ||
      (typeof obj.proficiencyLevelName === "string" && obj.proficiencyLevelName.trim());

    if (candidate) {
      return normalizeJlptLevelLabel(candidate, levels);
    }

    if (typeof obj.proficiencyLevelId === "string") {
      return normalizeJlptLevelLabel(obj.proficiencyLevelId, levels);
    }
    return undefined;
  }

  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return undefined;

    if (levels?.length) {
      const matched = levels.find(
        (lv) =>
          lv.id === trimmed ||
          lv.code?.trim().toLowerCase() === trimmed.toLowerCase() ||
          lv.name?.trim().toLowerCase() === trimmed.toLowerCase()
      );
      if (matched) {
        const resolved = (matched.code || matched.name || "").trim();
        const jlptMatch = resolved.match(/\b(n[1-5])\b/i);
        return jlptMatch ? jlptMatch[1].toUpperCase() : resolved || undefined;
      }
    }

    const jlptMatch = trimmed.match(/\b(n[1-5])\b/i);
    if (jlptMatch) {
      return jlptMatch[1].toUpperCase();
    }

    if (UUID_REGEX.test(trimmed)) {
      return undefined;
    }

    return trimmed;
  }

  return undefined;
}

export function extractRawProficiencyLevel(source: any): unknown {
  if (!source || typeof source !== "object") return undefined;
  return (
    source.knowledgeUnit?.proficiencyLevel ??
    source.knowledgeUnit?.proficiencyLevelCode ??
    source.knowledgeUnit?.proficiencyLevelName ??
    source.knowledgeUnit?.proficiencyLevelId ??
    source.proficiencyLevel ??
    source.proficiencyLevelCode ??
    source.proficiencyLevelName ??
    source.proficiencyLevelId ??
    source.jlptLevel ??
    source.level
  );
}

// ============================================================================
// CONFIGURATION
// ============================================================================
export const USE_REAL_LEARNER_API = true;
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5221";

export const MOCK_LEARNING_ITEMS: LearnerTranscriptLearningItem[] = [];

// ============================================================================
// TIME HELPERS
// ============================================================================
export function timeSpanToSeconds(timeSpan: string | null | undefined): number {
  if (!timeSpan) return 0;
  const parts = timeSpan.trim().split(":");
  if (parts.length < 3) return 0;
  const hours = parseFloat(parts[0]) || 0;
  const minutes = parseFloat(parts[1]) || 0;
  const seconds = parseFloat(parts[2]) || 0;
  return hours * 3600 + minutes * 60 + seconds;
}

export function formatTimeSpanDisplay(timeSpan: string | null | undefined): string {
  if (!timeSpan) return "00:00";
  const totalSeconds = timeSpanToSeconds(timeSpan);
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

// ============================================================================
// SERVICE API METHODS
// ============================================================================

/**
 * 1. GET /api/videos/{videoId}/transcript/learning
 * Trả về danh sách các segments và learning units cho video từ API
 */
export async function fetchLearnerTranscriptLearningItems(
  videoId: string,
  params?: {
    pageNumber?: number;
    pageSize?: number;
    startTimeMilliseconds?: number;
  }
): Promise<LearnerTranscriptLearningResponse> {
  const res = await videoApi.getTranscriptLearning(videoId, params);
  return res as unknown as LearnerTranscriptLearningResponse;
}

/**
 * Chuyển đổi LearnerTranscriptLearningItem thành LearnerLearningUnit
 */
export function mapLearningItemToLearnerUnit(
  item: LearnerTranscriptLearningItem
): LearnerLearningUnit {
  const resolvedMeaningId =
    item.knowledgeMeaning?.id ||
    (item as any).knowledgeMeaningId ||
    (item as any).meaningId ||
    (item as any).KnowledgeMeaningId ||
    (item as any).MeaningId ||
    (item as any).KnowledgeMeaning?.Id;

  return {
    id: item.id || item.knowledgeUnit?.id,
    meaningId: resolvedMeaningId || undefined,
    transcriptSegmentId: item.transcriptLineId || (item as any).transcriptSegmentId || item.id,
    startIndex: item.startIndex,
    endIndex: item.endIndex,
    collection: item.knowledgeUnit?.knowledgeCollection?.name || "General Vocabulary",
    type: item.knowledgeUnit?.knowledgeType || "Word",
    expression: item.knowledgeUnit?.expression || "",
    meaning: item.knowledgeMeaning?.meaning || "",
    reading: item.knowledgeUnit?.reading,
    jlptLevel: normalizeJlptLevelLabel(extractRawProficiencyLevel(item)) || "",
    japaneseMeaning: item.knowledgeMeaning?.japaneseMeaning,
    description: item.knowledgeMeaning?.description,
    confidence: item.confidence,
    detectionMethod: item.detectionMethod,
    isKnowledgeUnitActive:
      typeof item.knowledgeUnit?.isActive === "boolean"
        ? item.knowledgeUnit.isActive
        : typeof (item as any).isKnowledgeUnitActive === "boolean"
          ? (item as any).isKnowledgeUnitActive
          : true,
  };
}

// ============================================================================
// METADATA & SPEAKER DICTIONARIES
// ============================================================================
export const SPEAKER_MAP: Record<string, { name: string; japaneseName: string; themeColor: string; avatarUrl?: string }> = {};

export const EXPRESSION_METADATA: Record<string, { reading: string; jlptLevel: string; sampleSentence?: string }> = {};

/**
 * Xử lý dữ liệu transcript học tập từ API
 */
export function buildLearnerTranscriptLines(rawItems?: any[]): LearnerTranscriptLine[] {
  const learningLines = Array.isArray(rawItems) ? rawItems : [];

  return learningLines.map((line: any) => {
    const rawSpeaker = line.speaker || line.transcriptSpeaker;
    const spkLabel = rawSpeaker?.speakerLabel || `spk_${line.sequence % 2}`;

    // Ưu tiên dữ liệu nhân vật thực tế; nếu chưa được gán vai thì hiển thị "Chưa gán vai"
    const hasAssignedSpeaker =
      rawSpeaker?.name &&
      rawSpeaker.name !== "Chưa gán vai" &&
      !rawSpeaker.name.toLowerCase().startsWith("spk_");

    const spkName = hasAssignedSpeaker ? rawSpeaker.name : "Chưa gán vai";
    const spkJpName = hasAssignedSpeaker ? (rawSpeaker?.japaneseName || null) : null;
    const spkColor = hasAssignedSpeaker ? (rawSpeaker?.themeColor || "#5B8267") : "#94a3b8";
    const spkAvatar = hasAssignedSpeaker ? (rawSpeaker?.avatarUrl || null) : null;

    const rawUnits = Array.isArray(line.learningUnits) ? line.learningUnits : [];
    const learningUnits: LearnerLearningUnit[] = rawUnits.map((lu: any) => {
      const expr = lu.expression || lu.knowledgeUnit?.expression || "";
      const resolvedMeaningId =
        lu.knowledgeMeaning?.id ||
        lu.knowledgeMeaningId ||
        lu.meaningId ||
        (lu as any).KnowledgeMeaningId ||
        (lu as any).MeaningId ||
        (lu as any).KnowledgeMeaning?.Id ||
        (lu as any).knowledgeMeaning?.meaningId;

      return {
        id: lu.id || lu.knowledgeUnit?.id || `lu-${line.sequence}-${lu.startIndex}`,
        meaningId: resolvedMeaningId || undefined,
        transcriptSegmentId: lu.transcriptSegmentId || lu.transcriptLineId || line.id,
        startIndex: lu.startIndex ?? 0,
        endIndex: lu.endIndex ?? 0,
        collection: lu.collection || lu.knowledgeUnit?.knowledgeCollection?.name || "Từ vựng chung",
        type: lu.type || lu.knowledgeUnit?.knowledgeType || "Word",
        expression: expr,
        meaning: lu.meaning || lu.knowledgeMeaning?.meaning || "",
        reading: lu.reading || lu.knowledgeUnit?.reading || expr,
        jlptLevel: normalizeJlptLevelLabel(extractRawProficiencyLevel(lu)) || "",
        japaneseMeaning: lu.japaneseMeaning || lu.knowledgeMeaning?.japaneseMeaning,
        description: lu.description || lu.knowledgeMeaning?.description,
        confidence: lu.confidence ?? 0.98,
        detectionMethod: lu.detectionMethod || "LinguisticRule",
        isKnowledgeUnitActive:
          typeof lu.isKnowledgeUnitActive === "boolean"
            ? lu.isKnowledgeUnitActive
            : typeof lu.knowledgeUnit?.isActive === "boolean"
              ? lu.knowledgeUnit.isActive
              : true,
      };
    });

    return {
      id: line.id,
      sequence: line.sequence,
      startTime: line.startTime,
      endTime: line.endTime,
      speaker: {
        speakerLabel: spkLabel,
        id: rawSpeaker?.id || null,
        name: spkName,
        japaneseName: spkJpName,
        themeColor: spkColor,
        avatarKey: rawSpeaker?.avatarKey || null,
        avatarUrl: spkAvatar,
        description: rawSpeaker?.description || null,
      },
      text: line.text,
      subtitle: line.subtitle
        ? {
          id: line.subtitle.id,
          sequence: line.subtitle.sequence,
          languageCode: line.subtitle.languageCode || "VN",
          text: line.subtitle.text || "",
        }
        : null,
      learningUnits,
    };
  });
}

export const MOCK_LEARNER_TRANSCRIPT_ITEMS: LearnerTranscriptLine[] = [];

/**
 * Lấy transcript phục vụ học tập của Learner:
 * Gọi trực tiếp API: GET /api/videos/{videoId}/transcript/learning
 */
export async function fetchLearnerTranscript(
  videoId: string,
  params?: {
    pageNumber?: number;
    pageSize?: number;
    startTimeMilliseconds?: number;
  }
): Promise<LearnerTranscriptResponse> {
  const queryParams = {
    pageNumber: params?.pageNumber ?? 1,
    pageSize: params?.pageSize ?? 50,
    startTimeMilliseconds: params?.startTimeMilliseconds,
  };

  const response = await videoApi.getTranscriptLearning(videoId, queryParams);

  if (response && Array.isArray(response.items)) {
    return {
      ...response,
      items: buildLearnerTranscriptLines(response.items),
    };
  }

  return {
    items: [],
    pageNumber: queryParams.pageNumber,
    pageSize: queryParams.pageSize,
    totalCount: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  };
}

/**
 * Phân tích chuỗi text tiếng Nhật thành các đoạn bình thường và các đoạn chứa LearningUnit
 * để hiển thị highlight tương tác chính xác theo vị trí ký tự startIndex - endIndex
 */
export function parseSegmentTextWithLearningUnits(
  text: string,
  learningUnits: LearnerLearningUnit[] = []
): ParsedTextChunk[] {
  if (!text) return [];
  if (!learningUnits || learningUnits.length === 0) {
    return [{ text, isLearningUnit: false }];
  }

  // 1. Xác định vị trí ký tự chính xác (start, end) cho từng Learning Unit trong text
  interface PositionedUnit {
    start: number;
    end: number;
    unit: LearnerLearningUnit;
  }

  const takenRanges: { start: number; end: number }[] = [];
  const positionedUnits: PositionedUnit[] = [];

  const isRangeFree = (s: number, e: number) => {
    if (s < 0 || e > text.length || s >= e) return false;
    return !takenRanges.some((r) => Math.max(s, r.start) < Math.min(e, r.end));
  };

  // Ưu tiên các learning unit có độ dài biểu thức dài hơn để tránh từ ngắn nuốt từ dài
  const unitsToProcess = [...learningUnits].sort(
    (a, b) => (b.expression?.length || 0) - (a.expression?.length || 0)
  );

  for (const unit of unitsToProcess) {
    const expr = (unit.expression || "").trim();
    let resolvedRange: { start: number; end: number } | null = null;

    // A. Nếu startIndex và endIndex có sẵn và hợp lệ với độ dài biểu thức (không bị tràn cả câu)
    const rawStart = unit.startIndex;
    const rawEnd = unit.endIndex;
    const rawLen = rawEnd - rawStart;

    if (
      typeof rawStart === "number" &&
      typeof rawEnd === "number" &&
      rawStart >= 0 &&
      rawEnd > rawStart &&
      rawEnd <= text.length &&
      isRangeFree(rawStart, rawEnd)
    ) {
      const rawSub = text.slice(rawStart, rawEnd);
      // Chỉ chấp nhận nếu chuỗi cắt khớp với expression/stem và không dài bất thường vượt quá biểu thức
      const maxAllowedLen = expr ? expr.length + 3 : 20;
      if (
        rawLen <= maxAllowedLen &&
        (!expr ||
          rawSub === expr ||
          expr.startsWith(rawSub) ||
          rawSub.startsWith(expr) ||
          rawSub.includes(expr))
      ) {
        resolvedRange = { start: rawStart, end: rawEnd };
      }
    }

    // B. Nếu chưa tìm được qua chỉ số có sẵn, tìm kiếm vị trí biểu thức trực tiếp trong text
    if (!resolvedRange && expr) {
      // B1. Tìm kiếm nguyên văn biểu thức
      let searchFrom = 0;
      while (searchFrom < text.length) {
        const idx = text.indexOf(expr, searchFrom);
        if (idx === -1) break;
        const end = idx + expr.length;
        if (isRangeFree(idx, end)) {
          resolvedRange = { start: idx, end };
          break;
        }
        searchFrom = idx + 1;
      }

      // B2. Nếu biểu thức ở thể từ điển (kết thúc 'する', 'した', 'して', 'ます', 'る', v.v.), tìm theo stem
      if (!resolvedRange) {
        const candidateStems: string[] = [];
        if (expr.endsWith("する")) candidateStems.push(expr.slice(0, -2));
        if (expr.endsWith("ます")) candidateStems.push(expr.slice(0, -2));
        if (expr.endsWith("した")) candidateStems.push(expr.slice(0, -2));
        if (expr.endsWith("して")) candidateStems.push(expr.slice(0, -2));
        if (expr.endsWith("る")) candidateStems.push(expr.slice(0, -1));
        if (expr.endsWith("い")) candidateStems.push(expr.slice(0, -1));

        for (const stem of candidateStems) {
          if (stem.length >= 2) {
            let searchFrom = 0;
            while (searchFrom < text.length) {
              const idx = text.indexOf(stem, searchFrom);
              if (idx === -1) break;
              const end = idx + stem.length;
              if (isRangeFree(idx, end)) {
                resolvedRange = { start: idx, end };
                break;
              }
              searchFrom = idx + 1;
            }
            if (resolvedRange) break;
          }
        }
      }

      // B3. Tìm kiếm tiền tố dài nhất (tối thiểu 2 ký tự)
      if (!resolvedRange) {
        for (let len = expr.length - 1; len >= 2; len--) {
          const prefix = expr.slice(0, len);
          let searchFrom = 0;
          while (searchFrom < text.length) {
            const idx = text.indexOf(prefix, searchFrom);
            if (idx === -1) break;
            const end = idx + prefix.length;
            if (isRangeFree(idx, end)) {
              resolvedRange = { start: idx, end };
              break;
            }
            searchFrom = idx + 1;
          }
          if (resolvedRange) break;
        }
      }
    }

    if (resolvedRange) {
      takenRanges.push(resolvedRange);
      positionedUnits.push({
        start: resolvedRange.start,
        end: resolvedRange.end,
        unit: {
          ...unit,
          startIndex: resolvedRange.start,
          endIndex: resolvedRange.end,
        },
      });
    }
  }

  // 2. Sắp xếp lại theo thứ tự xuất hiện trong câu (start tăng dần)
  positionedUnits.sort((a, b) => a.start - b.start);

  // 3. Cắt chuỗi text thành các chunk
  const chunks: ParsedTextChunk[] = [];
  let currentIndex = 0;

  for (const posUnit of positionedUnits) {
    if (posUnit.start > currentIndex) {
      chunks.push({
        text: text.slice(currentIndex, posUnit.start),
        isLearningUnit: false,
      });
    }

    const unitText = text.slice(posUnit.start, posUnit.end);
    chunks.push({
      text: unitText || posUnit.unit.expression,
      isLearningUnit: true,
      learningUnit: posUnit.unit,
    });

    currentIndex = posUnit.end;
  }

  if (currentIndex < text.length) {
    chunks.push({
      text: text.slice(currentIndex),
      isLearningUnit: false,
    });
  }

  return chunks;
}

/**
 * Trả về màu sắc huy hiệu và viền tương ứng theo Collection
 */
export function getCollectionTheme(collectionName: string) {
  switch (collectionName) {
    case "IT Domain":
      return {
        bg: "bg-blue-50 dark:bg-blue-950/40",
        border: "border-blue-400 dark:border-blue-800",
        text: "text-blue-700 dark:text-blue-300",
        badge: "bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-200",
      };
    case "Business Domain":
      return {
        bg: "bg-amber-50 dark:bg-amber-950/40",
        border: "border-amber-400 dark:border-amber-800",
        text: "text-amber-800 dark:text-amber-300",
        badge: "bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200",
      };
    case "Keigo (敬語)":
      return {
        bg: "bg-purple-50 dark:bg-purple-950/40",
        border: "border-purple-400 dark:border-purple-800",
        text: "text-purple-700 dark:text-purple-300",
        badge: "bg-purple-100 dark:bg-purple-900/60 text-purple-800 dark:text-purple-200",
      };
    case "Grammar Collection":
      return {
        bg: "bg-emerald-50 dark:bg-emerald-950/40",
        border: "border-emerald-400 dark:border-emerald-800",
        text: "text-emerald-700 dark:text-emerald-300",
        badge: "bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200",
      };
    case "General Vocabulary":
    default:
      return {
        bg: "bg-slate-50 dark:bg-slate-800/50",
        border: "border-slate-300 dark:border-slate-700",
        text: "text-slate-800 dark:text-slate-200",
        badge: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300",
      };
  }
}

/**
 * Tạo danh sách WordToken từ text câu thoại và danh sách LearnerLearningUnit
 */
export function buildTokensFromLearningUnits(
  segmentId: string,
  text: string,
  learningUnits?: LearnerLearningUnit[]
): WordToken[] {
  const chunks = parseSegmentTextWithLearningUnits(text, learningUnits);
  return chunks.map((chunk, idx) => {
    if (chunk.isLearningUnit && chunk.learningUnit) {
      return {
        id: chunk.learningUnit.id,
        meaningId: chunk.learningUnit.meaningId || chunk.learningUnit.id,
        transcriptSegmentId: chunk.learningUnit.transcriptSegmentId || segmentId,
        kanji: chunk.text,
        furigana: chunk.learningUnit.reading,
        meaning: chunk.learningUnit.meaning,
        japaneseMeaning: chunk.learningUnit.japaneseMeaning,
        description: chunk.learningUnit.description,
        jlpt: chunk.learningUnit.jlptLevel || undefined,
        collection: chunk.learningUnit.collection,
        type: chunk.learningUnit.type,
        isKnowledgeUnitActive:
          typeof chunk.learningUnit.isKnowledgeUnitActive === "boolean"
            ? chunk.learningUnit.isKnowledgeUnitActive
            : true,
      };
    }
    return {
      id: `tok-${segmentId}-${idx}`,
      transcriptSegmentId: segmentId,
      kanji: chunk.text,
    };
  });
}

/**
 * Chuyển đổi LearnerTranscriptLine sang SubtitleItem tương thích với Player và Panel
 */
export function mapLearnerLineToSubtitleItem(line: LearnerTranscriptLine): SubtitleItem {
  const startSec = timeSpanToSeconds(line.startTime);
  const endSec = timeSpanToSeconds(line.endTime);
  const durationInSeconds = Math.max(1, endSec - startSec);
  const timestamp = formatTimeSpanDisplay(line.startTime);
  const tokens = buildTokensFromLearningUnits(line.id, line.text, line.learningUnits);

  return {
    id: line.id,
    sequence: line.sequence,
    timestamp,
    timeInSeconds: startSec,
    durationInSeconds,
    japanese: line.text,
    vietnamese: line.subtitle?.text || "",
    speaker: line.speaker || (line as any).transcriptSpeaker || undefined,
    learningUnits: line.learningUnits,
    tokens,
  };
}

/**
 * Chuyển đổi toàn bộ danh sách phân đoạn sang SubtitleItem[]
 */
export function mapLearnerTranscriptToSubtitleItems(lines: LearnerTranscriptLine[]): SubtitleItem[] {
  return lines.map(mapLearnerLineToSubtitleItem);
}
