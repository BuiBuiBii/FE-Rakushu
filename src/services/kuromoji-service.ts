import {
  TranscriptToken,
  TranscriptBunsetsu,
  TranscriptItem,
  TranscriptLearningUnit,
  TimestampValidationResult,
} from "@/types/curator-transcript";

export interface TokenizeSegmentResult {
  tokens: TranscriptToken[];
  items: TranscriptItem[];
  bunsetsus: TranscriptBunsetsu[];
  suggestedLearningUnits: TranscriptLearningUnit[];
  timestampValidation: TimestampValidationResult;
}

/**
 * Chuyển đổi chuỗi TimeSpan .NET "00:00:01.1490000" sang số giây (number)
 */
export function timeSpanToSeconds(timeSpan: string | null | undefined): number {
  if (!timeSpan) return 0;
  const parts = timeSpan.trim().split(":");
  if (parts.length < 3) return 0;
  const hours = parseFloat(parts[0]) || 0;
  const minutes = parseFloat(parts[1]) || 0;
  const seconds = parseFloat(parts[2]) || 0;
  return hours * 3600 + minutes * 60 + seconds;
}

/**
 * Chuyển đổi số giây (number) sang chuỗi TimeSpan .NET "00:00:01.1490000"
 */
export function secondsToTimeSpan(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const totalTicks = Math.round(clamped * 10000000);
  const fractionTicks = totalTicks % 10000000;
  const wholeSeconds = Math.floor(totalTicks / 10000000);
  const hours = Math.floor(wholeSeconds / 3600);
  const minutes = Math.floor((wholeSeconds % 3600) / 60);
  const seconds = wholeSeconds % 60;



  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(fractionTicks).padStart(7, "0")}`;
}

/**
 * Hiển thị thời gian ngắn gọn "00:01.14" từ TimeSpan
 */
export function formatDisplayTime(timeSpan: string | null | undefined): string {
  if (!timeSpan) return "--:--.--";
  const sec = Math.max(0, timeSpanToSeconds(timeSpan));
  const totalCentiseconds = Math.round(sec * 100);
  const mins = Math.floor(totalCentiseconds / 6000);
  const secs = Math.floor((totalCentiseconds % 6000) / 100);
  const cs = totalCentiseconds % 100;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

/**
 * Kiểm tra tính hợp lệ của timestamp cho từng item trong segment:
 * - Không được thiếu timestamp
 * - startTime < endTime
 * - Nằm trong phạm vi segment [segmentStartTime, segmentEndTime]
 * - Không bị chồng chéo đảo lộn
 */
export function validateSegmentTimestamps(
  items: TranscriptItem[],
  segmentStartTime: string,
  segmentEndTime: string
): TimestampValidationResult {
  const segStartSec = timeSpanToSeconds(segmentStartTime);
  const segEndSec = timeSpanToSeconds(segmentEndTime);

  const errors: string[] = [];
  const warnings: string[] = [];
  const details: { itemId: string; surface: string; issue: string }[] = [];

  let missingCount = 0;

  items.forEach((item, idx) => {
    if (!item.startTime || !item.endTime) {
      missingCount++;
      const issue = `Từ "${item.surface}" (#${item.sequence}) chưa có timestamp! Cần kiểm tra và gán mốc thời gian.`;
      warnings.push(issue);
      details.push({ itemId: item.id, surface: item.surface, issue });
      return;
    }

    const startSec = timeSpanToSeconds(item.startTime);
    const endSec = timeSpanToSeconds(item.endTime);

    if (startSec >= endSec) {
      const issue = `Từ "${item.surface}" (#${item.sequence}) có startTime (${formatDisplayTime(item.startTime)}) >= endTime (${formatDisplayTime(item.endTime)})`;
      errors.push(issue);
      details.push({ itemId: item.id, surface: item.surface, issue });
    }

    if (startSec < segStartSec - 0.05) {
      const issue = `Từ "${item.surface}" (#${item.sequence}) bắt đầu trước segment (${formatDisplayTime(item.startTime)} < ${formatDisplayTime(segmentStartTime)})`;
      warnings.push(issue);
      details.push({ itemId: item.id, surface: item.surface, issue });
    }

    if (endSec > segEndSec + 0.05) {
      const issue = `Từ "${item.surface}" (#${item.sequence}) kết thúc sau segment (${formatDisplayTime(item.endTime)} > ${formatDisplayTime(segmentEndTime)})`;
      warnings.push(issue);
      details.push({ itemId: item.id, surface: item.surface, issue });
    }

    if (idx > 0 && items[idx - 1].endTime) {
      const prevEnd = timeSpanToSeconds(items[idx - 1].endTime!);
      if (startSec < prevEnd - 0.1) {
        const issue = `Từ "${item.surface}" (#${item.sequence}) bị lệch chồng chéo thời gian so với từ trước`;
        warnings.push(issue);
        details.push({ itemId: item.id, surface: item.surface, issue });
      }
    }
  });

  return {
    isValid: errors.length === 0 && missingCount === 0,
    hasMissingTimestamps: missingCount > 0,
    missingItemCount: missingCount,
    errors,
    warnings,
    details,
  };
}

/**
 * Tự động phân bổ lại timestamp đồng đều cho các item trong phạm vi segment
 */
export function redistributeTimestampsEvenly(
  items: TranscriptItem[],
  segmentStartTime: string,
  segmentEndTime: string
): TranscriptItem[] {
  const segStartSec = timeSpanToSeconds(segmentStartTime);
  const segEndSec = Math.max(segStartSec, timeSpanToSeconds(segmentEndTime));
  const totalDuration = Math.max(0, segEndSec - segStartSec);

  const totalCharWeight =
    items.reduce((acc, it) => {
      const isPunct = it.type === "punctuation" || it.surface === "。" || it.surface === "、";
      return acc + (isPunct ? 0.3 : Math.max(1, it.surface.length));
    }, 0) || 1;

  let currentOffset = segStartSec;

  return items.map((it, idx) => {
    const isPunct = it.type === "punctuation" || it.surface === "。" || it.surface === "、";
    const weight = isPunct ? 0.3 : Math.max(1, it.surface.length);
    const duration = (weight / totalCharWeight) * totalDuration;
    const startSec = Math.min(currentOffset, segEndSec);
    const endSec =
      idx === items.length - 1
        ? Math.max(startSec, segEndSec)
        : Math.max(startSec, Math.min(segEndSec, startSec + duration));
    currentOffset = endSec;

    return {
      ...it,
      startTime: secondsToTimeSpan(startSec),
      endTime: secondsToTimeSpan(endSec),
    };
  });
}

/**
 * Kiểm tra xem chuỗi có chứa ít nhất một ký tự chữ Nhật (Kanji, Hiragana, Katakana) hay không
 */
export function isJapaneseText(text: string | null | undefined): boolean {
  if (!text || typeof text !== "string") return false;
  return /[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf\u3400-\u4dbf\u31f0-\u31ff\uff66-\uff9f]/.test(text);
}

/**
 * Gọi Kuromoji API endpoint để phân rã câu tiếng Nhật thành các token & items
 */
export async function tokenizeJapaneseSegment(
  text: string,
  segmentStartTime: string,
  segmentEndTime: string
): Promise<TokenizeSegmentResult> {
  if (!isJapaneseText(text)) {
    throw new Error(
      "Văn bản không phải là chữ Nhật. Kuromoji chỉ phân rã các câu chứa chữ Nhật (Kanji, Hiragana hoặc Katakana)."
    );
  }

  try {
    const res = await fetch("/api/curator/tokenize", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text,
        segmentStartTime,
        segmentEndTime,
      }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Lỗi API tokenize: ${res.status}`);
    }

    const data = await res.json();
    const cleanItems: TranscriptItem[] = (Array.isArray(data.items) ? data.items : [])
      .filter((it: TranscriptItem) => Boolean((it.surface || it.text || "").trim()))
      .map((it: TranscriptItem, idx: number) => {
        const txt = (it.surface || it.text || "").trim();
        return {
          ...it,
          surface: txt,
          text: txt,
          sequence: idx + 1,
        };
      });
    const cleanTokens: TranscriptToken[] = (Array.isArray(data.tokens) ? data.tokens : []).filter(
      (t: TranscriptToken) => Boolean((t.surface || "").trim())
    );
    return {
      tokens: cleanTokens,
      items: cleanItems,
      bunsetsus: data.bunsetsus,
      suggestedLearningUnits: data.suggestedLearningUnits,
      timestampValidation: data.timestampValidation,
    };
  } catch (error) {
    console.warn("[kuromoji-service] API error, using client-side fallback tokenizer:", error);
    return fallbackClientSideTokenize(text, segmentStartTime, segmentEndTime);
  }
}

/**
 * Fallback tokenizer phía client nếu API tạm thời không phản hồi
 */
function fallbackClientSideTokenize(
  text: string,
  segmentStartTime: string,
  segmentEndTime: string
): TokenizeSegmentResult {
  // Regex tách từ đơn giản
  const rawMatches = text.match(/[\u4e00-\u9faf]+|[\u3040-\u309f]+|[\u30a0-\u30ff]+|[0-9]+|[^\s\w]/g) || [text.trim()];
  const wordMatches = rawMatches.map((w) => w.trim()).filter(Boolean);

  const segStartSec = timeSpanToSeconds(segmentStartTime);
  const segEndSec = Math.max(segStartSec, timeSpanToSeconds(segmentEndTime));
  const duration = Math.max(0, segEndSec - segStartSec);
  const totalChars =
    wordMatches.reduce((acc, w) => {
      const isPunct = /^[。、！？,.!?]$/.test(w);
      return acc + (isPunct ? 0.3 : Math.max(1, w.length));
    }, 0) || 1;

  let currentOffset = segStartSec;
  let charIdx = 0;

  const tokens: TranscriptToken[] = [];
  const items: TranscriptItem[] = [];
  const suggestedLearningUnits: TranscriptLearningUnit[] = [];

  wordMatches.forEach((word, idx) => {
    const isPunct = /^[。、！？,.!?]$/.test(word);
    const weight = isPunct ? 0.3 : Math.max(1, word.length);
    const wordDur = (weight / totalChars) * duration;
    const startSec = Math.min(currentOffset, segEndSec);
    const endSec =
      idx === wordMatches.length - 1
        ? Math.max(startSec, segEndSec)
        : Math.max(startSec, Math.min(segEndSec, startSec + wordDur));
    currentOffset = endSec;

    const startStr = secondsToTimeSpan(startSec);
    const endStr = secondsToTimeSpan(endSec);

    const isKanji = /[\u4e00-\u9faf]/.test(word);
    const isKana = /^[\u3040-\u309f\u30a0-\u30ff]+$/.test(word);

    const posCode = isPunct ? "補助記号" : isKanji ? "名詞" : isKana && word.length <= 2 ? "助詞" : "動詞";

    tokens.push({
      id: `fallback-tok-${idx}`,
      sequence: idx,
      startIndex: charIdx,
      endIndex: charIdx + word.length,
      surface: word,
      lemma: word,
      reading: word,
      confidence: 0.95,
      startTime: startStr,
      endTime: endStr,
      japanesePartOfSpeech: {
        id: `pos-${posCode}`,
        code: posCode,
        name: isPunct ? "Dấu câu" : isKanji ? "Danh từ" : "Trợ từ / Ngữ pháp",
        japaneseName: posCode,
        description: "Từ tố ngôn ngữ tiếng Nhật",
      },
      dependencyRelationship: {
        id: "dep-root",
        code: isPunct ? "punct" : "root",
        name: isPunct ? "Dấu câu" : "Vị ngữ",
        japaneseName: "文の根",
        description: "Quan hệ ngữ pháp",
      },
    });

    items.push({
      id: `fallback-item-${idx}`,
      sequence: idx + 1,
      type: isPunct ? "punctuation" : "pronunciation",
      surface: word,
      text: word,
      confidence: 0.95,
      startTime: startStr,
      endTime: endStr,
      reading: word,
      posCode,
    });

    // Không tự động tạo mock learning unit giả lập khi tokenize phía client
    // Learning Unit chỉ được tạo thông qua API tri thức chính thức từ hệ thống
    charIdx += word.length;
  });

  const bunsetsus: TranscriptBunsetsu[] = [
    {
      id: "fallback-bun-0",
      sequence: 0,
      text,
      startIndex: 0,
      endIndex: text.length,
      tokens,
    },
  ];

  const timestampValidation = validateSegmentTimestamps(items, segmentStartTime, segmentEndTime);

  return {
    tokens,
    items,
    bunsetsus,
    suggestedLearningUnits,
    timestampValidation,
  };
}
