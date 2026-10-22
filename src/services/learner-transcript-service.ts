import {
  LearnerTranscriptResponse,
  LearnerTranscriptLine,
  LearnerLearningUnit,
  LearnerTranscriptLearningResponse,
  LearnerTranscriptLearningItem,
  ParsedTextChunk,
} from "@/types/learner-transcript";
import { SubtitleItem, WordToken } from "@/types/watch";
import mockLearnerLearningData from "@/data/mock-transcript-learning.json";
import mockTranscriptsData from "@/data/mock-transcripts.json";

// ============================================================================
// CONFIGURATION
// ============================================================================
export const USE_REAL_LEARNER_API = false;
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5221";

// Cache in-memory raw learning units from GET /api/videos/{videoId}/transcript/learning
export const MOCK_LEARNER_LEARNING_DATA = mockLearnerLearningData as unknown as LearnerTranscriptLearningResponse;
export const MOCK_LEARNING_ITEMS: LearnerTranscriptLearningItem[] = Array.isArray(MOCK_LEARNER_LEARNING_DATA?.items)
  ? MOCK_LEARNER_LEARNING_DATA.items
  : [];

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
 * Trả về danh sách các Knowledge Unit được phát hiện trong video dành riêng cho người học
 */
export async function fetchLearnerTranscriptLearningItems(
  videoId: string
): Promise<LearnerTranscriptLearningResponse> {
  if (USE_REAL_LEARNER_API) {
    try {
      const endpoint = `${API_BASE_URL}/api/videos/${encodeURIComponent(videoId)}/transcript/learning`;
      const response = await fetch(endpoint, {
        headers: { Accept: "application/json" },
      });
      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }
      return (await response.json()) as LearnerTranscriptLearningResponse;
    } catch (err) {
      console.warn("[learner-transcript-service] API error, falling back to mock:", err);
    }
  }

  await new Promise((resolve) => setTimeout(resolve, 60));

  return {
    items: MOCK_LEARNING_ITEMS,
    pageNumber: 1,
    pageSize: MOCK_LEARNING_ITEMS.length,
    totalCount: MOCK_LEARNING_ITEMS.length,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  };
}

/**
 * Chuyển đổi LearnerTranscriptLearningItem thành LearnerLearningUnit
 */
export function mapLearningItemToLearnerUnit(
  item: LearnerTranscriptLearningItem
): LearnerLearningUnit {
  return {
    id: item.knowledgeUnit?.id || item.id,
    startIndex: item.startIndex,
    endIndex: item.endIndex,
    collection: item.knowledgeUnit?.knowledgeCollection?.name || "General Vocabulary",
    type: item.knowledgeUnit?.knowledgeType || "Word",
    expression: item.knowledgeUnit?.expression || "",
    meaning: item.knowledgeMeaning?.meaning || "",
    reading: item.knowledgeUnit?.reading,
    jlptLevel: item.knowledgeUnit?.proficiencyLevel,
    japaneseMeaning: item.knowledgeMeaning?.japaneseMeaning,
    description: item.knowledgeMeaning?.description,
    confidence: item.confidence,
    detectionMethod: item.detectionMethod,
  };
}

/**
 * Khởi tạo 20 câu transcript cho người học (kết hợp với dữ liệu mock-transcript-learning.json)
 */
export function buildLearnerTranscriptLines(): LearnerTranscriptLine[] {
  const rawSegments = (mockTranscriptsData as any)?.items || [];

  return rawSegments.map((segment: any) => {
    // Tìm các đơn vị học tập từ mock-transcript-learning.json ứng với lineId hoặc lineSequence
    const matchedItems = MOCK_LEARNING_ITEMS.filter(
      (it) => it.transcriptLineId === segment.id || it.lineSequence === segment.sequence
    );

    let learningUnits: LearnerLearningUnit[] = [];

    if (matchedItems.length > 0) {
      learningUnits = matchedItems.map(mapLearningItemToLearnerUnit);
    } else if (Array.isArray(segment.learningUnits) && segment.learningUnits.length > 0) {
      // Fallback từ transcript data nếu có
      learningUnits = segment.learningUnits.map((lu: any) => ({
        id: lu.knowledgeUnit?.id || lu.id,
        startIndex: lu.startIndex ?? 0,
        endIndex: lu.endIndex ?? 0,
        collection: lu.knowledgeUnit?.knowledgeCollection?.name || "General Vocabulary",
        type: lu.knowledgeUnit?.knowledgeType || "Word",
        expression: lu.knowledgeUnit?.expression || lu.tokenSurface || "",
        meaning: lu.knowledgeMeaning?.meaning || lu.meaningVi || "",
        reading: lu.knowledgeUnit?.reading || lu.reading,
        jlptLevel: lu.knowledgeUnit?.proficiencyLevel || lu.jlptLevel,
        japaneseMeaning: lu.knowledgeMeaning?.japaneseMeaning,
        description: lu.knowledgeMeaning?.description,
        confidence: lu.confidence,
        detectionMethod: lu.detectionMethod,
      }));
    }

    return {
      id: segment.id,
      sequence: segment.sequence,
      startTime: segment.startTime,
      endTime: segment.endTime,
      speaker: {
        speakerLabel: segment.transcriptSpeaker?.speakerLabel || `spk_${segment.sequence % 2}`,
        id: segment.transcriptSpeaker?.id || null,
        name: segment.transcriptSpeaker?.name || null,
        japaneseName: segment.transcriptSpeaker?.japaneseName || null,
        themeColor: segment.transcriptSpeaker?.themeColor || null,
        avatarKey: segment.transcriptSpeaker?.avatarKey || null,
        description: segment.transcriptSpeaker?.description || null,
      },
      text: segment.text,
      subtitle: segment.subtitle
        ? {
            id: segment.subtitle.id,
            sequence: segment.subtitle.sequence,
            languageCode: segment.subtitle.languageCode || "VN",
            text: segment.subtitle.text || "",
          }
        : null,
      learningUnits,
    };
  });
}

export const MOCK_LEARNER_TRANSCRIPT_ITEMS: LearnerTranscriptLine[] = buildLearnerTranscriptLines();

/**
 * Lấy transcript phục vụ học tập của Learner (kèm danh sách câu, timeline và các learning unit)
 */
export async function fetchLearnerTranscript(
  videoId: string
): Promise<LearnerTranscriptResponse> {
  // Giả lập độ trễ mạng nhẹ
  await new Promise((resolve) => setTimeout(resolve, 80));

  return {
    items: MOCK_LEARNER_TRANSCRIPT_ITEMS,
    pageNumber: 1,
    pageSize: MOCK_LEARNER_TRANSCRIPT_ITEMS.length,
    totalCount: MOCK_LEARNER_TRANSCRIPT_ITEMS.length,
    totalPages: 1,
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

  const chunks: ParsedTextChunk[] = [];
  let currentIndex = 0;

  for (const unit of sortedUnits) {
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

    currentIndex = Math.max(currentIndex, unit.endIndex);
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
    speaker: line.speaker,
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
