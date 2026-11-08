import {
  LearnerTranscriptResponse,
  LearnerTranscriptLine,
  LearnerLearningUnit,
  LearnerTranscriptLearningResponse,
  LearnerTranscriptLearningItem,
  ParsedTextChunk,
} from "@/types/learner-transcript";
import { SubtitleItem, WordToken } from "@/types/watch";
import { videoApi } from "@/api";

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
  return {
    id: item.knowledgeUnit?.id || item.id,
    meaningId: item.knowledgeMeaning?.id || (item as any).meaningId || (item as any).knowledgeMeaningId || item.id,
    transcriptSegmentId: item.transcriptLineId || (item as any).transcriptSegmentId || item.id,
    startIndex: item.startIndex,
    endIndex: item.endIndex,
    collection: item.knowledgeUnit?.knowledgeCollection?.name || "General Vocabulary",
    type: item.knowledgeUnit?.knowledgeType || "Word",
    expression: item.knowledgeUnit?.expression || "",
    meaning: item.knowledgeMeaning?.meaning || "",
    reading: item.knowledgeUnit?.reading,
    jlptLevel:
      (typeof item.knowledgeUnit?.proficiencyLevel === "object"
        ? item.knowledgeUnit?.proficiencyLevel?.name || item.knowledgeUnit?.proficiencyLevel?.code
        : item.knowledgeUnit?.proficiencyLevel) || "N3",
    japaneseMeaning: item.knowledgeMeaning?.japaneseMeaning,
    description: item.knowledgeMeaning?.description,
    confidence: item.confidence,
    detectionMethod: item.detectionMethod,
  };
}

// ============================================================================
// METADATA & SPEAKER DICTIONARIES
// ============================================================================
export const SPEAKER_MAP: Record<string, { name: string; japaneseName: string; themeColor: string; avatarUrl?: string }> = {};

export const EXPRESSION_METADATA: Record<string, { reading: string; jlptLevel: string; sampleSentence?: string }> = {
  "初回訪問": { reading: "しょかいほうもん", jlptLevel: "N1", sampleSentence: "初回訪問の挨拶を行います。" },
  "挨拶": { reading: "あいさつ", jlptLevel: "N4", sampleSentence: "朝の挨拶を交わす。" },
  "PM": { reading: "ピーエム", jlptLevel: "IT", sampleSentence: "プロジェクトのPMを務める。" },
  "と申します": { reading: "ともうします", jlptLevel: "N4", sampleSentence: "アンと申します。" },
  "申します": { reading: "もうします", jlptLevel: "N4", sampleSentence: "アンと申します。" },
  "よろしくお願いいたします": { reading: "よろしくおねがいいたします", jlptLevel: "N3", sampleSentence: "今後ともよろしくお願いいたします。" },
  "今回": { reading: "こんかい", jlptLevel: "N3", sampleSentence: "今回のプロジェクト責任者です。" },
  "プロジェクト": { reading: "プロジェクト", jlptLevel: "N3", sampleSentence: "ITプロジェクトを管理する。" },
  "ましょう": { reading: "ましょう", jlptLevel: "N5", sampleSentence: "一緒に始めましょう。" },
  "誠にありがとうございます": { reading: "まことにありがとうございます", jlptLevel: "N2", sampleSentence: "ご来社誠にありがとうございます。" },
  "ご来社くださり": { reading: "ごらいしゃくださり", jlptLevel: "N1", sampleSentence: "弊社にご来社くださり感謝申し上げます。" },
  "この度は": { reading: "このたびは", jlptLevel: "N2", sampleSentence: "この度はありがとうございます。" },
  "ております": { reading: "ております", jlptLevel: "N3", sampleSentence: "開発を担当しております。" },
  "システム開発": { reading: "システムかいはつ", jlptLevel: "N2", sampleSentence: "システム開発プロジェクトを進める。" },
  "管理する": { reading: "かんりする", jlptLevel: "N3", sampleSentence: "進捗を管理する。" },
  "関連": { reading: "かんれん", jlptLevel: "N2", sampleSentence: "IT関連の業務に従事する。" },
  "IT": { reading: "アイティー", jlptLevel: "IT", sampleSentence: "IT部門で働いています。" },
  "SES": { reading: "エスイーエス", jlptLevel: "IT", sampleSentence: "SES事業を展開する。" },
  "小牧": { reading: "こまき", jlptLevel: "Proper", sampleSentence: "小牧と申します。" },
  "担当する": { reading: "たんとうする", jlptLevel: "N3", sampleSentence: "プロジェクトを主に担当する。" },
  "お客様": { reading: "おきゃくさま", jlptLevel: "N3", sampleSentence: "日本のお客様向けサービス。" },
  "ことになる": { reading: "ことになる", jlptLevel: "N3", sampleSentence: "PMを務めることになりました。" },
  "皆さん": { reading: "みなさん", jlptLevel: "N4", sampleSentence: "皆さんとキックオフを行う。" },
  "キックオフ": { reading: "キックオフ", jlptLevel: "IT", sampleSentence: "プロジェクトのキックオフ会議。" },
  "参りました": { reading: "まいりました", jlptLevel: "N3", sampleSentence: "ベトナムに参りました。" },
  "ベトナム": { reading: "ベトナム", jlptLevel: "Proper", sampleSentence: "ベトナムでの開発拠点。" },
  "し": { reading: "し", jlptLevel: "N4", sampleSentence: "綺麗だし、親切です。" },
  "前回": { reading: "ぜんかい", jlptLevel: "N3", sampleSentence: "前回訪問した担当者。" },
  "と申しておりました": { reading: "ともうしておりました", jlptLevel: "N2", sampleSentence: "よろしくと申しておりました。" },
  "黒田": { reading: "くろだ", jlptLevel: "Proper", sampleSentence: "黒田もよろしくと申しておりました。" },
  "是非": { reading: "ぜひ", jlptLevel: "N3", sampleSentence: "是非よろしくお願いいたします。" },
};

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
      !rawSpeaker.name.toLowerCase().startsWith("người nói") &&
      !rawSpeaker.name.toLowerCase().startsWith("spk_") &&
      rawSpeaker.name !== "Nhân vật";

    const spkName = hasAssignedSpeaker ? rawSpeaker.name : "Chưa gán vai";
    const spkJpName = hasAssignedSpeaker ? (rawSpeaker?.japaneseName || null) : null;
    const spkColor = hasAssignedSpeaker ? (rawSpeaker?.themeColor || "#5B8267") : "#94a3b8";
    const spkAvatar = hasAssignedSpeaker ? (rawSpeaker?.avatarUrl || null) : null;

    const rawUnits = Array.isArray(line.learningUnits) ? line.learningUnits : [];
    const learningUnits: LearnerLearningUnit[] = rawUnits.map((lu: any) => {
      const expr = lu.expression || lu.knowledgeUnit?.expression || "";
      const meta = EXPRESSION_METADATA[expr] || {};

      return {
        id: lu.id || lu.knowledgeUnit?.id || `lu-${line.sequence}-${lu.startIndex}`,
        meaningId: lu.meaningId || lu.knowledgeMeaning?.id || lu.knowledgeMeaningId || lu.id || lu.knowledgeUnit?.id,
        transcriptSegmentId: lu.transcriptSegmentId || lu.transcriptLineId || line.id,
        startIndex: lu.startIndex ?? 0,
        endIndex: lu.endIndex ?? 0,
        collection: lu.collection || lu.knowledgeUnit?.knowledgeCollection?.name || "Từ vựng chung",
        type: lu.type || lu.knowledgeUnit?.knowledgeType || "Word",
        expression: expr,
        meaning: lu.meaning || lu.knowledgeMeaning?.meaning || meta.sampleSentence || "",
        reading: lu.reading || lu.knowledgeUnit?.reading || meta.reading || expr,
        jlptLevel:
          (typeof lu.knowledgeUnit?.proficiencyLevel === "object"
            ? lu.knowledgeUnit?.proficiencyLevel?.name || lu.knowledgeUnit?.proficiencyLevel?.code
            : lu.knowledgeUnit?.proficiencyLevel) ||
          (typeof lu.jlptLevel === "string" ? lu.jlptLevel : lu.jlptLevel?.name) ||
          meta.jlptLevel ||
          "N3",
        japaneseMeaning: lu.japaneseMeaning || lu.knowledgeMeaning?.japaneseMeaning,
        description: lu.description || lu.knowledgeMeaning?.description || meta.sampleSentence,
        confidence: lu.confidence ?? 0.98,
        detectionMethod: lu.detectionMethod || "LinguisticRule",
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
  if (!learningUnits || learningUnits.length === 0) {
    return [{ text, isLearningUnit: false }];
  }

  // Sắp xếp các unit theo thứ tự startIndex tăng dần
  const sortedUnits = [...learningUnits].sort((a, b) => a.startIndex - b.startIndex);

  // Lọc các unit hợp lệ trong phạm vi chuỗi và không bị chồng chéo
  const validUnits: LearnerLearningUnit[] = [];
  let lastEnd = 0;
  for (const unit of sortedUnits) {
    if (
      unit.startIndex >= lastEnd &&
      unit.startIndex < text.length &&
      unit.endIndex <= text.length &&
      unit.endIndex > unit.startIndex
    ) {
      validUnits.push(unit);
      lastEnd = unit.endIndex;
    }
  }

  const chunks: ParsedTextChunk[] = [];
  let currentIndex = 0;

  for (const unit of validUnits) {
    // Đoạn text bình thường trước learning unit
    if (unit.startIndex > currentIndex) {
      chunks.push({
        text: text.slice(currentIndex, unit.startIndex),
        isLearningUnit: false,
      });
    }

    // Đoạn text là learning unit
    const unitText = text.slice(unit.startIndex, unit.endIndex);
    chunks.push({
      text: unitText || unit.expression,
      isLearningUnit: true,
      learningUnit: unit,
    });

    currentIndex = unit.endIndex;
  }

  // Đoạn text còn lại sau cùng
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
 * Chuyển đổi LearnerTranscriptLine sang SubtitleItem tương thích với Player và Panel
 */
export function mapLearnerLineToSubtitleItem(line: LearnerTranscriptLine): SubtitleItem {
  const startSec = timeSpanToSeconds(line.startTime);
  const endSec = timeSpanToSeconds(line.endTime);
  const durationInSeconds = Math.max(1, endSec - startSec);
  const timestamp = formatTimeSpanDisplay(line.startTime);

  const chunks = parseSegmentTextWithLearningUnits(line.text, line.learningUnits);
  const tokens: WordToken[] = chunks.map((chunk, idx) => {
    if (chunk.isLearningUnit && chunk.learningUnit) {
      return {
        id: chunk.learningUnit.id,
        meaningId: chunk.learningUnit.meaningId || chunk.learningUnit.id,
        transcriptSegmentId: chunk.learningUnit.transcriptSegmentId || line.id,
        kanji: chunk.text,
        furigana: chunk.learningUnit.reading,
        meaning: chunk.learningUnit.meaning,
        japaneseMeaning: chunk.learningUnit.japaneseMeaning,
        description: chunk.learningUnit.description,
        jlpt: chunk.learningUnit.jlptLevel,
        collection: chunk.learningUnit.collection,
        type: chunk.learningUnit.type,
      };
    }
    return {
      id: `tok-${line.id}-${idx}`,
      transcriptSegmentId: line.id,
      kanji: chunk.text,
    };
  });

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
