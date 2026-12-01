import {
  TranscriptDetailResponse,
  TranscriptLineDetail,
  TranscriptSpeaker,
  TranscriptItem,
  TranscriptLearningUnit,
  TranscriptBunsetsu,
  TranscriptToken,
  CreateTranscriptItemDto,
  CreateTranscriptSegmentRequest,
} from "@/types/curator-transcript";
import mockTranscriptsData from "@/data/mock-transcripts.json";
import { videoApi, speakerApi, transcriptSpeakerApi } from "@/api";

const UUID_REGEX = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

// ============================================================================
// CONFIGURATION: Sử dụng Backend API thực tế
// ============================================================================
export const USE_REAL_BACKEND_API = true;
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5221";

// ============================================================================
// TIME HELPERS (TimeSpan <-> Giây & Hiển thị)
// ============================================================================

/**
 * Chuyển chuỗi TimeSpan .NET "00:00:01.1490000" sang số giây (float)
 */
export function timeSpanToSeconds(timeSpan: string): number {
  if (!timeSpan) return 0;
  const parts = timeSpan.trim().split(":");
  if (parts.length < 3) return 0;
  const hours = parseFloat(parts[0]) || 0;
  const minutes = parseFloat(parts[1]) || 0;
  const seconds = parseFloat(parts[2]) || 0;
  return hours * 3600 + minutes * 60 + seconds;
}

/**
 * Hiển thị ngắn gọn mm:ss.ms từ chuỗi TimeSpan "00:00:01.1490000" -> "00:01.14"
 */
export function formatTimeSpanDisplay(timeSpan: string): string {
  if (!timeSpan) return "00:00.00";
  const totalSeconds = Math.max(0, timeSpanToSeconds(timeSpan));
  const totalCentiseconds = Math.round(totalSeconds * 100);
  const mins = Math.floor(totalCentiseconds / 6000);
  const secs = Math.floor((totalCentiseconds % 6000) / 100);
  const cs = totalCentiseconds % 100;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

// ============================================================================
// ============================================================================
// MOCK DATA: 20 Segments nạp từ file tĩnh src/data/mock-transcripts.json
// ============================================================================
export function normalizeSegmentItem(item: any): TranscriptLineDetail {
  const rawTranscriptItems = item.transcriptItems || [];
  const normalizedItems: TranscriptItem[] = rawTranscriptItems
    .map((it: any) => {
      const surface = it.surface || it.text || "";
      const isPunctuation =
        it.type?.toLowerCase() === "punctuation" ||
        surface === "。" ||
        surface === "、" ||
        surface === "？" ||
        surface === "！" ||
        surface === "." ||
        surface === ",";
      return {
        ...it,
        surface,
        text: surface,
        type: isPunctuation ? "punctuation" : (it.type?.toLowerCase() || "pronunciation"),
        confidence: isPunctuation ? 1.0 : (typeof it.confidence === "number" ? it.confidence : 1.0),
      };
    })
    .sort((a: any, b: any) => (a.sequence || 0) - (b.sequence || 0));

  return {
    ...item,
    transcriptItems: normalizedItems,
  };
}

const rawData = mockTranscriptsData as any;
const rawList: any[] = Array.isArray(rawData) ? rawData : rawData?.items || [];
export const MOCK_TRANSCRIPT_ITEMS: TranscriptLineDetail[] = rawList.map(normalizeSegmentItem);

// In-memory cache for dynamic updates during session
let runtimeTranscriptItems = [...MOCK_TRANSCRIPT_ITEMS];

// ============================================================================
// SERVICE API METHODS
// ============================================================================

/**
 * Lấy chi tiết transcript theo videoId và phân trang
 * Endpoint tương đương: GET /api/videos/{videoId}/transcript/detail?pageNumber=1&pageSize=20
 */
export async function fetchVideoTranscriptDetail(
  videoId: string,
  pageNumber = 1,
  pageSize = 20
): Promise<TranscriptDetailResponse> {
  if (USE_REAL_BACKEND_API) {
    try {
      const data = await videoApi.getVideoTranscriptDetail(videoId, {
        pageNumber,
        pageSize,
      });
      if (data && Array.isArray(data.items)) {
        return {
          ...data,
          items: data.items.map(normalizeSegmentItem),
        };
      }
      if (Array.isArray(data)) {
        return {
          items: (data as any[]).map(normalizeSegmentItem),
          totalCount: (data as any[]).length,
          totalPages: 1,
          pageNumber,
          pageSize,
        };
      }
    } catch (err) {
      console.warn("[curator-transcript-service] API error, falling back to mock:", err);
      if (videoId && videoId !== "v1" && videoId !== "vid-01") {
        return {
          items: [],
          pageNumber,
          pageSize,
          totalCount: 0,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        };
      }
    }
  }

  // Giả lập độ trễ mạng nhẹ (150ms)
  await new Promise((resolve) => setTimeout(resolve, 150));

  const totalCount = runtimeTranscriptItems.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const startIndex = (pageNumber - 1) * pageSize;
  const pagedItems = runtimeTranscriptItems.slice(startIndex, startIndex + pageSize);

  return {
    items: pagedItems,
    pageNumber,
    pageSize,
    totalCount,
    totalPages,
    hasNextPage: pageNumber < totalPages,
    hasPreviousPage: pageNumber > 1,
  };
}

/**
 * Lấy chi tiết 1 phân đoạn transcript cụ thể kèm bunsetsus và tokens
 * Endpoint: GET /api/videos/{videoId}/transcript/segments/{segmentId}
 */
export async function fetchVideoTranscriptSegment(
  videoId: string,
  segmentId: string
): Promise<TranscriptLineDetail> {
  if (USE_REAL_BACKEND_API) {
    try {
      const data = await videoApi.getVideoTranscriptSegment(videoId, segmentId);
      if (data) {
        return normalizeSegmentItem(data);
      }
    } catch (err) {
      console.warn(`[curator-transcript-service] API error fetching segment ${segmentId}, falling back to cache:`, err);
    }
  }

  const cached = runtimeTranscriptItems.find((s) => s.id === segmentId);
  if (cached) return cached;
  throw new Error(`Segment with ID ${segmentId} not found`);
}

/**
 * Cập nhật bản dịch phụ đề của một dòng transcript
 */
export async function updateTranscriptSubtitle(
  lineId: string,
  newText: string
): Promise<boolean> {
  const line = runtimeTranscriptItems.find((item) => item.id === lineId);
  if (!line) return false;

  if (line.subtitle) {
    line.subtitle.text = newText;
  } else {
    line.subtitle = {
      id: `sub-${Date.now()}`,
      sequence: line.sequence,
      languageCode: "VN",
      text: newText,
    };
  }

  // Cập nhật lại cache
  runtimeTranscriptItems = [...runtimeTranscriptItems];
  return true;
}

/**
 * Cập nhật thông tin Người nói (Speaker) cho dòng transcript
 */
export async function updateTranscriptSpeaker(
  lineId: string,
  speakerData: Partial<TranscriptSpeaker>
): Promise<boolean> {
  const line = runtimeTranscriptItems.find((item) => item.id === lineId);
  if (!line) return false;

  line.transcriptSpeaker = {
    ...line.transcriptSpeaker,
    ...speakerData,
  };

  runtimeTranscriptItems = [...runtimeTranscriptItems];
  return true;
}

/**
 * Cập nhật toàn bộ nội dung của một Segment (sau khi curator sửa cụm dài và tokenize qua Kuromoji)
 */
export async function updateSegmentContent(
  lineId: string,
  updates: {
    text: string;
    subtitleText?: string;
    transcriptItems?: TranscriptItem[];
    bunsetsus?: TranscriptBunsetsu[];
    learningUnits?: TranscriptLearningUnit[];
    videoId?: string;
    speakerId?: string;
    startTime?: string;
    endTime?: string;
    sequence?: number;
  }
): Promise<boolean> {
  const line = runtimeTranscriptItems.find((item) => item.id === lineId);
  if (line) {
    line.text = updates.text;

    if (updates.subtitleText !== undefined) {
      if (line.subtitle) {
        line.subtitle.text = updates.subtitleText;
      } else {
        line.subtitle = {
          id: `sub-${Date.now()}`,
          sequence: line.sequence,
          languageCode: "VN",
          text: updates.subtitleText,
        };
      }
    }

    if (updates.transcriptItems) {
      line.transcriptItems = updates.transcriptItems;
    }
    if (updates.bunsetsus) {
      line.bunsetsus = updates.bunsetsus;
    }
    if (updates.learningUnits) {
      line.learningUnits = updates.learningUnits;
    }

    runtimeTranscriptItems = [...runtimeTranscriptItems];
  }

  // Gọi endpoint PUT /api/videos/{videoId}/transcript/segments/{segmentId} nếu videoId hợp lệ
  if (USE_REAL_BACKEND_API && updates.videoId && lineId) {
    try {
      const itemsPayload: CreateTranscriptItemDto[] = (
        updates.transcriptItems ||
        line?.transcriptItems ||
        []
      ).map((it, idx) => ({
        text: it.surface || it.text || "",
        type:
          it.type?.toLowerCase() === "punctuation" || it.surface === "。" || it.surface === "、"
            ? "Punctuation"
            : "Pronunciation",
        startTime: it.startTime || line?.startTime || "00:00:00.0000000",
        endTime: it.endTime || line?.endTime || "00:00:03.0000000",
        confidence: typeof it.confidence === "number" ? it.confidence : 1.0,
        sequence: it.sequence ?? idx + 1,
      }));

      const candidateSpeakerIds: (string | undefined)[] = [];
      const spk1 = updates.speakerId;
      const spk2 = (line?.transcriptSpeaker as any)?.speakerId;
      const spk3 = line?.transcriptSpeaker?.id;
      if (spk1 && UUID_REGEX.test(spk1)) candidateSpeakerIds.push(spk1);
      if (spk2 && UUID_REGEX.test(spk2) && !candidateSpeakerIds.includes(spk2)) candidateSpeakerIds.push(spk2);
      if (spk3 && UUID_REGEX.test(spk3) && !candidateSpeakerIds.includes(spk3)) candidateSpeakerIds.push(spk3);
      if (candidateSpeakerIds.length === 0) candidateSpeakerIds.push(undefined);

      for (const spkCandidate of candidateSpeakerIds) {
        try {
          await videoApi.updateTranscriptSegment(updates.videoId, lineId, {
            text: updates.text,
            startTime: updates.startTime || line?.startTime,
            endTime: updates.endTime || line?.endTime,
            speakerId: spkCandidate,
            sequence: updates.sequence ?? line?.sequence,
            subtitle: updates.subtitleText
              ? {
                  text: updates.subtitleText,
                  languageCode: "VN",
                }
              : undefined,
            items: itemsPayload.length > 0 ? itemsPayload : undefined,
          });
          break;
        } catch (err: any) {
          const errMsg = err?.response?.data?.message || err?.response?.data?.title || err?.message || "";
          if (errMsg.toLowerCase().includes("speaker") && errMsg.toLowerCase().includes("not found")) {
            continue;
          }
          console.warn(`[updateSegmentContent] Lỗi khi gọi PUT transcript/segments/${lineId}:`, err);
          break;
        }
      }
    } catch (err) {
      console.warn(`[updateSegmentContent] Lỗi khi gọi PUT transcript/segments/${lineId}:`, err);
    }
  }

  return true;
}

/**
 * Cập nhật mốc timestamp (startTime, endTime) cho một item cụ thể trong segment
 */
export async function updateTranscriptItemTimestamp(
  lineId: string,
  itemId: string,
  startTime: string | null,
  endTime: string | null
): Promise<boolean> {
  const line = runtimeTranscriptItems.find((item) => item.id === lineId);
  if (!line) return false;

  const item = line.transcriptItems.find((it) => it.id === itemId);
  if (!item) return false;

  item.startTime = startTime;
  item.endTime = endTime;

  runtimeTranscriptItems = [...runtimeTranscriptItems];
  return true;
}

/**
 * Lưu dữ liệu bản nháp vào LocalStorage phòng rớt mạng / mất điện
 */
export function saveDraftToLocalStorage(videoId: string, items: TranscriptLineDetail[]): void {
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(`rakushu_transcript_draft_${videoId}`, JSON.stringify(items));
    } catch (err) {
      console.warn("Không thể lưu draft vào LocalStorage:", err);
    }
  }
}

/**
 * Đọc dữ liệu bản nháp từ LocalStorage nếu có
 */
export function loadDraftFromLocalStorage(videoId: string): TranscriptLineDetail[] | null {
  if (typeof window !== "undefined") {
    try {
      const saved = localStorage.getItem(`rakushu_transcript_draft_${videoId}`);
      if (saved) {
        return JSON.parse(saved) as TranscriptLineDetail[];
      }
    } catch (err) {
      console.warn("Không thể đọc draft từ LocalStorage:", err);
    }
  }
  return null;
}

/**
 * Thêm một Segment mới vào danh sách (chèn sau một phân đoạn cụ thể hoặc vào cuối)
 * Hỗ trợ đồng bộ trực tiếp lên Backend qua POST /api/videos/{videoId}/transcript/segments
 */
export async function createTranscriptSegment(
  segmentData: Omit<TranscriptLineDetail, "id" | "sequence"> & {
    id?: string;
    sequence?: number;
    insertAfterId?: string;
    videoId?: string;
  }
): Promise<TranscriptLineDetail> {
  // 1. Gọi backend API POST /api/videos/{videoId}/transcript/segments nếu videoId hợp lệ
  if (USE_REAL_BACKEND_API && segmentData.videoId) {
    try {
      const itemsPayload: CreateTranscriptItemDto[] = (segmentData.transcriptItems || []).map((it, idx) => ({
        text: it.surface || it.text || "",
        type:
          it.type?.toLowerCase() === "punctuation" || it.surface === "。" || it.surface === "、"
            ? "Punctuation"
            : "Pronunciation",
        startTime: it.startTime || segmentData.startTime,
        endTime: it.endTime || segmentData.endTime,
        confidence: typeof it.confidence === "number" ? it.confidence : 1.0,
        sequence: it.sequence ?? idx + 1,
      }));

      // Thu thập các ID ứng viên cho speakerId
      const candidateIds: string[] = [];
      const rawTsSpkId = segmentData.transcriptSpeaker?.id;
      const rawSystemSpkId = (segmentData.transcriptSpeaker as any)?.speakerId;

      if (rawSystemSpkId && UUID_REGEX.test(rawSystemSpkId)) {
        candidateIds.push(rawSystemSpkId);
      }
      if (rawTsSpkId && UUID_REGEX.test(rawTsSpkId) && !candidateIds.includes(rawTsSpkId)) {
        candidateIds.push(rawTsSpkId);
      }

      // Thử lấy danh sách transcript speakers của video
      try {
        const vidTs = await transcriptSpeakerApi.getTranscriptSpeakers(segmentData.videoId);
        if (Array.isArray(vidTs) && vidTs.length > 0) {
          const matched = vidTs.find(
            (ts) =>
              ts.id === rawTsSpkId ||
              ts.label === segmentData.transcriptSpeaker?.speakerLabel ||
              ts.speaker?.name === segmentData.transcriptSpeaker?.name
          ) || vidTs[0];

          if (matched.speakerId && UUID_REGEX.test(matched.speakerId) && !candidateIds.includes(matched.speakerId)) {
            candidateIds.unshift(matched.speakerId);
          }
          if (matched.id && UUID_REGEX.test(matched.id) && !candidateIds.includes(matched.id)) {
            candidateIds.push(matched.id);
          }
        }
      } catch {}

      // Thử lấy danh sách system speakers
      try {
        const pagedSpeakers = await speakerApi.getSpeakers({ pageSize: 50 });
        if (pagedSpeakers?.items && pagedSpeakers.items.length > 0) {
          const matched = pagedSpeakers.items.find(
            (s) => s.name === segmentData.transcriptSpeaker?.name || s.code === segmentData.transcriptSpeaker?.speakerLabel
          ) || pagedSpeakers.items[0];
          if (matched?.id && !candidateIds.includes(matched.id)) {
            candidateIds.push(matched.id);
          }
        }
      } catch {}

      let created: any = null;
      for (const spkId of candidateIds) {
        try {
          const payload: CreateTranscriptSegmentRequest = {
            speakerId: spkId,
            text: segmentData.text,
            startTime: segmentData.startTime,
            endTime: segmentData.endTime,
            subtitle: segmentData.subtitle
              ? {
                text: segmentData.subtitle.text,
                languageCode: segmentData.subtitle.languageCode || "VN",
              }
              : null,
            items: itemsPayload,
            sequence: segmentData.sequence || 0,
          };

          created = await videoApi.createTranscriptSegment(segmentData.videoId, payload);
          if (created) break;
        } catch (err: any) {
          const errMsg = err?.response?.data?.message || err?.message || "";
          if (errMsg.toLowerCase().includes("speaker") && errMsg.toLowerCase().includes("not found")) {
            continue;
          }
          throw err;
        }
      }
      if (created) {
        const normalized = normalizeSegmentItem(created);
        runtimeTranscriptItems.push(normalized);
        runtimeTranscriptItems.sort((a, b) => (a.sequence || 0) - (b.sequence || 0));
        return normalized;
      }
    } catch (err) {
      console.warn(
        `[createTranscriptSegment] Không thể gọi API POST transcript/segments cho video ${segmentData.videoId}, chuyển sang lưu local:`,
        err
      );
    }
  }

  // 2. Fallback lưu runtime items
  const newId = segmentData.id || `seg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  let insertIndex = runtimeTranscriptItems.length;
  if (segmentData.insertAfterId) {
    const foundIdx = runtimeTranscriptItems.findIndex((it) => it.id === segmentData.insertAfterId);
    if (foundIdx !== -1) {
      insertIndex = foundIdx + 1;
    }
  }

  const newSegment: TranscriptLineDetail = {
    id: newId,
    sequence: insertIndex + 1,
    startTime: segmentData.startTime,
    endTime: segmentData.endTime,
    text: segmentData.text,
    transcriptSpeaker: segmentData.transcriptSpeaker || {
      speakerLabel: "spk_0",
      id: null,
      name: null,
      japaneseName: null,
      themeColor: "#5B8267",
      avatarKey: null,
      description: null,
    },
    subtitle: segmentData.subtitle || null,
    learningUnits: segmentData.learningUnits || [],
    transcriptItems: segmentData.transcriptItems || [],
    bunsetsus: segmentData.bunsetsus || [],
  };

  runtimeTranscriptItems.splice(insertIndex, 0, newSegment);

  // Đánh lại sequence theo đúng thứ tự
  runtimeTranscriptItems = runtimeTranscriptItems.map((item, idx) => ({
    ...item,
    sequence: idx + 1,
  }));

  return runtimeTranscriptItems.find((it) => it.id === newId) || newSegment;
}

/**
 * Xoá một Segment khỏi danh sách và đánh số lại sequence
 */
export async function deleteTranscriptSegment(lineId: string): Promise<boolean> {
  const initialLength = runtimeTranscriptItems.length;
  runtimeTranscriptItems = runtimeTranscriptItems.filter((item) => item.id !== lineId);

  if (runtimeTranscriptItems.length !== initialLength) {
    runtimeTranscriptItems = runtimeTranscriptItems.map((item, idx) => ({
      ...item,
      sequence: idx + 1,
    }));
    return true;
  }
  return false;
}

/**
 * Đặt lại dữ liệu về ban đầu (phục vụ test)
 */
export function resetTranscriptMockData(videoId?: string): void {
  runtimeTranscriptItems = [...MOCK_TRANSCRIPT_ITEMS];
  if (videoId && typeof window !== "undefined") {
    try {
      localStorage.removeItem(`rakushu_transcript_draft_${videoId}`);
    } catch (err) {
      console.warn("Không thể xóa draft:", err);
    }
  }
}

